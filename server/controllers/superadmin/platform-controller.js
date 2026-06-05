const Shop = require("../../models/Shop");
const User = require("../../models/User");
const Order = require("../../models/Order");
const PlatformConfig = require("../../models/PlatformConfig");

/* ─────────────────────────────────────────────────────────────
   SUPERADMIN — GET PLATFORM DASHBOARD STATS
   High-level platform metrics for the superadmin overview:
     - Total users, sellers, delivery agents
     - Platform revenue (sum of all commissions)
     - Order volume and status breakdown
     - Pending shop verification count
───────────────────────────────────────────────────────────── */
const getPlatformStats = async (req, res) => {
  try {
    /* ── User role counts ─────────────────────────────────────── */
    const [totalUsers, totalSellers, totalDeliveryAgents, pendingShops] =
      await Promise.all([
        User.countDocuments({ role: "user" }),
        User.countDocuments({ role: "seller" }),
        User.countDocuments({ role: "delivery_agent" }),
        Shop.countDocuments({ verificationStatus: "pending" }),
      ]);

    /* ── Order and revenue aggregation ───────────────────────── */
    const orderStats = await Order.aggregate([
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalRevenue: { $sum: "$totalAmount" },
          statusList: { $push: "$orderStatus" },
        },
      },
    ]);

    const stats = orderStats[0] || {
      totalOrders: 0,
      totalRevenue: 0,
      statusList: [],
    };

    const orderStatusBreakdown = stats.statusList.reduce((acc, s) => {
      acc[s] = (acc[s] || 0) + 1;
      return acc;
    }, {});

    /* ── Platform config (commissions) ───────────────────────── */
    const config = await PlatformConfig.getConfig();

    res.status(200).json({
      success: true,
      data: {
        users: { totalUsers, totalSellers, totalDeliveryAgents },
        shops: { pendingVerification: pendingShops },
        orders: {
          totalOrders: stats.totalOrders,
          totalRevenue: stats.totalRevenue,
          orderStatusBreakdown,
        },
        commissionSettings: config.commissionSettings,
      },
    });
  } catch (e) {
    console.error("[getPlatformStats]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ─────────────────────────────────────────────────────────────
   SUPERADMIN — LIST ALL PENDING SHOPS (for verification)
   Returns shops awaiting admin review, sorted oldest first
   so the queue is processed in order.
───────────────────────────────────────────────────────────── */
const getPendingShops = async (req, res) => {
  try {
    const { status = "pending", page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [shops, total] = await Promise.all([
      Shop.find({ verificationStatus: status })
        .populate("sellerId", "userName email sellerInfo createdAt")
        .sort({ createdAt: 1 }) // oldest first — FIFO queue
        .skip(skip)
        .limit(parseInt(limit)),
      Shop.countDocuments({ verificationStatus: status }),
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

/* ─────────────────────────────────────────────────────────────
   SUPERADMIN — VERIFY OR REJECT A SHOP
   Changes a shop's verificationStatus to 'verified' or 'rejected'.
   Also syncs the isVerified flag on the User.sellerInfo for
   quick access without an extra Shop lookup.

   Body: { status: 'verified' | 'rejected', rejectionReason?: string }
───────────────────────────────────────────────────────────── */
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

    const shop = await Shop.findById(shopId);
    if (!shop) {
      return res.status(404).json({ success: false, message: "Shop not found." });
    }

    shop.verificationStatus = status;
    if (status === "rejected") {
      shop.rejectionReason = rejectionReason || "";
    }
    await shop.save();

    // Sync the isVerified flag on the seller's User document
    await User.findByIdAndUpdate(shop.sellerId, {
      "sellerInfo.isVerified": status === "verified",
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

/* ─────────────────────────────────────────────────────────────
   SUPERADMIN — LIST ALL ADMINS
   Returns all users with role === 'admin' for the admin
   management table in the superadmin dashboard.
───────────────────────────────────────────────────────────── */
const getAllAdmins = async (req, res) => {
  try {
    const admins = await User.find(
      { role: { $in: ["admin", "superadmin"] } },
      { password: 0 } // Never return password hashes
    ).sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: admins });
  } catch (e) {
    console.error("[getAllAdmins]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ─────────────────────────────────────────────────────────────
   SUPERADMIN — CREATE ADMIN USER
   Only superadmin can create new admin accounts.
   Admin accounts cannot self-register (blocked in auth controller).
───────────────────────────────────────────────────────────── */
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

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const hashPassword = await bcrypt.hash(password, 12);
    const admin = new User({
      userName,
      email,
      password: hashPassword,
      role: "admin",
      emailVerified: true, // superadmin-provisioned: email already trusted
    });

    await admin.save();
    res.status(201).json({
      success: true,
      message: `Admin '${userName}' created successfully.`,
      data: { id: admin._id, userName: admin.userName, email: admin.email, role: admin.role },
    });
  } catch (e) {
    console.error("[createAdmin]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ─────────────────────────────────────────────────────────────
   SUPERADMIN — GET / UPDATE PLATFORM CONFIG
   Reads the singleton PlatformConfig document (auto-created
   with defaults on first call). Superadmin can update any
   config field: commission rates, plans, maintenance mode, etc.
───────────────────────────────────────────────────────────── */
const getPlatformConfig = async (req, res) => {
  try {
    const config = await PlatformConfig.getConfig();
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
      paymentProviders,
      supportedLanguages,
    } = req.body;

    const config = await PlatformConfig.getConfig();

    // Selectively update — only overwrite fields that were sent
    if (platformFee !== undefined)
      config.commissionSettings.platformFee = platformFee;
    if (deliveryFeePercent !== undefined)
      config.commissionSettings.deliveryFeePercent = deliveryFeePercent;
    if (escrowHoldDays !== undefined)
      config.commissionSettings.escrowHoldDays = escrowHoldDays;
    if (maintenanceMode !== undefined)
      config.maintenanceMode = maintenanceMode;
    if (maintenanceMessage !== undefined)
      config.maintenanceMessage = maintenanceMessage;
    if (premiumPlans !== undefined)
      config.premiumPlans = premiumPlans;
    if (paymentProviders !== undefined)
      config.paymentProviders = { ...config.paymentProviders, ...paymentProviders };
    if (supportedLanguages !== undefined)
      config.supportedLanguages = supportedLanguages;

    await config.save();
    res.status(200).json({
      success: true,
      message: "Platform configuration updated.",
      data: config,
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
  getPlatformConfig,
  updatePlatformConfig,
};
