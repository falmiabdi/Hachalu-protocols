const express = require("express");
const {
  authMiddleware,
  requireRole,
  requireVerifiedSeller,
} = require("../../controllers/auth/auth-controller");
const {
  getShopProfile,
  updateShopProfile,
  uploadShopImage,
  getSellerDashboard,
  getSellerOrders,
  getDispatchableOrders,
  updateSubOrderStatus,
  updateSellerProfileImage,
  getSellerProfileDetails,
} = require("../../controllers/seller/shop-controller");
const {
  uploadProductImage,
  getSellerProducts,
  addSellerProduct,
  editSellerProduct,
  deleteSellerProduct,
} = require("../../controllers/seller/products-controller");
const { upload } = require("../../helpers/cloudinary");

const router = express.Router();

/*
 * All seller routes require:
 *   1. authMiddleware  — valid JWT
 *   2. requireRole("seller") — only sellers (and superadmin) pass
 */
router.use(authMiddleware, requireRole("seller"));

/* ── SHOP PROFILE ──────────────────────────────────────────── */

/*
 * GET /api/seller/shop
 * Returns the seller's shop profile.
 * Used by the seller dashboard on mount.
 */
router.get("/shop", getShopProfile);

/*
 * PUT /api/seller/shop
 * Update shop profile (name, description, location, etc.)
 * Does NOT require shop to be verified — sellers need to fill
 * in their profile before admin can approve it.
 */
router.put("/shop", updateShopProfile);

/*
 * POST /api/seller/shop/upload-image
 * Upload a shop logo or banner image to Cloudinary.
 * Returns the image URL. Seller then saves it via PUT /shop.
 */
router.post(
  "/shop/upload-image",
  upload.single("my_file"),
  uploadShopImage
);

/*
 * GET /api/seller/profile-details
 * Fetch the seller's profile information including logo and profileImage
 * from the User model's sellerInfo.
 */
router.get("/profile-details", getSellerProfileDetails);

/*
 * PUT /api/seller/profile-image
 * Update the seller's profile image and logo in the User model.
 * Body: { profileImage: "url", logo: "url" }
 */
router.put("/profile-image", updateSellerProfileImage);

/* ── DASHBOARD & ANALYTICS ─────────────────────────────────── */

/*
 * GET /api/seller/dashboard
 * Returns aggregated metrics: product count, order volume,
 * revenue, status breakdown, and recent orders.
 */
router.get("/dashboard", getSellerDashboard);

/* ── SELLER ORDERS ─────────────────────────────────────────── */

/*
 * GET /api/seller/orders
 * Lists all parent orders containing this seller's sub-orders.
 * Query params: ?status=processing&page=1&limit=20
 */
router.get("/orders", getSellerOrders);

/*
 * GET /api/seller/orders/dispatchable
 * Sub-orders the seller can post as a delivery dispatch right now
 * (status pending/processing/shipped, no active DeliveryJob already
 * covering them, no agent assigned yet). Backs the order-picker
 * grid that opens when the seller clicks "Post Dispatch".
 */
router.get("/orders/dispatchable", getDispatchableOrders);

/*
 * PUT /api/seller/orders/:orderId/sub/:subOrderId/status
 * Seller advances their sub-order status.
 * Allowed: pending→processing, processing→shipped, →cancelled.
 */
router.put(
  "/orders/:orderId/sub/:subOrderId/status",
  updateSubOrderStatus
);

/* ── SELLER PRODUCTS ───────────────────────────────────────── */
/*
 * Product routes additionally require requireVerifiedSeller:
 * Unverified shops cannot list or manage products (buyers
 * would never see them anyway, but we block at API level too).
 */

/*
 * POST /api/seller/products/upload-image
 * Uploads a product image to Cloudinary. Returns the URL.
 * Does NOT require verification — sellers can upload images before verification.
 * Verification is enforced on actual product creation (POST /products).
 */
router.post(
  "/products/upload-image",
  upload.single("my_file"),
  uploadProductImage
);

/*
 * GET /api/seller/products
 * Lists all products belonging to this seller's shop.
 * Query params: ?category=electronics&stockStatus=low_stock&page=1
 */
router.get("/products", requireVerifiedSeller, getSellerProducts);

/*
 * POST /api/seller/products
 * Creates a new product listing for this seller's shop.
 */
router.post("/products", requireVerifiedSeller, addSellerProduct);

/*
 * PUT /api/seller/products/:id
 * Edits a product — ownership verified inside controller.
 */
router.put("/products/:id", requireVerifiedSeller, editSellerProduct);

/*
 * DELETE /api/seller/products/:id
 * Deletes a product — ownership verified inside controller.
 */
router.delete("/products/:id", requireVerifiedSeller, deleteSellerProduct);

module.exports = router;
