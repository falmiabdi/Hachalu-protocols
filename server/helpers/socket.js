/**
 * SOCKET.IO SINGLETON
 *
 * Holds the live Socket.io server instance so controllers can emit
 * events without importing server.js (which would create a cycle).
 * The instance is registered once during bootstrap via initSocket().
 *
 * Room convention:
 *   conv:<conversationId>  → everyone currently viewing a conversation
 *   user:<userId>          → a participant's personal room (unread pings)
 */
let io = null;

function setIO(instance) {
  io = instance;
}

function getIO() {
  return io;
}

/** Emit a new message to the conversation room and each participant. */
function emitMessage(conversation, message) {
  if (!io) return;
  const convId = conversation._id.toString();
  io.to(`conv:${convId}`).emit("message:new", message);

  (conversation.participants || []).forEach((p) => {
    const uid = (p.user?._id || p.user)?.toString();
    if (uid) io.to(`user:${uid}`).emit("conversation:updated", {
      conversationId: convId,
      lastMessage: message.text,
      lastMessageAt: message.createdAt,
      from: message.sender,
    });
  });
}

/** Emit any conversation-scoped event to everyone viewing it. */
function emitToConversation(conversationId, event, payload) {
  if (!io) return;
  io.to(`conv:${conversationId.toString()}`).emit(event, payload);
}

/** Ping each participant's personal room (cross-page notifications). */
function emitToParticipants(conversation, event, payload) {
  if (!io) return;
  (conversation.participants || []).forEach((p) => {
    const uid = (p.user?._id || p.user)?.toString();
    if (uid) io.to(`user:${uid}`).emit(event, payload);
  });
}

/** Broadcast to every connected socket. Used for marketplace-level
   events ("a new delivery job was posted") where the audience is
   "all currently-online users", not a specific room. Each consumer
   is responsible for filtering by role on its side. */
function emitToAll(event, payload) {
  if (!io) return;
  io.emit(event, payload);
}

module.exports = { setIO, getIO, emitMessage, emitToConversation, emitToParticipants, emitToAll };
