const User = require("../../models/User");

/* ── Get the buyer's wishlist (populated products) ───────────── */
const getWishlist = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate({
      path: "wishlist",
      populate: { path: "seller", select: "shopName" },
    });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }
    res.status(200).json({ success: true, data: user.wishlist || [] });
  } catch (e) {
    console.error("[getWishlist]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ── Add a product to the wishlist (idempotent) ──────────────── */
const addToWishlist = async (req, res) => {
  try {
    const { productId } = req.body;
    if (!productId) {
      return res.status(400).json({ success: false, message: "productId is required." });
    }
    await User.findByIdAndUpdate(req.user.id, {
      $addToSet: { wishlist: productId },
    });
    const user = await User.findById(req.user.id).select("wishlist");
    res.status(200).json({ success: true, data: user.wishlist });
  } catch (e) {
    console.error("[addToWishlist]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ── Remove a product from the wishlist ──────────────────────── */
const removeFromWishlist = async (req, res) => {
  try {
    const { productId } = req.params;
    await User.findByIdAndUpdate(req.user.id, {
      $pull: { wishlist: productId },
    });
    const user = await User.findById(req.user.id).select("wishlist");
    res.status(200).json({ success: true, data: user.wishlist });
  } catch (e) {
    console.error("[removeFromWishlist]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

module.exports = { getWishlist, addToWishlist, removeFromWishlist };
