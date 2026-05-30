const express = require("express");
const { getAllShops, updateShopStatus } = require("../../controllers/admin/admin-shop-controller");

const router = express.Router();

router.get("/shops", getAllShops);
router.put("/shops/:shopId/status", updateShopStatus);

module.exports = router;
