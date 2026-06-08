const express = require("express");

const {
  getAllOrdersOfAllUsers,
  getOrderDetailsForAdmin,
  updateOrderStatus,
} = require("../../controllers/admin/order-controller");

const {
  forceReleaseEscrow,
  refundBuyer,
  openOrResolveDispute,
} = require("../../controllers/admin/dispute-controller");

const {
  authMiddleware,
  requireRole,
} = require("../../controllers/auth/auth-controller");

const router = express.Router();

// All admin order endpoints — including the privileged dispute/payout
// overrides — require an authenticated admin or superadmin. The legacy
// list/details/update routes previously had NO guard; they now do.
router.use(authMiddleware, requireRole(["admin", "superadmin"]));

router.get("/get", getAllOrdersOfAllUsers);
router.get("/details/:id", getOrderDetailsForAdmin);
router.put("/update/:id", updateOrderStatus);

// Privileged transaction overrides — all log to AuditLog.
router.post("/:orderId/sub/:subOrderId/force-release", forceReleaseEscrow);
router.post("/:orderId/sub/:subOrderId/refund", refundBuyer);
router.post("/:orderId/dispute", openOrResolveDispute);

module.exports = router;
