const DeliveryJob = require("../../models/DeliveryJob");
const User = require("../../models/User");
const Order = require("../../models/Order");
const PlatformConfig = require("../../models/PlatformConfig");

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
    const { proposedPrice, message } = req.body;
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

    job.applicants.push({
      agentId,
      proposedPrice: Number(proposedPrice) || job.payout,
      message: message || "",
      status: "applied",
    });

    job.status = "posted"; // Keep status posted, so other agents can see it
    await job.save();

    res.status(200).json({ success: true, message: "Application bid submitted successfully." });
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

    job.status = status;
    job.trackingLogs.unshift({
      timestamp: new Date(),
      status,
      note: note || `Status updated to ${status} by agent.`,
      location: location || job.pickupLocation?.address || "Global Transit",
      updatedBy: "agent",
    });

    // ── Sync with Orders/SubOrders if jobType === 'order_delivery' ──────────── //
    if (job.jobType === "order_delivery" && job.orderRef && job.subOrderRef) {
      const order = await Order.findById(job.orderRef);
      if (order) {
        const subOrder = order.subOrders.id(job.subOrderRef);
        if (subOrder) {
          subOrder.status = status;
          if (location) subOrder.trackingInfo.currentLocation = location;
          subOrder.trackingInfo.statusHistory.push({
            status,
            location: location || job.pickupLocation?.address || "Global Transit",
            timestamp: new Date(),
            note: note || `Shipment status updated to '${status}' by delivery agent.`,
          });

          // If delivered, check if we need to release escrow on parent order
          if (status === "delivered") {
            const allDelivered = order.subOrders.every(
              (s) => s.status === "delivered" || s.status === "completed"
            );

            if (allDelivered) {
              const config = await PlatformConfig.getConfig();
              const holdDays = config.commissionSettings.escrowHoldDays || 3;

              order.orderStatus = "delivered";
              order.escrowStatus = "released";
              order.payoutDate = new Date(Date.now() + holdDays * 24 * 60 * 60 * 1000);
            }
          }
          await order.save();
        }
      }
    }

    // ── Release escrow balance to agent if status === 'delivered' ──────────── //
    if (status === "delivered") {
      job.completedAt = new Date();

      // Deduct commission fee
      const config = await PlatformConfig.getConfig();
      const deliveryFeePercent = config.commissionSettings.deliveryFeePercent || 10;
      const commission = (job.payout * deliveryFeePercent) / 100;
      const earnings = job.payout - commission;

      // Update agent's completed jobs and monthly earnings
      await User.findByIdAndUpdate(agentId, {
        $inc: {
          "deliveryInfo.completedJobs": 1,
          "deliveryInfo.monthlyEarnings": earnings,
        },
      });
    }

    await job.save();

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

module.exports = {
  browseJobs,
  applyForJob,
  getMyApplications,
  getMyContracts,
  updateJobStatus,
  submitDeliveryProof,
  getEarnings,
};
