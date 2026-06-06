const express = require("express");
const { authMiddleware } = require("../../controllers/auth/auth-controller");
const {
  getOrCreateConversation,
  getMyConversations,
  getMessages,
  sendMessage,
  editMessage,
  deleteMessageForEveryone,
  deleteMessageForMe,
  reactToMessage,
} = require("../../controllers/chat/chat-controller");

const router = express.Router();

// All chat routes require authentication
router.use(authMiddleware);

router.post("/conversations", getOrCreateConversation);
router.get("/conversations", getMyConversations);
router.get("/conversations/:conversationId/messages", getMessages);
router.post("/conversations/:conversationId/messages", sendMessage);

// Message-level actions (Telegram-style)
router.patch("/messages/:messageId", editMessage);
router.delete("/messages/:messageId", deleteMessageForEveryone);
router.post("/messages/:messageId/delete-for-me", deleteMessageForMe);
router.post("/messages/:messageId/react", reactToMessage);

module.exports = router;
