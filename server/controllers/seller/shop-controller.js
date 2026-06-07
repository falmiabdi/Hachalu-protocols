const Shop = require("../../models/Shop");
const Product = require("../../models/Product");
const Order = require("../../models/Order");
const User = require("../../models/User");
const PlatformConfig = require("../../models/PlatformConfig");
const DeliveryJob = require("../../models/DeliveryJob");
const { imageUploadUtil } = require("../../helpers/cloudinary");

function getShopIdMatchValues(shopId) {
  return [shopId, shopId.toString()];
}

function getSellerSubOrder(order, shopId) {
  const shopIdText = shopId.toString();
  return (order.subOrders || []).find((subOrder) => {
    if (!subOrder?.shopId) return false;
    return subOrder.shopId.toString() === shopIdText;
  });
}

/* ─────────────────────────────────────────────────────────────
   GET SHOP PROFILE
   Returns the authenticated seller's shop document.
   The seller dashboard calls this on mount to populate
   the shop profile form.
───────────────────────────────────────────────────────────── */
const getShopProfile = async (req, res) => {
  try {
    // req.user is set by authMiddleware — seller's userId from JWT
    const shop = await Shop.findOne({ sellerId: req.user.id }).populate(
      "sellerId",
      "userName email sellerInfo.isVerified sellerInfo.profileImage"
    );

    if (!shop) {
      return res.status(404).json({
        success: false,
        message: "Shop not found. Please complete your shop setup.",
      });
    }

    res.status(200).json({ success: true, data: shop });
  } catch (e) {
    console.error("[getShopProfile]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ─────────────────────────────────────────────────────────────
   UPDATE SHOP PROFILE
   Sellers can update their shop info (name, description,
   category, location, phone, email, banner, logo).
   Shop name uniqueness is re-validated on every update.
───────────────────────────────────────────────────────────── */
const updateShopProfile = async (req, res) => {
  try {
    const {
      shopName,
      description,
      category,
      logo,
      banner,
      profileImage, // manager/owner photo → stored on User.sellerInfo
      phone,
      email,
      location, // { country, region, city, subCity, kebele, address }
      socialLinks, // { telegram, whatsapp, facebook }
      commercialLicense,
      tinNumber,
    } = req.body;

    // Find the seller's own shop
    const shop = await Shop.findOne({ sellerId: req.user.id });
    if (!shop) {
      return res.status(404).json({
        success: false,
        message: "Shop not found.",
      });
    }

    // If shopName is changing, check global uniqueness
    if (shopName && shopName !== shop.shopName) {
      const nameConflict = await Shop.findOne({
        shopName,
        _id: { $ne: shop._id },
      });
      if (nameConflict) {
        return res.status(409).json({
          success: false,
          message: "This shop name is already taken. Please choose another.",
        });
      }
    }

    // Apply updates — only overwrite fields that were actually sent
    if (shopName) shop.shopName = shopName;
    if (description !== undefined) shop.description = description;
    if (category) shop.category = category;
    if (logo) shop.logo = logo;
    if (banner) shop.banner = banner;
    if (phone) shop.phone = phone;
    if (email) shop.email = email;
    if (location) {
      shop.location = { ...shop.location.toObject?.() ?? shop.location, ...location };
    }
    if (socialLinks) {
      shop.socialLinks = { ...shop.socialLinks.toObject?.() ?? shop.socialLinks, ...socialLinks };
    }
    if (commercialLicense !== undefined) shop.commercialLicense = commercialLicense;
    if (tinNumber !== undefined) shop.tinNumber = tinNumber;

    // Auto-activate shop status once essential profile info is completely populated
    // Logo and banner are now optional for activation
    if (
      shop.shopName &&
      shop.phone &&
      shop.description &&
      shop.location &&
      shop.location.region &&
      shop.location.city &&
      shop.location.address
    ) {
      shop.status = "active";

      // Auto-set verificationStatus to "submitted" if still "pending"
      if (shop.verificationStatus === "pending") {
        shop.verificationStatus = "submitted";
        shop.profileSubmittedDate = new Date();
      }
    }

    await shop.save();

    // Manager profile photo lives on the User's sellerInfo
    if (profileImage !== undefined) {
      await User.findByIdAndUpdate(req.user.id, {
        $set: { "sellerInfo.profileImage": profileImage },
      });
    }

    const responseMessage =
      shop.verificationStatus === "submitted"
        ? "Profile submitted for admin review."
        : shop.verificationStatus === "verified"
          ? "Shop profile updated. Your verified status is preserved."
          : "Shop profile updated.";

    res.status(200).json({
      success: true,
      message: responseMessage,
      data: shop,
    });
  } catch (e) {
    console.error("[updateShopProfile]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ─────────────────────────────────────────────────────────────
   UPLOAD SHOP IMAGE (Logo or Banner)
   Reuses the same Cloudinary helper used by admin products.
   Expects multipart/form-data with field name 'my_file'.
   Returns the Cloudinary URL which the frontend stores and
   sends back via updateShopProfile.
───────────────────────────────────────────────────────────── */
const uploadShopImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded. Use multipart/form-data with field 'my_file'.",
      });
    }

    const b64 = Buffer.from(req.file.buffer).toString("base64");
    const url = "data:" + req.file.mimetype + ";base64," + b64;
    const result = await imageUploadUtil(url);

    res.status(200).json({ success: true, result });
  } catch (e) {
    console.error("[uploadShopImage]", e);
    res.status(500).json({ success: false, message: "Image upload failed." });
  }
};

/* ─────────────────────────────────────────────────────────────
   GET SELLER DASHBOARD ANALYTICS
   Aggregates key metrics for the seller's dashboard:
     - totalProducts, totalOrders, totalRevenue
     - recentOrders (last 5)
     - orderStatusBreakdown (pending / processing / delivered etc.)
   
   Only counts sub-orders that belong to this seller's shop.
───────────────────────────────────────────────────────────── */
const getSellerDashboard = async (req, res) => {
  try {
    // Find the seller's shop
    const shop = await Shop.findOne({ sellerId: req.user.id });
    if (!shop) {
      return res.status(404).json({ success: false, message: "Shop not found." });
    }

    const shopId = shop._id;
    const shopIdMatchValues = getShopIdMatchValues(shopId);

    /* ── Product count ────────────────────────────────────────── */
    const totalProducts = await Product.countDocuments({ seller: shopId });

    /* ── Aggregate order metrics across all ParentOrders that
          contain at least one SubOrder for this shop ─────────── */
    const orderAggregation = await Order.aggregate([
      // Only ParentOrders that have a subOrder for this shop
      { $unwind: "$subOrders" },
      { $match: { "subOrders.shopId": { $in: shopIdMatchValues } } },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalRevenue: { $sum: "$subOrders.subTotal" },
          // Build a status frequency map
          statusList: { $push: "$subOrders.status" },
        },
      },
    ]);

    const metrics = orderAggregation[0] || {
      totalOrders: 0,
      totalRevenue: 0,
      statusList: [],
    };

    // Build status breakdown from the collected list
    const orderStatusBreakdown = metrics.statusList.reduce((acc, status) => {
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {});

    /* ── Recent 5 orders for this seller's shop ──────────────── */
    const recentOrders = await Order.find(
      { "subOrders.shopId": { $in: shopIdMatchValues } },
      { subOrders: 1, userId: 1, totalAmount: 1, orderDate: 1, orderStatus: 1 }
    )
      .sort({ orderDate: -1 })
      .limit(5)
      .lean();

    // Strip down to only this seller's sub-order slice per parent
    const recentOrdersMapped = recentOrders.map((order) => ({
      orderId: order._id,
      orderDate: order.orderDate,
      buyerUserId: order.userId,
      mySubOrder: getSellerSubOrder(order, shopId),
    }));

    /* ── Commission / payout snapshot ────────────────────────────
       Platform takes platformFee% of each sale. The pending payout
       is the net (after-commission) revenue from delivered/completed
       sub-orders whose escrow is awaiting release. Display-only — no
       money is actually moved here. */
    const config = await PlatformConfig.getConfig();
    const platformFeePercent = config.commissionSettings?.platformFee ?? 5;

    const releasableAgg = await Order.aggregate([
      { $unwind: "$subOrders" },
      {
        $match: {
          "subOrders.shopId": { $in: shopIdMatchValues },
          "subOrders.status": { $in: ["delivered", "completed"] },
        },
      },
      { $group: { _id: null, gross: { $sum: "$subOrders.subTotal" } } },
    ]);

    const grossRevenue = metrics.totalRevenue || 0;
    const platformCommission = Math.round((grossRevenue * platformFeePercent) / 100);
    const netRevenue = grossRevenue - platformCommission;
    const pendingGross = releasableAgg[0]?.gross || 0;
    const estimatedPendingPayout =
      pendingGross - Math.round((pendingGross * platformFeePercent) / 100);

    /* ── Sales analytics: top products by units sold + revenue ─── */
    const topProductsAgg = await Order.aggregate([
      { $unwind: "$subOrders" },
      { $match: { "subOrders.shopId": { $in: shopIdMatchValues } } },
      { $unwind: "$subOrders.items" },
      {
        $group: {
          _id: "$subOrders.items.productId",
          title: { $first: "$subOrders.items.title" },
          image: { $first: "$subOrders.items.image" },
          unitsSold: { $sum: "$subOrders.items.quantity" },
          revenue: {
            $sum: { $multiply: ["$subOrders.items.price", "$subOrders.items.quantity"] },
          },
        },
      },
      { $sort: { unitsSold: -1 } },
      { $limit: 5 },
    ]);

    const topProducts = topProductsAgg.map((p) => ({
      productId: p._id,
      title: p.title,
      image: p.image,
      unitsSold: p.unitsSold,
      revenue: p.revenue,
    }));

    /* ── Manager (owner) profile photo from User.sellerInfo ────── */
    const owner = await User.findById(req.user.id).select(
      "userName sellerInfo.profileImage sellerInfo.isVerified"
    );

    res.status(200).json({
      success: true,
      data: {
        shopId,
        shopName: shop.shopName,
        verificationStatus: shop.verificationStatus,
        rating: shop.rating,
        managerName: owner?.userName,
        managerPhoto: owner?.sellerInfo?.profileImage || "",
        isVerified: owner?.sellerInfo?.isVerified || shop.verificationStatus === "verified",
        totalProducts,
        totalOrders: metrics.totalOrders,
        totalRevenue: metrics.totalRevenue,
        orderStatusBreakdown,
        recentOrders: recentOrdersMapped,
        topProducts,
        paymentSnapshot: {
          platformFeePercent,
          grossRevenue,
          platformCommission,
          netRevenue,
          estimatedPendingPayout,
        },
      },
    });
  } catch (e) {
    console.error("[getSellerDashboard]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ─────────────────────────────────────────────────────────────
   GET SELLER'S OWN ORDERS
   Lists all ParentOrders that contain this seller's shop.
   Returns each order sliced to show only the seller's SubOrder.
───────────────────────────────────────────────────────────── */
const getSellerOrders = async (req, res) => {
  try {
    const shop = await Shop.findOne({ sellerId: req.user.id });
    if (!shop) {
      return res.status(404).json({ success: false, message: "Shop not found." });
    }

    const { status, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Build match conditions
    const shopIdMatchValues = getShopIdMatchValues(shop._id);
    const matchStage = { "subOrders.shopId": { $in: shopIdMatchValues } };
    if (status) matchStage["subOrders.status"] = status;

    const orders = await Order.find(matchStage)
      .sort({ orderDate: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    /* Pull each buyer's contact card so the seller sees who paid
       without having to follow a separate lookup. Batched: one
       distinct user query per page rather than per-order. */
    const buyerIds = [...new Set(orders.map((o) => String(o.userId)).filter(Boolean))];
    const buyers = await User.find({ _id: { $in: buyerIds } })
      .select("userName email profilePhoto")
      .lean();
    const buyerById = Object.fromEntries(buyers.map((b) => [String(b._id), b]));

    // For each parent order, expose only this seller's sub-order slice
    const result = orders.map((order) => {
      const buyer = buyerById[String(order.userId)] || null;
      return {
        orderId: order._id,
        buyerUserId: order.userId,
        buyer: buyer
          ? {
              _id: buyer._id,
              userName: buyer.userName,
              email: buyer.email,
              profilePhoto: buyer.profilePhoto || "",
            }
          : null,
        addressInfo: order.addressInfo,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        paymentId: order.paymentId,
        payerId: order.payerId,
        totalAmount: order.totalAmount,
        platformFeePercent: order.platformFeePercent,
        orderDate: order.orderDate,
        mySubOrder: getSellerSubOrder(order, shop._id),
      };
    });

    const total = await Order.countDocuments(matchStage);

    res.status(200).json({
      success: true,
      data: result,
      pagination: { total, page: parseInt(page), limit: parseInt(limit) },
    });
  } catch (e) {
    console.error("[getSellerOrders]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ─────────────────────────────────────────────────────────────
   UPDATE SUB-ORDER STATUS (Seller action)
   Sellers can advance their own sub-order status.
   Allowed transitions: pending→processing→shipped
   (in_transit / delivered / completed are set by delivery agent
   or buyer — not directly by seller to prevent fraud).
───────────────────────────────────────────────────────────── */
const updateSubOrderStatus = async (req, res) => {
  try {
    const { orderId, subOrderId } = req.params;
    const { status } = req.body;

    // Seller-allowed statuses only
    const sellerAllowedStatuses = ["processing", "shipped", "cancelled"];
    if (!sellerAllowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Sellers can only set status to: ${sellerAllowedStatuses.join(", ")}.`,
      });
    }

    const shop = await Shop.findOne({ sellerId: req.user.id });
    if (!shop) {
      return res.status(404).json({ success: false, message: "Shop not found." });
    }

    // Find the parent order and verify the sub-order belongs to this seller
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    const subOrder = order.subOrders.id(subOrderId);
    if (!subOrder || subOrder.shopId.toString() !== shop._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "This sub-order does not belong to your shop.",
      });
    }

    subOrder.status = status;
    order.orderUpdateDate = new Date();

    // Add a tracking history entry
    if (subOrder.trackingInfo?.statusHistory) {
      subOrder.trackingInfo.statusHistory.push({
        status,
        timestamp: new Date(),
        note: `Status updated by seller to '${status}'.`,
      });
    }

    if (status === "shipped") {
      try {
        const DeliveryJob = require("../../models/DeliveryJob");
        const distanceKm = Math.floor(Math.random() * 80) + 10;
        const requiredVehicleType = subOrder.items.length > 5 ? "car" : "motorcycle";

        const deliveryJob = new DeliveryJob({
          postedBy: shop.sellerId,
          posterType: "seller",
          jobType: "order_delivery",
          orderRef: order._id,
          subOrderRef: subOrder._id,
          pickupLocation: {
            address: shop.location?.address || "Shop Origin",
            city: shop.location?.city || "Addis Ababa",
          },
          deliveryLocation: {
            address: order.addressInfo?.address || "Customer Destination",
            city: order.addressInfo?.city || "Addis Ababa",
          },
          distanceKm,
          payout: subOrder.deliveryFee || 500,
          payoutMethod: order.paymentMethod === "cod" ? "cod" : "telebirr",
          requiredVehicleType,
          status: "posted",
          itemTitle: `Order #${order._id.toString().substring(0, 8).toUpperCase()} sub-order shipment`,
          itemType: "general",
          itemDescription: `Delivery of ${subOrder.items.length} product(s) from shop: ${shop.shopName}.`,
          contractTerms: {
            liability: "50% liability on damage",
            agentLiabilityPercent: 50,
            unreachablePlan: "Return to shop or local StarGebeya delivery center.",
          },
          trackingLogs: [
            {
              timestamp: new Date(),
              status: "posted",
              note: `Sub-order marked shipped. Auto-posted logistics job to delivery marketplace.`,
              location: shop.location?.address || "Shop Origin",
              updatedBy: "system",
            },
          ],
        });

        await deliveryJob.save();
        console.log(`[Auto-Job] DeliveryJob created for order: ${order._id}`);
      } catch (autoErr) {
        console.error("Auto-job creation failed:", autoErr.message);
      }
    }

    await order.save();
    res.status(200).json({
      success: true,
      message: `Sub-order status updated to '${status}'.`,
      data: subOrder,
    });
  } catch (e) {
    console.error("[updateSubOrderStatus]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ─────────────────────────────────────────────────────────────
   UPDATE SELLER PROFILE IMAGE/LOGO
   Updates the seller's profile image and logo in the User model.
   These fields are separate from the Shop model assets.
   Expects a JSON body with profileImage and/or logo (Cloudinary URLs).
───────────────────────────────────────────────────────────── */
const updateSellerProfileImage = async (req, res) => {
  try {
    const { profileImage, logo } = req.body;

    // Find and update the seller's user profile
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (user.role !== "seller") {
      return res.status(403).json({
        success: false,
        message: "Only sellers can update their profile image.",
      });
    }

    // Update sellerInfo fields
    if (profileImage !== undefined) {
      user.sellerInfo.profileImage = profileImage;
    }
    if (logo !== undefined) {
      user.sellerInfo.logo = logo;
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: "Seller profile images updated successfully.",
      data: {
        profileImage: user.sellerInfo.profileImage,
        logo: user.sellerInfo.logo,
      },
    });
  } catch (e) {
    console.error("[updateSellerProfileImage]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ─────────────────────────────────────────────────────────────
   GET SELLER PROFILE DETAILS
   Fetches the seller's profile information from the User model,
   including profileImage and logo stored in sellerInfo.
───────────────────────────────────────────────────────────── */
const getSellerProfileDetails = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "userName email role sellerInfo"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (user.role !== "seller") {
      return res.status(403).json({
        success: false,
        message: "Only sellers can access this endpoint.",
      });
    }

    res.status(200).json({
      success: true,
      data: {
        userName: user.userName,
        email: user.email,
        sellerInfo: user.sellerInfo,
      },
    });
  } catch (e) {
    console.error("[getSellerProfileDetails]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ─────────────────────────────────────────────────────────────
   GET DISPATCHABLE ORDERS  (Seller "Post Dispatch" picker)
   Backs the order-picker that opens when a seller clicks "Post
   Dispatch". Returns sub-orders that are STILL waiting for a
   courier — anything not yet handed to one and not already done.

   We intentionally do NOT filter on paymentStatus here: COD orders
   never reach "paid" until the courier collects cash, so requiring
   paid would hide every COD order from the picker. The "no active
   DeliveryJob" check still prevents double-posting.

   Each row is shaped so the client can autofill the Post Job form
   without an extra lookup: items[] with images + price + qty, buyer
   addressInfo, shop pickup hints, and an estimated payout.
───────────────────────────────────────────────────────────── */
const getDispatchableOrders = async (req, res) => {
  try {
    const shop = await Shop.findOne({ sellerId: req.user.id });
    if (!shop) {
      return res.status(404).json({ success: false, message: "Shop not found." });
    }

    const shopIdMatchValues = getShopIdMatchValues(shop._id);
    // Statuses that still need a courier. Once a parcel is delivered /
    // completed / cancelled there's nothing left to dispatch. We allow
    // pending → in_transit so the seller can post early (e.g. find a
    // courier before they finish processing) or late (e.g. they
    // hand-couriered it and are formalising the record).
    const dispatchableStatuses = [
      "pending",
      "processing",
      "shipped",
      "in_transit",
    ];

    const orders = await Order.find({
      "subOrders.shopId": { $in: shopIdMatchValues },
      "subOrders.status": { $in: dispatchableStatuses },
    })
      .sort({ orderDate: -1 })
      .lean();

    // Pull every DeliveryJob already covering one of this seller's
    // sub-orders, so we can hide orders that have an active job. One
    // query for the whole page rather than per-order.
    const subOrderIds = [];
    for (const order of orders) {
      const sub = getSellerSubOrder(order, shop._id);
      if (sub?._id) subOrderIds.push(sub._id);
    }
    const existingJobs = subOrderIds.length
      ? await DeliveryJob.find({
          subOrderRef: { $in: subOrderIds },
          status: { $nin: ["cancelled"] },
        }).select("subOrderRef")
      : [];
    const blockedSubOrders = new Set(
      existingJobs.map((j) => j.subOrderRef.toString())
    );

    // Batched buyer lookup so the picker card shows who's expecting the parcel.
    const buyerIds = [...new Set(orders.map((o) => String(o.userId)).filter(Boolean))];
    const buyers = await User.find({ _id: { $in: buyerIds } })
      .select("userName email profilePhoto")
      .lean();
    const buyerById = Object.fromEntries(buyers.map((b) => [String(b._id), b]));

    // Pickup hints for the dispatch form: the shop's own address.
    const pickup = {
      city: shop.location?.city || "",
      region: shop.location?.region || "",
      address: [
        shop.location?.address,
        shop.location?.city,
        shop.location?.region,
      ]
        .filter(Boolean)
        .join(", "),
    };

    const result = [];
    let skippedHasJob = 0;
    let skippedHasAgent = 0;
    for (const order of orders) {
      const sub = getSellerSubOrder(order, shop._id);
      if (!sub || !sub._id) continue;
      if (!dispatchableStatuses.includes(sub.status)) continue;
      if (blockedSubOrders.has(sub._id.toString())) {
        skippedHasJob += 1;
        continue;
      }
      // Skip if an agent is ALREADY assigned via some other flow.
      if (sub.deliveryAgent) {
        skippedHasAgent += 1;
        continue;
      }

      const buyer = buyerById[String(order.userId)] || null;
      // Light item snapshot — only the bits the form needs to render
      // thumbnails and compute defaults (title, qty, price). Avoids
      // shipping the full product document over the wire.
      const items = (sub.items || []).map((it) => ({
        productId: it.productId,
        title: it.title,
        image: it.image,
        price: Number(it.price) || 0,
        quantity: Number(it.quantity) || 1,
      }));
      const itemCount = items.reduce((sum, it) => sum + it.quantity, 0);
      const grossValue = items.reduce((sum, it) => sum + it.price * it.quantity, 0);

      result.push({
        orderId: order._id,
        subOrderId: sub._id,
        orderDate: order.orderDate,
        status: sub.status,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        shopName: sub.shopName || shop.shopName || "",
        items,
        itemCount,
        grossValue,
        buyer: buyer
          ? {
              _id: buyer._id,
              userName: buyer.userName,
              email: buyer.email,
              profilePhoto: buyer.profilePhoto || "",
            }
          : null,
        addressInfo: order.addressInfo || {},
        pickup,
      });
    }

    // Help debugging the "no orders show" case: when the picker is
    // empty, log WHY so the seller can see in server logs whether the
    // orders were filtered out because of an existing job, an agent,
    // or simply because there are no matching orders at all.
    console.log(
      `[getDispatchableOrders] sellerId=${req.user.id} matched=${orders.length} ` +
        `returned=${result.length} skippedHasJob=${skippedHasJob} skippedHasAgent=${skippedHasAgent}`
    );

    return res.status(200).json({
      success: true,
      data: result,
      // Surface the filter reasons so the UI can show "you have N
      // orders, but they're already on a dispatch" rather than the
      // generic empty state when applicable.
      meta: {
        matchedOrderCount: orders.length,
        skippedHasJob,
        skippedHasAgent,
      },
    });
  } catch (e) {
    console.error("[getDispatchableOrders]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

module.exports = {
  getShopProfile,
  updateShopProfile,
  uploadShopImage,
  getSellerDashboard,
  getSellerOrders,
  getDispatchableOrders,
  updateSubOrderStatus,
  updateSellerProfileImage,
  getSellerProfileDetails,
};
