const Shop = require("../../models/Shop");

const getAllShops = async (req, res) => {
  try {
    const shops = await Shop.find().populate("sellerId", "userName email");
    res.status(200).json({ success: true, shops });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const updateShopStatus = async (req, res) => {
  try {
    const { shopId } = req.params;
    const { status } = req.body;
    
    const allowed = ["active", "inactive", "pending"];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status" });
    }

    const shop = await Shop.findByIdAndUpdate(shopId, { status }, { new: true });
    if (!shop) return res.status(404).json({ success: false, message: "Shop not found" });
    
    res.status(200).json({ success: true, shop });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { getAllShops, updateShopStatus };
