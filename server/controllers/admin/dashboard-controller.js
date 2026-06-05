const User = require("../../models/User");
const Shop = require("../../models/Shop");
const Order = require("../../models/Order");
const Product = require("../../models/Product");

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
      User.countDocuments({ role: "user" }),
      User.countDocuments({ role: "seller" }),
      User.countDocuments({ role: "delivery_agent" }),
      Product.countDocuments({}),
      Shop.countDocuments({ verificationStatus: { $in: ["pending", "submitted"] } }),
      Shop.countDocuments({ status: "active" }),
      User.countDocuments({ isBanned: true }),
    ]);

    // Orders + revenue + status breakdown
    const orderAgg = await Order.aggregate([
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalRevenue: { $sum: "$totalAmount" },
          totalCommission: { $sum: "$platformCommission" },
          statusList: { $push: "$orderStatus" },
        },
      },
    ]);
    const o = orderAgg[0] || {
      totalOrders: 0,
      totalRevenue: 0,
      totalCommission: 0,
      statusList: [],
    };
    const orderStatusBreakdown = o.statusList.reduce((acc, s) => {
      acc[s] = (acc[s] || 0) + 1;
      return acc;
    }, {});

    // Top categories by units sold (platform-wide)
    const topCategoriesAgg = await Order.aggregate([
      { $unwind: "$subOrders" },
      { $unwind: "$subOrders.items" },
      {
        $lookup: {
          from: "products",
          let: { pid: "$subOrders.items.productId" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: [{ $toString: "$_id" }, "$$pid"] },
              },
            },
            { $project: { category: 1 } },
          ],
          as: "product",
        },
      },
      { $unwind: { path: "$product", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { $ifNull: ["$product.category", "uncategorized"] },
          units: { $sum: "$subOrders.items.quantity" },
        },
      },
      { $sort: { units: -1 } },
      { $limit: 6 },
    ]);
    const topCategories = topCategoriesAgg.map((c) => ({
      category: c._id,
      units: c.units,
    }));

    // Recent orders (last 6) for the activity feed
    const recentOrders = await Order.find({})
      .sort({ orderDate: -1 })
      .limit(6)
      .select("userId totalAmount orderStatus paymentMethod orderDate")
      .lean();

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
