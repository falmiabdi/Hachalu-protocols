const prisma = require("../../lib/prisma");
const { releaseEscrowForSubOrder, postOrderSystemCard } = require("../../helpers/escrow");
const { getPendingPromptsFor } = require("../../helpers/feedback");

/**
 * GET /api/shop/order/:orderId/sub/:subOrderId/confirmation
 *
 * Lightweight read used by the buyer UI to decide whether to render
 * the signature form. Returns the gate state + any pending rating
 * prompts so the same panel can swap between "sign" and "rate" without
 * a second round-trip.
 */
const getConfirmationState = async (req, res) => {
  try {
    const { orderId, subOrderId } = req.params;
    const order = await prisma.order.findUnique({ where: { id: Number(orderId) } });
    if (!order) return res.status(404).json({ success: false, message: "Order not found." });

    if (order.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: "Not your order." });
    }

    const subOrder = await prisma.subOrder.findFirst({
      where: { id: Number(subOrderId), orderId: Number(orderId) },
    });
    if (!subOrder) return res.status(404).json({ success: false, message: "Sub-order not found." });

    const pendingPrompts = await getPendingPromptsFor({ order, subOrder, requester: req.user });

    res.status(200).json({
      success: true,
      data: {
        subOrderStatus: subOrder.status,
        isAwaitingBuyerConfirmation:
          subOrder.status === "awaiting_buyer_confirmation" ||
          (subOrder.status === "delivered" && !subOrder.buyerConfirmedAt),
        buyerConfirmation: subOrder.buyerAgreed
          ? {
              confirmedAt: subOrder.buyerConfirmedAt,
              signature: subOrder.buyerSignature,
              agreed: subOrder.buyerAgreed,
              note: subOrder.buyerNote,
            }
          : null,
        escrowReleasedAt: subOrder.escrowReleasedAt || null,
        orderDisputeStatus: order.disputeStatus || "none",
        pendingPrompts,
      },
    });
  } catch (e) {
    console.error("[getConfirmationState]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/**
 * POST /api/shop/order/:orderId/sub/:subOrderId/confirm
 * Body: { signature, agreed, note }
 *
 * The canonical buyer-side gate. Validates the typed signature + the
 * "I confirm receipt" checkbox, stores them on the sub-order for
 * dispute evidence, and hands off to releaseEscrowForSubOrder which
 * does the agent credit, job closure, success-rate recomputation and
 * notification fan-out.
 */
const confirmReceipt = async (req, res) => {
  try {
    const { orderId, subOrderId } = req.params;
    const { signature, agreed, note } = req.body || {};

    if (!agreed) {
      return res.status(400).json({
        success: false,
        message: "You must check the confirmation box to authorize escrow release.",
      });
    }
    if (typeof signature !== "string" || signature.trim().length < 3) {
      return res.status(400).json({
        success: false,
        message: "Please type your full name to sign (minimum 3 characters).",
      });
    }

    const order = await prisma.order.findUnique({ where: { id: Number(orderId) } });
    if (!order) return res.status(404).json({ success: false, message: "Order not found." });

    if (order.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: "Not your order." });
    }

    if (order.disputeStatus === "open") {
      return res.status(409).json({
        success: false,
        message: "This order is under dispute. Wait for the admin resolution.",
      });
    }

    const subOrder = await prisma.subOrder.findFirst({
      where: { id: Number(subOrderId), orderId: Number(orderId) },
    });
    if (!subOrder) return res.status(404).json({ success: false, message: "Sub-order not found." });

    // Allow both the new gate state and the legacy "delivered" state so
    // existing orders that predate the buyer-confirmation flow can still
    // be closed by the buyer.
    const validForConfirm = ["awaiting_buyer_confirmation", "delivered"];
    if (!validForConfirm.includes(subOrder.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot confirm a sub-order in status '${subOrder.status}'.`,
      });
    }

    // Update the sub-order with buyer confirmation data
    await prisma.subOrder.update({
      where: { id: subOrder.id },
      data: {
        buyerConfirmedAt: new Date(),
        buyerSignature: signature.trim(),
        buyerAgreed: true,
        buyerNote: typeof note === "string" ? note.trim() : "",
      },
    });

    const updatedSubOrder = await prisma.subOrder.findUnique({
      where: { id: subOrder.id },
    });

    const result = await releaseEscrowForSubOrder(order, updatedSubOrder, {
      triggeredBy: "buyer",
      actor: req.user,
    });

    if (!result.released) {
      return res.status(409).json({
        success: false,
        message:
          result.reason === "dispute_frozen"
            ? "This order is under dispute. Wait for the admin resolution."
            : "Escrow could not be released right now.",
      });
    }

    // Drop a buyer-confirmation card too, separate from the escrow-released
    // card, so the chat history shows BOTH "buyer signed" and "escrow
    // released" with their own timestamps and the typed signature.
    try {
      await postOrderSystemCard({
        order,
        subOrder: updatedSubOrder,
        kind: "buyer-confirmation",
        text: `Buyer signed the receipt confirmation${note ? `: ${String(note).slice(0, 200)}` : ""}.`,
        cardData: {
          signature: signature.trim(),
          confirmedAt: updatedSubOrder.buyerConfirmedAt,
          note: typeof note === "string" ? note.trim() : "",
        },
        senderRole: "user",
      });

      // Follow-up rating prompt — optional for the buyer, the UI uses
      // it to render the rating widgets.
      const prompts = await getPendingPromptsFor({ order, subOrder: updatedSubOrder, requester: req.user });
      if (prompts.length) {
        await postOrderSystemCard({
          order,
          subOrder: updatedSubOrder,
          kind: "rating-prompt",
          text: "Optional: leave feedback for the seller and the delivery agent.",
          cardData: { targets: prompts },
        });
      }
    } catch (cardErr) {
      console.warn("[confirmReceipt] follow-up cards failed:", cardErr.message);
    }

    res.status(200).json({
      success: true,
      data: {
        subOrderStatus: updatedSubOrder.status,
        escrowStatus: order.escrowStatus,
        closedAt: order.closedAt,
        earnings: result.earnings || 0,
      },
    });
  } catch (e) {
    console.error("[confirmReceipt]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

module.exports = { confirmReceipt, getConfirmationState };
