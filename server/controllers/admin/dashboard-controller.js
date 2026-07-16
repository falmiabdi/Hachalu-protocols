const prisma = require("../../lib/prisma");

/* ─────────────────────────────────────────────────────────────
   ADMIN — DASHBOARD STATS
   Real, live aggregates for the admin overview (replaces the old
   hardcoded demo numbers). Mirrors the superadmin stats pattern.
───────────────────────────────────────────────────────────── */
const getAdminDashboard = async (req, res) => {
  try {
    const [
      totalUsers,
      totalSellers,
      totalAgents,
      totalProducts,
      pendingShops,
      activeShops,
      bannedUsers,
    ] = await Promise.all([
      prisma.user.count({ where: { role: "user" } }),
      prisma.user.count({ where: { role: "seller" } }),
      prisma.user.count({ where: { role: "delivery_agent" } }),
      prisma.product.count(),
      prisma.shop.count({ where: { verificationStatus: { in: ["pending", "submitted"] } } }),
      prisma.shop.count({ where: { status: "active" } }),
      prisma.user.count({ where: { isBanned: true } }),
    ]);

    // Orders + revenue + status breakdown
    const [orderCount, orderSums, orderStatusGroups] = await Promise.all([
      prisma.order.count(),
      prisma.order.aggregate({
        _sum: { totalAmount: true, platformCommission: true },
      }),
      prisma.order.groupBy({
        by: ["orderStatus"],
        _count: { orderStatus: true },
      }),
    ]);

    const o = {
      totalOrders: orderCount || 0,
      totalRevenue: orderSums._sum?.totalAmount || 0,
      totalCommission: orderSums._sum?.platformCommission || 0,
    };
    const orderStatusBreakdown = {};
    for (const s of orderStatusGroups) {
      orderStatusBreakdown[s.orderStatus] = s._count.orderStatus;
    }

    // Top categories by units sold (platform-wide)
    const topCategoriesRaw = await prisma.$queryRaw`
      SELECT COALESCE(p.category, 'uncategorized') as category,
             SUM(soi.quantity)::int as units
      FROM "SubOrderItem" soi
      JOIN "SubOrder" so ON so.id = soi."subOrderId"
      LEFT JOIN "Product" p ON CAST(p.id AS varchar) = soi."productId"
      GROUP BY COALESCE(p.category, 'uncategorized')
      ORDER BY units DESC
      LIMIT 6
    `;
    const topCategories = topCategoriesRaw.map((c) => ({
      category: c.category,
      units: Number(c.units),
    }));

    // Recent orders (last 6) for the activity feed
    const recentOrders = await prisma.order.findMany({
      orderBy: { orderDate: "desc" },
      take: 6,
      select: {
        id: true,
        userId: true,
        totalAmount: true,
        orderStatus: true,
        paymentMethod: true,
        orderDate: true,
      },
    });

    res.status(200).json({
      success: true,
      data: {
        counts: {
          totalUsers,
          totalSellers,
          totalAgents,
          totalProducts,
          pendingShops,
          activeShops,
          bannedUsers,
        },
        orders: {
          totalOrders: o.totalOrders,
          totalRevenue: o.totalRevenue,
          totalCommission: o.totalCommission,
          orderStatusBreakdown,
        },
        topCategories,
        recentOrders,
      },
    });
  } catch (e) {
    console.error("[getAdminDashboard]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

module.exports = { getAdminDashboard };
