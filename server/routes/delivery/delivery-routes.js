const express = require("express");
const {
  authMiddleware,
  requireRole,
} = require("../../controllers/auth/auth-controller");
const {
  getAvailableOrders,
  assignOrder,
  getMyActiveOrders,
  updateTracking,
  getAgentEarnings,
} = require("../../controllers/delivery/tracking-controller");

const router = express.Router();

/*
 * All delivery routes require:
 *   1. authMiddleware    — valid JWT
 *   2. requireRole("delivery_agent") — only agents (+ superadmin) pass
 */
router.use(authMiddleware, requireRole("delivery_agent"));

/* ── AVAILABLE ORDERS ───────────────────────────────────────── */

/*
 * GET /api/delivery/available
 * Lists shipped sub-orders without an assigned delivery agent.
 * Delivery agents browse this to find orders to accept.
 * Query params: ?page=1&limit=20
 */
router.get("/available", getAvailableOrders);

/* ── ORDER ASSIGNMENT ───────────────────────────────────────── */

/*
 * POST /api/delivery/assign
 * Delivery agent self-assigns a sub-order.
 * Advances status from 'shipped' → 'in_transit'.
 * Body: { orderId, subOrderId }
 */
router.post("/assign", assignOrder);

/* ── ACTIVE ORDERS ──────────────────────────────────────────── */

/*
 * GET /api/delivery/my-orders
 * Lists all sub-orders currently in_transit for this agent.
 * Used for the agent's live delivery dashboard.
 */
router.get("/my-orders", getMyActiveOrders);

/* ── TRACKING UPDATES ───────────────────────────────────────── */

/*
 * PUT /api/delivery/tracking
 * Delivery agent updates tracking status and/or location.
 * On status 'delivered': triggers escrow release on the parent order.
 * Body: { orderId, subOrderId, status, currentLocation?, note? }
 */
router.put("/tracking", updateTracking);

/* ── EARNINGS ───────────────────────────────────────────────── */

/*
 * GET /api/delivery/earnings
 * Returns the agent's delivery history and total earnings.
 */
router.get("/earnings", getAgentEarnings);

module.exports = router;
