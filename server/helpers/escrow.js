const Order = require("../models/Order");
const DeliveryJob = require("../models/DeliveryJob");
const User = require("../models/User");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const PlatformConfig = require("../models/PlatformConfig");
const { emitMessage, emitToConversation } = require("./socket");
const { logAudit } = require("./audit");
const { recomputeAgentSuccessRate } = require("./feedback");

/**
 * Post a system "card" message into the order's conversation. Used to
 * announce buyer confirmation, escrow release, admin action, etc., so
 * every party sees the same audit trail inline with their chat.
 *
 * Mirrors the postPaymentReceiptMessages pattern in
 * controllers/shop/order-controller.js — best-effort, never throws into
 * the caller's request flow.
 */
async function postOrderSystemCard({ order, subOrder, kind, text, cardData, senderRole = "system" }) {
  const key = `order:${order._id}:${subOrder._id}`;
  const conversation = await Conversation.findOne({ key });
  if (!conversation) return null;

  const message = await Message.create({
    conversation: conversation._id,
    sender: order.userId,         // attribute to the buyer-of-record; Message requires a sender ObjectId
    senderName: "System",
    senderRole,
    type: "system",
    text,
    cardData: { kind, ...(cardData || {}) },
    readBy: [],
  });

  conversation.lastMessage = text || `[${kind}]`;
  conversation.lastMessageAt = message.createdAt;
  await conversation.save();

  try {
    emitMessage(conversation, message.toObject());
  } catch (emitErr) {
    console.warn(`[postOrderSystemCard:${kind}] socket emit failed:`, emitErr.message);
  }
  return { conversation, message };
}

/**
 * Push a new outcome onto an agent's FIFO window and refresh their
 * cached successRate. Capped at 50 via $slice.
 */
async function recordAgentOutcome(agentId, jobId, outcome) {
  if (!agentId) return;
  await User.updateOne(
    { _id: agentId },
    {
      $push: {
        "deliveryInfo.recentJobOutcomes": {
          $each: [{ jobId, outcome, at: new Date() }],
          $slice: -50,
        },
      },
    }
  );
  await recomputeAgentSuccessRate(agentId);
}

/**
 * Release escrow for a single sub-order.
 *
 * Triggered either by the buyer's confirmation form (triggeredBy:
 * "buyer") or by an admin override (triggeredBy: "admin"). Idempotent:
 * if the sub-order already has escrowReleasedAt, the function returns
 * early without double-crediting the agent.
 *
 * Refuses to release while order.disputeStatus === "open".
 *
 * Returns { released: boolean, reason?: string }.
 */
async function releaseEscrowForSubOrder(order, subOrder, opts = {}) {
  const { triggeredBy = "buyer", actor, reason } = opts;

  if (subOrder.escrowReleasedAt) {
    return { released: false, reason: "already_released" };
  }
  if (order.disputeStatus === "open") {
    return { released: false, reason: "dispute_frozen" };
  }

  const now = new Date();
  const config = await PlatformConfig.getConfig();
  const holdDays = config.commissionSettings?.escrowHoldDays || 3;
  const deliveryFeePercent = config.commissionSettings?.deliveryFeePercent || 10;

  /* ── Credit the assigned delivery agent ───────────────────────── */
  let job = null;
  let earnings = 0;
  if (subOrder.deliveryAgent) {
    job = await DeliveryJob.findOne({
      orderRef: order._id,
      subOrderRef: subOrder._id,
    });
    if (job) {
      const commission = (job.payout * deliveryFeePercent) / 100;
      earnings = job.payout - commission;

      await User.findByIdAndUpdate(subOrder.deliveryAgent, {
        $inc: {
          "deliveryInfo.completedJobs": 1,
          "deliveryInfo.monthlyEarnings": earnings,
          "deliveryInfo.confirmedDeliveries": 1,
        },
      });

      await recordAgentOutcome(subOrder.deliveryAgent, job._id, "confirmed");

      job.status = "closed";
      job.buyerConfirmedAt = now;
      job.closedAt = now;
      job.historyArchived = true;
      job.trackingLogs.unshift({
        timestamp: now,
        status: "closed",
        note:
          triggeredBy === "admin"
            ? `Admin force-released escrow${reason ? `: ${reason}` : ""}.`
            : "Buyer confirmed receipt — escrow released.",
        location: job.deliveryLocation?.address || "Destination",
        updatedBy: triggeredBy === "admin" ? "system" : "poster",
      });
      await job.save();
    }
  }

  /* ── Sub-order bookkeeping ────────────────────────────────────── */
  subOrder.status = "closed";
  subOrder.escrowReleasedAt = now;
  if (!subOrder.trackingInfo) subOrder.trackingInfo = {};
  if (!Array.isArray(subOrder.trackingInfo.statusHistory)) {
    subOrder.trackingInfo.statusHistory = [];
  }
  subOrder.trackingInfo.statusHistory.push({
    status: "closed",
    timestamp: now,
    note:
      triggeredBy === "admin"
        ? `Admin force-released escrow${reason ? `: ${reason}` : ""}.`
        : "Buyer confirmed receipt; escrow released.",
  });

  /* ── Parent-order rollup: every sub closed → release order ────── */
  const allClosed = (order.subOrders || []).every(
    (s) =>
      s._id.equals(subOrder._id) ||
      s.status === "closed" ||
      s.status === "completed" ||
      s.status === "cancelled"
  );
  if (allClosed) {
    order.orderStatus = "completed";
    order.escrowStatus = "released";
    order.payoutDate = new Date(Date.now() + holdDays * 24 * 60 * 60 * 1000);
    order.closedAt = now;
  }

  await order.save();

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
    const key = `order:${order._id}:${subOrder._id}`;
    const conv = await Conversation.findOne({ key }).select("_id");
    if (conv) {
      emitToConversation(conv._id, "escrow:released", {
        orderId: order._id.toString(),
        subOrderId: subOrder._id.toString(),
        at: now.toISOString(),
        triggeredBy,
      });
    }
  } catch (emitErr) {
    console.warn("[releaseEscrowForSubOrder] emit failed:", emitErr.message);
  }

  await logAudit(actor, "escrow.release", "order", order._id, {
    triggeredBy,
    subOrderId: subOrder._id.toString(),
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
