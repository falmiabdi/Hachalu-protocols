const prisma = require("../../lib/prisma");
const { sendEmail, emailTemplates } = require("../../helpers/email");
const { appUrls } = require("../../config/app-urls");

const getAllShops = async (req, res) => {
  try {
    const rawShops = await prisma.shop.findMany({
      include: {
        seller: {
          select: {
            id: true,
            userName: true,
            email: true,
            role: true,
            createdAt: true,
            updatedAt: true,
            sellerProfile: true,
          },
        },
        verifiedBy: {
          select: { id: true, userName: true, email: true },
        },
      },
      orderBy: [{ profileSubmittedDate: "desc" }, { createdAt: "desc" }],
    });

    const shops = rawShops.map(({ seller, verifiedBy, ...rest }) => ({
      ...rest,
      sellerId: seller || rest.sellerId,
      verifiedBy: verifiedBy || rest.verifiedById,
    }));

    res.status(200).json({ success: true, shops });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const updateShopStatus = async (req, res) => {
  try {
    const { shopId } = req.params;
    const { status } = req.body;

    const allowed = ["active", "inactive", "suspended"];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }

    let shop;
    try {
      shop = await prisma.shop.update({
        where: { id: Number(shopId) },
        data: { status },
        include: {
          seller: {
            select: { id: true, userName: true, email: true, role: true },
          },
          verifiedBy: {
            select: { id: true, userName: true, email: true },
          },
        },
      });
    } catch (err) {
      if (err.code === "P2025") {
        return res.status(404).json({ success: false, message: "Shop not found" });
      }
      throw err;
    }

    res.status(200).json({ success: true, shop });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/* ─────────────────────────────────────────────────────────────
   VERIFY SHOP
   Admin approves a seller's shop for operation.
   Updates verificationStatus to "verified" and sends email.
───────────────────────────────────────────────────────────── */
const verifyShop = async (req, res) => {
  try {
    const { shopId } = req.params;
    const adminId = req.user?.id;

    if (!adminId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Admin ID required.",
      });
    }

    const shop = await prisma.shop.findUnique({
      where: { id: Number(shopId) },
      include: {
        seller: {
          include: { sellerProfile: true },
        },
      },
    });
    if (!shop) {
      return res.status(404).json({
        success: false,
        message: "Shop not found.",
      });
    }

    if (shop.verificationStatus === "verified") {
      return res.status(400).json({
        success: false,
        message: "This shop is already verified.",
      });
    }

    // Update shop
    const updatedShop = await prisma.shop.update({
      where: { id: Number(shopId) },
      data: {
        verificationStatus: "verified",
        rejectionReason: "",
        verificationApprovedDate: new Date(),
        verifiedById: adminId,
      },
    });

    await prisma.sellerProfile.update({
      where: { userId: shop.sellerId },
      data: { isVerified: true },
    });
    console.log(
      `[verifyShop] sellerProfile.isVerified=true | sellerId=${shop.sellerId} | shopId=${shop.id}`
    );

    // Send email to seller
    const seller = shop.seller;
    const dashboardUrl = appUrls.sellerDashboard();

    try {
      const emailHtml = emailTemplates.shopVerified(shop.shopName, dashboardUrl);
      await sendEmail(seller.email, "Congratulations! Your SuitGebeya Shop is Verified", emailHtml);
    } catch (emailError) {
      console.warn("[verifyShop] Email notification failed:", emailError.message);
    }

    res.status(200).json({
      success: true,
      message: "Shop verified successfully.",
      shop: { ...updatedShop, seller: shop.seller, verifiedBy: shop.verifiedBy },
    });
  } catch (e) {
    console.error("[verifyShop]", e);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/* ─────────────────────────────────────────────────────────────
   REJECT SHOP
   Admin rejects a seller's shop with a reason.
   Updates verificationStatus to "rejected" and sends email.
───────────────────────────────────────────────────────────── */
const rejectShop = async (req, res) => {
  try {
    const { shopId } = req.params;
    const { rejectionReason } = req.body;

    if (!rejectionReason || rejectionReason.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Rejection reason is required.",
      });
    }

    const shop = await prisma.shop.findUnique({
      where: { id: Number(shopId) },
      include: {
        seller: {
          include: { sellerProfile: true },
        },
      },
    });
    if (!shop) {
      return res.status(404).json({
        success: false,
        message: "Shop not found.",
      });
    }

    if (shop.verificationStatus === "verified") {
      return res.status(400).json({
        success: false,
        message: "Cannot reject an already verified shop.",
      });
    }

    // Update shop
    const updatedShop = await prisma.shop.update({
      where: { id: Number(shopId) },
      data: {
        verificationStatus: "rejected",
        rejectionReason,
        verificationApprovedDate: null,
        verifiedById: null,
      },
    });

    await prisma.sellerProfile.update({
      where: { userId: shop.sellerId },
      data: { isVerified: false },
    });
    console.log(
      `[rejectShop] sellerProfile.isVerified=false | sellerId=${shop.sellerId} | shopId=${shop.id}`
    );

    // Send email to seller
    const seller = shop.seller;
    const editProfileUrl = appUrls.sellerShop();

    try {
      const emailHtml = emailTemplates.shopRejected(
        shop.shopName,
        rejectionReason,
        editProfileUrl
      );
      await sendEmail(seller.email, "SuitGebeya Shop Verification - Action Required", emailHtml);
    } catch (emailError) {
      console.warn("[rejectShop] Email notification failed:", emailError.message);
    }

    res.status(200).json({
      success: true,
      message: "Shop rejected successfully.",
      shop: { ...updatedShop, seller: shop.seller, verifiedBy: null },
    });
  } catch (e) {
    console.error("[rejectShop]", e);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/* ─────────────────────────────────────────────────────────────
   GET PENDING SHOPS
   Returns shops waiting for verification (status = "pending" or "submitted").
───────────────────────────────────────────────────────────── */
const getPendingShops = async (req, res) => {
  try {
    const rawShops = await prisma.shop.findMany({
      where: {
        verificationStatus: { in: ["pending", "submitted"] },
      },
      include: {
        seller: {
          select: {
            id: true,
            userName: true,
            email: true,
            role: true,
            createdAt: true,
            updatedAt: true,
            sellerProfile: true,
          },
        },
        verifiedBy: {
          select: { id: true, userName: true, email: true },
        },
      },
      orderBy: { profileSubmittedDate: "desc" },
    });

    const shops = rawShops.map(({ seller, verifiedBy, ...rest }) => ({
      ...rest,
      sellerId: seller || rest.sellerId,
      verifiedBy: verifiedBy || rest.verifiedById,
    }));

    res.status(200).json({ success: true, shops });
  } catch (e) {
    console.error("[getPendingShops]", e);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = {
  getAllShops,
  updateShopStatus,
  verifyShop,
  rejectShop,
  getPendingShops
};
