const express = require("express");
const { authMiddleware } = require("../../controllers/auth/auth-controller");
const {
  getOrCreateConversation,
  getMyConversations,
  getMessages,
  sendMessage,
} = require("../../controllers/chat/chat-controller");

const router = express.Router();

// All chat routes require authentication
router.use(authMiddleware);

router.post("/conversations", getOrCreateConversation);
router.get("/conversations", getMyConversations);
router.get("/conversations/:conversationId/messages", getMessages);
router.post("/conversations/:conversationId/messages", sendMessage);

module.exports = router;
