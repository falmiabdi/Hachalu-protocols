const mongoose = require("mongoose");

/**
 * FEEDBACK
 *
 * One row per (order, sub-order, fromUser → toUser) relationship.
 *
 * After a sub-order closes, four ratings can land here:
 *   buyer  → seller
 *   buyer  → delivery agent
 *   seller → buyer
 *   seller → delivery agent
 *
 * The unique index enforces "one rating per relationship per order" so
 * repeat submits update via upsert rather than duplicating rows. The
 * existing ProductReview model is product-scoped and unrelated.
 */
const FeedbackSchema = new mongoose.Schema(
  {
    orderRef:    { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
    subOrderRef: { type: mongoose.Schema.Types.ObjectId, required: true },
    jobRef:      { type: mongoose.Schema.Types.ObjectId, ref: "DeliveryJob", default: null },

    fromUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    fromRole: { type: String, enum: ["user", "seller"], required: true },

    toUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    toRole: { type: String, enum: ["user", "seller", "delivery_agent"], required: true },

    rating:  { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, default: "" },
  },
  { timestamps: true }
);

FeedbackSchema.index(
  { orderRef: 1, fromUser: 1, toUser: 1 },
  { unique: true }
);
FeedbackSchema.index({ toUser: 1, toRole: 1 });

module.exports = mongoose.model("Feedback", FeedbackSchema);
