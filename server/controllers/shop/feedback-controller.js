const Order = require("../../models/Order");
const Feedback = require("../../models/Feedback");
const DeliveryJob = require("../../models/DeliveryJob");
const {
  resolveSellerUserId,
  recomputeAgentRating,
  recomputeSellerRating,
  getPendingPromptsFor,
} = require("../../helpers/feedback");
const { postOrderSystemCard } = require("../../helpers/escrow");

/**
 * POST /api/shop/feedback
 * Body: { orderId, subOrderId, toUserId, toRole, rating, comment }
 *
 * Submits (or updates, via the unique index upsert) one feedback row
 * for a sub-order relationship. The order/sub-order must be closed and
 * the (fromUser, toUser) pair must match one of the four valid
 * relationships for the sub-order. Side effects recompute aggregate
 * star ratings on the recipient's profile.
 */
const submitFeedback = async (req, res) => {
  try {
    const { orderId, subOrderId, toUserId, toRole, rating, comment } = req.body || {};
    const ratingNum = Number(rating);

    if (!orderId || !subOrderId || !toUserId || !toRole) {
      return res.status(400).json({ success: false, message: "Missing required fields." });
    }
    if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ success: false, message: "Rating must be 1–5." });
    }
    if (!["user", "seller", "delivery_agent"].includes(toRole)) {
      return res.status(400).json({ success: false, message: "Invalid recipient role." });
    }

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ success: false, message: "Order not found." });
    const subOrder = order.subOrders.id(subOrderId);
    if (!subOrder) return res.status(404).json({ success: false, message: "Sub-order not found." });

    if (subOrder.status !== "closed") {
      return res.status(400).json({
        success: false,
        message: "Feedback can only be submitted after the sub-order is closed.",
      });
    }

    // ── Validate the (fromUser, toUser) relationship ────────────────
    const sellerUserId = await resolveSellerUserId(subOrder);
    const agentUserId = subOrder.deliveryAgent ? subOrder.deliveryAgent.toString() : null;
    const buyerUserId = order.userId?.toString();
    const fromIsBuyer = buyerUserId === req.user.id;
    const fromIsSeller = sellerUserId === req.user.id;
    let fromRole;
    if (fromIsBuyer) fromRole = "user";
    else if (fromIsSeller) fromRole = "seller";
    else {
      return res.status(403).json({
        success: false,
        message: "Only the buyer or the seller can submit feedback on this sub-order.",
      });
    }

    // Allowed targets per source role.
    const allowedTargets = fromIsBuyer
      ? [
          sellerUserId && { id: sellerUserId, role: "seller" },
          agentUserId && { id: agentUserId, role: "delivery_agent" },
        ]
      : [
          buyerUserId && { id: buyerUserId, role: "user" },
          agentUserId && { id: agentUserId, role: "delivery_agent" },
        ];
    const targetMatch = allowedTargets
      .filter(Boolean)
      .find((t) => t.id === String(toUserId) && t.role === toRole);
    if (!targetMatch) {
      return res.status(400).json({
        success: false,
        message: "Invalid feedback recipient for this sub-order.",
      });
    }
    if (String(toUserId) === req.user.id) {
      return res.status(400).json({ success: false, message: "You cannot rate yourself." });
    }

    // ── Upsert ──────────────────────────────────────────────────────
    const job = await DeliveryJob.findOne({ orderRef: order._id, subOrderRef: subOrder._id }).select("_id");

    const row = await Feedback.findOneAndUpdate(
      { orderRef: order._id, fromUser: req.user.id, toUser: toUserId },
      {
        $set: {
          orderRef: order._id,
          subOrderRef: subOrder._id,
          jobRef: job?._id || null,
          fromUser: req.user.id,
          fromRole,
          toUser: toUserId,
          toRole,
          rating: ratingNum,
          comment: typeof comment === "string" ? comment.trim().slice(0, 1000) : "",
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // ── Recompute aggregates ────────────────────────────────────────
    try {
      if (toRole === "delivery_agent") {
        await recomputeAgentRating(toUserId);
      } else if (toRole === "seller") {
        await recomputeSellerRating(toUserId);
      }
    } catch (aggErr) {
      console.warn("[submitFeedback] aggregate recompute failed:", aggErr.message);
    }

    // ── Inline chat acknowledgement ─────────────────────────────────
    try {
      await postOrderSystemCard({
        order,
        subOrder,
        kind: "rating-submitted",
        text: `${req.user.userName || "Someone"} left a ${ratingNum}★ rating.`,
        cardData: {
          fromUserId: req.user.id,
          fromRole,
          toUserId,
          toRole,
          rating: ratingNum,
        },
        senderRole: fromRole,
      });
    } catch (cardErr) {
      console.warn("[submitFeedback] card failed:", cardErr.message);
    }

    res.status(200).json({ success: true, data: row });
  } catch (e) {
    if (e?.code === 11000) {
      return res.status(409).json({ success: false, message: "Feedback already exists." });
    }
    console.error("[submitFeedback]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/**
 * GET /api/shop/feedback/:orderId/:subOrderId
 *
 * Returns all feedback rows for the sub-order plus the rating actions
 * the requester still owes. The UI uses `prompts` to decide which star
 * widgets to render.
 */
const getOrderFeedback = async (req, res) => {
  try {
    const { orderId, subOrderId } = req.params;
    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ success: false, message: "Order not found." });
    const subOrder = order.subOrders.id(subOrderId);
    if (!subOrder) return res.status(404).json({ success: false, message: "Sub-order not found." });

    const rows = await Feedback.find({ orderRef: order._id, subOrderRef: subOrder._id })
      .sort({ createdAt: -1 })
      .lean();

    const prompts = await getPendingPromptsFor({ order, subOrder, requester: req.user });
    res.status(200).json({ success: true, data: { feedback: rows, prompts } });
  } catch (e) {
    console.error("[getOrderFeedback]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

module.exports = { submitFeedback, getOrderFeedback };
