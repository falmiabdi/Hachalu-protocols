const { imageUploadUtil } = require("../../helpers/cloudinary");
const prisma = require("../../lib/prisma");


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

    const newlyCreatedProduct = await prisma.product.create({
      data: {
        image: image || undefined,
        title: title.trim(),
        description: description ? description.trim() : undefined,
        category: category ? category.trim() : undefined,
        brand: brand ? brand.trim() : undefined,
        price: priceNum,
        salePrice: salePriceNum,
        totalStock: totalStockNum,
        averageReview: averageReviewNum,
      },
    });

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
    const listOfProducts = await prisma.product.findMany();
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

    const findProduct = await prisma.product.findUnique({
      where: { id: Number(id) },
    });
    if (!findProduct)
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });

    const updatedProduct = await prisma.product.update({
      where: { id: Number(id) },
      data: {
        title: title || findProduct.title,
        description: description || findProduct.description,
        category: category || findProduct.category,
        brand: brand || findProduct.brand,
        price: price === "" ? 0 : price || findProduct.price,
        salePrice: salePrice === "" ? 0 : salePrice || findProduct.salePrice,
        totalStock: totalStock || findProduct.totalStock,
        image: image || findProduct.image,
        averageReview: averageReview || findProduct.averageReview,
      },
    });

    res.status(200).json({
      success: true,
      data: updatedProduct,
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

    try {
      await prisma.product.delete({
        where: { id: Number(id) },
      });
    } catch (deleteErr) {
      if (deleteErr.code === "P2025") {
        return res.status(404).json({
          success: false,
          message: "Product not found",
        });
      }
      throw deleteErr;
    }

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
