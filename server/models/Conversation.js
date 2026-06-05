const mongoose = require("mongoose");

/**
 * CONVERSATION MODEL — Real-time chat between marketplace parties.
 *
 * A conversation is a single room shared by all parties tied to a context:
 *   - context "order": buyer ↔ seller ↔ assigned delivery agent
 *       key = "order:<orderId>:<subOrderId>"
 *   - context "job":   poster ↔ selected delivery agent
 *       key = "job:<jobId>"
 *
 * The deterministic `key` guarantees one room per context, so re-opening
 * a chat always resolves to the same conversation (find-or-create).
 */
const ConversationSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    context: { type: String, enum: ["order", "job", "shop", "support"], required: true },

    orderRef: { type: mongoose.Schema.Types.ObjectId, ref: "Order", default: null },
    subOrderRef: { type: mongoose.Schema.Types.ObjectId, default: null },
    jobRef: { type: mongoose.Schema.Types.ObjectId, ref: "DeliveryJob", default: null },

    participants: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        role: { type: String },
      },
    ],

    title: { type: String, default: "" },
    lastMessage: { type: String, default: "" },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

ConversationSchema.index({ "participants.user": 1, lastMessageAt: -1 });

module.exports = mongoose.model("Conversation", ConversationSchema);
