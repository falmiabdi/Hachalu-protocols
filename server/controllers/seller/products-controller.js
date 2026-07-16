const prisma = require("../../lib/prisma");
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
    const shopId = req.shop.id;
    const { category, stockStatus, page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const whereCondition = { shopId };
    if (category) whereCondition.category = category;
    if (stockStatus) whereCondition.stockStatus = stockStatus;

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where: whereCondition,
        orderBy: { createdAt: "desc" },
        skip,
        take: parseInt(limit),
      }),
      prisma.product.count({ where: whereCondition }),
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
   Creates a product and links it to the seller's shop.

   stockStatus is computed from totalStock:
     0          → out_of_stock
     1–9        → low_stock
     10+        → in_stock
───────────────────────────────────────────────────────────── */
const addSellerProduct = async (req, res) => {
  try {
    const shopId = req.shop.id;

    const {
      image,
      title,
      description,
      category,
      brand,
      price,
      salePrice,
      totalStock,
      deliveryAvailable = true,
      estimatedDays = 3,
      deliveryFee = 0,
      pickupAvailable = false,
    } = req.body;

    if (!title || price === undefined) {
      return res.status(400).json({
        success: false,
        message: "title and price are required.",
      });
    }

    const stock = parseInt(totalStock) || 0;
    let stockStatus = "in_stock";
    if (stock === 0) stockStatus = "out_of_stock";
    else if (stock < 10) stockStatus = "low_stock";

    const newProduct = await prisma.product.create({
      data: {
        image: image || null,
        title,
        description: description || null,
        category: category || null,
        brand: brand || null,
        price: parseFloat(price),
        salePrice: salePrice ? parseFloat(salePrice) : null,
        totalStock: stock,
        stockStatus,
        shopId,
        deliveryAvailable,
        deliveryEstimatedDays: parseInt(estimatedDays),
        deliveryFee: parseFloat(deliveryFee),
        pickupAvailable,
      },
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
   verified via shopId matching the seller's shop.
   stockStatus is recomputed if totalStock changes.
───────────────────────────────────────────────────────────── */
const editSellerProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const shopId = req.shop.id;

    const product = await prisma.product.findUnique({ where: { id: Number(id) } });
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    if (product.shopId !== shopId) {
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

    const updateData = {};
    if (image !== undefined) updateData.image = image;
    if (title) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (category) updateData.category = category;
    if (brand !== undefined) updateData.brand = brand;
    if (price !== undefined) updateData.price = parseFloat(price);
    if (salePrice !== undefined) updateData.salePrice = salePrice === "" ? 0 : parseFloat(salePrice);

    if (totalStock !== undefined) {
      const stock = parseInt(totalStock);
      updateData.totalStock = stock;
      if (stock === 0) updateData.stockStatus = "out_of_stock";
      else if (stock < 10) updateData.stockStatus = "low_stock";
      else updateData.stockStatus = "in_stock";
    }

    if (deliveryAvailable !== undefined) updateData.deliveryAvailable = deliveryAvailable;
    if (estimatedDays !== undefined) updateData.deliveryEstimatedDays = parseInt(estimatedDays);
    if (deliveryFee !== undefined) updateData.deliveryFee = parseFloat(deliveryFee);
    if (pickupAvailable !== undefined) updateData.pickupAvailable = pickupAvailable;

    const updatedProduct = await prisma.product.update({
      where: { id: Number(id) },
      data: updateData,
    });

    res.status(200).json({
      success: true,
      message: "Product updated.",
      data: updatedProduct,
    });
  } catch (e) {
    console.error("[editSellerProduct]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ─────────────────────────────────────────────────────────────
   DELETE PRODUCT (Seller)
   Removes the product. Only the owning seller can delete.
   FK on CartItem/ProductReview will cascade or reject.
───────────────────────────────────────────────────────────── */
const deleteSellerProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const shopId = req.shop.id;

    const product = await prisma.product.findUnique({ where: { id: Number(id) } });
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    if (product.shopId !== shopId) {
      return res.status(403).json({
        success: false,
        message: "You do not own this product.",
      });
    }

    await prisma.product.delete({ where: { id: Number(id) } });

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
