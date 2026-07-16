const prisma = require("../../lib/prisma");

const addProductReview = async (req, res) => {
  try {
    const { productId, userId, userName, reviewMessage, reviewValue } =
      req.body;

    // Verify the user has an order containing this product
    const order = await prisma.order.findFirst({
      where: {
        userId: Number(userId),
        legacyItems: {
          some: { productId: String(productId) },
        },
      },
    });

    if (!order) {
      return res.status(403).json({
        success: false,
        message: "You need to purchase product to review it.",
      });
    }

    const checkExistingReview = await prisma.productReview.findFirst({
      where: { productId: Number(productId), userId: String(userId) },
    });

    if (checkExistingReview) {
      return res.status(400).json({
        success: false,
        message: "You already reviewed this product!",
      });
    }

    const newReview = await prisma.productReview.create({
      data: {
        productId: Number(productId),
        userId: String(userId),
        userName,
        reviewMessage: reviewMessage || null,
        reviewValue: reviewValue != null ? parseFloat(reviewValue) : null,
      },
    });

    // Recompute average review
    const reviews = await prisma.productReview.findMany({
      where: { productId: Number(productId) },
    });
    const totalReviewsLength = reviews.length;
    const averageReview =
      reviews.reduce((sum, reviewItem) => sum + (reviewItem.reviewValue || 0), 0) /
      totalReviewsLength;

    await prisma.product.update({
      where: { id: Number(productId) },
      data: { averageReview },
    });

    res.status(201).json({
      success: true,
      data: newReview,
    });
  } catch (e) {
    console.log(e);
    res.status(500).json({
      success: false,
      message: "Error",
    });
  }
};

const getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;

    const reviews = await prisma.productReview.findMany({
      where: { productId: Number(productId) },
    });
    res.status(200).json({
      success: true,
      data: reviews,
    });
  } catch (e) {
    console.log(e);
    res.status(500).json({
      success: false,
      message: "Error",
    });
  }
};

module.exports = { addProductReview, getProductReviews };
