const express = require("express");
const { authMiddleware, requireRole } = require("../../controllers/auth/auth-controller");
const {
  getAllShops,
  updateShopStatus,
  verifyShop,
  rejectShop,
  getPendingShops,
} = require("../../controllers/admin/admin-shop-controller");
const {
  registerSeller,
  getAllSellers,
  getPendingSellers,
  approveSellerRegistration,
  rejectSellerRegistration,
} = require("../../controllers/admin/seller-registration-controller");
const {
  getAllUsers,
  updateUserRole,
  setBanStatus,
  deleteUser,
  resetUserPassword,
} = require("../../controllers/admin/user-management-controller");
const { getAdminDashboard } = require("../../controllers/admin/dashboard-controller");

const router = express.Router();

/* Apply auth middleware to all admin routes */
router.use(authMiddleware, requireRole("admin"));

/* ── DASHBOARD STATS ─────────────────────────────────────────── */
router.get("/stats", getAdminDashboard);

/* ── SHOP MANAGEMENT ──────────────────────────────────────────── */

/*
 * GET /api/admin/shops
 * Returns all shops with seller info.
 */
router.get("/shops", getAllShops);

/*
 * GET /api/admin/shops/pending
 * Returns shops pending verification.
 */
router.get("/shops/pending", getPendingShops);

/*
 * PUT /api/admin/shops/:shopId/status
 * Updates shop operational status (active/inactive/suspended).
 */
router.put("/shops/:shopId/status", updateShopStatus);

/*
 * PUT /api/admin/shops/:shopId/verify
 * Approves a shop for operation.
 * Sets verificationStatus to "verified".
 */
router.put("/shops/:shopId/verify", verifyShop);

/*
 * PUT /api/admin/shops/:shopId/reject
 * Rejects a shop submission with reason.
 * Sets verificationStatus to "rejected".
 * Body: { rejectionReason: "..." }
 */
router.put("/shops/:shopId/reject", rejectShop);

/* ── SELLER REGISTRATION ─────────────────────────────────────── */

/*
 * POST /api/admin/sellers/register
 * Admin registers a new seller.
 * Body: { email, name, phone, region?, city? }
 * Returns: User ID, Shop ID, email sent confirmation
 */
router.post("/sellers/register", registerSeller);

/*
 * GET /api/admin/sellers
 * Returns all registered sellers with their shop info.
 */
router.get("/sellers", getAllSellers);

/*
 * GET /api/admin/sellers/pending
 * Returns seller self-registrations awaiting admin approval.
 */
router.get("/sellers/pending", getPendingSellers);

/*
 * PUT /api/admin/sellers/:userId/approve
 * Approves a pending seller registration and activates the shop stub.
 */
router.put("/sellers/:userId/approve", approveSellerRegistration);

/*
 * PUT /api/admin/sellers/:userId/reject
 * Rejects a pending seller registration with a reason.
 * Body: { reason: "..." }
 */
router.put("/sellers/:userId/reject", rejectSellerRegistration);

/* ── USER MANAGEMENT ─────────────────────────────────────────── */
router.get("/users", getAllUsers);
router.put("/users/:userId/role", updateUserRole);
router.put("/users/:userId/ban", setBanStatus);
router.put("/users/:userId/reset-password", resetUserPassword);
router.delete("/users/:userId", deleteUser);

module.exports = router;
