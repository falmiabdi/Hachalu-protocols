const mongoose = require("mongoose");

const DeliveryJobSchema = new mongoose.Schema(
  {
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    posterType: {
      type: String,
      enum: ["seller", "user"],
      required: true,
    },
    jobType: {
      type: String,
      enum: ["order_delivery", "direct_job"],
      required: true,
    },
    orderRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },
    subOrderRef: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    /* Snapshot of the linked sub-order at posting time. Lets the agent's
       marketplace card render product thumbnails / item counts / buyer
       city WITHOUT a per-card Order lookup, and survives even if the
       parent Order is later edited. Populated only for order_delivery
       jobs; null for direct_job. */
    orderSnapshot: {
      itemCount: { type: Number, default: 0 },
      grossValue: { type: Number, default: 0 },
      buyerCity: { type: String, default: "" },
      buyerName: { type: String, default: "" },
      items: [
        {
          productId: { type: String },
          title: { type: String },
          image: { type: String },
          price: { type: Number },
          quantity: { type: Number },
        },
      ],
    },
    itemTitle: {
      type: String,
      required: true,
    },
    itemType: {
      type: String,
      default: "general",
    },
    itemDescription: {
      type: String,
      default: "",
    },
    pickupLocation: {
      address: String,
      city: String,
      coordinates: {
        lat: Number,
        lng: Number,
      },
    },
    deliveryLocation: {
      address: String,
      city: String,
      coordinates: {
        lat: Number,
        lng: Number,
      },
    },
    distanceKm: {
      type: Number,
      required: true,
    },
    estimatedDays: {
      type: Number,
      default: 1,
    },
    deliveryWindow: {
      type: String,
    },
    requiredVehicleType: {
      type: String,
      enum: ["motorcycle", "bicycle", "car", "van", "truck"],
      required: true,
    },
    weightCapacity: {
      type: Number,
    },
    riskLevel: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "low",
    },
    insuranceRequired: {
      type: Boolean,
      default: false,
    },
    payout: {
      type: Number,
      required: true,
    },
    payoutMethod: {
      type: String,
      enum: ["chapa", "telebirr", "paypal", "cod", "platform_credit"],
      required: true,
    },
    status: {
      type: String,
      enum: [
        "posted",
        "accepted",
        "picked_up",
        "in_transit",
        "out_for_delivery",
        "delivered",                     // Legacy: pre-buyer-confirmation gate.
        "awaiting_buyer_confirmation",   // Physical handover done; buyer must sign before escrow releases.
        "closed",                        // Confirmed (or force-released by admin); archived to history.
        "failed",
        "disputed",
        "cancelled",
      ],
      default: "posted",
    },
    selectedAgentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    contractTerms: {
      liability: String,
      agentLiabilityPercent: Number,
      customsHandling: String,
      unreachablePlan: String,
      pickupDeadline: Date,
      deliveryDeadline: Date,
    },
    contractContent: {
      type: String,
      default: "",
    },
    contractSignedByPoster: {
      type: Boolean,
      default: false,
    },
    contractSignedByAgent: {
      type: Boolean,
      default: false,
    },
    signatures: {
      posterSignature: String,
      agentSignature: String,
      signedAtPoster: Date,
      signedAtAgent: Date,
    },
    deliveryProof: {
      type: String,
      default: "",
    },
    postedAt: {
      type: Date,
      default: Date.now,
    },
    acceptedAt: {
      type: Date,
    },
    completedAt: {
      type: Date,
    },
    /* Set when the buyer signs the confirmation form (or when an admin
       force-releases on the buyer's behalf). Distinct from completedAt
       which marks the physical handover. */
    buyerConfirmedAt: { type: Date, default: null },
    closedAt: { type: Date, default: null },
    /* Once true, the job leaves the agent's active board and lives only
       in the history view. Set whenever status flips to closed/failed. */
    historyArchived: { type: Boolean, default: false },
    applicants: [
      {
        agentId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        appliedAt: {
          type: Date,
          default: Date.now,
        },
        proposedPrice: {
          type: Number,
        },
        // Free-text bid pitch the agent wrote in the apply modal.
        proposalText: {
          type: String,
          default: "",
        },
        // Stamped e-signature recorded at apply time. Used as the agent
        // side of the bilateral contract if/when the bid is accepted.
        agentSignature: {
          type: String,
          default: "",
        },
        // Legacy field kept for backwards compatibility with older invites
        // that wrote { message } instead of { proposalText }.
        message: {
          type: String,
        },
        status: {
          type: String,
          enum: ["applied", "accepted", "rejected"],
          default: "applied",
        },
      },
    ],
    trackingLogs: [
      {
        timestamp: {
          type: Date,
          default: Date.now,
        },
        status: String,
        note: String,
        location: String,
        updatedBy: {
          type: String,
          enum: ["poster", "agent", "system"],
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

DeliveryJobSchema.index({
  status: 1,
  requiredVehicleType: 1,
  "pickupLocation.city": 1,
});
DeliveryJobSchema.index({ selectedAgentId: 1, status: 1 });
DeliveryJobSchema.index({ postedBy: 1, status: 1 });

module.exports = mongoose.model("DeliveryJob", DeliveryJobSchema);
