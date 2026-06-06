const Order = require("../../models/Order");
const Cart = require("../../models/Cart");
const Product = require("../../models/Product");
const Shop = require("../../models/Shop");
const PlatformConfig = require("../../models/PlatformConfig");
const Conversation = require("../../models/Conversation");
const Message = require("../../models/Message");
const User = require("../../models/User");
const { emitMessage } = require("../../helpers/socket");

/**
 * Post a "payment-receipt" system message to each sub-order's
 * conversation so the seller (and the delivery agent, if assigned)
 * immediately sees the buyer's contact card — name, profile photo,
 * email, phone, paid amount — inside the chat.
 *
 * The conversation is created if it doesn't exist yet (buyer ↔ seller
 * ↔ optional delivery agent) using the same deterministic key the
 * regular chat flow uses, so opening the chat from the orders page
 * lands on the exact same thread.
 */
async function postPaymentReceiptMessages(order) {
  const buyer = await User.findById(order.userId).select(
    "userName email profilePhoto"
  );
  if (!buyer) return;

  const payerName = buyer.userName || "Buyer";
  const payerPhoto = buyer.profilePhoto || "";
  const payerEmail = buyer.email || "";
  const payerPhone = order.addressInfo?.phone || "";
  const payerNotes = order.addressInfo?.notes || "";

  for (const sub of order.subOrders || []) {
    const sellerId = sub.items?.[0]?.sellerId || null;
    if (!sellerId) continue;

    const key = `order:${order._id}:${sub._id}`;
    const participants = [
      { user: order.userId, role: "user" },
      { user: sellerId, role: "seller" },
    ];
    if (sub.deliveryAgent) {
      participants.push({
        user: sub.deliveryAgent.toString(),
        role: "delivery_agent",
      });
    }

    let conversation = await Conversation.findOne({ key });
    if (!conversation) {
      conversation = await Conversation.create({
        key,
        context: "order",
        orderRef: order._id,
        subOrderRef: sub._id,
        participants,
        title: sub.shopName ? `Order · ${sub.shopName}` : "Order delivery chat",
      });
    } else {
      conversation.participants = participants;
      await conversation.save();
    }

    const cardData = {
      kind: "payment-receipt",
      payerId: order.userId.toString(),
      payerName,
      payerPhoto,
      payerEmail,
      payerPhone,
      payerNotes,
      amount: Number(sub.subTotal || 0),
      currency: "USD",
      paymentMethod: order.paymentMethod || "card",
      paidAt: new Date(),
    };

    const message = await Message.create({
      conversation: conversation._id,
      sender: order.userId,
      senderName: payerName,
      senderRole: "user",
      type: "system",
      text: `Payment received — ${payerName} just paid ${cardData.amount.toFixed(
        2
      )} ${cardData.currency} for this order.`,
      cardData,
      readBy: [order.userId],
    });

    conversation.lastMessage = `💳 Payment received from ${payerName}`;
    conversation.lastMessageAt = message.createdAt;
    await conversation.save();

    try {
      emitMessage(conversation, message.toObject());
    } catch (emitErr) {
      console.warn("[postPaymentReceiptMessages] socket emit failed:", emitErr.message);
    }
  }
}


/**
 * Apply the platform selling commission to a paid order.
 * Platform keeps platformFee% of each sub-order's product subtotal;
 * the remainder (netPayout) is released to the seller from escrow on
 * delivery. Mutates the order in place and returns the total commission.
 */
async function applyPlatformCommission(order) {
  const config = await PlatformConfig.getConfig();
  const feePercent = config.commissionSettings?.platformFee ?? 5;

  let totalCommission = 0;
  let totalNet = 0;

  (order.subOrders || []).forEach((sub) => {
    const base = Number(sub.subTotal || 0);
    const commission = Math.round((base * feePercent) / 100);
    sub.commission = commission;
    sub.netPayout = base - commission;
    totalCommission += commission;
    totalNet += sub.netPayout;
  });

  order.platformFeePercent = feePercent;
  order.platformCommission = totalCommission;
  order.sellerNetTotal = totalNet;
  return totalCommission;
}

const { initializeChapaPayment, verifyChapaPayment } = require("../../helpers/chapa");
const { initializeTelebirrPayment } = require("../../helpers/telebirr");

function getShopSnapshot(productDoc) {
  if (!productDoc?.seller) {
    return {
      shopId: "platform_general_store",
      shopName: "Platform General Store",
    };
  }

  if (typeof productDoc.seller === "object" && productDoc.seller._id) {
    return {
      shopId: productDoc.seller._id,
      shopName:
        productDoc.seller.shopName ||
        productDoc.seller.businessName ||
        productDoc.seller.name ||
        "Vendor Store",
    };
  }

  return {
    shopId: productDoc.seller,
    shopName: "Vendor Store",
  };
}

function markSubOrdersProcessing(subOrders = [], note) {
  subOrders.forEach((sub) => {
    sub.status = "processing";
    if (!sub.trackingInfo) sub.trackingInfo = {};
    if (!Array.isArray(sub.trackingInfo.statusHistory)) {
      sub.trackingInfo.statusHistory = [];
    }
    sub.trackingInfo.statusHistory.push({
      status: "processing",
      timestamp: new Date(),
      note,
    });
  });
}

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
    console.log('[createOrder] incoming headers:', req.headers);
    console.log('[createOrder] incoming cookies:', req.cookies);
    console.log('[createOrder] incoming body userId:', req.body?.userId);
    const {
      userId,
      cartItems,
      addressInfo,
      paymentMethod,
      cartId,
    } = req.body;

    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    const orderDate = new Date();
    const orderUpdateDate = new Date();

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User ID is required to create an order.",
      });
    }

    if (!Array.isArray(cartItems) || cartItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Cart items are required to create an order.",
      });
    }

    // Build authoritative cart from product DB — do NOT trust client prices.
    const clientItems = cartItems.map((it) => ({ productId: it?.productId, quantity: Number(it?.quantity) || 0 }));
    const productIds = [...new Set(clientItems.map((it) => it.productId).filter(Boolean))];

    const products = await Product.find({ _id: { $in: productIds } }).populate('seller');
    const productsMap = {};
    products.forEach((p) => { productsMap[p._id.toString()] = p; });

    const subOrdersMap = {};
    let itemTotalCents = 0;

    for (const ci of clientItems) {
      if (!ci.productId || ci.quantity <= 0) {
        return res.status(400).json({ success: false, message: 'Invalid cart item or quantity.' });
      }

      const productDoc = productsMap[ci.productId];
      if (!productDoc) {
        return res.status(404).json({ success: false, message: `Product not found: ${ci.productId}` });
      }

      // Determine effective unit price (salePrice preferred)
      const unitPrice = (typeof productDoc.salePrice === 'number' && productDoc.salePrice > 0 && productDoc.salePrice < productDoc.price)
        ? productDoc.salePrice
        : productDoc.price;
      const unitPriceCents = Math.round(unitPrice * 100);

      // Delivery fee per product (fallback to 5.00 if missing)
      const deliveryFee = (productDoc.deliveryOptions && typeof productDoc.deliveryOptions.deliveryFee === 'number')
        ? productDoc.deliveryOptions.deliveryFee
        : 5.0;
      const deliveryFeeCents = Math.round(deliveryFee * 100);

      const { shopId, shopName } = getShopSnapshot(productDoc);
      const shopKey = shopId.toString();

      if (!subOrdersMap[shopKey]) {
        subOrdersMap[shopKey] = {
          shopId,
          shopName,
          items: [],
          subTotal: 0,
          deliveryFee: deliveryFeeCents,
          status: 'pending',
        };
      }

      subOrdersMap[shopKey].items.push({
        productId: ci.productId,
        title: productDoc.title,
        image: productDoc.image,
        price: unitPriceCents,
        quantity: ci.quantity,
        sellerId: shopKey,
      });

      subOrdersMap[shopKey].subTotal += unitPriceCents * ci.quantity;
      itemTotalCents += unitPriceCents * ci.quantity;
    }

    const subOrders = Object.values(subOrdersMap);
    const deliveryTotalCents = subOrders.reduce((sum, sub) => sum + (sub.deliveryFee || 0), 0);
    const totalAmountCents = itemTotalCents + deliveryTotalCents;

    if (totalAmountCents <= 0) {
      return res.status(400).json({ success: false, message: 'Cart total must be greater than zero.' });
    }

    // ── 2. Handle routing based on selected paymentMethod ── //
    if (paymentMethod === "chapa") {
      const txRef = `chapa_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

      // Get buyer name from user profile or default
      const User = require("../../models/User");
      const user = await User.findById(userId);
      const email = user?.email || "buyer@marketplace.com";
      const userName = user?.userName || "Buyer";

      const chapaResponse = await initializeChapaPayment({
        amount: (totalAmountCents / 100).toFixed(2),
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
        cartItems: subOrders.flatMap(s => s.items.map(i => ({ productId: i.productId, title: i.title, image: i.image, price: i.price, quantity: i.quantity })) ),
        subOrders,
        addressInfo,
        orderStatus: "pending",
        paymentMethod: "chapa",
        paymentStatus: "pending",
        totalAmount: totalAmountCents,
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
        amount: (totalAmountCents / 100).toFixed(2),
        outTradeNo,
        returnUrl: `${frontendUrl}/shop/payment-success`,
        notifyUrl: `${process.env.BACKEND_URL || "https://ecomerceapplication.onrender.com"}/api/shop/order/telebirr-callback`,
      });

      const newlyCreatedOrder = new Order({
        userId,
        cartId,
        cartItems: subOrders.flatMap(s => s.items.map(i => ({ productId: i.productId, title: i.title, image: i.image, price: i.price, quantity: i.quantity })) ),
        subOrders,
        addressInfo,
        orderStatus: "pending",
        paymentMethod: "telebirr",
        paymentStatus: "pending",
        totalAmount: totalAmountCents,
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
      const flattenedCartItems = subOrders.flatMap(s => s.items.map(i => ({ productId: i.productId, title: i.title, image: i.image, price: i.price, quantity: i.quantity })));
       const newlyCreatedOrder = new Order({
         userId,
         cartId,
         cartItems: flattenedCartItems,
         subOrders: subOrders.map(sub => ({
           ...sub,
           status: "processing",
           trackingInfo: {
             ...(sub.trackingInfo || {}),
             statusHistory: [
               {
                 status: "processing",
                 timestamp: new Date(),
                 note: "COD order confirmed and delivery job posted automatically.",
               },
             ],
           },
         })),
         addressInfo,
         orderStatus: "processing",
         paymentMethod: "cod",
         paymentStatus: "pending",
         totalAmount: totalAmountCents,
         orderDate,
         orderUpdateDate,
       });

      // Record the platform selling commission on the COD order too.
      await applyPlatformCommission(newlyCreatedOrder);

      await newlyCreatedOrder.save();

      // Deduct products inventory stock directly
      for (let item of flattenedCartItems) {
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
      const flattenedCartItems = subOrders.flatMap(s => s.items.map(i => ({ productId: i.productId, title: i.title, image: i.image, price: i.price, quantity: i.quantity })));
      const paypal = getPayPalInstance();
      const paypalItems = flattenedCartItems.map((item) => ({
        name: item.title,
        sku: item.productId,
        price: (item.price / 100).toFixed(2),
        currency: "USD",
        quantity: item.quantity,
      }));

      if (deliveryTotalCents > 0) {
        paypalItems.push({
          name: "Delivery Fee",
          sku: "DELIVERY_FEE",
          price: (deliveryTotalCents / 100).toFixed(2),
          currency: "USD",
          quantity: 1,
        });
      }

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
              items: paypalItems,
            },
            amount: { currency: "USD", total: (totalAmountCents / 100).toFixed(2) },
            description: "Marketplace Multi-Vendor Checkout",
          },
        ],
      };

      paypal.payment.create(create_payment_json, async (error, paymentInfo) => {
        if (error) {
          console.error("PayPal create error:", error);
          const statusCode = Number(error?.httpStatusCode || error?.response?.httpStatusCode);
          const errorMessage =
            error?.response?.message || error?.message ||
            "Error while creating paypal payment";
          const safeMessage =
            statusCode === 401 || /401|unauthorized|invalid_client/i.test(errorMessage)
              ? "PayPal rejected the configured sandbox credentials. Check PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, and PAYPAL_MODE in server/.env."
              : errorMessage;
          return res.status(statusCode === 401 ? 502 : 500).json({
            success: false,
            message: safeMessage,
          });
        } else {
          const newlyCreatedOrder = new Order({
            userId,
            cartId,
            cartItems: flattenedCartItems,
            subOrders,
            addressInfo,
            orderStatus: "pending",
            paymentMethod,
            paymentStatus: "pending",
            totalAmount: totalAmountCents,
            orderDate: new Date(),
            orderUpdateDate: new Date(),
            paymentId: paymentInfo.id,
            payerId: "",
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
      message: e.message || "Some error occured!",
    });
  }
};

const capturePayment = async (req, res) => {
  try {
    console.log('[capturePayment] incoming headers:', req.headers);
    console.log('[capturePayment] incoming cookies:', req.cookies);
    console.log('[capturePayment] incoming body:', req.body);
    const { paymentId, payerId, orderId } = req.body;

    let order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order can not be found",
      });
    }

    if (order.paymentMethod === "paypal") {
      const paypal = getPayPalInstance();
      await new Promise((resolve, reject) => {
        paypal.payment.execute(
          paymentId,
          { payer_id: payerId },
          (error, paymentInfo) => {
            if (error) {
              console.error("PayPal execute error:", error);
              return reject(new Error(error?.response?.message || error?.message || "PayPal execution failed"));
            }
            if (paymentInfo.state !== "approved") {
              return reject(new Error("PayPal payment was not approved."));
            }
            resolve(paymentInfo);
          }
        );
      });
    }

    if (order.paymentMethod === "chapa") {
      const chapaVerify = await verifyChapaPayment(order.paymentId);
      if (chapaVerify.status !== "success" && chapaVerify.data?.status !== "success") {
        return res.status(400).json({
          success: false,
          message: "Chapa payment was not successful.",
        });
      }
    }

    order.paymentStatus = "paid";
    order.orderStatus = "processing";
    // Funds collected → held in escrow until delivery confirmation.
    order.escrowStatus = "held";
    if (payerId) order.payerId = payerId;
    if (paymentId && order.paymentMethod !== "chapa") order.paymentId = paymentId;

    // Business rule: platform takes its selling commission (default 5%)
    // from the order payment; the seller net is released on delivery.
    await applyPlatformCommission(order);

    if (order.subOrders && order.subOrders.length > 0) {
      markSubOrdersProcessing(
        order.subOrders,
        `Payment confirmed${payerId ? ` by payer ${payerId}` : ""}; delivery job posted automatically.`
      );
    }

    for (let item of order.cartItems) {
      let product = await Product.findById(item.productId);
      if (product) {
        product.totalStock = Math.max(0, product.totalStock - item.quantity);
        await product.save();
      }
    }

    if (order.cartId) {
      await Cart.findByIdAndDelete(order.cartId);
    }

    await order.save();

    /* Post the buyer's contact card into each sub-order's chat so the
       seller sees who paid and how to reach them the moment payment
       clears. Best-effort — chat failure must not roll back payment. */
    try {
      await postPaymentReceiptMessages(order);
    } catch (chatErr) {
      console.error("[capturePayment] receipt message failed:", chatErr.message);
    }

    res.status(200).json({
      success: true,
      message: "Order confirmed",
      data: order,
    });
  } catch (e) {
    console.error("[capturePayment]", e);
    res.status(500).json({
      success: false,
      message: e.message || "Some error occured!",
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
