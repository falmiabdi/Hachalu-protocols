const prisma = require("../../lib/prisma");
const { imageUploadUtil } = require("../../helpers/cloudinary");

function getSellerSubOrder(order, shopId) {
  const shopIdNum = Number(shopId);
  return (order.subOrders || []).find((subOrder) => {
    if (!subOrder?.shopId) return false;
    return Number(subOrder.shopId) === shopIdNum;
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
    const shop = await prisma.shop.findUnique({
      where: { sellerId: req.user.id },
      include: {
        seller: {
          select: {
            userName: true,
            email: true,
            sellerProfile: {
              select: { isVerified: true, profileImage: true },
            },
          },
        },
      },
    });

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
      profileImage,
      phone,
      email,
      location,
      socialLinks,
      commercialLicense,
      tinNumber,
    } = req.body;

    const shop = await prisma.shop.findUnique({
      where: { sellerId: req.user.id },
    });
    if (!shop) {
      return res.status(404).json({
        success: false,
        message: "Shop not found.",
      });
    }

    if (shopName && shopName !== shop.shopName) {
      const nameConflict = await prisma.shop.findFirst({
        where: { shopName, id: { not: shop.id } },
      });
      if (nameConflict) {
        return res.status(409).json({
          success: false,
          message: "This shop name is already taken. Please choose another.",
        });
      }
    }

    const shopData = {};
    if (shopName) shopData.shopName = shopName;
    if (description !== undefined) shopData.description = description;
    if (logo) shopData.logo = logo;
    if (banner) shopData.banner = banner;
    if (phone) shopData.phone = phone;
    if (commercialLicense !== undefined) shopData.commercialLicense = commercialLicense;
    if (tinNumber !== undefined) shopData.tinNumber = tinNumber;
    if (location) {
      if (location.country !== undefined) shopData.country = location.country;
      if (location.region !== undefined) shopData.region = location.region;
      if (location.city !== undefined) shopData.city = location.city;
      if (location.subCity !== undefined) shopData.subCity = location.subCity;
      if (location.kebele !== undefined) shopData.kebele = location.kebele;
      if (location.address !== undefined) shopData.address = location.address;
    }
    if (socialLinks) {
      if (socialLinks.telegram !== undefined) shopData.telegram = socialLinks.telegram;
      if (socialLinks.whatsapp !== undefined) shopData.whatsapp = socialLinks.whatsapp;
      if (socialLinks.facebook !== undefined) shopData.facebook = socialLinks.facebook;
    }

    const merged = { ...shop, ...shopData };
    if (
      merged.shopName &&
      merged.phone &&
      merged.description &&
      merged.region &&
      merged.city &&
      merged.address
    ) {
      shopData.status = "active";
      if (shop.verificationStatus === "pending") {
        shopData.verificationStatus = "submitted";
        shopData.profileSubmittedDate = new Date();
      }
    }

    const updatedShop = await prisma.shop.update({
      where: { id: shop.id },
      data: shopData,
    });

    if (profileImage !== undefined) {
      const existingProfile = await prisma.sellerProfile.findUnique({
        where: { userId: req.user.id },
      });
      if (existingProfile) {
        await prisma.sellerProfile.update({
          where: { userId: req.user.id },
          data: { profileImage },
        });
      } else {
        await prisma.sellerProfile.create({
          data: { userId: req.user.id, profileImage },
        });
      }
    }

    const responseMessage =
      updatedShop.verificationStatus === "submitted"
        ? "Profile submitted for admin review."
        : updatedShop.verificationStatus === "verified"
          ? "Shop profile updated. Your verified status is preserved."
          : "Shop profile updated.";

    res.status(200).json({
      success: true,
      message: responseMessage,
      data: updatedShop,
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
    const shop = await prisma.shop.findUnique({
      where: { sellerId: req.user.id },
      include: {
        seller: {
          include: { sellerProfile: true },
        },
      },
    });
    if (!shop) {
      return res.status(404).json({ success: false, message: "Shop not found." });
    }

    const shopId = shop.id;

    /* ── Product count ────────────────────────────────────────── */
    const totalProducts = await prisma.product.count({
      where: { shopId },
    });

    /* ── Aggregate order metrics across all Orders that
          contain at least one SubOrder for this shop ─────────── */
    const allOrders = await prisma.order.findMany({
      where: {
        subOrders: { some: { shopId } },
      },
      include: { subOrders: true },
    });

    let totalOrders = 0;
    let totalRevenue = 0;
    const statusList = [];
    let pendingGross = 0;

    for (const order of allOrders) {
      const matchingSubs = order.subOrders.filter((s) => s.shopId === shopId);
      if (matchingSubs.length === 0) continue;
      totalOrders += matchingSubs.length;
      for (const sub of matchingSubs) {
        totalRevenue += sub.subTotal || 0;
        statusList.push(sub.status);
        if (sub.status === "delivered" || sub.status === "completed") {
          pendingGross += sub.subTotal || 0;
        }
      }
    }

    const orderStatusBreakdown = statusList.reduce((acc, status) => {
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {});

    /* ── Recent 5 orders for this seller's shop ──────────────── */
    const recentOrders = await prisma.order.findMany({
      where: {
        subOrders: { some: { shopId } },
      },
      include: {
        subOrders: true,
      },
      orderBy: { orderDate: "desc" },
      take: 5,
    });

    const recentOrdersMapped = recentOrders.map((order) => ({
      orderId: order.id,
      orderDate: order.orderDate,
      buyerUserId: order.userId,
      mySubOrder: getSellerSubOrder(order, shopId),
    }));

    /* ── Commission / payout snapshot ──────────────────────────── */
    const config = await prisma.platformConfig.findFirst();
    const platformFeePercent = config?.platformFee ?? 5;

    const grossRevenue = totalRevenue || 0;
    const platformCommission = Math.round((grossRevenue * platformFeePercent) / 100);
    const netRevenue = grossRevenue - platformCommission;
    const estimatedPendingPayout =
      pendingGross - Math.round((pendingGross * platformFeePercent) / 100);

    /* ── Sales analytics: top products by units sold + revenue ─── */
    const subOrdersWithItems = await prisma.subOrder.findMany({
      where: { shopId },
      include: { items: true },
    });

    const productAgg = {};
    for (const sub of subOrdersWithItems) {
      for (const item of sub.items) {
        const pid = item.productId;
        if (!productAgg[pid]) {
          productAgg[pid] = {
            productId: pid,
            title: item.title,
            image: item.image,
            unitsSold: 0,
            revenue: 0,
          };
        }
        productAgg[pid].unitsSold += item.quantity || 0;
        productAgg[pid].revenue += (item.price || 0) * (item.quantity || 0);
      }
    }
    const topProducts = Object.values(productAgg)
      .sort((a, b) => b.unitsSold - a.unitsSold)
      .slice(0, 5);

    /* ── Manager (owner) profile photo from SellerProfile ────── */
    const sellerProfile = shop.seller?.sellerProfile;
    const ownerUserName = shop.seller?.userName;

    res.status(200).json({
      success: true,
      data: {
        shopId,
        shopName: shop.shopName,
        verificationStatus: shop.verificationStatus,
        rating: sellerProfile?.rating || 0,
        managerName: ownerUserName,
        managerPhoto: sellerProfile?.profileImage || "",
        isVerified: sellerProfile?.isVerified || shop.verificationStatus === "verified",
        totalProducts,
        totalOrders,
        totalRevenue,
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
    const shop = await prisma.shop.findUnique({
      where: { sellerId: req.user.id },
    });
    if (!shop) {
      return res.status(404).json({ success: false, message: "Shop not found." });
    }

    const { status, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const whereCondition = {
      subOrders: { some: { shopId: shop.id } },
    };
    if (status) {
      whereCondition.subOrders = {
        some: { shopId: shop.id, status },
      };
    }

    const orders = await prisma.order.findMany({
      where: whereCondition,
      include: { subOrders: true },
      orderBy: { orderDate: "desc" },
      skip,
      take: parseInt(limit),
    });

    const buyerIds = [...new Set(orders.map((o) => o.userId).filter(Boolean))];
    const buyers = await prisma.user.findMany({
      where: { id: { in: buyerIds } },
      select: { id: true, userName: true, email: true, profilePhoto: true },
    });
    const buyerById = Object.fromEntries(buyers.map((b) => [b.id, b]));

    const result = orders.map((order) => {
      const buyer = buyerById[order.userId] || null;
      const mySubOrder = getSellerSubOrder(order, shop.id);
      return {
        orderId: order.id,
        buyerUserId: order.userId,
        buyer: buyer
          ? {
              id: buyer.id,
              userName: buyer.userName,
              email: buyer.email,
              profilePhoto: buyer.profilePhoto || "",
            }
          : null,
        address: order.address?.address || null,
        city: order.address?.city || null,
        phone: order.address?.phone || null,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        paymentId: order.paymentId,
        payerId: order.payerId,
        totalAmount: order.totalAmount,
        platformFeePercent: order.platformFeePercent,
        orderDate: order.orderDate,
        mySubOrder: mySubOrder
          ? {
              id: mySubOrder.id,
              shopId: mySubOrder.shopId,
              shopName: mySubOrder.shopName,
              subTotal: mySubOrder.subTotal,
              deliveryFee: mySubOrder.deliveryFee,
              commission: mySubOrder.commission,
              netPayout: mySubOrder.netPayout,
              status: mySubOrder.status,
              items: mySubOrder.items || [],
            }
          : null,
      };
    });

    const total = await prisma.order.count({ where: whereCondition });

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

    const sellerAllowedStatuses = ["processing", "shipped", "cancelled"];
    if (!sellerAllowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Sellers can only set status to: ${sellerAllowedStatuses.join(", ")}.`,
      });
    }

    const shop = await prisma.shop.findUnique({
      where: { sellerId: req.user.id },
    });
    if (!shop) {
      return res.status(404).json({ success: false, message: "Shop not found." });
    }

    const order = await prisma.order.findUnique({
      where: { id: Number(orderId) },
      include: { subOrders: { include: { items: true } } },
    });
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    const subOrder = order.subOrders.find((s) => s.id === Number(subOrderId));
    if (!subOrder || subOrder.shopId !== shop.id) {
      return res.status(403).json({
        success: false,
        message: "This sub-order does not belong to your shop.",
      });
    }

    await prisma.subOrder.update({
      where: { id: subOrder.id },
      data: { status },
    });

    await prisma.order.update({
      where: { id: order.id },
      data: { orderUpdateDate: new Date() },
    });

    if (status === "shipped") {
      try {
        const items = subOrder.items || [];
        const distanceKm = Math.floor(Math.random() * 80) + 10;
        const requiredVehicleType = items.length > 5 ? "car" : "motorcycle";

        const deliveryJob = await prisma.deliveryJob.create({
          data: {
            postedById: shop.sellerId,
            posterType: "seller",
            jobType: "order_delivery",
            orderId: order.id,
            subOrderId: subOrder.id,
            itemTitle: `Order #${String(order.id).padStart(8, "0").toUpperCase()} sub-order shipment`,
            itemType: "general",
            itemDescription: `Delivery of ${items.length} product(s) from shop: ${shop.shopName}.`,
            distanceKm,
            estimatedDays: 1,
            requiredVehicleType,
            payout: subOrder.deliveryFee || 500,
            payoutMethod: order.paymentMethod === "cod" ? "cod" : "telebirr",
            status: "posted",
            locations: {
              create: [
                {
                  locationType: "pickup",
                  address: shop.address || "Shop Origin",
                  city: shop.city || "Addis Ababa",
                },
                {
                  locationType: "delivery",
                  address: order.address?.address || "Customer Destination",
                  city: order.address?.city || "Addis Ababa",
                },
              ],
            },
            contractTerms: {
              create: {
                liability: "50% liability on damage",
                agentLiabilityPercent: 50,
                unreachablePlan: "Return to shop or local Hachaaluu Protocols delivery center.",
              },
            },
            trackingLogs: {
              create: [
                {
                  status: "posted",
                  note: "Sub-order marked shipped. Auto-posted logistics job to delivery marketplace.",
                  location: shop.address || "Shop Origin",
                  updatedBy: "system",
                },
              ],
            },
          },
        });
        console.log(`[Auto-Job] DeliveryJob created for order: ${order.id}`);
      } catch (autoErr) {
        console.error("Auto-job creation failed:", autoErr.message);
      }
    }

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

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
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

    const existingProfile = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });

    const profileData = {};
    if (profileImage !== undefined) profileData.profileImage = profileImage;
    if (logo !== undefined) profileData.logo = logo;

    if (existingProfile) {
      await prisma.sellerProfile.update({
        where: { userId: req.user.id },
        data: profileData,
      });
    } else {
      await prisma.sellerProfile.create({
        data: { userId: req.user.id, ...profileData },
      });
    }

    const updatedProfile = await prisma.sellerProfile.findUnique({
      where: { userId: req.user.id },
    });

    res.status(200).json({
      success: true,
      message: "Seller profile images updated successfully.",
      data: {
        profileImage: updatedProfile?.profileImage || "",
        logo: updatedProfile?.logo || "",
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
   including profileImage and logo stored in SellerProfile.
───────────────────────────────────────────────────────────── */
const getSellerProfileDetails = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        userName: true,
        email: true,
        role: true,
        sellerProfile: true,
      },
    });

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
        sellerInfo: user.sellerProfile,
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
───────────────────────────────────────────────────────────── */
const getDispatchableOrders = async (req, res) => {
  try {
    const shop = await prisma.shop.findUnique({
      where: { sellerId: req.user.id },
    });
    if (!shop) {
      return res.status(404).json({ success: false, message: "Shop not found." });
    }

    const dispatchableStatuses = [
      "pending",
      "processing",
      "shipped",
      "in_transit",
    ];

    const orders = await prisma.order.findMany({
      where: {
        subOrders: {
          some: {
            shopId: shop.id,
            status: { in: dispatchableStatuses },
          },
        },
      },
      include: {
        subOrders: {
          include: { items: true },
        },
      },
      orderBy: { orderDate: "desc" },
    });

    const subOrderIds = [];
    for (const order of orders) {
      const sub = getSellerSubOrder(order, shop.id);
      if (sub?.id) subOrderIds.push(sub.id);
    }
    const existingJobs = subOrderIds.length
      ? await prisma.deliveryJob.findMany({
          where: {
            subOrderId: { in: subOrderIds },
            status: { not: "cancelled" },
          },
          select: { subOrderId: true },
        })
      : [];
    const blockedSubOrders = new Set(
      existingJobs.map((j) => j.subOrderId)
    );

    const buyerIds = [...new Set(orders.map((o) => o.userId).filter(Boolean))];
    const buyers = await prisma.user.findMany({
      where: { id: { in: buyerIds } },
      select: { id: true, userName: true, email: true, profilePhoto: true },
    });
    const buyerById = Object.fromEntries(buyers.map((b) => [b.id, b]));

    const pickup = {
      city: shop.city || "",
      region: shop.region || "",
      address: [
        shop.address,
        shop.city,
        shop.region,
      ]
        .filter(Boolean)
        .join(", "),
    };

    const result = [];
    let skippedHasJob = 0;
    let skippedHasAgent = 0;
    for (const order of orders) {
      const sub = getSellerSubOrder(order, shop.id);
      if (!sub || !sub.id) continue;
      if (!dispatchableStatuses.includes(sub.status)) continue;
      if (blockedSubOrders.has(sub.id)) {
        skippedHasJob += 1;
        continue;
      }
      if (sub.deliveryAgentId) {
        skippedHasAgent += 1;
        continue;
      }

      const buyer = buyerById[order.userId] || null;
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
        orderId: order.id,
        subOrderId: sub.id,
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
              id: buyer.id,
              userName: buyer.userName,
              email: buyer.email,
              profilePhoto: buyer.profilePhoto || "",
            }
          : null,
        addressInfo: {
          address: order.address?.address || "",
          city: order.address?.city || "",
          phone: order.address?.phone || "",
          notes: order.address?.notes || "",
        },
        pickup,
      });
    }

    console.log(
      `[getDispatchableOrders] sellerId=${req.user.id} matched=${orders.length} ` +
        `returned=${result.length} skippedHasJob=${skippedHasJob} skippedHasAgent=${skippedHasAgent}`
    );

    return res.status(200).json({
      success: true,
      data: result,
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
