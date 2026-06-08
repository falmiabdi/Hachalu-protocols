const DeliveryJob = require("../../models/DeliveryJob");
const User = require("../../models/User");
const Order = require("../../models/Order");
const PlatformConfig = require("../../models/PlatformConfig");
const { emitToAll } = require("../../helpers/socket");
const { SUB_ORDER_STATUS_FROM_JOB } = require("../delivery/post-controller");
const { postOrderSystemCard } = require("../../helpers/escrow");
const {
  sendEmail,
  emailTemplates,
  buildDeliveryConfirmationText,
} = require("../../helpers/email");
const { getFrontendUrl } = require("../../config/app-urls");

// Valid forward transitions for a DeliveryJob. `assignAgentToJob` handles
// the posted→accepted hop, so the agent-driven endpoint only ever needs
// the transit chain. Keeping it as a lookup table makes illegal jumps
// (e.g. accepted→delivered) loud and centralised.
const ALLOWED_NEXT_STATUS = {
  accepted: ["picked_up"],
  picked_up: ["in_transit"],
  in_transit: ["out_for_delivery"],
  out_for_delivery: ["delivered"],
};

// Browse jobs on the marketplace
const browseJobs = async (req, res) => {
  try {
    const { vehicleType, serviceArea, riskLevel, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const match = { status: "posted" };

    if (vehicleType) {
      match.requiredVehicleType = vehicleType;
    }
    if (serviceArea) {
      match["$or"] = [
        { "pickupLocation.city": new RegExp(serviceArea, "i") },
        { "deliveryLocation.city": new RegExp(serviceArea, "i") },
      ];
    }
    if (riskLevel) {
      match.riskLevel = riskLevel;
    }

    const jobs = await DeliveryJob.find(match)
      .sort({ postedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate("postedBy", "userName email sellerInfo");

    const total = await DeliveryJob.countDocuments(match);

    // Diagnostic so "agent doesn't see the job" is debuggable from
    // server logs. Logs the agent's id, the active filters, the total
    // count of matching jobs, and how many were returned this page —
    // matches the same shape we used for getDispatchableOrders.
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

// Apply to a delivery job (place a bid)
const applyForJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    // Client sends `proposalText` + `agentSignature`. Older callers used
    // `message`. Accept both so nothing silently drops.
    const { proposedPrice, proposalText, agentSignature, message } = req.body;
    const agentId = req.user.id;

    const job = await DeliveryJob.findById(jobId);
    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found." });
    }

    if (job.status !== "posted") {
      return res.status(400).json({ success: false, message: "Job is no longer accepting bids." });
    }

    // Check if agent already applied
    const hasApplied = job.applicants.some((a) => a.agentId.toString() === agentId);
    if (hasApplied) {
      return res.status(400).json({ success: false, message: "You have already applied to this job." });
    }

    const pitch = proposalText || message || "";
    job.applicants.push({
      agentId,
      proposedPrice: Number(proposedPrice) || job.payout,
      proposalText: pitch,
      message: pitch, // legacy mirror so older readers still see something
      agentSignature: agentSignature || "",
      status: "applied",
    });

    // Stays "posted" so other agents can keep bidding.
    await job.save();

    // Broadcast a small bid-count delta so other agents' cards refresh
    // their "N bids" pill live, and the poster's dashboard counter ticks
    // up without a manual reload.
    try {
      emitToAll("job:bid", {
        _id: job._id.toString(),
        bidCount: job.applicants.length,
      });
    } catch (broadcastErr) {
      console.error("[applyForJob] job:bid broadcast failed:", broadcastErr.message);
    }

    res.status(200).json({
      success: true,
      message: "Application bid submitted successfully.",
      data: { jobId: job._id, bidCount: job.applicants.length },
    });
  } catch (e) {
    console.error("[applyForJob]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

// Retrieve applications submitted by the agent
const getMyApplications = async (req, res) => {
  try {
    const jobs = await DeliveryJob.find({
      "applicants.agentId": req.user.id,
    }).sort({ createdAt: -1 });

    // Map each job to return only this agent's application info alongside job details
    const result = jobs.map((job) => {
      const myApp = job.applicants.find((a) => a.agentId.toString() === req.user.id);
      return {
        jobId: job._id,
        itemTitle: job.itemTitle,
        itemType: job.itemType,
        pickupLocation: job.pickupLocation,
        deliveryLocation: job.deliveryLocation,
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

// Retrieve active contracts for this agent
const getMyContracts = async (req, res) => {
  try {
    const jobs = await DeliveryJob.find({
      selectedAgentId: req.user.id,
    })
      .sort({ acceptedAt: -1 })
      .populate("postedBy", "userName email sellerInfo");

    res.status(200).json({ success: true, data: jobs });
  } catch (e) {
    console.error("[getMyContracts]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

// Update delivery job status
const updateJobStatus = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { status, note, location } = req.body;
    const agentId = req.user.id;

    const job = await DeliveryJob.findById(jobId);
    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found." });
    }

    if (job.selectedAgentId?.toString() !== agentId) {
      return res.status(403).json({ success: false, message: "You are not assigned to this job." });
    }

    // State-machine guard. The agent can only walk the chain
    // accepted → picked_up → in_transit → out_for_delivery → delivered
    // (one forward hop at a time, no skipping). Anything else is a
    // client bug — refuse instead of silently corrupting the timeline.
    const allowedNext = ALLOWED_NEXT_STATUS[job.status] || [];
    if (!allowedNext.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition: '${job.status}' → '${status}'. ` +
          `Allowed next: ${allowedNext.length ? allowedNext.join(", ") : "(none — job is terminal)"}.`,
      });
    }

    // Gate: cannot begin physical transit until the bilateral contract is
    // fully executed (both poster and agent have signed).
    const transitStatuses = ["picked_up", "in_transit", "out_for_delivery", "delivered"];
    if (transitStatuses.includes(status)) {
      const bothSigned = job.contractSignedByPoster && job.contractSignedByAgent;
      if (!bothSigned) {
        return res.status(400).json({
          success: false,
          message: "Contract must be signed by both parties before pickup.",
        });
      }
    }

    job.status = status;
    job.trackingLogs.unshift({
      timestamp: new Date(),
      status,
      note: note || `Status updated to ${status} by agent.`,
      location: location || job.pickupLocation?.address || "Global Transit",
      updatedBy: "agent",
    });

    // Track the sub-order we touched so post-save side effects (email,
    // chat card) can run AFTER persistence succeeds.
    let touchedOrder = null;
    let touchedSubOrder = null;

    // ── Sync with Orders/SubOrders if jobType === 'order_delivery' ──────────── //
    if (job.jobType === "order_delivery" && job.orderRef && job.subOrderRef) {
      const order = await Order.findById(job.orderRef);
      if (order) {
        const subOrder = order.subOrders.id(job.subOrderRef);
        if (subOrder) {
          // When the agent flips the job to "delivered", the sub-order
          // does NOT go straight to delivered/completed any more — the
          // buyer-confirmation gate sits between physical handover and
          // escrow release. For all other transitions we keep the old
          // mapping (picked_up / in_transit / out_for_delivery).
          if (status === "delivered") {
            subOrder.status = "awaiting_buyer_confirmation";
          } else {
            const mappedSubStatus = SUB_ORDER_STATUS_FROM_JOB[status];
            if (mappedSubStatus) subOrder.status = mappedSubStatus;
          }

          if (!subOrder.trackingInfo) subOrder.trackingInfo = {};
          if (location) subOrder.trackingInfo.currentLocation = location;
          if (!Array.isArray(subOrder.trackingInfo.statusHistory)) {
            subOrder.trackingInfo.statusHistory = [];
          }
          subOrder.trackingInfo.statusHistory.push({
            status: status === "delivered" ? "awaiting_buyer_confirmation" : status,
            location: location || job.pickupLocation?.address || "Global Transit",
            timestamp: new Date(),
            note:
              note ||
              (status === "delivered"
                ? "Agent marked delivered. Awaiting buyer confirmation of receipt."
                : `Shipment status updated to '${status}' by delivery agent.`),
          });

          // No more auto-release here. Escrow only flips once the buyer
          // signs the confirmation form (or an admin overrides) via
          // helpers/escrow.js#releaseEscrowForSubOrder.

          await order.save();
          touchedOrder = order;
          touchedSubOrder = subOrder;
        }
      }
    }

    // Job-side mirror: the physical job is done, but funds are not yet
    // disbursed. The job sits in "awaiting_buyer_confirmation" until the
    // buyer signs or admin steps in — at which point releaseEscrowForSubOrder
    // moves it to "closed".
    if (status === "delivered") {
      job.status = "awaiting_buyer_confirmation";
      job.completedAt = new Date();
    }

    await job.save();

    // Live broadcast — poster's "My Posted Jobs" board and the agent's
    // own contracts list both refresh in place without a manual reload.
    // Payload is intentionally minimal; consumers re-fetch the full job
    // if they need the new tracking-log entry.
    try {
      emitToAll("job:status", {
        _id: job._id.toString(),
        status: job.status,
        location: location || job.pickupLocation?.address || "",
        at: new Date().toISOString(),
        // Include the order linkage so the buyer's order-details view can
        // correlate the broadcast to its sub-order without us having to
        // store a job-id reverse pointer on the sub-order document.
        orderRef: job.orderRef ? job.orderRef.toString() : null,
        subOrderRef: job.subOrderRef ? job.subOrderRef.toString() : null,
      });
    } catch (broadcastErr) {
      console.error("[updateJobStatus] job:status broadcast failed:", broadcastErr.message);
    }

    // ── Buyer-confirmation gate side effects ────────────────────────
    // When the agent flips to delivered, drop a system card into the
    // order chat AND email the buyer so the request to sign is not just
    // hidden behind a screen they may not be looking at. Best-effort.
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
        const buyer = await User.findById(touchedOrder.userId).select("email userName");
        if (buyer?.email) {
          const viewUrl = `${getFrontendUrl()}/shop/account?order=${touchedOrder._id}`;
          await sendEmail(
            buyer.email,
            "Please confirm receipt of your order",
            emailTemplates.deliveryAwaitingConfirmation(
              buyer.userName,
              req.user?.userName || "your agent",
              touchedOrder._id.toString(),
              viewUrl
            ),
            buildDeliveryConfirmationText(
              buyer.userName,
              req.user?.userName || "your agent",
              touchedOrder._id.toString(),
              viewUrl
            )
          );
        }
      } catch (mailErr) {
        console.warn("[updateJobStatus] buyer email failed:", mailErr.message);
      }
    }

    res.status(200).json({ success: true, data: job });
  } catch (e) {
    console.error("[updateJobStatus]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

// Submit proof of delivery
const submitDeliveryProof = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { deliveryProof } = req.body; // base64 or cloudinary url

    const job = await DeliveryJob.findById(jobId);
    if (!job) {
      return res.status(404).json({ success: false, message: "Job not found." });
    }

    if (job.selectedAgentId?.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: "Unauthorized action." });
    }

    job.deliveryProof = deliveryProof;
    await job.save();

    res.status(200).json({ success: true, message: "Delivery proof uploaded.", data: job });
  } catch (e) {
    console.error("[submitDeliveryProof]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

// Retrieve earnings history
const getEarnings = async (req, res) => {
  try {
    const agentId = req.user.id;

    // Fetch completed jobs for this agent
    const completedJobs = await DeliveryJob.find({
      selectedAgentId: agentId,
      status: "delivered",
    }).sort({ completedAt: -1 });

    const config = await PlatformConfig.getConfig();
    const deliveryFeePercent = config.commissionSettings.deliveryFeePercent || 10;

    let totalEarnings = 0;
    const history = completedJobs.map((job) => {
      const commission = (job.payout * deliveryFeePercent) / 100;
      const netEarnings = job.payout - commission;
      totalEarnings += netEarnings;

      return {
        jobId: job._id,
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

// Public-facing agent profile: verification badges, rating, vehicle.
// Used by posters (seller/buyer) to vet applicants and by buyers to view
// the agent assigned to their order. Returns contact channels (phone +
// email + photo) so the buyer can reach the agent outside chat — these
// are exposed only after the agent has chosen to operate on the platform
// (role:"delivery_agent"), satisfying the implicit consent to be reached.
const getAgentPublicProfile = async (req, res) => {
  try {
    const { agentId } = req.params;

    const agent = await User.findById(agentId).select(
      "userName email profilePhoto role deliveryInfo.vehicleType deliveryInfo.licenseNumber deliveryInfo.phone deliveryInfo.contactNumber deliveryInfo.rating deliveryInfo.completedJobs deliveryInfo.confirmedDeliveries deliveryInfo.successRate deliveryInfo.serviceAreas deliveryInfo.verificationBadges"
    );

    if (!agent) {
      return res.status(404).json({ success: false, message: "Agent not found." });
    }

    const badges = (agent.deliveryInfo?.verificationBadges || []).map((b) => ({
      badgeType: b.badgeType,
      status: b.status,
      approvedAt: b.approvedAt,
    }));

    const approvedBadges = badges.filter((b) => b.status === "approved");

    res.status(200).json({
      success: true,
      data: {
        _id: agent._id,
        userName: agent.userName,
        email: agent.email || "",
        profilePhoto: agent.profilePhoto || "",
        phone: agent.deliveryInfo?.phone || agent.deliveryInfo?.contactNumber || "",
        vehicleType: agent.deliveryInfo?.vehicleType || null,
        licenseNumber: agent.deliveryInfo?.licenseNumber || "",
        rating: agent.deliveryInfo?.rating || 0,
        completedJobs: agent.deliveryInfo?.completedJobs || 0,
        confirmedDeliveries: agent.deliveryInfo?.confirmedDeliveries || 0,
        successRate: agent.deliveryInfo?.successRate || 0,
        serviceAreas: agent.deliveryInfo?.serviceAreas || [],
        badges,
        // Blue "verified by admin" badge shows when any badge is admin-approved
        isVerified: approvedBadges.length > 0,
        verifiedBadgeCount: approvedBadges.length,
      },
    });
  } catch (e) {
    console.error("[getAgentPublicProfile]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

// Agent fetches their own full delivery profile (incl. private docs/badges)
const getMyDeliveryProfile = async (req, res) => {
  try {
    const agent = await User.findById(req.user.id).select(
      "userName email deliveryInfo role profilePhoto profileBanner"
    );
    if (!agent) {
      return res.status(404).json({ success: false, message: "User not found." });
    }
    res.status(200).json({ success: true, data: agent });
  } catch (e) {
    console.error("[getMyDeliveryProfile]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

// Agent updates their delivery profile (vehicle, license, docs, availability, areas)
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

    const agent = await User.findById(req.user.id);
    if (!agent || agent.role !== "delivery_agent") {
      return res.status(404).json({ success: false, message: "Delivery agent not found." });
    }

    if (!agent.deliveryInfo) agent.deliveryInfo = {};

    // Profile media (top-level, shared across roles)
    if (profilePhoto !== undefined) agent.profilePhoto = profilePhoto;
    if (profileBanner !== undefined) agent.profileBanner = profileBanner;

    if (vehicleType !== undefined) agent.deliveryInfo.vehicleType = vehicleType;
    if (vehiclePlate !== undefined) agent.deliveryInfo.vehiclePlate = vehiclePlate;
    if (licenseNumber !== undefined) agent.deliveryInfo.licenseNumber = licenseNumber;
    if (licenseDocumentUrl !== undefined) agent.deliveryInfo.licenseDocumentUrl = licenseDocumentUrl;
    if (insuranceDocumentUrl !== undefined) agent.deliveryInfo.insuranceDocumentUrl = insuranceDocumentUrl;
    if (isAvailable !== undefined) agent.deliveryInfo.isAvailable = isAvailable;
    if (serviceAreas !== undefined) {
      agent.deliveryInfo.serviceAreas = Array.isArray(serviceAreas)
        ? serviceAreas
        : String(serviceAreas)
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
    }

    await agent.save();

    res.status(200).json({
      success: true,
      message: "Delivery profile updated.",
      data: {
        userName: agent.userName,
        email: agent.email,
        deliveryInfo: agent.deliveryInfo,
        profilePhoto: agent.profilePhoto,
        profileBanner: agent.profileBanner,
      },
    });
  } catch (e) {
    console.error("[updateDeliveryProfile]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

// List delivery agents a poster can invite directly. Optional filters:
// serviceArea (city), vehicleType. Returns public-safe fields only.
const listAgents = async (req, res) => {
  try {
    const { serviceArea, vehicleType } = req.query;
    const query = { role: "delivery_agent", isBanned: { $ne: true } };
    if (vehicleType) query["deliveryInfo.vehicleType"] = vehicleType;
    if (serviceArea) query["deliveryInfo.serviceAreas"] = new RegExp(serviceArea, "i");

    const agents = await User.find(query)
      .select("userName email deliveryInfo.vehicleType deliveryInfo.rating deliveryInfo.completedJobs deliveryInfo.serviceAreas deliveryInfo.isAvailable deliveryInfo.verificationBadges")
      .limit(100);

    const data = agents.map((a) => {
      const approved = (a.deliveryInfo?.verificationBadges || []).filter(
        (b) => b.status === "approved"
      );
      return {
        _id: a._id,
        userName: a.userName,
        vehicleType: a.deliveryInfo?.vehicleType || null,
        rating: a.deliveryInfo?.rating || 0,
        completedJobs: a.deliveryInfo?.completedJobs || 0,
        serviceAreas: a.deliveryInfo?.serviceAreas || [],
        isAvailable: a.deliveryInfo?.isAvailable !== false,
        isVerified: approved.length > 0,
        verifiedBadgeCount: approved.length,
      };
    });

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
