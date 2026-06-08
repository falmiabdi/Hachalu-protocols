const express = require("express");
const {
  submitFeedback,
  getOrderFeedback,
} = require("../../controllers/shop/feedback-controller");
const { authMiddleware } = require("../../controllers/auth/auth-controller");

const router = express.Router();
router.use(authMiddleware);

router.post("/", submitFeedback);
router.get("/:orderId/:subOrderId", getOrderFeedback);

module.exports = router;
