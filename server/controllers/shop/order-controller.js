const prisma = require("../../lib/prisma");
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
  const buyer = await prisma.user.findUnique({
    where: { id: order.userId },
    select: { userName: true, email: true, profilePhoto: true },
  });
  if (!buyer) return;

  const payerName = buyer.userName || "Buyer";
  const payerPhoto = buyer.profilePhoto || "";
  const payerEmail = buyer.email || "";
  const payerPhone = order.address?.phone || "";
  const payerNotes = order.address?.notes || "";

  const subOrders = await prisma.subOrder.findMany({
    where: { orderId: order.id },
    include: { items: true },
  });

  for (const sub of subOrders) {
    const sellerUserId = sub.items?.[0]?.sellerId || null;
    if (!sellerUserId) continue;

    const key = `order:${order.id}:${sub.id}`;
    const participantData = [
      { userId: order.userId, role: "user" },
      { userId: Number(sellerUserId), role: "seller" },
    ];
    if (sub.deliveryAgentId) {
      participantData.push({
        userId: sub.deliveryAgentId,
        role: "delivery_agent",
      });
    }

    let conversation = await prisma.conversation.findUnique({ where: { key } });
    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          key,
          context: "order",
          orderId: order.id,
          subOrderId: String(sub.id),
          title: sub.shopName ? `Order · ${sub.shopName}` : "Order delivery chat",
          participants: {
            create: participantData,
          },
        },
      });
    } else {
      await prisma.conversationParticipant.deleteMany({
        where: { conversationId: conversation.id },
      });
      await prisma.conversationParticipant.createMany({
        data: participantData.map((p) => ({
          ...p,
          conversationId: conversation.id,
        })),
      });
    }

    const cardData = {
      kind: "payment-receipt",
      payerId: String(order.userId),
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

    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderId: order.userId,
        senderName: payerName,
        senderRole: "user",
        type: "system",
        text: `Payment received — ${payerName} just paid ${cardData.amount.toFixed(
          2
        )} ${cardData.currency} for this order.`,
        cardData,
        readBy: {
          create: [{ userId: order.userId }],
        },
      },
    });

    await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        lastMessage: `Payment received from ${payerName}`,
        lastMessageAt: message.createdAt,
      },
    });

    try {
      emitMessage(conversation, message);
    } catch (emitErr) {
      console.warn("[postPaymentReceiptMessages] socket emit failed:", emitErr.message);
    }
  }
}


/**
 * Apply the platform selling commission to a paid order.
 * Platform keeps platformFee% of each sub-order's product subtotal;
 * the remainder (netPayout) is released to the seller from escrow on
 * delivery.
 */
async function applyPlatformCommission(orderId, subOrderIds) {
  const config = await prisma.platformConfig.findFirst();
  const feePercent = config?.platformFee ?? 5;

  const subOrders = await prisma.subOrder.findMany({
    where: { id: { in: subOrderIds } },
  });

  let totalCommission = 0;
  let totalNet = 0;

  for (const sub of subOrders) {
    const base = Number(sub.subTotal || 0);
    const commission = Math.round((base * feePercent) / 100);
    const netPayout = base - commission;
    totalCommission += commission;
    totalNet += netPayout;
    await prisma.subOrder.update({
      where: { id: sub.id },
      data: { commission, netPayout },
    });
  }

  await prisma.order.update({
    where: { id: orderId },
    data: {
      platformFeePercent: feePercent,
      platformCommission: totalCommission,
      sellerNetTotal: totalNet,
    },
  });

  return totalCommission;
}

const { initializeChapaPayment, verifyChapaPayment } = require("../../helpers/chapa");
const { initializeTelebirrPayment } = require("../../helpers/telebirr");

function getShopSnapshot(productDoc) {
  if (!productDoc?.shop) {
    return {
      shopId: "platform_general_store",
      shopName: "Platform General Store",
    };
  }

  const shop = productDoc.shop;
  if (typeof shop === "object") {
    return {
      shopId: shop.sellerId || shop.id,
      shopName: shop.shopName || "Vendor Store",
    };
  }

  return {
    shopId: shop,
    shopName: "Vendor Store",
  };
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

    const clientItems = cartItems.map((it) => ({ productId: it?.productId, quantity: Number(it?.quantity) || 0 }));
    const productIds = [...new Set(clientItems.map((it) => it.productId).filter(Boolean))];

    const products = await prisma.product.findMany({
      where: { id: { in: productIds.map(Number) } },
      include: { shop: true },
    });
    const productsMap = {};
    products.forEach((p) => { productsMap[String(p.id)] = p; });

    const subOrdersMap = {};
    let itemTotalCents = 0;

    for (const ci of clientItems) {
      if (!ci.productId || ci.quantity <= 0) {
        return res.status(400).json({ success: false, message: 'Invalid cart item or quantity.' });
      }

      const productDoc = productsMap[String(ci.productId)];
      if (!productDoc) {
        return res.status(404).json({ success: false, message: `Product not found: ${ci.productId}` });
      }

      const unitPrice = (typeof productDoc.salePrice === 'number' && productDoc.salePrice > 0 && productDoc.salePrice < productDoc.price)
        ? productDoc.salePrice
        : productDoc.price;
      const unitPriceCents = Math.round(unitPrice * 100);

      const deliveryFee = (typeof productDoc.deliveryFee === 'number')
        ? productDoc.deliveryFee
        : 5.0;
      const deliveryFeeCents = Math.round(deliveryFee * 100);

      const { shopId, shopName } = getShopSnapshot(productDoc);
      const shopKey = String(shopId);

      if (!subOrdersMap[shopKey]) {
        subOrdersMap[shopKey] = {
          shopId: typeof shopId === 'number' ? shopId : null,
          shopName,
          items: [],
          subTotal: 0,
          deliveryFee: deliveryFeeCents,
          status: 'pending',
        };
      }

      subOrdersMap[shopKey].items.push({
        productId: String(ci.productId),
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

    const flattenedCartItems = subOrders.flatMap(s => s.items.map(i => ({ productId: i.productId, title: i.title, image: i.image, price: i.price, quantity: i.quantity })));

    // ── 2. Handle routing based on selected paymentMethod ── //
    if (paymentMethod === "chapa") {
      const txRef = `chapa_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

      const user = await prisma.user.findUnique({ where: { id: Number(userId) } });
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

      const newlyCreatedOrder = await prisma.order.create({
        data: {
          userId: Number(userId),
          cartId: cartId || null,
          orderStatus: "pending",
          paymentMethod: "chapa",
          paymentStatus: "pending",
          totalAmount: totalAmountCents,
          orderDate,
          orderUpdateDate,
          paymentId: txRef,
          address: addressInfo
            ? {
                create: {
                  address: addressInfo.address || null,
                  city: addressInfo.city || null,
                  pincode: addressInfo.pincode || null,
                  phone: addressInfo.phone || null,
                  notes: addressInfo.notes || null,
                },
              }
            : undefined,
          legacyItems: {
            create: flattenedCartItems.map((i) => ({
              productId: String(i.productId),
              title: i.title,
              image: i.image,
              price: i.price,
              quantity: i.quantity,
            })),
          },
          subOrders: {
            create: subOrders.map((sub) => ({
              shopId: sub.shopId,
              shopName: sub.shopName,
              subTotal: sub.subTotal,
              deliveryFee: sub.deliveryFee,
              status: "pending",
              items: {
                create: sub.items.map((item) => ({
                  productId: String(item.productId),
                  title: item.title,
                  image: item.image,
                  price: item.price,
                  quantity: item.quantity,
                  sellerId: item.sellerId,
                })),
              },
            })),
          },
        },
      });

      return res.status(201).json({
        success: true,
        approvalURL: chapaResponse.checkout_url || chapaResponse.data?.checkout_url,
        orderId: newlyCreatedOrder.id,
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

      const newlyCreatedOrder = await prisma.order.create({
        data: {
          userId: Number(userId),
          cartId: cartId || null,
          orderStatus: "pending",
          paymentMethod: "telebirr",
          paymentStatus: "pending",
          totalAmount: totalAmountCents,
          orderDate,
          orderUpdateDate,
          paymentId: outTradeNo,
          address: addressInfo
            ? {
                create: {
                  address: addressInfo.address || null,
                  city: addressInfo.city || null,
                  pincode: addressInfo.pincode || null,
                  phone: addressInfo.phone || null,
                  notes: addressInfo.notes || null,
                },
              }
            : undefined,
          legacyItems: {
            create: flattenedCartItems.map((i) => ({
              productId: String(i.productId),
              title: i.title,
              image: i.image,
              price: i.price,
              quantity: i.quantity,
            })),
          },
          subOrders: {
            create: subOrders.map((sub) => ({
              shopId: sub.shopId,
              shopName: sub.shopName,
              subTotal: sub.subTotal,
              deliveryFee: sub.deliveryFee,
              status: "pending",
              items: {
                create: sub.items.map((item) => ({
                  productId: String(item.productId),
                  title: item.title,
                  image: item.image,
                  price: item.price,
                  quantity: item.quantity,
                  sellerId: item.sellerId,
                })),
              },
            })),
          },
        },
      });

      return res.status(201).json({
        success: true,
        approvalURL: teleResponse.checkout_url || teleResponse.data?.checkout_url,
        orderId: newlyCreatedOrder.id,
      });

    } else if (paymentMethod === "cod") {
      const newlyCreatedOrder = await prisma.order.create({
        data: {
          userId: Number(userId),
          cartId: cartId || null,
          orderStatus: "processing",
          paymentMethod: "cod",
          paymentStatus: "pending",
          totalAmount: totalAmountCents,
          orderDate,
          orderUpdateDate,
          address: addressInfo
            ? {
                create: {
                  address: addressInfo.address || null,
                  city: addressInfo.city || null,
                  pincode: addressInfo.pincode || null,
                  phone: addressInfo.phone || null,
                  notes: addressInfo.notes || null,
                },
              }
            : undefined,
          legacyItems: {
            create: flattenedCartItems.map((i) => ({
              productId: String(i.productId),
              title: i.title,
              image: i.image,
              price: i.price,
              quantity: i.quantity,
            })),
          },
          subOrders: {
            create: subOrders.map((sub) => ({
              shopId: sub.shopId,
              shopName: sub.shopName,
              subTotal: sub.subTotal,
              deliveryFee: sub.deliveryFee,
              status: "processing",
            })),
          },
        },
        include: { subOrders: true },
      });

      const subOrderIds = newlyCreatedOrder.subOrders.map((s) => s.id);
      await applyPlatformCommission(newlyCreatedOrder.id, subOrderIds);

      for (const item of flattenedCartItems) {
        const product = await prisma.product.findUnique({ where: { id: Number(item.productId) } });
        if (product) {
          await prisma.product.update({
            where: { id: Number(item.productId) },
            data: {
              totalStock: Math.max(0, product.totalStock - item.quantity),
              stockStatus:
                Math.max(0, product.totalStock - item.quantity) === 0
                  ? "out_of_stock"
                  : Math.max(0, product.totalStock - item.quantity) < 10
                    ? "low_stock"
                    : "in_stock",
            },
          });
        }
      }

      if (cartId) {
        await prisma.cartItem.deleteMany({ where: { cartId: Number(cartId) } });
        await prisma.cart.delete({ where: { id: Number(cartId) } }).catch(() => {});
      }

      return res.status(201).json({
        success: true,
        message: "Order placed successfully (Cash on Delivery)",
        orderId: newlyCreatedOrder.id,
      });

    } else {
      // Default: PayPal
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
          const newlyCreatedOrder = await prisma.order.create({
            data: {
              userId: Number(userId),
              cartId: cartId || null,
              orderStatus: "pending",
              paymentMethod,
              paymentStatus: "pending",
              totalAmount: totalAmountCents,
              orderDate: new Date(),
              orderUpdateDate: new Date(),
              paymentId: paymentInfo.id,
              payerId: "",
              address: addressInfo
                ? {
                    create: {
                      address: addressInfo.address || null,
                      city: addressInfo.city || null,
                      pincode: addressInfo.pincode || null,
                      phone: addressInfo.phone || null,
                      notes: addressInfo.notes || null,
                    },
                  }
                : undefined,
              legacyItems: {
                create: flattenedCartItems.map((i) => ({
                  productId: String(i.productId),
                  title: i.title,
                  image: i.image,
                  price: i.price,
                  quantity: i.quantity,
                })),
              },
              subOrders: {
                create: subOrders.map((sub) => ({
                  shopId: sub.shopId,
                  shopName: sub.shopName,
                  subTotal: sub.subTotal,
                  deliveryFee: sub.deliveryFee,
                  status: "pending",
                  items: {
                    create: sub.items.map((item) => ({
                      productId: String(item.productId),
                      title: item.title,
                      image: item.image,
                      price: item.price,
                      quantity: item.quantity,
                      sellerId: item.sellerId,
                    })),
                  },
                })),
              },
            },
          });

          const approvalURL = paymentInfo.links.find(
            (link) => link.rel === "approval_url"
          ).href;

          res.status(201).json({
            success: true,
            approvalURL,
            orderId: newlyCreatedOrder.id,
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
    const { paymentId, payerId, orderId } = req.body;

    let order = await prisma.order.findUnique({
      where: { id: Number(orderId) },
      include: {
        subOrders: true,
        legacyItems: true,
      },
    });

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

    // Mark sub-orders as processing
    const subOrderIds = order.subOrders.map((s) => s.id);
    if (subOrderIds.length > 0) {
      await prisma.subOrder.updateMany({
        where: { id: { in: subOrderIds } },
        data: { status: "processing" },
      });
    }

    // Apply platform commission
    await applyPlatformCommission(order.id, subOrderIds);

    // Deduct inventory
    const cartItems = order.legacyItems || [];
    for (const item of cartItems) {
      const productId = Number(item.productId);
      if (!productId || isNaN(productId)) continue;
      const product = await prisma.product.findUnique({ where: { id: productId } });
      if (product) {
        const newStock = Math.max(0, product.totalStock - (item.quantity || 0));
        await prisma.product.update({
          where: { id: productId },
          data: {
            totalStock: newStock,
            stockStatus:
              newStock === 0
                ? "out_of_stock"
                : newStock < 10
                  ? "low_stock"
                  : "in_stock",
          },
        });
      }
    }

    // Update order
    order = await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: "paid",
        orderStatus: "processing",
        escrowStatus: "held",
        ...(payerId ? { payerId } : {}),
        ...(paymentId && order.paymentMethod !== "chapa" ? { paymentId } : {}),
      },
      include: { subOrders: true },
    });

    // Delete cart
    if (order.cartId) {
      await prisma.cartItem.deleteMany({ where: { cartId: Number(order.cartId) } });
      await prisma.cart.delete({ where: { id: Number(order.cartId) } }).catch(() => {});
    }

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

    const orders = await prisma.order.findMany({
      where: { userId: Number(userId) },
      include: {
        subOrders: { include: { items: true } },
        legacyItems: true,
      },
    });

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

    const order = await prisma.order.findUnique({
      where: { id: Number(id) },
      include: {
        subOrders: { include: { items: true } },
        legacyItems: true,
      },
    });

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
