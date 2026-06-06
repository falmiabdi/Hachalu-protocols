/**
 * SELLER BADGE ENGINE
 *
 * computeTier(metrics)        → pure: returns "none|bronze|silver|gold"
 * collectSellerMetrics(id)    → aggregates live metrics from Orders + User
 * recomputeSellerBadge(id)    → collects metrics, computes tier, persists,
 *                               and returns the updated snapshot.
 *
 * Call recomputeSellerBadge(sellerUserId) on events that move a metric:
 *   - a sub-order for this seller reaches delivered/completed
 *   - a new buyer review is recorded for the seller
 *   - the seller completes a purchase on-platform
 */
const mongoose = require("mongoose");
const User = require("../models/User");
const Order = require("../models/Order");
const { TIERS, TIER_ORDER } = require("../config/badge-tiers");

/** Pure tier calculation from a metrics object. */
function computeTier(m) {
  for (const tier of TIER_ORDER) {
    const t = TIERS[tier];
    if (
      m.servicesSold >= t.servicesSold &&
      m.reviewsReceived >= t.reviewsReceived &&
      m.materialsPurchased >= t.materialsPurchased &&
      m.avgRating >= t.minAvgRating
    ) {
      return tier;
    }
  }
  return "none";
}

/**
 * Aggregate the four metrics for a seller (by their User _id).
 * servicesSold / materialsPurchased are counted as UNITS (sum of quantity).
 */
async function collectSellerMetrics(sellerUserId) {
  const idStr = sellerUserId.toString();

  // Units SOLD by this seller (delivered/completed sub-orders).
  const soldAgg = await Order.aggregate([
    { $unwind: "$subOrders" },
    { $match: { "subOrders.status": { $in: ["delivered", "completed"] } } },
    { $unwind: "$subOrders.items" },
    { $match: { "subOrders.items.sellerId": idStr } },
    { $group: { _id: null, units: { $sum: { $ifNull: ["$subOrders.items.quantity", 1] } } } },
  ]);

  // Units PURCHASED by this seller acting as a buyer (their own paid orders).
  const boughtAgg = await Order.aggregate([
    { $match: { userId: idStr, paymentStatus: "paid" } },
    { $unwind: "$subOrders" },
    { $unwind: "$subOrders.items" },
    { $group: { _id: null, units: { $sum: { $ifNull: ["$subOrders.items.quantity", 1] } } } },
  ]);

  const user = await User.findById(sellerUserId).select("sellerInfo.rating sellerInfo.totalRatings");

  return {
    servicesSold: soldAgg[0]?.units || 0,
    materialsPurchased: boughtAgg[0]?.units || 0,
    reviewsReceived: user?.sellerInfo?.totalRatings || 0,
    avgRating: user?.sellerInfo?.rating || 0,
  };
}

/**
 * Recompute + persist the seller's badge tier. Returns
 * { metrics, badgeTier, changed }.
 */
async function recomputeSellerBadge(sellerUserId) {
  const user = await User.findById(sellerUserId);
  if (!user || user.role !== "seller") return null;

  const metrics = await collectSellerMetrics(sellerUserId);
  const nextTier = computeTier(metrics);
  const changed = user.sellerInfo.badgeTier !== nextTier;

  user.sellerInfo.metrics = metrics;
  if (changed) {
    user.sellerInfo.badgeTier = nextTier;
    user.sellerInfo.badgeTierAwardedAt = new Date();
  }
  await user.save();

  return { metrics, badgeTier: nextTier, changed };
}

module.exports = { computeTier, collectSellerMetrics, recomputeSellerBadge };
