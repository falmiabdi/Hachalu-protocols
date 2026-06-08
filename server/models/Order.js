const mongoose = require("mongoose");

/**
 * ORDER MODEL — Multi-Vendor Marketplace (with Escrow Support)
 *
 * MULTI-VENDOR ORDER ARCHITECTURE:
 *   A buyer's single checkout can span multiple sellers.
 *   This is handled via a ParentOrder ↔ SubOrder pattern:
 *
 *   ParentOrder (this model):
 *     - Holds the full transaction, total payment, and buyer address.
 *     - escrowStatus tracks payment lifecycle:
 *         held     → funds collected, not yet released to sellers
 *         released → funds distributed to sellers after delivery confirmation
 *         refunded → funds returned to buyer (cancellation / dispute)
 *     - payoutDate: when funds become eligible to transfer to sellers
 *
 *   SubOrders (subOrders array):
 *     - Each SubOrder is a slice of the cart belonging to one shopId.
 *     - Sellers see only their SubOrder via /api/seller/orders.
 *     - Delivery agents are assigned at the SubOrder level.
 *
 * ORDER STATUS FLOW:
 *   pending → processing → shipped → in_transit → delivered → completed
 *                        ↘ cancelled (any time before shipped)
 */
const SubOrderSchema = new mongoose.Schema(
  {
    /* ── Shop Reference ──────────────────────────────────────── */
    shopId: {
      type: mongoose.Schema.Types.Mixed,
      required: false,
    },
    shopName: { type: String }, // Snapshot at order time (shop may rename later)

    /* ── Items for this seller's sub-order ───────────────────── */
    items: [
      {
        productId: { type: String, required: true },
        title: { type: String },
        image: { type: String },
        price: { type: Number },
        quantity: { type: Number, default: 1 },
        sellerId: { type: String }, // Denormalized for quick seller queries
      },
    ],

    /* ── Sub-order financial totals ──────────────────────────── */
    subTotal: { type: Number, default: 0 },
    deliveryFee: { type: Number, default: 0 },

    /* ── Platform commission split (computed when payment paid) ─
       commission = platformFee% of subTotal (platform keeps).
       netPayout  = subTotal - commission (released to seller from
                    escrow upon delivery confirmation). */
    commission: { type: Number, default: 0 },
    netPayout: { type: Number, default: 0 },

    /* ── Sub-order status (tracks per-seller fulfillment) ────── */
    status: {
      type: String,
      enum: [
        "pending",                       // Order placed, seller not yet confirmed
        "processing",                    // Seller confirmed and preparing
        "shipped",                       // Handed off to delivery
        "in_transit",                    // Active delivery (triggers pulse animation)
        "delivered",                     // Legacy: kept for orders predating the buyer-confirmation gate.
        "awaiting_buyer_confirmation",   // Agent marked physical handover done — waiting for buyer signature.
        "closed",                        // Buyer confirmed + escrow released. Moves to history.
        "completed",                     // Legacy synonym for closed (still used by older order paths).
        "cancelled",                     // Cancelled before shipping (or refunded after dispute).
      ],
      default: "pending",
    },

    /* ── Assigned Delivery Agent ─────────────────────────────── */
    deliveryAgent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    /* ── Tracking Information ────────────────────────────────── */
    trackingInfo: {
      trackingId: { type: String },
      currentLocation: { type: String },
      estimatedArrival: { type: Date },
      /* History log for real-time tracking page */
      statusHistory: [
        {
          status: { type: String },
          location: { type: String },
          timestamp: { type: Date, default: Date.now },
          note: { type: String },
        },
      ],
    },

    /* ── Buyer-side confirmation of receipt ──────────────────── */
    /* Populated when the buyer signs the "I received this" form. The
       presence of confirmedAt is the canonical signal that escrow may
       release for this sub-order. agreed must be true; signature is
       the typed full name kept for dispute evidence. */
    buyerConfirmation: {
      confirmedAt: { type: Date, default: null },
      signature: { type: String, default: "" },
      agreed: { type: Boolean, default: false },
      note: { type: String, default: "" },
    },

    /* Per-sub-order dispute state; the parent Order also carries one
       so admins can freeze the whole transaction. */
    disputeStatus: {
      type: String,
      enum: ["none", "open", "resolved"],
      default: "none",
    },

    /* Stamp set the moment releaseEscrowForSubOrder finishes for this
       slice — distinct from order.payoutDate (which is the seller's
       payable date after the platform hold period). */
    escrowReleasedAt: { type: Date, default: null },
  },
  { _id: true }
);

/* ── Parent Order Schema ──────────────────────────────────────── */
const OrderSchema = new mongoose.Schema(
  {
    /* ── Buyer Reference ─────────────────────────────────────── */
    userId: {
      type: String,
      required: true,
    },
    cartId: { type: String },

    /* ── Legacy flat cart items (kept for backward compatibility) ── */
    /* New orders should use subOrders instead.
       This field is retained so existing orders don't break. */
    cartItems: [
      {
        productId: { type: String },
        title: { type: String },
        image: { type: String },
        // stored as integer cents
        price: { type: Number },
        quantity: { type: Number },
      },
    ],

    /* ── Multi-vendor sub-orders ─────────────────────────────── */
    /* Each entry = one seller's slice of the cart.
       Populated during checkout when cart has multi-seller items. */
    subOrders: [SubOrderSchema],

    /* ── Delivery Address (snapshot at order time) ───────────── */
    addressInfo: {
      addressId: { type: String },
      address: { type: String },
      city: { type: String },
      pincode: { type: String },
      phone: { type: String },
      notes: { type: String },
    },

    /* ── Top-level Order Status ──────────────────────────────── */
    /* For single-seller orders (legacy), this tracks the overall state.
       For multi-seller orders, use subOrders[*].status instead. */
    orderStatus: {
      type: String,
      enum: [
        "pending",
        "processing",
        "shipped",
        "in_transit",
        "delivered",
        "completed",
        "cancelled",
      ],
      default: "pending",
    },

    /* ── Payment ─────────────────────────────────────────────── */
    paymentMethod: { type: String }, // 'paypal', 'chapa', 'telebirr', 'cod'
    paymentStatus: { type: String, default: "pending" }, // 'pending', 'paid', 'failed'
    paymentId: { type: String },   // Gateway transaction ID
    payerId: { type: String },     // Gateway payer reference

    /* ── Financial Totals ────────────────────────────────────── */
    totalAmount: { type: Number, required: true },

    /* ── Platform Commission (selling fee) ───────────────────────
       platformFeePercent: rate applied at payment time (e.g. 5).
       platformCommission: total platform cut across all sub-orders.
       sellerNetTotal:     total released to sellers after commission. */
    platformFeePercent: { type: Number, default: 0 },
    platformCommission: { type: Number, default: 0 },
    sellerNetTotal: { type: Number, default: 0 },

    /* ── Escrow System ───────────────────────────────────────── */
    /* held     → money collected but not yet released to seller(s)
       released → confirmed delivery; funds distributed to sellers
       refunded → buyer received money back (cancel / dispute) */
    escrowStatus: {
      type: String,
      enum: ["held", "released", "refunded"],
      default: "held",
    },
    /* When funds become eligible for seller payout.
       Typically: delivery confirmation date + platform hold period. */
    payoutDate: { type: Date, default: null },

    /* ── Dispute + admin override ────────────────────────────── */
    /* When open, releaseEscrowForSubOrder refuses to credit anyone for
       any sub-order on this parent — the whole transaction freezes
       until an admin resolves the dispute. */
    disputeStatus: {
      type: String,
      enum: ["none", "open", "resolved"],
      default: "none",
    },
    disputeReason: { type: String, default: "" },
    adminOverride: {
      by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      action: { type: String, default: "" }, // "force-release" | "refund" | "open-dispute" | "resolve-dispute"
      reason: { type: String, default: "" },
      at: { type: Date, default: null },
    },

    /* Stamp set when every sub-order is closed. Drives the buyer's
       "History" tab. */
    closedAt: { type: Date, default: null },

    /* ── Timestamps ──────────────────────────────────────────── */
    orderDate: { type: Date, default: Date.now },
    orderUpdateDate: { type: Date, default: Date.now },
  },
  {
    /* Automatically manages createdAt / updatedAt */
    timestamps: true,
  }
);

module.exports = mongoose.model("Order", OrderSchema);
