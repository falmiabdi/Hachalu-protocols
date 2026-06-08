const Order = require("../../models/Order");
const DeliveryJob = require("../../models/DeliveryJob");
const User = require("../../models/User");
const {
  releaseEscrowForSubOrder,
  postOrderSystemCard,
  recordAgentOutcome,
} = require("../../helpers/escrow");
const { logAudit } = require("../../helpers/audit");
const {
  sendEmail,
  emailTemplates,
  buildRefundText,
} = require("../../helpers/email");

const MIN_REASON_LEN = 10;

function badReason(reason) {
  return typeof reason !== "string" || reason.trim().length < MIN_REASON_LEN;
}

async function loadOrderSub(orderId, subOrderId) {
  const order = await Order.findById(orderId);
  if (!order) return { error: { status: 404, message: "Order not found." } };
  const subOrder = order.subOrders.id(subOrderId);
  if (!subOrder) return { error: { status: 404, message: "Sub-order not found." } };
  return { order, subOrder };
}

/**
 * POST /api/admin/orders/:orderId/sub/:subOrderId/force-release
 * Body: { reason }
 *
 * Admin bypasses the buyer-confirmation gate and releases escrow on the
 * buyer's behalf. The action counts as a "confirmed" outcome for the
 * agent's trust score — same posture as a normal buyer confirm — but
 * the override is permanently stamped on the order and logged.
 */
const forceReleaseEscrow = async (req, res) => {
  try {
    const { orderId, subOrderId } = req.params;
    const { reason } = req.body || {};
    if (badReason(reason)) {
      return res.status(400).json({
        success: false,
        message: `Reason is required (minimum ${MIN_REASON_LEN} characters).`,
      });
    }

    const { order, subOrder, error } = await loadOrderSub(orderId, subOrderId);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const result = await releaseEscrowForSubOrder(order, subOrder, {
      triggeredBy: "admin",
      actor: req.user,
      reason: reason.trim(),
    });

    if (!result.released) {
      return res.status(409).json({
        success: false,
        message: result.reason === "dispute_frozen"
          ? "Order is under dispute. Resolve the dispute before forcing release."
          : "Escrow already released.",
      });
    }

    order.adminOverride = {
      by: req.user.id,
      action: "force-release",
      reason: reason.trim(),
      at: new Date(),
    };
    await order.save();

    try {
      await postOrderSystemCard({
        order,
        subOrder,
        kind: "admin-action",
        text: `Admin ${req.user.userName || ""} force-released escrow: ${reason.trim()}`,
        cardData: {
          action: "force-release",
          adminName: req.user.userName || "",
          reason: reason.trim(),
          at: new Date(),
        },
      });
    } catch (cardErr) {
      console.warn("[forceReleaseEscrow] card failed:", cardErr.message);
    }

    res.status(200).json({ success: true, data: { earnings: result.earnings || 0 } });
  } catch (e) {
    console.error("[forceReleaseEscrow]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/**
 * POST /api/admin/orders/:orderId/sub/:subOrderId/refund
 * Body: { reason }
 *
 * Refunds the buyer for a sub-order. The parent Order's escrowStatus
 * flips to "refunded" once any single sub-order is refunded (we treat
 * the whole transaction as compromised — sellers can re-issue if they
 * wish via a fresh order). The agent's score is dragged with a
 * "refunded" outcome.
 */
const refundBuyer = async (req, res) => {
  try {
    const { orderId, subOrderId } = req.params;
    const { reason } = req.body || {};
    if (badReason(reason)) {
      return res.status(400).json({
        success: false,
        message: `Reason is required (minimum ${MIN_REASON_LEN} characters).`,
      });
    }

    const { order, subOrder, error } = await loadOrderSub(orderId, subOrderId);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    if (subOrder.escrowReleasedAt) {
      return res.status(409).json({
        success: false,
        message: "Escrow already released for this sub-order; cannot refund.",
      });
    }

    const now = new Date();
    subOrder.status = "cancelled";
    subOrder.disputeStatus = "resolved";
    if (!subOrder.trackingInfo) subOrder.trackingInfo = {};
    if (!Array.isArray(subOrder.trackingInfo.statusHistory)) {
      subOrder.trackingInfo.statusHistory = [];
    }
    subOrder.trackingInfo.statusHistory.push({
      status: "cancelled",
      timestamp: now,
      note: `Refund issued by admin: ${reason.trim()}`,
    });

    order.escrowStatus = "refunded";
    order.disputeStatus = "resolved";
    order.adminOverride = {
      by: req.user.id,
      action: "refund",
      reason: reason.trim(),
      at: now,
    };

    // Agent score impact (failed delivery).
    if (subOrder.deliveryAgent) {
      const job = await DeliveryJob.findOne({
        orderRef: order._id,
        subOrderRef: subOrder._id,
      });
      if (job) {
        job.status = "failed";
        job.historyArchived = true;
        job.closedAt = now;
        job.trackingLogs.unshift({
          timestamp: now,
          status: "failed",
          note: `Admin refunded buyer: ${reason.trim()}`,
          location: job.deliveryLocation?.address || "",
          updatedBy: "system",
        });
        await job.save();

        await User.findByIdAndUpdate(subOrder.deliveryAgent, {
          $inc: { "deliveryInfo.disputedDeliveries": 1 },
        });
        await recordAgentOutcome(subOrder.deliveryAgent, job._id, "refunded");
      }
    }

    await order.save();
    await logAudit(req.user, "order.refund", "order", order._id, {
      subOrderId: subOrder._id.toString(),
      reason: reason.trim(),
    });

    try {
      await postOrderSystemCard({
        order,
        subOrder,
        kind: "admin-action",
        text: `Admin ${req.user.userName || ""} refunded the buyer: ${reason.trim()}`,
        cardData: {
          action: "refund",
          adminName: req.user.userName || "",
          reason: reason.trim(),
          at: now,
        },
      });
    } catch (cardErr) {
      console.warn("[refundBuyer] card failed:", cardErr.message);
    }

    try {
      const buyer = await User.findById(order.userId).select("email userName");
      if (buyer?.email) {
        await sendEmail(
          buyer.email,
          `Refund issued for order ${order._id}`,
          emailTemplates.refundIssued(buyer.userName, order._id.toString(), reason.trim()),
          buildRefundText(buyer.userName, order._id.toString(), reason.trim())
        );
      }
    } catch (mailErr) {
      console.warn("[refundBuyer] email failed:", mailErr.message);
    }

    res.status(200).json({ success: true });
  } catch (e) {
    console.error("[refundBuyer]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/**
 * POST /api/admin/orders/:orderId/dispute
 * Body: { action: "open" | "resolve", reason }
 *
 * Open a dispute → freezes auto-release (the gate in
 * releaseEscrowForSubOrder rejects "dispute_frozen") and renders a
 * sticky banner in the chat. Resolve → unfreezes; the admin would
 * normally follow with either a refund or a force-release.
 */
const openOrResolveDispute = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { action, reason } = req.body || {};
    if (!["open", "resolve"].includes(action)) {
      return res.status(400).json({ success: false, message: "Invalid action." });
    }
    if (badReason(reason)) {
      return res.status(400).json({
        success: false,
        message: `Reason is required (minimum ${MIN_REASON_LEN} characters).`,
      });
    }

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ success: false, message: "Order not found." });

    const now = new Date();
    order.disputeStatus = action === "open" ? "open" : "resolved";
    order.disputeReason = reason.trim();
    order.adminOverride = {
      by: req.user.id,
      action: action === "open" ? "open-dispute" : "resolve-dispute",
      reason: reason.trim(),
      at: now,
    };
    await order.save();

    await logAudit(req.user, `dispute.${action}`, "order", order._id, { reason: reason.trim() });

    // Drop a banner card in every sub-order's conversation so all three
    // parties see the freeze/unfreeze inline.
    for (const sub of order.subOrders || []) {
      try {
        await postOrderSystemCard({
          order,
          subOrder: sub,
          kind: "dispute-banner",
          text:
            action === "open"
              ? `Dispute opened by admin ${req.user.userName || ""}: ${reason.trim()}`
              : `Dispute resolved by admin ${req.user.userName || ""}: ${reason.trim()}`,
          cardData: {
            action,
            adminName: req.user.userName || "",
            reason: reason.trim(),
            at: now,
          },
        });
      } catch (cardErr) {
        console.warn("[openOrResolveDispute] card failed:", cardErr.message);
      }
    }

    res.status(200).json({ success: true, data: { disputeStatus: order.disputeStatus } });
  } catch (e) {
    console.error("[openOrResolveDispute]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

module.exports = { forceReleaseEscrow, refundBuyer, openOrResolveDispute };
