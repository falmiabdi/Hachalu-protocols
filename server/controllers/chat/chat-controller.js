const Conversation = require("../../models/Conversation");
const Message = require("../../models/Message");
const Order = require("../../models/Order");
const DeliveryJob = require("../../models/DeliveryJob");
const Shop = require("../../models/Shop");
const {
  emitMessage,
  emitToConversation,
  emitToParticipants,
} = require("../../helpers/socket");

/* Attachment validation — allow images + documents, block video. */
const ATTACH_BLOCK = /^video\//i;
const ATTACH_ALLOW = [
  /^image\//,
  /^application\/pdf$/,
  /^application\/(msword|vnd\.|zip|x-zip-compressed|octet-stream)/,
  /^text\//,
];
function sanitizeAttachments(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, 10).map((a) => {
    const mime = String(a.mime || "");
    if (ATTACH_BLOCK.test(mime)) {
      const err = new Error("Video attachments are not allowed yet.");
      err.status = 415;
      throw err;
    }
    if (mime && !ATTACH_ALLOW.some((r) => r.test(mime))) {
      const err = new Error(`Unsupported file type: ${mime}`);
      err.status = 415;
      throw err;
    }
    return {
      url: a.url,
      name: a.name || "",
      mime,
      size: Number(a.size) || 0,
      kind: /^image\//.test(mime) ? "image" : "file",
    };
  });
}

/* Short preview used for the conversation list's lastMessage. */
function previewFor(message) {
  if (message.text) return message.text;
  const imgs = (message.attachments || []).filter((a) => a.kind === "image").length;
  if (imgs) return `📷 ${imgs > 1 ? `${imgs} photos` : "Photo"}`;
  if ((message.attachments || []).length) return "📎 Attachment";
  if (message.type === "product") return "🛍️ Product";
  if (message.type === "order") return "📦 Order";
  return "Message";
}

/* Load a message + its conversation and check the requester can touch it. */
async function loadMessageForActor(messageId, user) {
  const message = await Message.findById(messageId);
  if (!message) return { error: { status: 404, message: "Message not found." } };
  const conversation = await Conversation.findById(message.conversation);
  if (!conversation || !canAccess(conversation, user)) {
    return { error: { status: 403, message: "Access denied." } };
  }
  return { message, conversation };
}

/* ─────────────────────────────────────────────────────────────
   Resolve the participant set + deterministic key for a context.
   Returns { key, context, refs, participants, title } or null.
───────────────────────────────────────────────────────────── */
async function resolveContext({ context, orderId, subOrderId, jobId, sellerId }, requester) {
  // Buyer ↔ seller direct chat (not tied to an order)
  if (context === "shop") {
    if (!sellerId) return null;
    const buyerId = requester.id;
    if (buyerId === sellerId.toString()) return null; // can't chat yourself
    return {
      key: `shop:${sellerId}:${buyerId}`,
      context: "shop",
      refs: { orderRef: null, subOrderRef: null, jobRef: null },
      participants: [
        { user: buyerId, role: requester.role },
        { user: sellerId.toString(), role: "seller" },
      ],
      title: "Shop enquiry",
    };
  }

  // User ↔ support (admins). One support thread per user; admins join via role.
  if (context === "support") {
    const userId = requester.id;
    return {
      key: `support:${userId}`,
      context: "support",
      refs: { orderRef: null, subOrderRef: null, jobRef: null },
      participants: [{ user: userId, role: requester.role }],
      title: `Support · ${requester.userName || "User"}`,
    };
  }

  if (context === "order") {
    if (!orderId || !subOrderId) return null;
    const order = await Order.findById(orderId);
    if (!order) return null;
    const subOrder = order.subOrders.id(subOrderId);
    if (!subOrder) return null;

    /* CHECKOUT STORES `subOrder.shopId` AND `items[].sellerId` AS THE
       SHOP DOCUMENT'S _id — not the seller's User._id. We need the
       seller's User._id here, otherwise the seller is never marked as a
       participant and `getOrCreateConversation` rejects their own
       "Contact buyer" call with a 403, leaving the composer disabled
       and the buyer profile blank. Resolve via Shop.sellerId. */
    const shopRef = subOrder.shopId || subOrder.items?.[0]?.sellerId || null;
    let sellerUserId = null;
    if (shopRef) {
      const shop = await Shop.findById(shopRef).select("sellerId");
      sellerUserId = shop?.sellerId ? shop.sellerId.toString() : null;
    }
    const agentId = subOrder.deliveryAgent ? subOrder.deliveryAgent.toString() : null;

    const participants = [{ user: order.userId, role: "user" }];
    if (sellerUserId) participants.push({ user: sellerUserId, role: "seller" });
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

// Access = a listed participant, OR an admin/superadmin on a support thread.
function canAccess(conversation, user) {
  if (isParticipant(conversation.participants, user.id)) return true;
  if (
    conversation.context === "support" &&
    (user.role === "admin" || user.role === "superadmin")
  ) {
    return true;
  }
  return false;
}

/* ── Find or create the conversation for a context ───────────── */
const getOrCreateConversation = async (req, res) => {
  try {
    const resolved = await resolveContext(req.body, req.user);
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

    await conversation.populate(
      "participants.user",
      "userName email role profilePhoto sellerInfo.isVerified sellerInfo.profileImage createdAt"
    );

    res.status(200).json({ success: true, data: conversation });
  } catch (e) {
    console.error("[getOrCreateConversation]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ── List the requester's conversations ──────────────────────── */
const getMyConversations = async (req, res) => {
  try {
    const isAdmin = req.user.role === "admin" || req.user.role === "superadmin";
    // Admins also see all support threads (Support Inbox); everyone sees
    // the conversations they participate in.
    const filter = isAdmin
      ? { $or: [{ "participants.user": req.user.id }, { context: "support" }] }
      : { "participants.user": req.user.id };

    const conversations = await Conversation.find(filter)
      .sort({ lastMessageAt: -1 })
      .populate(
        "participants.user",
        "userName email role profilePhoto sellerInfo.isVerified sellerInfo.profileImage createdAt"
      );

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
    if (!canAccess(conversation, req.user)) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }

    const messages = await Message.find({
      conversation: conversationId,
      deletedFor: { $ne: req.user.id }, // hide messages this user deleted for themselves
    })
      .sort({ createdAt: 1 })
      .populate("replyTo", "text type senderName sender attachments deleted");

    // Mark all incoming messages as read by this user
    await Message.updateMany(
      { conversation: conversationId, sender: { $ne: req.user.id }, readBy: { $ne: req.user.id } },
      { $addToSet: { readBy: req.user.id } }
    );

    // Tell the room this user has read up to now (live read receipts).
    emitToConversation(conversationId, "message:seen", {
      conversationId,
      userId: req.user.id,
    });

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
    const { text, type, replyTo, cardData } = req.body;

    let attachments = [];
    try {
      attachments = sanitizeAttachments(req.body.attachments);
    } catch (vErr) {
      return res.status(vErr.status || 400).json({ success: false, message: vErr.message });
    }

    const hasBody = (text && text.trim()) || attachments.length || cardData;
    if (!hasBody) {
      return res.status(400).json({ success: false, message: "Message cannot be empty." });
    }

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }
    if (!canAccess(conversation, req.user)) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }

    // When an admin first replies to a support thread, add them as a
    // participant so they receive socket pings going forward.
    if (
      conversation.context === "support" &&
      !isParticipant(conversation.participants, req.user.id)
    ) {
      conversation.participants.push({ user: req.user.id, role: req.user.role });
    }

    // Infer type when not provided.
    let msgType = type;
    if (!msgType) {
      if (cardData) msgType = "order";
      else if (attachments.some((a) => a.kind === "image")) msgType = "image";
      else if (attachments.length) msgType = "file";
      else msgType = "text";
    }

    let message = await Message.create({
      conversation: conversationId,
      sender: req.user.id,
      senderName: req.user.userName,
      senderRole: req.user.role,
      type: msgType,
      text: (text || "").trim(),
      attachments,
      cardData: cardData || null,
      replyTo: replyTo || null,
      readBy: [req.user.id],
    });

    if (replyTo) {
      message = await message.populate("replyTo", "text type senderName sender attachments deleted");
    }

    conversation.lastMessage = previewFor(message);
    conversation.lastMessageAt = message.createdAt;
    await conversation.save();

    emitMessage(conversation, message.toObject());

    res.status(201).json({ success: true, data: message });
  } catch (e) {
    console.error("[sendMessage]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ── Edit a message (sender only, not deleted) ───────────────── */
const editMessage = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, message: "Text required." });
    }
    const { message, conversation, error } = await loadMessageForActor(req.params.messageId, req.user);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    if (message.sender.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: "You can only edit your own messages." });
    }
    if (message.deleted) {
      return res.status(400).json({ success: false, message: "Message was deleted." });
    }

    message.text = text.trim();
    message.edited = true;
    message.editedAt = new Date();
    await message.save();

    emitToConversation(conversation._id, "message:updated", message.toObject());
    res.status(200).json({ success: true, data: message });
  } catch (e) {
    console.error("[editMessage]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ── Delete for everyone (sender or admin) → tombstone ───────── */
const deleteMessageForEveryone = async (req, res) => {
  try {
    const { message, conversation, error } = await loadMessageForActor(req.params.messageId, req.user);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const isAdmin = req.user.role === "admin" || req.user.role === "superadmin";
    if (message.sender.toString() !== req.user.id && !isAdmin) {
      return res.status(403).json({ success: false, message: "Not allowed." });
    }

    message.deleted = true;
    message.deletedAt = new Date();
    message.text = "";
    message.attachments = [];
    message.cardData = null;
    message.reactions = [];
    await message.save();

    emitToConversation(conversation._id, "message:deleted", { _id: message._id.toString() });
    res.status(200).json({ success: true, data: { _id: message._id } });
  } catch (e) {
    console.error("[deleteMessageForEveryone]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ── Delete for me (hide only for the requester) ─────────────── */
const deleteMessageForMe = async (req, res) => {
  try {
    const { message, error } = await loadMessageForActor(req.params.messageId, req.user);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    await Message.updateOne({ _id: message._id }, { $addToSet: { deletedFor: req.user.id } });
    res.status(200).json({ success: true, data: { _id: message._id } });
  } catch (e) {
    console.error("[deleteMessageForMe]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ── Toggle a reaction (one emoji per user per message) ──────── */
const reactToMessage = async (req, res) => {
  try {
    const { emoji } = req.body;
    if (!emoji) return res.status(400).json({ success: false, message: "Emoji required." });

    const { message, conversation, error } = await loadMessageForActor(req.params.messageId, req.user);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const mine = message.reactions.find((r) => r.user.toString() === req.user.id);
    if (mine && mine.emoji === emoji) {
      // same emoji → remove (toggle off)
      message.reactions = message.reactions.filter((r) => r.user.toString() !== req.user.id);
    } else if (mine) {
      mine.emoji = emoji; // switch emoji
    } else {
      message.reactions.push({ user: req.user.id, emoji });
    }
    await message.save();

    emitToConversation(conversation._id, "message:updated", message.toObject());
    res.status(200).json({ success: true, data: message });
  } catch (e) {
    console.error("[reactToMessage]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

module.exports = {
  getOrCreateConversation,
  getMyConversations,
  getMessages,
  sendMessage,
  editMessage,
  deleteMessageForEveryone,
  deleteMessageForMe,
  reactToMessage,
};
