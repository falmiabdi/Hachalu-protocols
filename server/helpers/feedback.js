const prisma = require("../lib/prisma");

async function recomputeAgentSuccessRate(agentId) {
  if (!agentId) return 0;
  const agentIdNum = Number(agentId);

  const agent = await prisma.user.findUnique({
    where: { id: agentIdNum },
    select: { deliveryProfile: { select: { id: true } } },
  });
  if (!agent?.deliveryProfile) return 0;

  const outcomes = await prisma.deliveryJobOutcome.findMany({
    where: { deliveryProfileId: agent.deliveryProfile.id },
  });

  if (!outcomes.length) {
    await prisma.deliveryProfile.update({
      where: { id: agent.deliveryProfile.id },
      data: { successRate: 0 },
    });
    return 0;
  }

  const confirmed = outcomes.filter((o) => o.outcome === "confirmed").length;
  const rate = Math.round((confirmed / outcomes.length) * 100);
  await prisma.deliveryProfile.update({
    where: { id: agent.deliveryProfile.id },
    data: { successRate: rate },
  });
  return rate;
}

async function recomputeAgentRating(agentId) {
  if (!agentId) return 0;
  const agentIdNum = Number(agentId);

  const agent = await prisma.user.findUnique({
    where: { id: agentIdNum },
    select: { deliveryProfile: { select: { id: true } } },
  });
  if (!agent?.deliveryProfile) return 0;

  const rows = await prisma.feedback.findMany({
    where: { toUserId: agentIdNum, toRole: "delivery_agent" },
    select: { rating: true },
  });

  if (!rows.length) {
    await prisma.deliveryProfile.update({
      where: { id: agent.deliveryProfile.id },
      data: { rating: 0 },
    });
    return 0;
  }

  const avg = rows.reduce((sum, r) => sum + r.rating, 0) / rows.length;
  const rounded = Math.round(avg * 10) / 10;
  await prisma.deliveryProfile.update({
    where: { id: agent.deliveryProfile.id },
    data: { rating: rounded },
  });
  return rounded;
}

async function recomputeSellerRating(sellerId) {
  if (!sellerId) return 0;
  const sellerIdNum = Number(sellerId);

  const user = await prisma.user.findUnique({
    where: { id: sellerIdNum },
    select: { sellerProfile: { select: { id: true } } },
  });
  if (!user?.sellerProfile) return 0;

  const rows = await prisma.feedback.findMany({
    where: { toUserId: sellerIdNum, toRole: "seller" },
    select: { rating: true },
  });
  const total = rows.length;
  const avg = total ? rows.reduce((sum, r) => sum + r.rating, 0) / total : 0;
  const rounded = Math.round(avg * 10) / 10;

  await prisma.sellerProfile.update({
    where: { id: user.sellerProfile.id },
    data: { rating: rounded, totalRatings: total },
  });
  return rounded;
}

async function resolveSellerUserId(subOrder) {
  const shopRef = subOrder?.shopId || subOrder?.items?.[0]?.sellerId || null;
  if (!shopRef) return null;
  const shop = await prisma.shop.findUnique({
    where: { id: Number(shopRef) },
    select: { sellerId: true },
  });
  if (shop?.sellerId) return String(shop.sellerId);
  return String(shopRef);
}

async function getPendingPromptsFor({ order, subOrder, requester }) {
  if (!subOrder || subOrder.status !== "closed") return [];
  const isBuyer = Number(order.userId) === Number(requester.id);
  const sellerUserId = await resolveSellerUserId(subOrder);
  const isSeller = sellerUserId === String(requester.id);
  if (!isBuyer && !isSeller) return [];

  const targets = [];
  if (isBuyer) {
    if (sellerUserId) targets.push({ toUserId: sellerUserId, toRole: "seller" });
    if (subOrder.deliveryAgentId) {
      targets.push({ toUserId: String(subOrder.deliveryAgentId), toRole: "delivery_agent" });
    }
  }
  if (isSeller) {
    if (order.userId) targets.push({ toUserId: String(order.userId), toRole: "user" });
    if (subOrder.deliveryAgentId) {
      targets.push({ toUserId: String(subOrder.deliveryAgentId), toRole: "delivery_agent" });
    }
  }

  // Filter out ones the requester has already submitted.
  const existing = await prisma.feedback.findMany({
    where: {
      orderId: order.id,
      fromUserId: Number(requester.id),
    },
    select: { toUserId: true },
  });
  const submitted = new Set(existing.map((r) => String(r.toUserId)));
  return targets.filter((t) => !submitted.has(t.toUserId));
}

module.exports = {
  recomputeAgentSuccessRate,
  recomputeAgentRating,
  recomputeSellerRating,
  resolveSellerUserId,
  getPendingPromptsFor,
};
