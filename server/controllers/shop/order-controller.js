const Order = require("../../models/Order");
const Cart = require("../../models/Cart");
const Product = require("../../models/Product");
const Shop = require("../../models/Shop");

const { initializeChapaPayment, verifyChapaPayment } = require("../../helpers/chapa");
const { initializeTelebirrPayment } = require("../../helpers/telebirr");

const getPayPalInstance = () => {
  try {
    return require("../../helpers/paypal");
  } catch (err) {
    console.log("PayPal not configured:", err.message);
    return {
      payment: {
        create: (_json, cb) => cb({ message: "PayPal not configured. Set PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET in .env" }),
      },
    };
  }
};

const createOrder = async (req, res) => {
  try {
    const {
      userId,
      cartItems,
      addressInfo,
      orderStatus,
      paymentMethod,
      paymentStatus,
      totalAmount,
      orderDate,
      orderUpdateDate,
      paymentId,
      payerId,
      cartId,
    } = req.body;

    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";

    // ── 1. Group cart items by seller/shop to create SubOrders ── //
    const subOrdersMap = {};
    for (const item of cartItems) {
      // Find product to determine vendor shop
      const productDoc = await Product.findById(item.productId).populate("seller");
      
      // Default fallback values if seller is not defined
      let shopId = "60c72b2f9b1d8b23c4e5f6a1"; // Consistent objectId fallback
      let shopName = "Platform General Store";

      if (productDoc?.seller) {
        if (typeof productDoc.seller === "object" && productDoc.seller._id) {
          shopId = productDoc.seller._id;
          shopName = productDoc.seller.name || "Vendor Store";
        } else {
          shopId = productDoc.seller;
          const shopDoc = await Shop.findById(shopId);
          if (shopDoc) {
            shopName = shopDoc.name || "Vendor Store";
          }
        }
      }

      if (!subOrdersMap[shopId]) {
        subOrdersMap[shopId] = {
          shopId,
          shopName,
          items: [],
          subTotal: 0,
          deliveryFee: 5.0, // Standard delivery fee per vendor slice
          status: "pending",
        };
      }

      const itemPrice = typeof item.price === "string" ? parseFloat(item.price) : item.price;
      subOrdersMap[shopId].items.push({
        productId: item.productId,
        title: item.title,
        image: item.image,
        price: itemPrice,
        quantity: item.quantity,
        sellerId: shopId.toString(),
      });
      subOrdersMap[shopId].subTotal += itemPrice * item.quantity;
    }

    const subOrders = Object.values(subOrdersMap);

    // ── 2. Handle routing based on selected paymentMethod ── //
    if (paymentMethod === "chapa") {
      const txRef = `chapa_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
      
      // Get buyer name from user profile or default
      const User = require("../../models/User");
      const user = await User.findById(userId);
      const email = user?.email || "buyer@marketplace.com";
      const userName = user?.userName || "Buyer";

      const chapaResponse = await initializeChapaPayment({
        amount: totalAmount,
        currency: "ETB",
        email,
        firstName: userName.split(" ")[0] || "Buyer",
        lastName: userName.split(" ")[1] || "Customer",
        txRef,
        callbackUrl: `${process.env.BACKEND_URL || "https://ecomerceapplication.onrender.com"}/api/shop/order/chapa-callback`,
        returnUrl: `${frontendUrl}/shop/payment-success`,
      });

      const newlyCreatedOrder = new Order({
        userId,
        cartId,
        cartItems,
        subOrders,
        addressInfo,
        orderStatus: "pending",
        paymentMethod: "chapa",
        paymentStatus: "pending",
        totalAmount,
        orderDate,
        orderUpdateDate,
        paymentId: txRef,
      });

      await newlyCreatedOrder.save();

      return res.status(201).json({
        success: true,
        approvalURL: chapaResponse.checkout_url || chapaResponse.data?.checkout_url,
        orderId: newlyCreatedOrder._id,
      });

    } else if (paymentMethod === "telebirr") {
      const outTradeNo = `tele_${Date.now()}`;

      const teleResponse = await initializeTelebirrPayment({
        subject: "Marketplace Multi-Vendor Checkout",
        amount: totalAmount,
        outTradeNo,
        returnUrl: `${frontendUrl}/shop/payment-success`,
        notifyUrl: `${process.env.BACKEND_URL || "https://ecomerceapplication.onrender.com"}/api/shop/order/telebirr-callback`,
      });

      const newlyCreatedOrder = new Order({
        userId,
        cartId,
        cartItems,
        subOrders,
        addressInfo,
        orderStatus: "pending",
        paymentMethod: "telebirr",
        paymentStatus: "pending",
        totalAmount,
        orderDate,
        orderUpdateDate,
        paymentId: outTradeNo,
      });

      await newlyCreatedOrder.save();

      return res.status(201).json({
        success: true,
        approvalURL: teleResponse.checkout_url || teleResponse.data?.checkout_url,
        orderId: newlyCreatedOrder._id,
      });

    } else if (paymentMethod === "cod") {
      // Cash on delivery: directly confirm order without redirect
      const newlyCreatedOrder = new Order({
        userId,
        cartId,
        cartItems,
        subOrders: subOrders.map(sub => ({ ...sub, status: "processing" })),
        addressInfo,
        orderStatus: "confirmed",
        paymentMethod: "cod",
        paymentStatus: "pending",
        totalAmount,
        orderDate,
        orderUpdateDate,
      });

      await newlyCreatedOrder.save();

      // Deduct products inventory stock directly
      for (let item of cartItems) {
        let product = await Product.findById(item.productId);
        if (product) {
          product.totalStock = Math.max(0, product.totalStock - item.quantity);
          await product.save();
        }
      }

      // Empty cart
      await Cart.findByIdAndDelete(cartId);

      return res.status(201).json({
        success: true,
        message: "Order placed successfully (Cash on Delivery)",
        orderId: newlyCreatedOrder._id,
      });

    } else {
      // Default: PayPal
      const paypal = getPayPalInstance();
      const create_payment_json = {
        intent: "sale",
        payer: { payment_method: "paypal" },
        redirect_urls: {
          return_url: `${frontendUrl}/shop/paypal-return`,
          cancel_url: `${frontendUrl}/shop/paypal-cancel`,
        },
        transactions: [
          {
            item_list: {
              items: cartItems.map((item) => ({
                name: item.title,
                sku: item.productId,
                price: item.price.toFixed(2),
                currency: "USD",
                quantity: item.quantity,
              })),
            },
            amount: { currency: "USD", total: totalAmount.toFixed(2) },
            description: "Marketplace Multi-Vendor Checkout",
          },
        ],
      };

      paypal.payment.create(create_payment_json, async (error, paymentInfo) => {
        if (error) {
          console.error("PayPal create error:", error);
          const errorMessage =
            error?.response?.message || error?.message ||
            "Error while creating paypal payment";
          return res.status(500).json({
            success: false,
            message: errorMessage,
          });
        } else {
          const newlyCreatedOrder = new Order({
            userId,
            cartId,
            cartItems,
            subOrders,
            addressInfo,
            orderStatus,
            paymentMethod,
            paymentStatus,
            totalAmount,
            orderDate,
            orderUpdateDate,
            paymentId,
            payerId,
          });

          await newlyCreatedOrder.save();

          const approvalURL = paymentInfo.links.find(
            (link) => link.rel === "approval_url"
          ).href;

          res.status(201).json({
            success: true,
            approvalURL,
            orderId: newlyCreatedOrder._id,
          });
        }
      });
    }
  } catch (e) {
    console.error("[createOrder]", e);
    res.status(500).json({
      success: false,
      message: "Some error occured!",
    });
  }
};

const capturePayment = async (req, res) => {
  try {
    const { paymentId, payerId, orderId } = req.body;

    let order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order can not be found",
      });
    }

    // Verify payment using Chapa if applicable
    if (order.paymentMethod === "chapa") {
      const chapaVerify = await verifyChapaPayment(order.paymentId);
      if (chapaVerify.status !== "success" && chapaVerify.data?.status !== "success") {
        return res.status(400).json({
          success: false,
          message: "Chapa payment was not successful.",
        });
      }
    }

    // Capture payment and confirm order status
    order.paymentStatus = "paid";
    order.orderStatus = "confirmed";
    if (payerId) order.payerId = payerId;
    if (paymentId && order.paymentMethod !== "chapa") order.paymentId = paymentId;

    // Set all multi-vendor sub-orders to processing state
    if (order.subOrders && order.subOrders.length > 0) {
      order.subOrders.forEach(sub => {
        sub.status = "processing";
      });
    }

    // Deduct stock levels for purchased products
    for (let item of order.cartItems) {
      let product = await Product.findById(item.productId);
      if (product) {
        product.totalStock = Math.max(0, product.totalStock - item.quantity);
        await product.save();
      }
    }

    const getCartId = order.cartId;
    await Cart.findByIdAndDelete(getCartId);

    await order.save();

    res.status(200).json({
      success: true,
      message: "Order confirmed",
      data: order,
    });
  } catch (e) {
    console.error("[capturePayment]", e);
    res.status(500).json({
      success: false,
      message: "Some error occured!",
    });
  }
};

const getAllOrdersByUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const orders = await Order.find({ userId });

    if (!orders.length) {
      return res.status(404).json({
        success: false,
        message: "No orders found!",
      });
    }

    res.status(200).json({
      success: true,
      data: orders,
    });
  } catch (e) {
    console.log(e);
    res.status(500).json({
      success: false,
      message: "Some error occured!",
    });
  }
};

const getOrderDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found!",
      });
    }

    res.status(200).json({
      success: true,
      data: order,
    });
  } catch (e) {
    console.log(e);
    res.status(500).json({
      success: false,
      message: "Some error occured!",
    });
  }
};

module.exports = {
  createOrder,
  capturePayment,
  getAllOrdersByUser,
  getOrderDetails,
};
