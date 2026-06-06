/**
 * SELLER BADGE-TIER THRESHOLDS
 *
 * A seller is awarded the HIGHEST tier whose thresholds are ALL met.
 * Silver/Gold additionally require an average rating >= minAvgRating.
 * Tune these numbers here — the engine reads them, nothing is hardcoded
 * elsewhere.
 *
 * Metrics:
 *   servicesSold       → units sold across delivered/completed sub-orders
 *   reviewsReceived    → number of buyer reviews (User.sellerInfo.totalRatings)
 *   materialsPurchased → units the seller bought on-platform (their own orders)
 *   avgRating          → User.sellerInfo.rating (1–5)
 */
const TIERS = {
  bronze: { servicesSold: 10, reviewsReceived: 5, materialsPurchased: 5, minAvgRating: 0 },
  silver: { servicesSold: 50, reviewsReceived: 25, materialsPurchased: 20, minAvgRating: 4 },
  gold: { servicesSold: 200, reviewsReceived: 100, materialsPurchased: 75, minAvgRating: 4 },
};

// Highest → lowest, so the engine can return the first match.
const TIER_ORDER = ["gold", "silver", "bronze"];

module.exports = { TIERS, TIER_ORDER };
