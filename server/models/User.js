const mongoose = require("mongoose");

/**
 * USER MODEL — Multi-Vendor Marketplace
 *
 * Roles:
 *   user           → Regular shopper (default)
 *   seller         → Vendor with a shop (see Shop model)
 *   admin          → Platform admin (manages products, orders)
 *   superadmin     → Platform owner (manages admins, commissions)
 *   delivery_agent → Handles order deliveries, has delivery profile
 *
 * sellerInfo:   Populated when role === 'seller'
 * deliveryInfo: Populated when role === 'delivery_agent'
 * language:     UI language preference for multi-language support
 */
const UserSchema = new mongoose.Schema(
  {
    /* ── Core Auth Fields ─────────────────────────────────────── */
    userName: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },

    /* ── Role — Strictly enumerated for auth middleware ─────── */
    role: {
      type: String,
      enum: ["user", "seller", "admin", "superadmin", "delivery_agent"],
      default: "user",
    },

    /* ── Password Change Flag (for first-time sellers) ─────────── */
    requiresPasswordChange: {
      type: Boolean,
      default: false,
    },

     /* ── Account Ban Flag (admin moderation) ───────────────────── */
     /* When true, the user is blocked from logging in. */
     isBanned: {
       type: Boolean,
       default: false,
     },
     
    /* ── Approval Status (seller self-registration moderation) ──── */
    /* Sellers who self-register start as 'pending' and cannot log in
       until an admin sets this to 'approved'. Buyers/delivery agents
       default to 'approved' (no moderation required). */
    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "approved",
    },
    approvalReviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    approvalReviewedAt: { type: Date, default: null },
    approvalRejectionReason: { type: String, default: "" },

    /* ── Wishlist (buyer saved products) ───────────────────────── */
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],

    /* ── Profile media (all roles) ─────────────────────────────── */
    /* Avatar + cover banner. Stored as image URLs or base64 data URLs
       (consistent with how delivery docs are persisted). */
    profilePhoto: { type: String, default: "" },
    profileBanner: { type: String, default: "" },

    /* ── Email Verification / OTP ──────────────────────────────── */
    /* emailVerified gates login. twoFactorCode/Expires hold the
       most recent emailed OTP (bcrypt hash + expiry). */
    emailVerified: { type: Boolean, default: false },
    twoFactorCode: { type: String, default: null },   // bcrypt hash of the 6-digit code
    twoFactorExpires: { type: Date, default: null },

    /* ── Password Reset (OTP-based) ────────────────────────────── */
    resetToken: { type: String, default: null },       // bcrypt hash of the 6-digit reset OTP
    resetTokenExpires: { type: Date, default: null },
    resetAttempts: { type: Number, default: 0 },        // wrong-OTP guesses (capped)

    /* ── Seller Profile (role === 'seller') ─────────────────── */
    sellerInfo: {
      businessName: { type: String, trim: true },
      phone: { type: String, trim: true },
      location: {
        country: { type: String, default: "Ethiopia" },
        region: { type: String, trim: true },
        city: { type: String, trim: true },
        subCity: { type: String, trim: true },
        kebele: { type: String, trim: true },
        latitude: { type: Number },
        longitude: { type: Number }
      },
      /* Category key from the platform's 100 categories list */
      sellerCategory: { type: String },
      /* Seller's business logo (Cloudinary URL) */
      logo: { type: String, default: "" },
      /* Seller's profile image (Cloudinary URL) */
      profileImage: { type: String, default: "" },
      /* Approved by admin/superadmin */
      isVerified: { type: Boolean, default: false },
      /* Aggregate rating from buyer reviews */
      rating: { type: Number, default: 0, min: 0, max: 5 },
      totalRatings: { type: Number, default: 0 },
      joinedDate: { type: Date },

      /* ── Badge-tier progression ─────────────────────────────────
         Cached metrics + the awarded tier. Recomputed by the badge
         engine (helpers/badge-engine.js) on order/review/purchase
         events. badgeTier drives the avatar ring + tier pill in UI. */
      metrics: {
        servicesSold: { type: Number, default: 0 },       // completed sub-orders fulfilled
        reviewsReceived: { type: Number, default: 0 },    // mirrors totalRatings
        avgRating: { type: Number, default: 0 },          // mirrors rating
        materialsPurchased: { type: Number, default: 0 }, // units the seller bought on-platform
      },
      badgeTier: {
        type: String,
        enum: ["none", "bronze", "silver", "gold"],
        default: "none",
      },
      badgeTierAwardedAt: { type: Date, default: null },
    },

    /* ── Delivery Agent Profile (role === 'delivery_agent') ──── */
    deliveryInfo: {
      vehicleType: { type: String, enum: ['motorcycle', 'bicycle', 'car', 'van', 'truck'] },
      vehiclePlate: { type: String },
      licenseNumber: { type: String, trim: true },
      licenseDocumentUrl: { type: String },
      insuranceDocumentUrl: { type: String },
      isAvailable: { type: Boolean, default: true },
      serviceAreas: [String], // Cities agent can work in
      verificationBadges: [{
        badgeType: { type: String, enum: ['identity', 'vehicle', 'license', 'insurance', 'background', 'stargebeya'] },
        status: { type: String, enum: ['pending', 'approved', 'rejected'] },
        documentUrl: { type: String },
        approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        approvedAt: { type: Date }
      }],
      rating: { type: Number, default: 0, min: 0, max: 5 },
      completedJobs: { type: Number, default: 0 },
      monthlyEarnings: { type: Number, default: 0 },

      /* ── Trust score (Job-Success 100) ──────────────────────────
         confirmedDeliveries: lifetime count of buyer-signed releases.
         disputedDeliveries:  refunded / failed deliveries (drag on score).
         successRate:         rolling % over the last 50 outcomes —
                              the "trusted agent" badge unlocks at >=95.
         recentJobOutcomes:   FIFO window of the last 50 outcomes,
                              maintained via $push $slice -50. The
                              window is the source of truth; successRate
                              is just the cached read. */
      confirmedDeliveries: { type: Number, default: 0 },
      disputedDeliveries:  { type: Number, default: 0 },
      successRate:         { type: Number, default: 0, min: 0, max: 100 },
      recentJobOutcomes: [{
        jobId:   { type: mongoose.Schema.Types.ObjectId, ref: "DeliveryJob" },
        outcome: { type: String, enum: ["confirmed", "disputed", "refunded"] },
        at:      { type: Date, default: Date.now },
      }],
    },

    /* ── UI Language Preference ──────────────────────────────── */
    /* Supports: 'en' (English), 'am' (Amharic), 'om' (Afaan Oromo) */
    language: {
      type: String,
      enum: ["en", "am", "om"],
      default: "en",
    },
  },
  {
    /* Automatically adds createdAt and updatedAt fields */
    timestamps: true,
  }
);

UserSchema.index({ 'deliveryInfo.serviceAreas': 1 });
UserSchema.index({ 'deliveryInfo.verificationBadges.badgeType': 1, 'deliveryInfo.verificationBadges.status': 1 });

const User = mongoose.model("User", UserSchema);
module.exports = User;
