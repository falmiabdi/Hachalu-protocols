const prisma = require("../lib/prisma");
const { TIERS, TIER_ORDER } = require("../config/badge-tiers");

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

async function collectSellerMetrics(sellerUserId) {
  const idStr = String(sellerUserId);

  // Units SOLD by this seller (delivered/completed sub-orders)
  const soldSubOrders = await prisma.subOrder.findMany({
    where: {
      status: { in: ["delivered", "completed"] },
      items: { some: { sellerId: idStr } },
    },
    include: { items: true },
  });
  const servicesSold = soldSubOrders.reduce((sum, sub) => {
    const sellerItems = sub.items.filter((it) => it.sellerId === idStr);
    return sum + sellerItems.reduce((s, it) => s + (it.quantity || 1), 0);
  }, 0);

  // Units PURCHASED by this seller acting as a buyer
  const boughtOrders = await prisma.order.findMany({
    where: {
      userId: Number(sellerUserId),
      paymentStatus: "paid",
    },
    include: { subOrders: { include: { items: true } } },
  });
  const materialsPurchased = boughtOrders.reduce((sum, order) => {
    return sum + order.subOrders.reduce((s, sub) => {
      return s + sub.items.reduce((i, it) => i + (it.quantity || 1), 0);
    }, 0);
  }, 0);

  const user = await prisma.user.findUnique({
    where: { id: Number(sellerUserId) },
    select: {
      sellerProfile: {
        select: { rating: true, totalRatings: true },
      },
    },
  });

  return {
    servicesSold,
    materialsPurchased,
    reviewsReceived: user?.sellerProfile?.totalRatings || 0,
    avgRating: user?.sellerProfile?.rating || 0,
  };
}

async function recomputeSellerBadge(sellerUserId) {
  const user = await prisma.user.findUnique({
    where: { id: Number(sellerUserId) },
    include: { sellerProfile: true },
  });
  if (!user || user.role !== "seller" || !user.sellerProfile) return null;

  const metrics = await collectSellerMetrics(sellerUserId);
  const nextTier = computeTier(metrics);
  const changed = user.sellerProfile.badgeTier !== nextTier;

  const updateData = {};
  if (changed) {
    updateData.badgeTier = nextTier;
    updateData.badgeTierAwardedAt = new Date();
  }

  if (Object.keys(updateData).length) {
    await prisma.sellerProfile.update({
      where: { id: user.sellerProfile.id },
      data: updateData,
    });
  }

  return { metrics, badgeTier: nextTier, changed };
}

module.exports = { computeTier, collectSellerMetrics, recomputeSellerBadge };
