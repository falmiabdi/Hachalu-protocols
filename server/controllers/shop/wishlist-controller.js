const prisma = require("../../lib/prisma");

/* ── Get the buyer's wishlist (populated products) ───────────── */
const getWishlist = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const wishlistEntries = await prisma.userWishlist.findMany({
      where: { userId: req.user.id },
      include: {
        product: {
          include: {
            shop: {
              select: { shopName: true },
            },
          },
        },
      },
    });

    const wishlist = wishlistEntries.map((entry) => entry.product);

    res.status(200).json({ success: true, data: wishlist || [] });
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

    const existing = await prisma.userWishlist.findFirst({
      where: { userId: req.user.id, productId: Number(productId) },
    });

    if (!existing) {
      await prisma.userWishlist.create({
        data: { userId: req.user.id, productId: Number(productId) },
      });
    }

    const userWishlist = await prisma.userWishlist.findMany({
      where: { userId: req.user.id },
      select: { productId: true },
    });

    res.status(200).json({ success: true, data: userWishlist.map((w) => w.productId) });
  } catch (e) {
    console.error("[addToWishlist]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ── Remove a product from the wishlist ──────────────────────── */
const removeFromWishlist = async (req, res) => {
  try {
    const { productId } = req.params;

    await prisma.userWishlist.deleteMany({
      where: { userId: req.user.id, productId: Number(productId) },
    });

    const userWishlist = await prisma.userWishlist.findMany({
      where: { userId: req.user.id },
      select: { productId: true },
    });

    res.status(200).json({ success: true, data: userWishlist.map((w) => w.productId) });
  } catch (e) {
    console.error("[removeFromWishlist]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

module.exports = { getWishlist, addToWishlist, removeFromWishlist };
