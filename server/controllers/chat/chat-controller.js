const prisma = require("../../lib/prisma");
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
  const message = await prisma.message.findUnique({
    where: { id: Number(messageId) },
    include: {
      conversation: { include: { participants: true } },
    },
  });
  if (!message) return { error: { status: 404, message: "Message not found." } };
  if (!canAccess(message.conversation, user)) {
    return { error: { status: 403, message: "Access denied." } };
  }
  return { message, conversation: message.conversation };
}

/* ─────────────────────────────────────────────────────────────
   Resolve the participant set + deterministic key for a context.
   Returns { key, context, participants, title } or null.
───────────────────────────────────────────────────────────── */
async function resolveContext({ context, orderId, subOrderId, jobId, sellerId }, requester) {
  if (context === "shop") {
    if (!sellerId) return null;
    const buyerId = Number(requester.id);
    const sellerIdNum = Number(sellerId);
    if (buyerId === sellerIdNum) return null;
    return {
      key: `shop:${sellerIdNum}:${buyerId}`,
      context: "shop",
      participants: [
        { userId: buyerId, role: requester.role },
        { userId: sellerIdNum, role: "seller" },
      ],
      title: "Shop enquiry",
    };
  }

  if (context === "support") {
    const userId = Number(requester.id);
    return {
      key: `support:${userId}`,
      context: "support",
      participants: [{ userId, role: requester.role }],
      title: `Support · ${requester.userName || "User"}`,
    };
  }

  if (context === "order") {
    if (!orderId || !subOrderId) return null;
    const order = await prisma.order.findUnique({ where: { id: Number(orderId) } });
    if (!order) return null;
    const subOrder = await prisma.subOrder.findUnique({ where: { id: Number(subOrderId) } });
    if (!subOrder || subOrder.orderId !== order.id) return null;

    let sellerUserId = null;
    if (subOrder.shopId) {
      const shop = await prisma.shop.findUnique({
        where: { id: subOrder.shopId },
        select: { sellerId: true },
      });
      sellerUserId = shop?.sellerId || null;
    }

    const participants = [{ userId: order.userId, role: "user" }];
    if (sellerUserId) participants.push({ userId: sellerUserId, role: "seller" });
    if (subOrder.deliveryAgentId) participants.push({ userId: subOrder.deliveryAgentId, role: "delivery_agent" });

    return {
      key: `order:${orderId}:${subOrderId}`,
      context: "order",
      participants,
      title: subOrder.shopName
        ? `Order · ${subOrder.shopName}`
        : "Order delivery chat",
    };
  }

  if (context === "job") {
    if (!jobId) return null;
    const job = await prisma.deliveryJob.findUnique({ where: { id: Number(jobId) } });
    if (!job) return null;

    const posterRole = job.posterType === "seller" ? "seller" : "user";
    const participants = [{ userId: job.postedById, role: posterRole }];
    if (job.selectedAgentId) {
      participants.push({ userId: job.selectedAgentId, role: "delivery_agent" });
    }

    return {
      key: `job:${jobId}`,
      context: "job",
      participants,
      title: `Delivery · ${job.itemTitle}`,
    };
  }

  return null;
}

function isParticipant(participants, userId) {
  return participants.some((p) => {
    const pid = p.user?._id || p.user || p.userId;
    return pid != null && Number(pid) === Number(userId);
  });
}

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

const PARTICIPANT_SELECT = {
  id: true,
  userName: true,
  email: true,
  role: true,
  profilePhoto: true,
  createdAt: true,
  sellerProfile: { select: { isVerified: true, profileImage: true, logo: true, businessName: true } },
  deliveryProfile: { select: { verificationBadges: { select: { badgeType: true, status: true, approvedAt: true } } } },
};

async function resolveParticipants(conversations) {
  const ids = new Set();
  for (const c of conversations) {
    for (const p of c.participants || []) {
      const id = p.user?._id || p.user || p.userId;
      if (id) ids.add(Number(id));
    }
  }
  if (!ids.size) return conversations;
  const idList = [...ids];

  const users = await prisma.user.findMany({
    where: { id: { in: idList } },
    select: PARTICIPANT_SELECT,
  });
  const byId = {};
  users.forEach((u) => { byId[u.id] = u; });

  const missing = idList.filter((id) => !byId[id]);
  if (missing.length) {
    const shops = await prisma.shop.findMany({
      where: { id: { in: missing } },
      select: { id: true, shopName: true, logo: true, verificationStatus: true, createdAt: true },
    });
    shops.forEach((s) => {
      byId[s.id] = {
        id: s.id,
        userName: s.shopName || "Shop",
        role: "seller",
        profilePhoto: s.logo || "",
        sellerProfile: {
          isVerified: s.verificationStatus === "verified",
          logo: s.logo || "",
          profileImage: s.logo || "",
          businessName: s.shopName || "",
        },
        isShop: true,
        createdAt: s.createdAt,
      };
    });
  }

  for (const c of conversations) {
    for (const p of c.participants || []) {
      const id = p.user?._id || p.user || p.userId;
      if (id && byId[Number(id)]) p.user = byId[Number(id)];
    }
  }
  return conversations;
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

    let conversation = await prisma.conversation.findUnique({ where: { key: resolved.key } });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          key: resolved.key,
          context: resolved.context,
          title: resolved.title,
          participants: {
            create: resolved.participants.map((p) => ({ userId: p.userId, role: p.role })),
          },
        },
      });
    } else {
      // Refresh participants
      const existingParticipants = await prisma.conversationParticipant.findMany({
        where: { conversationId: conversation.id },
      });
      const existingIds = new Set(existingParticipants.map((p) => p.userId));
      const toAdd = resolved.participants.filter((p) => !existingIds.has(p.userId));
      if (toAdd.length) {
        await prisma.conversationParticipant.createMany({
          data: toAdd.map((p) => ({ conversationId: conversation.id, userId: p.userId, role: p.role })),
        });
      }
      if (!conversation.title) {
        await prisma.conversation.update({
          where: { id: conversation.id },
          data: { title: resolved.title },
        });
        conversation.title = resolved.title;
      }
    }

    // Reload with participants
    conversation = await prisma.conversation.findUnique({
      where: { id: conversation.id },
      include: { participants: true },
    });
    const data = conversation;
    await resolveParticipants([data]);

    res.status(200).json({ success: true, data });
  } catch (e) {
    console.error("[getOrCreateConversation]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ── List the requester's conversations ──────────────────────── */
const getMyConversations = async (req, res) => {
  try {
    const isAdmin = req.user.role === "admin" || req.user.role === "superadmin";

    const conversations = await prisma.conversation.findMany({
      where: isAdmin
        ? {
            OR: [
              { participants: { some: { userId: Number(req.user.id) } } },
              { context: "support" },
            ],
          }
        : { participants: { some: { userId: Number(req.user.id) } } },
      orderBy: { lastMessageAt: "desc" },
      include: { participants: true },
    });

    const withUnread = await Promise.all(
      conversations.map(async (c) => {
        const unread = await prisma.message.count({
          where: {
            conversationId: c.id,
            senderId: { not: Number(req.user.id) },
            readBy: { none: { userId: Number(req.user.id) } },
          },
        });
        return { ...c, unread };
      })
    );

    await resolveParticipants(withUnread);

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
    const conversation = await prisma.conversation.findUnique({
      where: { id: Number(conversationId) },
      include: { participants: true },
    });
    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }
    if (!canAccess(conversation, req.user)) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }

    const messages = await prisma.message.findMany({
      where: {
        conversationId: Number(conversationId),
        deletedFor: { none: { userId: Number(req.user.id) } },
      },
      orderBy: { createdAt: "asc" },
      include: {
        replyTo: {
          select: { id: true, text: true, type: true, senderName: true, senderId: true, deleted: true },
        },
        attachments: true,
        reactions: true,
        readBy: true,
      },
    });

    // Mark all incoming messages as read by this user
    const unreadMessages = await prisma.message.findMany({
      where: {
        conversationId: Number(conversationId),
        senderId: { not: Number(req.user.id) },
        readBy: { none: { userId: Number(req.user.id) } },
      },
      select: { id: true },
    });

    if (unreadMessages.length) {
      await prisma.messageReadBy.createMany({
        data: unreadMessages.map((m) => ({ messageId: m.id, userId: Number(req.user.id) })),
        skipDuplicates: true,
      });
    }

    emitToConversation(Number(conversationId), "message:seen", {
      conversationId: Number(conversationId),
      userId: Number(req.user.id),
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

    let conversation = await prisma.conversation.findUnique({
      where: { id: Number(conversationId) },
      include: { participants: true },
    });
    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }
    if (!canAccess(conversation, req.user)) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }

    // Self-heal stale participant list for order threads
    if (conversation.context === "order" && conversation.orderId && conversation.subOrderId) {
      try {
        const resolved = await resolveContext(
          {
            context: "order",
            orderId: String(conversation.orderId),
            subOrderId: conversation.subOrderId,
          },
          req.user
        );
        if (resolved?.participants?.length) {
          const existingParticipants = await prisma.conversationParticipant.findMany({
            where: { conversationId: conversation.id },
          });
          const existingIds = new Set(existingParticipants.map((p) => p.userId));
          const toAdd = resolved.participants.filter((p) => !existingIds.has(p.userId));
          if (toAdd.length) {
            await prisma.conversationParticipant.createMany({
              data: toAdd.map((p) => ({ conversationId: conversation.id, userId: p.userId, role: p.role })),
            });
            // Reload conversation with updated participants
            conversation = await prisma.conversation.findUnique({
              where: { id: conversation.id },
              include: { participants: true },
            });
          }
        }
      } catch (refreshErr) {
        console.error("[sendMessage] participant refresh failed:", refreshErr.message);
      }
    }

    // When an admin first replies to a support thread, add them as a participant
    if (
      conversation.context === "support" &&
      !isParticipant(conversation.participants, req.user.id)
    ) {
      await prisma.conversationParticipant.upsert({
        where: {
          conversationId_userId: { conversationId: conversation.id, userId: Number(req.user.id) },
        },
        update: { role: req.user.role },
        create: { conversationId: conversation.id, userId: Number(req.user.id), role: req.user.role },
      });
    }

    let msgType = type;
    if (!msgType) {
      if (cardData) msgType = "order";
      else if (attachments.some((a) => a.kind === "image")) msgType = "image";
      else if (attachments.length) msgType = "file";
      else msgType = "text";
    }

    const message = await prisma.message.create({
      data: {
        conversationId: Number(conversationId),
        senderId: Number(req.user.id),
        senderName: req.user.userName,
        senderRole: req.user.role,
        type: msgType,
        text: (text || "").trim(),
        cardData: cardData || undefined,
        replyToId: replyTo ? Number(replyTo) : undefined,
        attachments: attachments.length ? { create: attachments } : undefined,
        readBy: { create: [{ userId: Number(req.user.id) }] },
      },
      include: {
        replyTo: {
          select: { id: true, text: true, type: true, senderName: true, senderId: true, attachments: true, deleted: true },
        },
        attachments: true,
        reactions: true,
        readBy: true,
      },
    });

    await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        lastMessage: previewFor(message),
        lastMessageAt: message.createdAt,
      },
    });

    emitMessage(conversation, message);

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

    if (message.senderId !== Number(req.user.id)) {
      return res.status(403).json({ success: false, message: "You can only edit your own messages." });
    }
    if (message.deleted) {
      return res.status(400).json({ success: false, message: "Message was deleted." });
    }

    const updatedMessage = await prisma.message.update({
      where: { id: message.id },
      data: {
        text: text.trim(),
        edited: true,
        editedAt: new Date(),
      },
      include: {
        replyTo: {
          select: { id: true, text: true, type: true, senderName: true, senderId: true, attachments: true, deleted: true },
        },
        attachments: true,
        reactions: true,
        readBy: true,
      },
    });

    emitToConversation(conversation.id, "message:updated", updatedMessage);
    res.status(200).json({ success: true, data: updatedMessage });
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
    if (message.senderId !== Number(req.user.id) && !isAdmin) {
      return res.status(403).json({ success: false, message: "Not allowed." });
    }

    // Clear related data and tombstone the message
    await prisma.$transaction([
      prisma.messageReaction.deleteMany({ where: { messageId: message.id } }),
      prisma.messageReadBy.deleteMany({ where: { messageId: message.id } }),
      prisma.messageDeletedFor.deleteMany({ where: { messageId: message.id } }),
      prisma.messageAttachment.deleteMany({ where: { messageId: message.id } }),
      prisma.message.update({
        where: { id: message.id },
        data: {
          deleted: true,
          deletedAt: new Date(),
          text: "",
          cardData: undefined,
          replyToId: null,
        },
      }),
    ]);

    const updatedMessage = await prisma.message.findUnique({
      where: { id: message.id },
      include: { reactions: true },
    });

    emitToConversation(conversation.id, "message:deleted", { id: message.id });
    res.status(200).json({ success: true, data: { id: message.id } });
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

    await prisma.messageDeletedFor.upsert({
      where: {
        messageId_userId: { messageId: message.id, userId: Number(req.user.id) },
      },
      update: {},
      create: { messageId: message.id, userId: Number(req.user.id) },
    });
    res.status(200).json({ success: true, data: { id: message.id } });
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

    const existingReaction = await prisma.messageReaction.findUnique({
      where: { messageId_userId: { messageId: message.id, userId: Number(req.user.id) } },
    });

    if (existingReaction) {
      if (existingReaction.emoji === emoji) {
        await prisma.messageReaction.delete({ where: { id: existingReaction.id } });
      } else {
        await prisma.messageReaction.update({ where: { id: existingReaction.id }, data: { emoji } });
      }
    } else {
      await prisma.messageReaction.create({
        data: { messageId: message.id, userId: Number(req.user.id), emoji },
      });
    }

    const updatedMessage = await prisma.message.findUnique({
      where: { id: message.id },
      include: {
        replyTo: {
          select: { id: true, text: true, type: true, senderName: true, senderId: true, attachments: true, deleted: true },
        },
        attachments: true,
        reactions: true,
        readBy: true,
      },
    });

    emitToConversation(conversation.id, "message:updated", updatedMessage);
    res.status(200).json({ success: true, data: updatedMessage });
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
