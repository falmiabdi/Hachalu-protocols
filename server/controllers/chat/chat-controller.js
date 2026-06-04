const Conversation = require("../../models/Conversation");
const Message = require("../../models/Message");
const Order = require("../../models/Order");
const DeliveryJob = require("../../models/DeliveryJob");
const { emitMessage } = require("../../helpers/socket");

/* ─────────────────────────────────────────────────────────────
   Resolve the participant set + deterministic key for a context.
   Returns { key, context, refs, participants, title } or null.
───────────────────────────────────────────────────────────── */
async function resolveContext({ context, orderId, subOrderId, jobId }) {
  if (context === "order") {
    if (!orderId || !subOrderId) return null;
    const order = await Order.findById(orderId);
    if (!order) return null;
    const subOrder = order.subOrders.id(subOrderId);
    if (!subOrder) return null;

    const sellerId = subOrder.items?.[0]?.sellerId || null;
    const agentId = subOrder.deliveryAgent ? subOrder.deliveryAgent.toString() : null;

    const participants = [{ user: order.userId, role: "user" }];
    if (sellerId) participants.push({ user: sellerId, role: "seller" });
    if (agentId) participants.push({ user: agentId, role: "delivery_agent" });

    return {
      key: `order:${orderId}:${subOrderId}`,
      context: "order",
      refs: { orderRef: orderId, subOrderRef: subOrderId, jobRef: null },
      participants,
      title: subOrder.shopName
        ? `Order · ${subOrder.shopName}`
        : "Order delivery chat",
    };
  }

  if (context === "job") {
    if (!jobId) return null;
    const job = await DeliveryJob.findById(jobId);
    if (!job) return null;

    const posterRole = job.posterType === "seller" ? "seller" : "user";
    const participants = [{ user: job.postedBy.toString(), role: posterRole }];
    if (job.selectedAgentId) {
      participants.push({ user: job.selectedAgentId.toString(), role: "delivery_agent" });
    }

    return {
      key: `job:${jobId}`,
      context: "job",
      refs: { orderRef: null, subOrderRef: null, jobRef: jobId },
      participants,
      title: `Delivery · ${job.itemTitle}`,
    };
  }

  return null;
}

function isParticipant(participants, userId) {
  return participants.some((p) => (p.user?._id || p.user)?.toString() === userId);
}

/* ── Find or create the conversation for a context ───────────── */
const getOrCreateConversation = async (req, res) => {
  try {
    const resolved = await resolveContext(req.body);
    if (!resolved) {
      return res.status(400).json({ success: false, message: "Invalid chat context." });
    }

    if (!isParticipant(resolved.participants, req.user.id)) {
      return res.status(403).json({ success: false, message: "You are not part of this conversation." });
    }

    let conversation = await Conversation.findOne({ key: resolved.key });

    if (!conversation) {
      conversation = await Conversation.create({
        key: resolved.key,
        context: resolved.context,
        orderRef: resolved.refs.orderRef,
        subOrderRef: resolved.refs.subOrderRef,
        jobRef: resolved.refs.jobRef,
        participants: resolved.participants,
        title: resolved.title,
      });
    } else {
      // Refresh participants in case an agent was assigned after creation
      conversation.participants = resolved.participants;
      conversation.title = conversation.title || resolved.title;
      await conversation.save();
    }

    await conversation.populate("participants.user", "userName email role");

    res.status(200).json({ success: true, data: conversation });
  } catch (e) {
    console.error("[getOrCreateConversation]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ── List the requester's conversations ──────────────────────── */
const getMyConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      "participants.user": req.user.id,
    })
      .sort({ lastMessageAt: -1 })
      .populate("participants.user", "userName email role");

    // Attach unread counts
    const withUnread = await Promise.all(
      conversations.map(async (c) => {
        const unread = await Message.countDocuments({
          conversation: c._id,
          sender: { $ne: req.user.id },
          readBy: { $ne: req.user.id },
        });
        return { ...c.toObject(), unread };
      })
    );

    res.status(200).json({ success: true, data: withUnread });
  } catch (e) {
    console.error("[getMyConversations]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ── Fetch messages for a conversation + mark read ───────────── */
const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }
    if (!isParticipant(conversation.participants, req.user.id)) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }

    const messages = await Message.find({ conversation: conversationId }).sort({ createdAt: 1 });

    // Mark all incoming messages as read by this user
    await Message.updateMany(
      { conversation: conversationId, sender: { $ne: req.user.id }, readBy: { $ne: req.user.id } },
      { $addToSet: { readBy: req.user.id } }
    );

    res.status(200).json({ success: true, data: messages });
  } catch (e) {
    console.error("[getMessages]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ── Send a message (persist + emit live) ────────────────────── */
const sendMessage = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, message: "Message cannot be empty." });
    }

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }
    if (!isParticipant(conversation.participants, req.user.id)) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }

    const message = await Message.create({
      conversation: conversationId,
      sender: req.user.id,
      senderName: req.user.userName,
      senderRole: req.user.role,
      text: text.trim(),
      readBy: [req.user.id],
    });

    conversation.lastMessage = message.text;
    conversation.lastMessageAt = message.createdAt;
    await conversation.save();

    emitMessage(conversation, message.toObject());

    res.status(201).json({ success: true, data: message });
  } catch (e) {
    console.error("[sendMessage]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

module.exports = {
  getOrCreateConversation,
  getMyConversations,
  getMessages,
  sendMessage,
};
