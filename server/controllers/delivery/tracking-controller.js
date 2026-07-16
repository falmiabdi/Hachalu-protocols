const prisma = require("../../lib/prisma");
const { emitToAll } = require("../../helpers/socket");
const { SUB_ORDER_STATUS_FROM_JOB } = require("../delivery/post-controller");
const { postOrderSystemCard } = require("../../helpers/escrow");
const {
  sendEmail,
  emailTemplates,
  buildDeliveryConfirmationText,
} = require("../../helpers/email");
const { getFrontendUrl } = require("../../config/app-urls");

const ALLOWED_NEXT_STATUS = {
  accepted: ["picked_up"],
  picked_up: ["in_transit"],
  in_transit: ["out_for_delivery"],
  out_for_delivery: ["delivered"],
};

async function getPlatformConfig() {
  let config = await prisma.platformConfig.findUnique({ where: { id: 1 } });
  if (!config) {
    config = await prisma.platformConfig.create({ data: { id: 1 } });
  }
  return config;
}

const browseJobs = async (req, res) => {
  try {
    const { vehicleType, serviceArea, riskLevel, page = 1, limit = 20 } = req.query;

    const where = { status: "posted" };
    if (vehicleType) where.requiredVehicleType = vehicleType;
    if (riskLevel) where.riskLevel = riskLevel;

    const allJobs = await prisma.deliveryJob.findMany({
      where,
      orderBy: { postedAt: "desc" },
      include: {
        locations: true,
        postedBy: { select: { id: true, userName: true, email: true } },
      },
    });

    // Filter by serviceArea in-memory (Prisma doesn't support OR across two location relations)
    let filtered = allJobs;
    if (serviceArea) {
      const re = new RegExp(serviceArea, "i");
      filtered = allJobs.filter((job) => {
        const pickup = job.locations.find((l) => l.locationType === "pickup");
        const delivery = job.locations.find((l) => l.locationType === "delivery");
        return (pickup?.city && re.test(pickup.city)) || (delivery?.city && re.test(delivery.city));
      });
    }

    const total = filtered.length;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const jobs = filtered.slice(skip, skip + parseInt(limit));

    console.log(
      `[browseJobs] agentId=${req.user.id} total=${total} returned=${jobs.length} ` +
        `filters=${JSON.stringify({ vehicleType, serviceArea, riskLevel })}`
    );

    res.status(200).json({
      success: true,
      data: jobs,
      pagination: { total, page: parseInt(page), limit: parseInt(limit) },
    });
  } catch (e) {
    console.error("[browseJobs]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const applyForJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { proposedPrice, proposalText, agentSignature, message } = req.body;
    const agentId = Number(req.user.id);

    const job = await prisma.deliveryJob.findUnique({
      where: { id: Number(jobId) },
      include: { applicants: true },
    });
    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found." });
    }

    if (job.status !== "posted") {
      return res.status(400).json({ success: false, message: "Job is no longer accepting bids." });
    }

    const hasApplied = job.applicants.some((a) => a.agentId === agentId);
    if (hasApplied) {
      return res.status(400).json({ success: false, message: "You have already applied to this job." });
    }

    const pitch = proposalText || message || "";
    await prisma.deliveryJobApplicant.create({
      data: {
        deliveryJobId: job.id,
        agentId,
        proposedPrice: Number(proposedPrice) || job.payout,
        proposalText: pitch,
        message: pitch,
        agentSignature: agentSignature || "",
        status: "applied",
      },
    });

    const bidCount = await prisma.deliveryJobApplicant.count({
      where: { deliveryJobId: job.id },
    });

    try {
      emitToAll("job:bid", {
        id: job.id,
        bidCount,
      });
    } catch (broadcastErr) {
      console.error("[applyForJob] job:bid broadcast failed:", broadcastErr.message);
    }

    res.status(200).json({
      success: true,
      message: "Application bid submitted successfully.",
      data: { jobId: job.id, bidCount },
    });
  } catch (e) {
    console.error("[applyForJob]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const getMyApplications = async (req, res) => {
  try {
    const agentId = Number(req.user.id);
    const jobs = await prisma.deliveryJob.findMany({
      where: {
        applicants: { some: { agentId } },
      },
      orderBy: { createdAt: "desc" },
      include: {
        applicants: true,
        locations: true,
      },
    });

    const result = jobs.map((job) => {
      const myApp = job.applicants.find((a) => a.agentId === agentId);
      return {
        jobId: job.id,
        itemTitle: job.itemTitle,
        itemType: job.itemType,
        pickupLocation: job.locations.find((l) => l.locationType === "pickup") || null,
        deliveryLocation: job.locations.find((l) => l.locationType === "delivery") || null,
        payout: job.payout,
        jobStatus: job.status,
        myApplication: myApp,
      };
    });

    res.status(200).json({ success: true, data: result });
  } catch (e) {
    console.error("[getMyApplications]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const getMyContracts = async (req, res) => {
  try {
    const jobs = await prisma.deliveryJob.findMany({
      where: { selectedAgentId: Number(req.user.id) },
      orderBy: { acceptedAt: "desc" },
      include: {
        postedBy: { select: { id: true, userName: true, email: true } },
        locations: true,
        applicants: true,
      },
    });

    res.status(200).json({ success: true, data: jobs });
  } catch (e) {
    console.error("[getMyContracts]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const updateJobStatus = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { status, note, location } = req.body;
    const agentId = Number(req.user.id);

    const job = await prisma.deliveryJob.findUnique({
      where: { id: Number(jobId) },
      include: { locations: true },
    });
    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found." });
    }

    if (job.selectedAgentId !== agentId) {
      return res.status(403).json({ success: false, message: "You are not assigned to this job." });
    }

    const allowedNext = ALLOWED_NEXT_STATUS[job.status] || [];
    if (!allowedNext.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition: '${job.status}' → '${status}'. ` +
          `Allowed next: ${allowedNext.length ? allowedNext.join(", ") : "(none — job is terminal)"}.`,
      });
    }

    const transitStatuses = ["picked_up", "in_transit", "out_for_delivery", "delivered"];
    if (transitStatuses.includes(status)) {
      if (!job.contractSignedByPoster || !job.contractSignedByAgent) {
        return res.status(400).json({
          success: false,
          message: "Contract must be signed by both parties before pickup.",
        });
      }
    }

    const pickupLocation = job.locations.find((l) => l.locationType === "pickup");

    // Create tracking log entry
    await prisma.deliveryJobTrackingLog.create({
      data: {
        deliveryJobId: job.id,
        status,
        note: note || `Status updated to ${status} by agent.`,
        location: location || pickupLocation?.address || "Global Transit",
        updatedBy: "agent",
      },
    });

    let touchedOrder = null;
    let touchedSubOrder = null;

    // Sync with SubOrders if order_delivery
    if (job.jobType === "order_delivery" && job.orderId && job.subOrderId) {
      const order = await prisma.order.findUnique({
        where: { id: job.orderId },
        include: { subOrders: true },
      });
      if (order) {
        const subOrder = await prisma.subOrder.findUnique({
          where: { id: job.subOrderId },
        });
        if (subOrder) {
          const mappedSubStatus = status === "delivered"
            ? "awaiting_buyer_confirmation"
            : SUB_ORDER_STATUS_FROM_JOB[status];

          if (mappedSubStatus) {
            await prisma.subOrder.update({
              where: { id: subOrder.id },
              data: { status: mappedSubStatus },
            });
          }

          // Create tracking entry for the sub-order
          const existingTracking = await prisma.subOrderTracking.findUnique({
            where: { subOrderId: subOrder.id },
          });

          if (existingTracking) {
            await prisma.trackingStatusEntry.create({
              data: {
                subOrderTrackingId: existingTracking.id,
                status: status === "delivered" ? "awaiting_buyer_confirmation" : status,
                location: location || pickupLocation?.address || "Global Transit",
                note:
                  note ||
                  (status === "delivered"
                    ? "Agent marked delivered. Awaiting buyer confirmation of receipt."
                    : `Shipment status updated to '${status}' by delivery agent.`),
              },
            });

            await prisma.subOrderTracking.update({
              where: { id: existingTracking.id },
              data: {
                currentLocation: location || existingTracking.currentLocation,
              },
            });
          }

          touchedOrder = order;
          touchedSubOrder = await prisma.subOrder.findUnique({ where: { id: subOrder.id } });
        }
      }
    }

    // Update job status
    const newStatus = status === "delivered" ? "awaiting_buyer_confirmation" : status;
    const jobUpdate = {
      status: newStatus,
    };
    if (status === "delivered") {
      jobUpdate.completedAt = new Date();
    }

    await prisma.deliveryJob.update({
      where: { id: job.id },
      data: jobUpdate,
    });

    const updatedJob = await prisma.deliveryJob.findUnique({
      where: { id: job.id },
      include: { locations: true },
    });

    try {
      emitToAll("job:status", {
        id: job.id,
        status: updatedJob.status,
        location: location || pickupLocation?.address || "",
        at: new Date().toISOString(),
        orderId: job.orderId || null,
        subOrderId: job.subOrderId || null,
      });
    } catch (broadcastErr) {
      console.error("[updateJobStatus] job:status broadcast failed:", broadcastErr.message);
    }

    // Buyer-confirmation gate side effects
    if (status === "delivered" && touchedOrder && touchedSubOrder) {
      try {
        await postOrderSystemCard({
          order: touchedOrder,
          subOrder: touchedSubOrder,
          kind: "delivery-confirmation-request",
          text:
            "Your agent has marked this order delivered. Open the order details and sign the receipt to release escrow.",
          cardData: {
            agentId: agentId,
            agentName: req.user?.userName || "Your delivery agent",
            requestedAt: new Date(),
          },
        });
      } catch (cardErr) {
        console.warn("[updateJobStatus] confirmation card failed:", cardErr.message);
      }

      try {
        const buyer = await prisma.user.findUnique({
          where: { id: touchedOrder.userId },
          select: { email: true, userName: true },
        });
        if (buyer?.email) {
          const viewUrl = `${getFrontendUrl()}/shop/account?order=${touchedOrder.id}`;
          await sendEmail(
            buyer.email,
            "Please confirm receipt of your order",
            emailTemplates.deliveryAwaitingConfirmation(
              buyer.userName,
              req.user?.userName || "your agent",
              String(touchedOrder.id),
              viewUrl
            ),
            buildDeliveryConfirmationText(
              buyer.userName,
              req.user?.userName || "your agent",
              String(touchedOrder.id),
              viewUrl
            )
          );
        }
      } catch (mailErr) {
        console.warn("[updateJobStatus] buyer email failed:", mailErr.message);
      }
    }

    res.status(200).json({ success: true, data: updatedJob });
  } catch (e) {
    console.error("[updateJobStatus]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const submitDeliveryProof = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { deliveryProof } = req.body;

    const job = await prisma.deliveryJob.findUnique({ where: { id: Number(jobId) } });
    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found." });
    }

    if (job.selectedAgentId !== Number(req.user.id)) {
      return res.status(403).json({ success: false, message: "Unauthorized action." });
    }

    await prisma.deliveryJob.update({
      where: { id: job.id },
      data: { deliveryProof },
    });

    const updated = await prisma.deliveryJob.findUnique({
      where: { id: job.id },
      include: { locations: true },
    });

    res.status(200).json({ success: true, message: "Delivery proof uploaded.", data: updated });
  } catch (e) {
    console.error("[submitDeliveryProof]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const getEarnings = async (req, res) => {
  try {
    const agentId = Number(req.user.id);

    const completedJobs = await prisma.deliveryJob.findMany({
      where: { selectedAgentId: agentId, status: "awaiting_buyer_confirmation" },
      orderBy: { completedAt: "desc" },
    });

    const config = await getPlatformConfig();
    const deliveryFeePercent = config.deliveryFeePercent || 10;

    let totalEarnings = 0;
    const history = completedJobs.map((job) => {
      const commission = (job.payout * deliveryFeePercent) / 100;
      const netEarnings = job.payout - commission;
      totalEarnings += netEarnings;

      return {
        jobId: job.id,
        itemTitle: job.itemTitle,
        itemType: job.itemType,
        completedAt: job.completedAt,
        grossPayout: job.payout,
        netPayout: netEarnings,
        payoutMethod: job.payoutMethod,
      };
    });

    res.status(200).json({
      success: true,
      data: {
        totalEarnings,
        totalDeliveries: completedJobs.length,
        history,
      },
    });
  } catch (e) {
    console.error("[getEarnings]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const getAgentPublicProfile = async (req, res) => {
  try {
    const { agentId } = req.params;

    const agent = await prisma.user.findUnique({
      where: { id: Number(agentId) },
      select: {
        id: true,
        userName: true,
        email: true,
        profilePhoto: true,
        role: true,
        deliveryProfile: {
          select: {
            vehicleType: true,
            licenseNumber: true,
            rating: true,
            completedJobs: true,
            confirmedDeliveries: true,
            successRate: true,
            serviceAreas: { select: { city: true } },
            verificationBadges: { select: { badgeType: true, status: true, approvedAt: true } },
          },
        },
      },
    });

    if (!agent) {
      return res.status(404).json({ success: false, message: "Agent not found." });
    }

    const dp = agent.deliveryProfile;
    const badges = (dp?.verificationBadges || []).map((b) => ({
      badgeType: b.badgeType,
      status: b.status,
      approvedAt: b.approvedAt,
    }));
    const approvedBadges = badges.filter((b) => b.status === "approved");

    res.status(200).json({
      success: true,
      data: {
        id: agent.id,
        userName: agent.userName,
        email: agent.email || "",
        profilePhoto: agent.profilePhoto || "",
        phone: dp?.phone || "",
        vehicleType: dp?.vehicleType || null,
        licenseNumber: dp?.licenseNumber || "",
        rating: dp?.rating || 0,
        completedJobs: dp?.completedJobs || 0,
        confirmedDeliveries: dp?.confirmedDeliveries || 0,
        successRate: dp?.successRate || 0,
        serviceAreas: (dp?.serviceAreas || []).map((a) => a.city),
        badges,
        isVerified: approvedBadges.length > 0,
        verifiedBadgeCount: approvedBadges.length,
      },
    });
  } catch (e) {
    console.error("[getAgentPublicProfile]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const getMyDeliveryProfile = async (req, res) => {
  try {
    const agent = await prisma.user.findUnique({
      where: { id: Number(req.user.id) },
      include: { deliveryProfile: true },
    });
    if (!agent) {
      return res.status(404).json({ success: false, message: "User not found." });
    }
    res.status(200).json({ success: true, data: agent });
  } catch (e) {
    console.error("[getMyDeliveryProfile]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const updateDeliveryProfile = async (req, res) => {
  try {
    const {
      vehicleType,
      vehiclePlate,
      licenseNumber,
      licenseDocumentUrl,
      insuranceDocumentUrl,
      isAvailable,
      serviceAreas,
      profilePhoto,
      profileBanner,
    } = req.body;

    const agent = await prisma.user.findUnique({
      where: { id: Number(req.user.id) },
      include: { deliveryProfile: true },
    });
    if (!agent || agent.role !== "delivery_agent") {
      return res.status(404).json({ success: false, message: "Delivery agent not found." });
    }

    if (!agent.deliveryProfile) {
      return res.status(404).json({ success: false, message: "Delivery profile not found." });
    }

    // Update user-level fields
    const userUpdate = {};
    if (profilePhoto !== undefined) userUpdate.profilePhoto = profilePhoto;
    if (profileBanner !== undefined) userUpdate.profileBanner = profileBanner;
    if (Object.keys(userUpdate).length) {
      await prisma.user.update({ where: { id: agent.id }, data: userUpdate });
    }

    // Update delivery profile fields
    const dpUpdate = {};
    if (vehicleType !== undefined) dpUpdate.vehicleType = vehicleType;
    if (vehiclePlate !== undefined) dpUpdate.vehiclePlate = vehiclePlate;
    if (licenseNumber !== undefined) dpUpdate.licenseNumber = licenseNumber;
    if (licenseDocumentUrl !== undefined) dpUpdate.licenseDocumentUrl = licenseDocumentUrl;
    if (insuranceDocumentUrl !== undefined) dpUpdate.insuranceDocumentUrl = insuranceDocumentUrl;
    if (isAvailable !== undefined) dpUpdate.isAvailable = isAvailable;

    if (Object.keys(dpUpdate).length) {
      await prisma.deliveryProfile.update({
        where: { id: agent.deliveryProfile.id },
        data: dpUpdate,
      });
    }

    // Replace service areas if provided
    if (serviceAreas !== undefined) {
      const areas = Array.isArray(serviceAreas)
        ? serviceAreas
        : String(serviceAreas).split(",").map((s) => s.trim()).filter(Boolean);

      await prisma.deliveryServiceArea.deleteMany({
        where: { deliveryProfileId: agent.deliveryProfile.id },
      });
      if (areas.length) {
        await prisma.deliveryServiceArea.createMany({
          data: areas.map((city) => ({ deliveryProfileId: agent.deliveryProfile.id, city })),
        });
      }
    }

    const updatedAgent = await prisma.user.findUnique({
      where: { id: agent.id },
      include: { deliveryProfile: { include: { serviceAreas: true, verificationBadges: true } } },
    });

    res.status(200).json({
      success: true,
      message: "Delivery profile updated.",
      data: {
        userName: updatedAgent.userName,
        email: updatedAgent.email,
        deliveryProfile: updatedAgent.deliveryProfile,
        profilePhoto: updatedAgent.profilePhoto,
        profileBanner: updatedAgent.profileBanner,
      },
    });
  } catch (e) {
    console.error("[updateDeliveryProfile]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const listAgents = async (req, res) => {
  try {
    const { serviceArea, vehicleType } = req.query;
    const query = { role: "delivery_agent", isBanned: false };

    const agents = await prisma.user.findMany({
      where: query,
      take: 100,
      select: {
        id: true,
        userName: true,
        deliveryProfile: {
          select: {
            vehicleType: true,
            rating: true,
            completedJobs: true,
            isAvailable: true,
            serviceAreas: { select: { city: true } },
            verificationBadges: { select: { status: true } },
          },
        },
      },
    });

    let data = agents.map((a) => {
      const dp = a.deliveryProfile;
      const approved = (dp?.verificationBadges || []).filter((b) => b.status === "approved");
      return {
        id: a.id,
        userName: a.userName,
        vehicleType: dp?.vehicleType || null,
        rating: dp?.rating || 0,
        completedJobs: dp?.completedJobs || 0,
        serviceAreas: (dp?.serviceAreas || []).map((s) => s.city),
        isAvailable: dp?.isAvailable !== false,
        isVerified: approved.length > 0,
        verifiedBadgeCount: approved.length,
      };
    });

    // Filter in-memory for vehicleType and serviceArea
    if (vehicleType) {
      data = data.filter((a) => a.vehicleType === vehicleType);
    }
    if (serviceArea) {
      const re = new RegExp(serviceArea, "i");
      data = data.filter((a) => a.serviceAreas.some((city) => re.test(city)));
    }

    res.status(200).json({ success: true, data });
  } catch (e) {
    console.error("[listAgents]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

module.exports = {
  browseJobs,
  applyForJob,
  getMyApplications,
  getMyContracts,
  updateJobStatus,
  submitDeliveryProof,
  getEarnings,
  getAgentPublicProfile,
  getMyDeliveryProfile,
  updateDeliveryProfile,
  listAgents,
};
