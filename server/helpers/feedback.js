const User = require("../models/User");
const Feedback = require("../models/Feedback");
const Shop = require("../models/Shop");

/**
 * Recompute and persist an agent's cached successRate from their
 * 50-outcome FIFO window. "confirmed" counts as a successful job;
 * "disputed" and "refunded" pull the rate down. Idempotent.
 */
async function recomputeAgentSuccessRate(agentId) {
  if (!agentId) return 0;
  const agent = await User.findById(agentId).select("deliveryInfo.recentJobOutcomes");
  if (!agent) return 0;

  const outcomes = agent.deliveryInfo?.recentJobOutcomes || [];
  if (!outcomes.length) {
    await User.updateOne({ _id: agentId }, { $set: { "deliveryInfo.successRate": 0 } });
    return 0;
  }

  const confirmed = outcomes.filter((o) => o.outcome === "confirmed").length;
  const rate = Math.round((confirmed / outcomes.length) * 100);
  await User.updateOne({ _id: agentId }, { $set: { "deliveryInfo.successRate": rate } });
  return rate;
}

/**
 * Recompute an agent's aggregate star rating from all Feedback rows
 * where toUser === agentId AND toRole === "delivery_agent". Persisted
 * on User.deliveryInfo.rating.
 */
async function recomputeAgentRating(agentId) {
  if (!agentId) return 0;
  const rows = await Feedback.find({ toUser: agentId, toRole: "delivery_agent" }).select("rating");
  if (!rows.length) {
    await User.updateOne({ _id: agentId }, { $set: { "deliveryInfo.rating": 0 } });
    return 0;
  }
  const avg = rows.reduce((sum, r) => sum + r.rating, 0) / rows.length;
  const rounded = Math.round(avg * 10) / 10;
  await User.updateOne({ _id: agentId }, { $set: { "deliveryInfo.rating": rounded } });
  return rounded;
}

/**
 * Recompute a seller's aggregate rating on sellerInfo.rating from all
 * Feedback rows where toUser === sellerId AND toRole === "seller". Also
 * keeps totalRatings in sync.
 */
async function recomputeSellerRating(sellerId) {
  if (!sellerId) return 0;
  const rows = await Feedback.find({ toUser: sellerId, toRole: "seller" }).select("rating");
  const total = rows.length;
  const avg = total ? rows.reduce((sum, r) => sum + r.rating, 0) / total : 0;
  const rounded = Math.round(avg * 10) / 10;
  await User.updateOne(
    { _id: sellerId },
    { $set: { "sellerInfo.rating": rounded, "sellerInfo.totalRatings": total } }
  );
  return rounded;
}

/**
 * Resolve the seller User._id for a sub-order. Order items carry a
 * Shop._id in sub.shopId (see chat-controller's resolveContext) — this
 * mirrors that lookup so feedback can target the actual user record.
 */
async function resolveSellerUserId(subOrder) {
  const shopRef = subOrder?.shopId || subOrder?.items?.[0]?.sellerId || null;
  if (!shopRef) return null;
  // shopRef may already BE a User._id on legacy orders.
  const shop = await Shop.findById(shopRef).select("sellerId");
  if (shop?.sellerId) return shop.sellerId.toString();
  // Fallback: treat as direct user id.
  return shopRef.toString();
}

/**
 * Given an order + sub-order + requester, return the list of "rating
 * prompts" the requester still owes. Used by the UI to decide which
 * star widgets to render after closure.
 */
async function getPendingPromptsFor({ order, subOrder, requester }) {
  if (!subOrder || subOrder.status !== "closed") return [];
  const isBuyer = order.userId?.toString() === requester.id;
  const sellerUserId = await resolveSellerUserId(subOrder);
  const isSeller = sellerUserId === requester.id;
  if (!isBuyer && !isSeller) return [];

  const targets = [];
  if (isBuyer) {
    if (sellerUserId) targets.push({ toUserId: sellerUserId, toRole: "seller" });
    if (subOrder.deliveryAgent) {
      targets.push({ toUserId: subOrder.deliveryAgent.toString(), toRole: "delivery_agent" });
    }
  }
  if (isSeller) {
    if (order.userId) targets.push({ toUserId: order.userId.toString(), toRole: "user" });
    if (subOrder.deliveryAgent) {
      targets.push({ toUserId: subOrder.deliveryAgent.toString(), toRole: "delivery_agent" });
    }
  }

  // Filter out ones the requester has already submitted.
  const existing = await Feedback.find({
    orderRef: order._id,
    fromUser: requester.id,
  }).select("toUser");
  const submitted = new Set(existing.map((r) => r.toUser.toString()));
  return targets.filter((t) => !submitted.has(t.toUserId));
}

module.exports = {
  recomputeAgentSuccessRate,
  recomputeAgentRating,
  recomputeSellerRating,
  resolveSellerUserId,
  getPendingPromptsFor,
};
