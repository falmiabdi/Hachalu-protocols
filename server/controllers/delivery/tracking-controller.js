const Order = require("../../models/Order");
const User = require("../../models/User");

const DELIVERY_POSTED_STATUSES = ["processing", "shipped"];

/* ─────────────────────────────────────────────────────────────
   DELIVERY AGENT — GET AVAILABLE ORDERS
   Returns orders with status 'shipped' that haven't been
   assigned to a delivery agent yet (deliveryAgent === null).
   Delivery agents pick from this list to accept assignments.
───────────────────────────────────────────────────────────── */
const getAvailableOrders = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Find parent orders containing paid/COD unassigned sub-orders posted for delivery.
    const orders = await Order.find({
      $or: [{ paymentStatus: "paid" }, { paymentMethod: "cod" }],
      subOrders: {
        $elemMatch: {
          status: { $in: DELIVERY_POSTED_STATUSES },
          deliveryAgent: null,
        },
      },
    })
      .select("subOrders addressInfo orderDate totalAmount")
      .sort({ orderDate: 1 }) // Oldest first — FIFO queue
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    // Expose only the unassigned sub-orders within each parent
    const available = orders.map((order) => ({
      orderId: order._id,
      orderDate: order.orderDate,
      deliveryAddress: order.addressInfo,
      subOrders: order.subOrders.filter(
        (s) => DELIVERY_POSTED_STATUSES.includes(s.status) && !s.deliveryAgent
      ),
    }));

    const total = await Order.countDocuments({
      $or: [{ paymentStatus: "paid" }, { paymentMethod: "cod" }],
      subOrders: {
        $elemMatch: {
          status: { $in: DELIVERY_POSTED_STATUSES },
          deliveryAgent: null,
        },
      },
    });

    res.status(200).json({
      success: true,
      data: available,
      pagination: { total, page: parseInt(page), limit: parseInt(limit) },
    });
  } catch (e) {
    console.error("[getAvailableOrders]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ─────────────────────────────────────────────────────────────
   DELIVERY AGENT — ACCEPT / ASSIGN ORDER
   Delivery agent self-assigns a shipped sub-order.
   Sets deliveryAgent to the agent's user ID and advances
   status to 'in_transit'.

   Body: { orderId, subOrderId }
───────────────────────────────────────────────────────────── */
const assignOrder = async (req, res) => {
  try {
    const { orderId, subOrderId } = req.body;
    const agentId = req.user.id;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    const subOrder = order.subOrders.id(subOrderId);
    if (!subOrder) {
      return res.status(404).json({ success: false, message: "Sub-order not found." });
    }

    // Prevent double-assignment
    if (subOrder.deliveryAgent) {
      return res.status(409).json({
        success: false,
        message: "This order is already assigned to a delivery agent.",
      });
    }

    if (!DELIVERY_POSTED_STATUSES.includes(subOrder.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot assign order with status '${subOrder.status}'. Only posted delivery jobs can be accepted.`,
      });
    }

    // Assign agent and advance status to in_transit
    subOrder.deliveryAgent = agentId;
    subOrder.status = "in_transit";

    // Log the assignment in tracking history
    if (!subOrder.trackingInfo) subOrder.trackingInfo = {};
    if (!Array.isArray(subOrder.trackingInfo.statusHistory)) {
      subOrder.trackingInfo.statusHistory = [];
    }
    subOrder.trackingInfo.statusHistory.push({
      status: "in_transit",
      timestamp: new Date(),
      note: `Delivery job accepted by delivery agent (ID: ${agentId}).`,
    });

    order.orderUpdateDate = new Date();
    await order.save();

    res.status(200).json({
      success: true,
      message: "Order accepted. Status set to in_transit.",
      data: subOrder,
    });
  } catch (e) {
    console.error("[assignOrder]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ─────────────────────────────────────────────────────────────
   DELIVERY AGENT — GET MY ACTIVE ORDERS
   Lists all sub-orders currently assigned to this agent
   with status 'in_transit'. These are the agent's active runs.
───────────────────────────────────────────────────────────── */
const getMyActiveOrders = async (req, res) => {
  try {
    const agentId = req.user.id;

    const orders = await Order.find({
      subOrders: {
        $elemMatch: {
          deliveryAgent: agentId,
          status: "in_transit",
        },
      },
    })
      .select("subOrders addressInfo userId orderDate")
      .lean();

    // Return only this agent's in_transit sub-orders
    const result = orders.map((order) => ({
      orderId: order._id,
      orderDate: order.orderDate,
      deliveryAddress: order.addressInfo,
      buyerUserId: order.userId,
      mySubOrder: order.subOrders.find(
        (s) =>
          s.deliveryAgent?.toString() === agentId &&
          s.status === "in_transit"
      ),
    }));

    res.status(200).json({ success: true, data: result });
  } catch (e) {
    console.error("[getMyActiveOrders]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ─────────────────────────────────────────────────────────────
   DELIVERY AGENT — UPDATE TRACKING STATUS
   Agents update their sub-order's tracking as they move.
   Allowed transitions for agents:
     in_transit → delivered

   When set to 'delivered':
     - escrowStatus on the parent order moves to 'released'
     - payoutDate is set to now + escrowHoldDays from PlatformConfig
     - Parent orderStatus advances to 'delivered'
   
   Body: { orderId, subOrderId, status, currentLocation?, note? }
───────────────────────────────────────────────────────────── */
const updateTracking = async (req, res) => {
  try {
    const agentId = req.user.id;
    const { orderId, subOrderId, status, currentLocation, note } = req.body;

    // Agents can only set these statuses
    const agentAllowedStatuses = ["in_transit", "delivered"];
    if (!agentAllowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Delivery agents can only set status to: ${agentAllowedStatuses.join(", ")}.`,
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    const subOrder = order.subOrders.id(subOrderId);
    if (!subOrder) {
      return res.status(404).json({ success: false, message: "Sub-order not found." });
    }

    // Security: only the assigned agent can update this sub-order
    if (subOrder.deliveryAgent?.toString() !== agentId) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to this delivery.",
      });
    }

    // Update status and tracking
    subOrder.status = status;
    if (currentLocation) subOrder.trackingInfo.currentLocation = currentLocation;

    // Append to tracking history log
    subOrder.trackingInfo.statusHistory.push({
      status,
      location: currentLocation || "",
      timestamp: new Date(),
      note: note || `Status updated to '${status}' by delivery agent.`,
    });

    // ── Escrow release on delivery confirmation ────────────── //
    if (status === "delivered") {
      // Check if ALL sub-orders in this parent order are now delivered
      const allDelivered = order.subOrders.every(
        (s) => s.status === "delivered" || s.status === "completed"
      );

      if (allDelivered) {
        // Fetch escrow hold period from platform config
        const PlatformConfig = require("../../models/PlatformConfig");
        const config = await PlatformConfig.getConfig();
        const holdDays = config.commissionSettings.escrowHoldDays || 3;

        order.orderStatus = "delivered";
        order.escrowStatus = "released";
        order.payoutDate = new Date(
          Date.now() + holdDays * 24 * 60 * 60 * 1000
        );
      }
    }

    order.orderUpdateDate = new Date();
    await order.save();

    res.status(200).json({
      success: true,
      message: `Tracking updated to '${status}'.`,
      data: subOrder,
    });
  } catch (e) {
    console.error("[updateTracking]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ─────────────────────────────────────────────────────────────
   DELIVERY AGENT — GET EARNINGS HISTORY
   Returns all delivered sub-orders for this agent with
   estimated earnings (deliveryFee from each sub-order).
───────────────────────────────────────────────────────────── */
const getAgentEarnings = async (req, res) => {
  try {
    const agentId = req.user.id;

    const orders = await Order.find({
      subOrders: {
        $elemMatch: {
          deliveryAgent: agentId,
          status: { $in: ["delivered", "completed"] },
        },
      },
    })
      .select("subOrders orderDate")
      .lean();

    let totalEarnings = 0;
    const earningsHistory = [];

    for (const order of orders) {
      for (const sub of order.subOrders) {
        if (
          sub.deliveryAgent?.toString() === agentId &&
          ["delivered", "completed"].includes(sub.status)
        ) {
          totalEarnings += sub.deliveryFee || 0;
          earningsHistory.push({
            orderId: order._id,
            subOrderId: sub._id,
            orderDate: order.orderDate,
            shopName: sub.shopName,
            deliveryFee: sub.deliveryFee || 0,
            status: sub.status,
          });
        }
      }
    }

    res.status(200).json({
      success: true,
      data: {
        totalEarnings,
        totalDeliveries: earningsHistory.length,
        history: earningsHistory.sort(
          (a, b) => new Date(b.orderDate) - new Date(a.orderDate)
        ),
      },
    });
  } catch (e) {
    console.error("[getAgentEarnings]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

module.exports = {
  getAvailableOrders,
  assignOrder,
  getMyActiveOrders,
  updateTracking,
  getAgentEarnings,
};
