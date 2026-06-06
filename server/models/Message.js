const mongoose = require("mongoose");

/**
 * MESSAGE MODEL — a single chat message within a Conversation.
 *
 * Telegram-style: supports text + attachments (images / PDFs / files),
 * rich card types (product/order/delivery), replies, reactions, edit,
 * and two-tier delete (for-everyone tombstone + per-user "delete for me").
 * Persisted for history; delivered live via Socket.io.
 */
const AttachmentSchema = new mongoose.Schema(
  {
    url: { type: String, required: true }, // image URL / data URL / file URL
    name: { type: String, default: "" },
    mime: { type: String, default: "" },
    size: { type: Number, default: 0 },
    kind: { type: String, enum: ["image", "file"], default: "file" },
  },
  { _id: false }
);

const ReactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    emoji: { type: String, required: true },
  },
  { _id: false }
);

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

    // Message body. `text` is optional because an image/file message may
    // carry only attachments. A card message carries `cardData`.
    type: {
      type: String,
      enum: ["text", "image", "file", "product", "order", "delivery", "system"],
      default: "text",
    },
    text: { type: String, default: "", trim: true },
    attachments: { type: [AttachmentSchema], default: [] },
    cardData: { type: mongoose.Schema.Types.Mixed, default: null }, // product/order/delivery card payload

    // Reply threading (quote a previous message).
    replyTo: { type: mongoose.Schema.Types.ObjectId, ref: "Message", default: null },

    // Reactions + read receipts.
    reactions: { type: [ReactionSchema], default: [] },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    // Edit / delete state.
    edited: { type: Boolean, default: false },
    editedAt: { type: Date, default: null },
    deleted: { type: Boolean, default: false }, // "delete for everyone" tombstone
    deletedAt: { type: Date, default: null },
    deletedFor: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], // "delete for me"

    pinned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

MessageSchema.index({ conversation: 1, createdAt: 1 });

module.exports = mongoose.model("Message", MessageSchema);
