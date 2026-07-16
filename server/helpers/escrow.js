const prisma = require("../lib/prisma");
const { emitMessage, emitToConversation } = require("./socket");
const { logAudit } = require("./audit");
const { recomputeAgentSuccessRate } = require("./feedback");

async function postOrderSystemCard({ order, subOrder, kind, text, cardData, senderRole = "system" }) {
  const key = `order:${order.id}:${subOrder.id}`;
  const conversation = await prisma.conversation.findUnique({ where: { key } });
  if (!conversation) return null;

  const message = await prisma.message.create({
    data: {
      conversationId: conversation.id,
      senderId: order.userId,
      senderName: "System",
      senderRole,
      type: "system",
      text,
      cardData: { kind, ...(cardData || {}) },
    },
  });

  await prisma.conversation.update({
    where: { id: conversation.id },
    data: {
      lastMessage: text || `[${kind}]`,
      lastMessageAt: message.createdAt,
    },
  });

  try {
    emitMessage(conversation, message);
  } catch (emitErr) {
    console.warn(`[postOrderSystemCard:${kind}] socket emit failed:`, emitErr.message);
  }
  return { conversation, message };
}

async function recordAgentOutcome(agentId, jobId, outcome) {
  if (!agentId) return;
  const agentIdNum = typeof agentId === "object" ? agentId.id || agentId : Number(agentId);
  const jobIdNum = typeof jobId === "object" ? jobId.id || jobId : Number(jobId);

  // Find the agent's delivery profile
  const agent = await prisma.user.findUnique({
    where: { id: agentIdNum },
    select: { deliveryProfile: { select: { id: true } } },
  });
  if (!agent?.deliveryProfile) return;

  await prisma.deliveryJobOutcome.create({
    data: {
      deliveryProfileId: agent.deliveryProfile.id,
      jobId: jobIdNum,
      outcome,
    },
  });
  await recomputeAgentSuccessRate(agentIdNum);
}

async function releaseEscrowForSubOrder(order, subOrder, opts = {}) {
  const { triggeredBy = "buyer", actor, reason } = opts;

  if (subOrder.escrowReleasedAt) {
    return { released: false, reason: "already_released" };
  }
  if (order.disputeStatus === "open") {
    return { released: false, reason: "dispute_frozen" };
  }

  const now = new Date();

  // Fetch PlatformConfig
  let config = await prisma.platformConfig.findUnique({ where: { id: 1 } });
  if (!config) {
    config = await prisma.platformConfig.create({ data: { id: 1 } });
  }
  const holdDays = config.escrowHoldDays || 3;
  const deliveryFeePercent = config.deliveryFeePercent || 10;

  /* ── Credit the assigned delivery agent ───────────────────────── */
  let job = null;
  let earnings = 0;
  if (subOrder.deliveryAgentId) {
    job = await prisma.deliveryJob.findFirst({
      where: {
        orderId: order.id,
        subOrderId: subOrder.id,
      },
      include: { locations: true },
    });
    if (job) {
      const commission = (job.payout * deliveryFeePercent) / 100;
      earnings = job.payout - commission;

      // Increment delivery stats on the agent's DeliveryProfile
      const agent = await prisma.user.findUnique({
        where: { id: subOrder.deliveryAgentId },
        select: { deliveryProfile: { select: { id: true } } },
      });
      if (agent?.deliveryProfile) {
        await prisma.deliveryProfile.update({
          where: { id: agent.deliveryProfile.id },
          data: {
            completedJobs: { increment: 1 },
            monthlyEarnings: { increment: earnings },
            confirmedDeliveries: { increment: 1 },
          },
        });
      }

      await recordAgentOutcome(subOrder.deliveryAgentId, job.id, "confirmed");

      // Update job status
      const deliveryLoc = job.locations.find((l) => l.locationType === "delivery");
      await prisma.deliveryJob.update({
        where: { id: job.id },
        data: {
          status: "closed",
          buyerConfirmedAt: now,
          closedAt: now,
          historyArchived: true,
          trackingLogs: {
            create: {
              status: "closed",
              note:
                triggeredBy === "admin"
                  ? `Admin force-released escrow${reason ? `: ${reason}` : ""}.`
                  : "Buyer confirmed receipt — escrow released.",
              location: deliveryLoc?.address || "Destination",
              updatedBy: triggeredBy === "admin" ? "system" : "poster",
            },
          },
        },
      });
    }
  }

  /* ── Sub-order bookkeeping ────────────────────────────────────── */
  await prisma.subOrder.update({
    where: { id: subOrder.id },
    data: { status: "closed", escrowReleasedAt: now },
  });

  // Create tracking status entry
  const tracking = await prisma.subOrderTracking.findUnique({
    where: { subOrderId: subOrder.id },
  });
  if (tracking) {
    await prisma.trackingStatusEntry.create({
      data: {
        subOrderTrackingId: tracking.id,
        status: "closed",
        note:
          triggeredBy === "admin"
            ? `Admin force-released escrow${reason ? `: ${reason}` : ""}.`
            : "Buyer confirmed receipt; escrow released.",
      },
    });
  }

  /* ── Parent-order rollup: every sub closed → release order ────── */
  const allSubOrders = await prisma.subOrder.findMany({
    where: { orderId: order.id },
    select: { id: true, status: true },
  });
  const allClosed = allSubOrders.every(
    (s) =>
      s.id === subOrder.id ||
      s.status === "closed" ||
      s.status === "completed" ||
      s.status === "cancelled"
  );

  const orderUpdate = {};
  if (allClosed) {
    orderUpdate.orderStatus = "completed";
    orderUpdate.escrowStatus = "released";
    orderUpdate.payoutDate = new Date(Date.now() + holdDays * 24 * 60 * 60 * 1000);
    orderUpdate.closedAt = now;
  }

  await prisma.order.update({
    where: { id: order.id },
    data: orderUpdate,
  });

  /* ── Side effects (best-effort) ───────────────────────────────── */
  try {
    await postOrderSystemCard({
      order,
      subOrder,
      kind: "escrow-released",
      text:
        triggeredBy === "admin"
          ? `Escrow released by admin ${actor?.userName || ""}.`.trim()
          : "Buyer confirmed receipt — escrow released to seller and agent.",
      cardData: {
        triggeredBy,
        releasedAt: now,
        actorName: actor?.userName || "",
        reason: reason || "",
        earnings,
      },
    });
  } catch (cardErr) {
    console.warn("[releaseEscrowForSubOrder] system card failed:", cardErr.message);
  }

  try {
    const key = `order:${order.id}:${subOrder.id}`;
    const conv = await prisma.conversation.findUnique({
      where: { key },
      select: { id: true },
    });
    if (conv) {
      emitToConversation(conv.id, "escrow:released", {
        orderId: order.id,
        subOrderId: subOrder.id,
        at: now.toISOString(),
        triggeredBy,
      });
    }
  } catch (emitErr) {
    console.warn("[releaseEscrowForSubOrder] emit failed:", emitErr.message);
  }

  await logAudit(actor, "escrow.release", "order", order.id, {
    triggeredBy,
    subOrderId: subOrder.id,
    reason: reason || "",
    earnings,
  });

  return { released: true, earnings, job };
}

module.exports = {
  releaseEscrowForSubOrder,
  recordAgentOutcome,
  postOrderSystemCard,
};
