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
    },

    /* ── Delivery Agent Profile (role === 'delivery_agent') ──── */
    deliveryInfo: {
      vehicleType: { type: String }, // e.g. 'motorcycle', 'bicycle', 'car'
      licenseNumber: { type: String, trim: true },
      /* Toggles agent's availability to accept new orders */
      isAvailable: { type: Boolean, default: true },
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

const User = mongoose.model("User", UserSchema);
module.exports = User;
