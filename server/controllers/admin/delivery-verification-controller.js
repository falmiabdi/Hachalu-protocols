const User = require("../../models/User");

// Agent requests badge (uploads document and sets to pending)
const requestBadge = async (req, res) => {
  try {
    const { badgeType, documentUrl } = req.body;
    const agentId = req.user.id;

    if (!badgeType || !documentUrl) {
      return res.status(400).json({ success: false, message: "Missing required fields." });
    }

    const agent = await User.findById(agentId);
    if (!agent || agent.role !== "delivery_agent") {
      return res.status(404).json({ success: false, message: "Delivery agent not found." });
    }

    if (!agent.deliveryInfo) {
      agent.deliveryInfo = { verificationBadges: [] };
    }
    if (!agent.deliveryInfo.verificationBadges) {
      agent.deliveryInfo.verificationBadges = [];
    }

    // Check if badge already exists
    const existingIndex = agent.deliveryInfo.verificationBadges.findIndex(
      (b) => b.badgeType === badgeType
    );

    if (existingIndex > -1) {
      agent.deliveryInfo.verificationBadges[existingIndex].status = "pending";
      agent.deliveryInfo.verificationBadges[existingIndex].documentUrl = documentUrl;
      agent.deliveryInfo.verificationBadges[existingIndex].approvedAt = null;
      agent.deliveryInfo.verificationBadges[existingIndex].approvedBy = null;
    } else {
      agent.deliveryInfo.verificationBadges.push({
        badgeType,
        status: "pending",
        documentUrl,
      });
    }

    await agent.save();

    res.status(200).json({
      success: true,
      message: `${badgeType} badge request submitted.`,
      data: agent.deliveryInfo.verificationBadges,
    });
  } catch (e) {
    console.error("[requestBadge]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

// Admin gets all agents with pending badge verifications
const getPendingBadges = async (req, res) => {
  try {
    const pendingAgents = await User.find({
      role: "delivery_agent",
      "deliveryInfo.verificationBadges.status": "pending",
    }).select("userName email deliveryInfo");

    res.status(200).json({ success: true, data: pendingAgents });
  } catch (e) {
    console.error("[getPendingBadges]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

// Admin reviews badge (approves or rejects)
const reviewBadge = async (req, res) => {
  try {
    const { agentId } = req.params;
    const { badgeType, status } = req.body; // status: 'approved' | 'rejected'

    if (!badgeType || !status || !["approved", "rejected"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid badge status or type." });
    }

    const agent = await User.findById(agentId);
    if (!agent || agent.role !== "delivery_agent") {
      return res.status(404).json({ success: false, message: "Agent not found." });
    }

    const badge = agent.deliveryInfo?.verificationBadges.find((b) => b.badgeType === badgeType);
    if (!badge) {
      return res.status(404).json({ success: false, message: "Badge request not found." });
    }

    badge.status = status;
    badge.approvedBy = req.user.id;
    badge.approvedAt = new Date();

    // Check if the verified badge is 'stargebeya' and update the agent profile status if needed
    await agent.save();

    res.status(200).json({
      success: true,
      message: `Badge ${badgeType} set to ${status}.`,
      data: agent.deliveryInfo.verificationBadges,
    });
  } catch (e) {
    console.error("[reviewBadge]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

module.exports = {
  requestBadge,
  getPendingBadges,
  reviewBadge,
};
