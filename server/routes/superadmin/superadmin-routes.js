const express = require("express");
const {
  authMiddleware,
  requireRole,
} = require("../../controllers/auth/auth-controller");
const {
  getPlatformStats,
  getPendingShops,
  reviewShop,
  getAllAdmins,
  createAdmin,
  getPlatformConfig,
  updatePlatformConfig,
} = require("../../controllers/superadmin/platform-controller");

const router = express.Router();

/*
 * All superadmin routes require:
 *   1. authMiddleware  — valid JWT
 *   2. requireRole("superadmin") — ONLY superadmin passes
 *      (requireRole does NOT auto-include 'admin' here)
 */
router.use(authMiddleware, requireRole(["superadmin"]));

/* ── PLATFORM DASHBOARD ─────────────────────────────────────── */

/*
 * GET /api/superadmin/stats
 * High-level platform metrics: user counts, revenue,
 * order breakdown, pending shop verifications.
 */
router.get("/stats", getPlatformStats);

/* ── SHOP VERIFICATION QUEUE ───────────────────────────────── */

/*
 * GET /api/superadmin/shops
 * Lists shops pending admin review.
 * Query params: ?status=pending&page=1&limit=20
 *               status can also be 'verified' or 'rejected'
 */
router.get("/shops", getPendingShops);

/*
 * PUT /api/superadmin/shops/:shopId/review
 * Approves or rejects a shop.
 * Body: { status: 'verified' | 'rejected', rejectionReason?: string }
 * Also syncs User.sellerInfo.isVerified.
 */
router.put("/shops/:shopId/review", reviewShop);

/* ── ADMIN MANAGEMENT ───────────────────────────────────────── */

/*
 * GET /api/superadmin/admins
 * Lists all users with role admin or superadmin.
 */
router.get("/admins", getAllAdmins);

/*
 * POST /api/superadmin/admins
 * Creates a new admin user.
 * Body: { userName, email, password }
 */
router.post("/admins", createAdmin);

/* ── PLATFORM CONFIGURATION ─────────────────────────────────── */

/*
 * GET /api/superadmin/config
 * Returns the singleton PlatformConfig document.
 */
router.get("/config", getPlatformConfig);

/*
 * PUT /api/superadmin/config
 * Updates platform-wide settings (commissions, plans,
 * maintenance mode, payment providers, languages).
 * Body: any subset of PlatformConfig fields.
 */
router.put("/config", updatePlatformConfig);

module.exports = router;
