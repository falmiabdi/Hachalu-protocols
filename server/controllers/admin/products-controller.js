const { imageUploadUtil } = require("../../helpers/cloudinary");
const Product = require("../../models/Product");


const handleImageUpload = async (req, res) => {
  try {
    if (!req.file) {
      console.error("No file in request", { headers: req.headers, body: req.body });
      return res.status(400).json({
        success: false,
        message:
          "No file uploaded. Ensure the request is multipart/form-data and the field name is 'my_file'.",
      });
    }

    const b64 = Buffer.from(req.file.buffer).toString("base64");
    const url = "data:" + req.file.mimetype + ";base64," + b64;

    let result;
    try {
      result = await imageUploadUtil(url);
    } catch (uploadErr) {
      console.error("Cloudinary upload failed:", uploadErr);
      return res.status(502).json({
        success: false,
        message: "Image upload failed: " + (uploadErr.message || uploadErr.toString()),
      });
    }
    res.json({
      success: true,
      result,
    });
  } catch (error) {
    console.error("handleImageUpload error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};
//add a new product
const addProduct = async (req, res) => {
  try {
    const {
      image,
      title,
      description,
      category,
      brand,
      price,
      salePrice,
      totalStock,
      averageReview,
    } = req.body;

    // Validate required fields
    if (!title || title.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Title is required",
      });
    }
    if (price == null || price === "" || isNaN(parseFloat(price))) {
      return res.status(400).json({
        success: false,
        message: "Price is required and must be a valid number",
      });
    }
    // Ensure numeric fields are numbers
    const priceNum = parseFloat(price);
    const totalStockNum = parseInt(totalStock, 10);
    const salePriceNum = salePrice == null || salePrice === "" ? null : parseFloat(salePrice);
    const averageReviewNum = averageReview == null || averageReview === "" ? null : parseFloat(averageReview);

    if (priceNum < 0) {
      return res.status(400).json({
        success: false,
        message: "Price must be non-negative",
      });
    }
    if (totalStockNum < 0) {
      return res.status(400).json({
        success: false,
        message: "Total stock must be non-negative",
      });
    }
    if (salePriceNum != null && salePriceNum < 0) {
      return res.status(400).json({
        success: false,
        message: "Sale price must be non-negative",
      });
    }
    if (averageReviewNum != null && (averageReviewNum < 0 || averageReviewNum > 5)) {
      return res.status(400).json({
        success: false,
        message: "Average review must be between 0 and 5",
      });
    }

    const newlyCreatedProduct = new Product({
      image,
      title: title.trim(),
      description: description ? description.trim() : null,
      category: category ? category.trim() : null,
      brand: brand ? brand.trim() : null,
      price: priceNum,
      salePrice: salePriceNum,
      totalStock: totalStockNum,
      averageReview: averageReviewNum,
    });

    await newlyCreatedProduct.save();
    res.status(201).json({
      success: true,
      data: newlyCreatedProduct,
    });
  } catch (e) {
    console.error("Error adding product:", e);
    res.status(500).json({
      success: false,
      message: "Error occurred while adding product",
      // Include error message in development
      ...(process.env.NODE_ENV !== "production" && { error: e.message }),
    });
  }
};

//fetch all products

const fetchAllProducts = async (req, res) => {
  try {
    const listOfProducts = await Product.find({});
    res.status(200).json({
      success: true,
      data: listOfProducts,
    });
  } catch (e) {
    console.log(e);
    res.status(500).json({
      success: false,
      message: "Error occured",
    });
  }
};

//edit a product
const editProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      image,
      title,
      description,
      category,
      brand,
      price,
      salePrice,
      totalStock,
      averageReview,
    } = req.body;

    let findProduct = await Product.findById(id);
    if (!findProduct)
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });

    findProduct.title = title || findProduct.title;
    findProduct.description = description || findProduct.description;
    findProduct.category = category || findProduct.category;
    findProduct.brand = brand || findProduct.brand;
    findProduct.price = price === "" ? 0 : price || findProduct.price;
    findProduct.salePrice =
      salePrice === "" ? 0 : salePrice || findProduct.salePrice;
    findProduct.totalStock = totalStock || findProduct.totalStock;
    findProduct.image = image || findProduct.image;
    findProduct.averageReview = averageReview || findProduct.averageReview;

    await findProduct.save();
    res.status(200).json({
      success: true,
      data: findProduct,
    });
  } catch (e) {
    console.log(e);
    res.status(500).json({
      success: false,
      message: "Error occured",
    });
  }
};

//delete a product
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findByIdAndDelete(id);

    if (!product)
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });

    res.status(200).json({
      success: true,
      message: "Product delete successfully",
    });
  } catch (e) {
    console.log(e);
    res.status(500).json({
      success: false,
      message: "Error occured",
    });
  }
};

module.exports = {
  handleImageUpload,
  addProduct,
  fetchAllProducts,
  editProduct,
  deleteProduct,
};
