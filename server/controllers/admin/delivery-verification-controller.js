const prisma = require("../../lib/prisma");

// Agent requests badge (uploads document and sets to pending)
const requestBadge = async (req, res) => {
  try {
    const { badgeType, documentUrl } = req.body;
    const agentId = req.user.id;

    if (!badgeType || !documentUrl) {
      return res.status(400).json({ success: false, message: "Missing required fields." });
    }

    const agent = await prisma.user.findUnique({ where: { id: agentId } });
    if (!agent || agent.role !== "delivery_agent") {
      return res.status(404).json({ success: false, message: "Delivery agent not found." });
    }

    // Ensure delivery profile exists
    let profile = await prisma.deliveryProfile.findUnique({ where: { userId: agentId } });
    if (!profile) {
      profile = await prisma.deliveryProfile.create({ data: { userId: agentId } });
    }

    // Check if badge already exists
    const existingBadge = await prisma.deliveryVerificationBadge.findFirst({
      where: {
        deliveryProfileId: profile.id,
        badgeType,
      },
    });

    let badge;
    if (existingBadge) {
      badge = await prisma.deliveryVerificationBadge.update({
        where: { id: existingBadge.id },
        data: {
          status: "pending",
          documentUrl,
          approvedAt: null,
          approvedById: null,
        },
      });
    } else {
      badge = await prisma.deliveryVerificationBadge.create({
        data: {
          deliveryProfileId: profile.id,
          badgeType,
          status: "pending",
          documentUrl,
        },
      });
    }

    const allBadges = await prisma.deliveryVerificationBadge.findMany({
      where: { deliveryProfileId: profile.id },
    });

    res.status(200).json({
      success: true,
      message: `${badgeType} badge request submitted.`,
      data: allBadges,
    });
  } catch (e) {
    console.error("[requestBadge]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

// Admin gets all agents with pending badge verifications
const getPendingBadges = async (req, res) => {
  try {
    const pendingBadges = await prisma.deliveryVerificationBadge.findMany({
      where: { status: "pending" },
      include: {
        deliveryProfile: {
          include: {
            user: {
              select: { id: true, userName: true, email: true },
            },
          },
        },
      },
    });

    // Flatten to match old shape: array of agents with their deliveryInfo
    const pendingAgents = pendingBadges
      .filter((b) => b.deliveryProfile?.user)
      .map((b) => ({
        id: b.deliveryProfile.user.id,
        userName: b.deliveryProfile.user.userName,
        email: b.deliveryProfile.user.email,
        deliveryInfo: {
          verificationBadges: pendingBadges
            .filter((p) => p.deliveryProfileId === b.deliveryProfileId)
            .map((p) => ({
              badgeType: p.badgeType,
              status: p.status,
              documentUrl: p.documentUrl,
              approvedBy: p.approvedById,
              approvedAt: p.approvedAt,
            })),
        },
      }));

    // Deduplicate agents (one agent may have multiple pending badges)
    const seen = new Set();
    const uniqueAgents = pendingAgents.filter((a) => {
      if (seen.has(a.id)) return false;
      seen.add(a.id);
      return true;
    });

    res.status(200).json({ success: true, data: uniqueAgents });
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

    const profile = await prisma.deliveryProfile.findUnique({
      where: { userId: Number(agentId) },
    });
    if (!profile) {
      return res.status(404).json({ success: false, message: "Agent not found." });
    }

    const agent = await prisma.user.findUnique({ where: { id: Number(agentId) } });
    if (!agent || agent.role !== "delivery_agent") {
      return res.status(404).json({ success: false, message: "Agent not found." });
    }

    const badge = await prisma.deliveryVerificationBadge.findFirst({
      where: {
        deliveryProfileId: profile.id,
        badgeType,
      },
    });
    if (!badge) {
      return res.status(404).json({ success: false, message: "Badge request not found." });
    }

    await prisma.deliveryVerificationBadge.update({
      where: { id: badge.id },
      data: {
        status,
        approvedById: req.user.id,
        approvedAt: new Date(),
      },
    });

    const allBadges = await prisma.deliveryVerificationBadge.findMany({
      where: { deliveryProfileId: profile.id },
    });

    res.status(200).json({
      success: true,
      message: `Badge ${badgeType} set to ${status}.`,
      data: allBadges,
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
