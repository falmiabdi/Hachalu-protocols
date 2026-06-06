const Shop = require("../../models/Shop");
const User = require("../../models/User");
const { sendEmail, emailTemplates } = require("../../helpers/email");
const { appUrls } = require("../../config/app-urls");

const getAllShops = async (req, res) => {
  try {
    const shops = await Shop.find()
      .populate("sellerId", "userName email role sellerInfo createdAt updatedAt")
      .populate("verifiedBy", "userName email")
      .sort({ profileSubmittedDate: -1, createdAt: -1 })
      .lean();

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

    const shop = await Shop.findByIdAndUpdate(shopId, { status }, { new: true });
    if (!shop) return res.status(404).json({ success: false, message: "Shop not found" });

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

    const shop = await Shop.findById(shopId).populate("sellerId");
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
    shop.verificationStatus = "verified";
    shop.rejectionReason = "";
    shop.verificationApprovedDate = new Date();
    shop.verifiedBy = adminId;
    await shop.save();

    await User.findByIdAndUpdate(
      shop.sellerId._id,
      { $set: { "sellerInfo.isVerified": true } },
      { new: false }
    );
    console.log(
      `[verifyShop] sellerInfo.isVerified=true | sellerId=${shop.sellerId._id} | shopId=${shop._id}`
    );

    // Send email to seller
    const seller = shop.sellerId;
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
      shop,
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

    const shop = await Shop.findById(shopId).populate("sellerId");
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
    shop.verificationStatus = "rejected";
    shop.rejectionReason = rejectionReason;
    shop.verificationApprovedDate = null;
    shop.verifiedBy = null;
    await shop.save();

    await User.findByIdAndUpdate(
      shop.sellerId._id,
      { $set: { "sellerInfo.isVerified": false } },
      { new: false }
    );
    console.log(
      `[rejectShop] sellerInfo.isVerified=false | sellerId=${shop.sellerId._id} | shopId=${shop._id}`
    );

    // Send email to seller
    const seller = shop.sellerId;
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
      shop,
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
    const shops = await Shop.find({
      verificationStatus: { $in: ["pending", "submitted"] },
    })
      .populate("sellerId", "userName email role sellerInfo createdAt updatedAt")
      .sort({ profileSubmittedDate: -1 })
      .lean();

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
