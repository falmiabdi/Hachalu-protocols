const mongoose = require("mongoose");

/**
 * MESSAGE MODEL — A single chat message within a Conversation.
 * Persisted for history; delivered live via Socket.io to the
 * conversation room and to each participant's personal room.
 */
const MessageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    senderName: { type: String, default: "" },
    senderRole: { type: String, default: "" },
    text: { type: String, required: true, trim: true },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

MessageSchema.index({ conversation: 1, createdAt: 1 });

module.exports = mongoose.model("Message", MessageSchema);
