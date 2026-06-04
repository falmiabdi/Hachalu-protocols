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
        "delivered",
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
