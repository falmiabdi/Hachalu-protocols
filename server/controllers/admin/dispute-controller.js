const prisma = require("../../lib/prisma");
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
  const order = await prisma.order.findUnique({ where: { id: Number(orderId) } });
  if (!order) return { error: { status: 404, message: "Order not found." } };
  const subOrder = await prisma.subOrder.findUnique({ where: { id: Number(subOrderId) } });
  if (!subOrder || subOrder.orderId !== order.id) {
    return { error: { status: 404, message: "Sub-order not found." } };
  }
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

    await prisma.order.update({
      where: { id: order.id },
      data: {
        adminOverrideById: req.user.id,
        adminOverrideAction: "force-release",
        adminOverrideReason: reason.trim(),
        adminOverrideAt: new Date(),
      },
    });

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

    // Update sub-order status
    await prisma.subOrder.update({
      where: { id: subOrder.id },
      data: {
        status: "cancelled",
        disputeStatus: "resolved",
      },
    });

    // Create tracking status entry for the sub-order
    let tracking = await prisma.subOrderTracking.findUnique({
      where: { subOrderId: subOrder.id },
    });
    if (!tracking) {
      tracking = await prisma.subOrderTracking.create({
        data: { subOrderId: subOrder.id },
      });
    }
    await prisma.trackingStatusEntry.create({
      data: {
        subOrderTrackingId: tracking.id,
        status: "cancelled",
        note: `Refund issued by admin: ${reason.trim()}`,
      },
    });

    // Update order
    await prisma.order.update({
      where: { id: order.id },
      data: {
        escrowStatus: "refunded",
        disputeStatus: "resolved",
        adminOverrideById: req.user.id,
        adminOverrideAction: "refund",
        adminOverrideReason: reason.trim(),
        adminOverrideAt: now,
      },
    });

    // Agent score impact (failed delivery).
    if (subOrder.deliveryAgentId) {
      const job = await prisma.deliveryJob.findFirst({
        where: {
          orderId: order.id,
          subOrderId: subOrder.id,
        },
        include: { locations: true },
      });
      if (job) {
        const deliveryAddress =
          job.locations?.find((l) => l.locationType === "delivery")?.address || "";

        await prisma.deliveryJob.update({
          where: { id: job.id },
          data: {
            status: "failed",
            historyArchived: true,
            closedAt: now,
          },
        });

        await prisma.deliveryJobTrackingLog.create({
          data: {
            deliveryJobId: job.id,
            status: "failed",
            note: `Admin refunded buyer: ${reason.trim()}`,
            location: deliveryAddress,
            updatedBy: "system",
          },
        });

        await prisma.deliveryProfile.update({
          where: { userId: subOrder.deliveryAgentId },
          data: { disputedDeliveries: { increment: 1 } },
        });
        await recordAgentOutcome(subOrder.deliveryAgentId, job.id, "refunded");
      }
    }

    await logAudit(req.user, "order.refund", "order", String(order.id), {
      subOrderId: String(subOrder.id),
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
      const buyer = await prisma.user.findUnique({
        where: { id: order.userId },
        select: { email: true, userName: true },
      });
      if (buyer?.email) {
        await sendEmail(
          buyer.email,
          `Refund issued for order ${order.id}`,
          emailTemplates.refundIssued(buyer.userName, String(order.id), reason.trim()),
          buildRefundText(buyer.userName, String(order.id), reason.trim())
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

    const order = await prisma.order.findUnique({
      where: { id: Number(orderId) },
      include: { subOrders: true },
    });
    if (!order) return res.status(404).json({ success: false, message: "Order not found." });

    const now = new Date();
    await prisma.order.update({
      where: { id: order.id },
      data: {
        disputeStatus: action === "open" ? "open" : "resolved",
        disputeReason: reason.trim(),
        adminOverrideById: req.user.id,
        adminOverrideAction: action === "open" ? "open-dispute" : "resolve-dispute",
        adminOverrideReason: reason.trim(),
        adminOverrideAt: now,
      },
    });

    await logAudit(req.user, `dispute.${action}`, "order", String(order.id), { reason: reason.trim() });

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

    res.status(200).json({ success: true, data: { disputeStatus: action === "open" ? "open" : "resolved" } });
  } catch (e) {
    console.error("[openOrResolveDispute]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

module.exports = { forceReleaseEscrow, refundBuyer, openOrResolveDispute };
