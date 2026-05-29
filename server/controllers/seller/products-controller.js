const Product = require("../../models/Product");
const Shop = require("../../models/Shop");
const { imageUploadUtil } = require("../../helpers/cloudinary");

/* ─────────────────────────────────────────────────────────────
   UPLOAD PRODUCT IMAGE (Seller)
   Identical flow to admin image upload — uses the shared
   Cloudinary helper. Expects multipart/form-data 'my_file'.
───────────────────────────────────────────────────────────── */
const uploadProductImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded.",
      });
    }

    const b64 = Buffer.from(req.file.buffer).toString("base64");
    const url = "data:" + req.file.mimetype + ";base64," + b64;
    const result = await imageUploadUtil(url);

    res.status(200).json({ success: true, result });
  } catch (e) {
    console.error("[uploadProductImage]", e);
    res.status(500).json({ success: false, message: "Image upload failed." });
  }
};

/* ─────────────────────────────────────────────────────────────
   GET SELLER'S PRODUCTS
   Returns all products owned by the authenticated seller's shop.
   Supports pagination and optional filtering by category / status.
───────────────────────────────────────────────────────────── */
const getSellerProducts = async (req, res) => {
  try {
    // req.shop is set by requireVerifiedSeller middleware
    const shopId = req.shop._id;
    const { category, stockStatus, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Build dynamic filter — always scope to this shop
    const filter = { seller: shopId };
    if (category) filter.category = category;
    if (stockStatus) filter.stockStatus = stockStatus;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Product.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: products,
      pagination: { total, page: parseInt(page), limit: parseInt(limit) },
    });
  } catch (e) {
    console.error("[getSellerProducts]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ─────────────────────────────────────────────────────────────
   ADD PRODUCT (Seller)
   Creates a product and automatically links it to the seller's
   shop (seller field). Also registers the product ID in the
   Shop.products array for fast shop-level queries.

   stockStatus is computed from totalStock:
     0          → out_of_stock
     1–9        → low_stock
     10+        → in_stock
───────────────────────────────────────────────────────────── */
const addSellerProduct = async (req, res) => {
  try {
    const shopId = req.shop._id;

    const {
      image,
      title,
      description,
      category,
      brand,
      price,
      salePrice,
      totalStock,
      // Delivery options from seller's product form
      deliveryAvailable = true,
      estimatedDays = 3,
      deliveryFee = 0,
      pickupAvailable = false,
    } = req.body;

    // Validate required fields
    if (!title || price === undefined) {
      return res.status(400).json({
        success: false,
        message: "title and price are required.",
      });
    }

    // Auto-compute stockStatus from totalStock quantity
    const stock = parseInt(totalStock) || 0;
    let stockStatus = "in_stock";
    if (stock === 0) stockStatus = "out_of_stock";
    else if (stock < 10) stockStatus = "low_stock";

    const newProduct = new Product({
      image,
      title,
      description,
      category,
      brand,
      price: parseFloat(price),
      salePrice: salePrice ? parseFloat(salePrice) : undefined,
      totalStock: stock,
      stockStatus,
      seller: shopId,
      deliveryOptions: {
        available: deliveryAvailable,
        estimatedDays: parseInt(estimatedDays),
        deliveryFee: parseFloat(deliveryFee),
        pickupAvailable,
      },
    });

    await newProduct.save();

    // Register product in the shop's products array (for quick shop queries)
    await Shop.findByIdAndUpdate(shopId, {
      $push: { products: newProduct._id },
    });

    res.status(201).json({
      success: true,
      message: "Product listed successfully.",
      data: newProduct,
    });
  } catch (e) {
    console.error("[addSellerProduct]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ─────────────────────────────────────────────────────────────
   EDIT PRODUCT (Seller)
   Sellers can only edit their own products — ownership is
   verified via seller field matching the shop ID.
   stockStatus is recomputed if totalStock changes.
───────────────────────────────────────────────────────────── */
const editSellerProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const shopId = req.shop._id;

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    // Security: ensure this product belongs to the seller's shop
    if (product.seller?.toString() !== shopId.toString()) {
      return res.status(403).json({
        success: false,
        message: "You do not own this product.",
      });
    }

    const {
      image, title, description, category, brand,
      price, salePrice, totalStock,
      deliveryAvailable, estimatedDays, deliveryFee, pickupAvailable,
    } = req.body;

    // Update only provided fields
    if (image !== undefined) product.image = image;
    if (title) product.title = title;
    if (description !== undefined) product.description = description;
    if (category) product.category = category;
    if (brand !== undefined) product.brand = brand;
    if (price !== undefined) product.price = parseFloat(price);
    if (salePrice !== undefined) product.salePrice = salePrice === "" ? 0 : parseFloat(salePrice);

    // Recompute stockStatus when totalStock changes
    if (totalStock !== undefined) {
      const stock = parseInt(totalStock);
      product.totalStock = stock;
      if (stock === 0) product.stockStatus = "out_of_stock";
      else if (stock < 10) product.stockStatus = "low_stock";
      else product.stockStatus = "in_stock";
    }

    // Merge delivery options
    if (deliveryAvailable !== undefined) product.deliveryOptions.available = deliveryAvailable;
    if (estimatedDays !== undefined) product.deliveryOptions.estimatedDays = parseInt(estimatedDays);
    if (deliveryFee !== undefined) product.deliveryOptions.deliveryFee = parseFloat(deliveryFee);
    if (pickupAvailable !== undefined) product.deliveryOptions.pickupAvailable = pickupAvailable;

    await product.save();
    res.status(200).json({
      success: true,
      message: "Product updated.",
      data: product,
    });
  } catch (e) {
    console.error("[editSellerProduct]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ─────────────────────────────────────────────────────────────
   DELETE PRODUCT (Seller)
   Removes the product and cleans up the Shop.products reference.
   Only the owning seller can delete their product.
───────────────────────────────────────────────────────────── */
const deleteSellerProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const shopId = req.shop._id;

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    if (product.seller?.toString() !== shopId.toString()) {
      return res.status(403).json({
        success: false,
        message: "You do not own this product.",
      });
    }

    await product.deleteOne();

    // Clean up reference in Shop.products array
    await Shop.findByIdAndUpdate(shopId, {
      $pull: { products: product._id },
    });

    res.status(200).json({
      success: true,
      message: "Product deleted.",
    });
  } catch (e) {
    console.error("[deleteSellerProduct]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

module.exports = {
  uploadProductImage,
  getSellerProducts,
  addSellerProduct,
  editSellerProduct,
  deleteSellerProduct,
};
