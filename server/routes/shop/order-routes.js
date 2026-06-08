const express = require("express");

const {
  createOrder,
  getAllOrdersByUser,
  getOrderDetails,
  capturePayment,
} = require("../../controllers/shop/order-controller");

const {
  confirmReceipt,
  getConfirmationState,
} = require("../../controllers/shop/confirmation-controller");

const { authMiddleware } = require("../../controllers/auth/auth-controller");

const router = express.Router();

router.post("/create", createOrder);
router.post("/capture", capturePayment);
router.get("/list/:userId", getAllOrdersByUser);
router.get("/details/:id", getOrderDetails);

// Buyer confirmation of receipt — closes the escrow gate. authMiddleware
// is required so the controller can verify req.user.id === order.userId.
router.get(
  "/:orderId/sub/:subOrderId/confirmation",
  authMiddleware,
  getConfirmationState
);
router.post(
  "/:orderId/sub/:subOrderId/confirm",
  authMiddleware,
  confirmReceipt
);

module.exports = router;
