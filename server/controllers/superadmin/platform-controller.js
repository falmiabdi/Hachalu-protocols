const prisma = require("../../lib/prisma");

async function getPlatformConfig() {
  let config = await prisma.platformConfig.findUnique({ where: { id: 1 } });
  if (!config) {
    config = await prisma.platformConfig.create({ data: { id: 1 } });
  }
  return config;
}

const getPlatformStats = async (req, res) => {
  try {
    const [totalUsers, totalSellers, totalDeliveryAgents, pendingShops] =
      await Promise.all([
        prisma.user.count({ where: { role: "user" } }),
        prisma.user.count({ where: { role: "seller" } }),
        prisma.user.count({ where: { role: "delivery_agent" } }),
        prisma.shop.count({ where: { verificationStatus: "pending" } }),
      ]);

    // Aggregate order stats
    const orderAgg = await prisma.order.aggregate({
      _count: { id: true },
      _sum: { totalAmount: true },
    });
    const totalOrders = orderAgg._count.id || 0;
    const totalRevenue = orderAgg._sum.totalAmount || 0;

    // Status breakdown
    const allOrders = await prisma.order.findMany({ select: { orderStatus: true } });
    const orderStatusBreakdown = allOrders.reduce((acc, o) => {
      acc[o.orderStatus] = (acc[o.orderStatus] || 0) + 1;
      return acc;
    }, {});

    const config = await getPlatformConfig();

    res.status(200).json({
      success: true,
      data: {
        users: { totalUsers, totalSellers, totalDeliveryAgents },
        shops: { pendingVerification: pendingShops },
        orders: {
          totalOrders,
          totalRevenue,
          orderStatusBreakdown,
        },
        commissionSettings: {
          platformFee: config.platformFee,
          deliveryFeePercent: config.deliveryFeePercent,
          escrowHoldDays: config.escrowHoldDays,
        },
      },
    });
  } catch (e) {
    console.error("[getPlatformStats]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const getPendingShops = async (req, res) => {
  try {
    const { status = "pending", page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [shops, total] = await Promise.all([
      prisma.shop.findMany({
        where: { verificationStatus: status },
        orderBy: { createdAt: "asc" },
        skip,
        take: parseInt(limit),
        include: {
          seller: {
            select: {
              id: true,
              userName: true,
              email: true,
              createdAt: true,
              sellerProfile: true,
            },
          },
        },
      }),
      prisma.shop.count({ where: { verificationStatus: status } }),
    ]);

    res.status(200).json({
      success: true,
      data: shops,
      pagination: { total, page: parseInt(page), limit: parseInt(limit) },
    });
  } catch (e) {
    console.error("[getPendingShops]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const reviewShop = async (req, res) => {
  try {
    const { shopId } = req.params;
    const { status, rejectionReason } = req.body;

    if (!["verified", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "status must be 'verified' or 'rejected'.",
      });
    }

    const shop = await prisma.shop.findUnique({ where: { id: Number(shopId) } });
    if (!shop) {
      return res.status(404).json({ success: false, message: "Shop not found." });
    }

    await prisma.shop.update({
      where: { id: shop.id },
      data: {
        verificationStatus: status,
        ...(status === "rejected" && { rejectionReason: rejectionReason || "" }),
        ...(status === "verified" && { verificationApprovedDate: new Date() }),
      },
    });

    // Sync isVerified on the seller's SellerProfile
    await prisma.sellerProfile.update({
      where: { userId: shop.sellerId },
      data: { isVerified: status === "verified" },
    });

    res.status(200).json({
      success: true,
      message: `Shop '${shop.shopName}' has been ${status}.`,
      ...(rejectionReason && { rejectionReason }),
    });
  } catch (e) {
    console.error("[reviewShop]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const getAllAdmins = async (req, res) => {
  try {
    const admins = await prisma.user.findMany({
      where: { role: { in: ["admin", "superadmin"] } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        userName: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        emailVerified: true,
      },
    });

    res.status(200).json({ success: true, data: admins });
  } catch (e) {
    console.error("[getAllAdmins]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const createAdmin = async (req, res) => {
  try {
    const bcrypt = require("bcryptjs");
    const { userName, email, password } = req.body;

    if (!userName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "userName, email and password are required.",
      });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const hashPassword = await bcrypt.hash(password, 12);
    const admin = await prisma.user.create({
      data: {
        userName,
        email,
        password: hashPassword,
        role: "admin",
        emailVerified: true,
      },
    });

    res.status(201).json({
      success: true,
      message: `Admin '${userName}' created successfully.`,
      data: { id: admin.id, userName: admin.userName, email: admin.email, role: admin.role },
    });
  } catch (e) {
    console.error("[createAdmin]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const getPlatformConfigEndpoint = async (req, res) => {
  try {
    const config = await getPlatformConfig();
    res.status(200).json({ success: true, data: config });
  } catch (e) {
    console.error("[getPlatformConfig]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

const updatePlatformConfig = async (req, res) => {
  try {
    const {
      platformFee,
      deliveryFeePercent,
      escrowHoldDays,
      maintenanceMode,
      maintenanceMessage,
      premiumPlans,
      supportedLanguages,
    } = req.body;

    const config = await getPlatformConfig();

    const data = {};
    if (platformFee !== undefined) data.platformFee = platformFee;
    if (deliveryFeePercent !== undefined) data.deliveryFeePercent = deliveryFeePercent;
    if (escrowHoldDays !== undefined) data.escrowHoldDays = escrowHoldDays;
    if (maintenanceMode !== undefined) data.maintenanceMode = maintenanceMode;
    if (maintenanceMessage !== undefined) data.maintenanceMessage = maintenanceMessage;
    if (supportedLanguages !== undefined) data.supportedLanguages = supportedLanguages;

    if (Object.keys(data).length) {
      await prisma.platformConfig.update({
        where: { id: config.id },
        data,
      });
    }

    // Handle premium plans separately if provided
    if (premiumPlans !== undefined) {
      // Delete existing plans and recreate
      await prisma.premiumPlanFeature.deleteMany({
        where: { premiumPlan: { configId: config.id } },
      });
      await prisma.premiumPlan.deleteMany({ where: { configId: config.id } });

      if (Array.isArray(premiumPlans) && premiumPlans.length) {
        for (const plan of premiumPlans) {
          await prisma.premiumPlan.create({
            data: {
              configId: config.id,
              planName: plan.planName,
              price: plan.price,
              currency: plan.currency || "ETB",
              maxProducts: plan.maxProducts || 50,
              featuredSlots: plan.featuredSlots || 0,
              isActive: plan.isActive !== false,
              features: plan.features?.length
                ? { create: plan.features.map((f) => ({ feature: f })) }
                : undefined,
            },
          });
        }
      }
    }

    const updated = await prisma.platformConfig.findUnique({
      where: { id: config.id },
      include: { premiumPlans: { include: { features: true } } },
    });

    res.status(200).json({
      success: true,
      message: "Platform configuration updated.",
      data: updated,
    });
  } catch (e) {
    console.error("[updatePlatformConfig]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

module.exports = {
  getPlatformStats,
  getPendingShops,
  reviewShop,
  getAllAdmins,
  createAdmin,
  getPlatformConfig: getPlatformConfigEndpoint,
  updatePlatformConfig,
};
