const mongoose = require("mongoose");

/**
 * SHOP MODEL — Multi-Vendor Marketplace
 *
 * Represents a vendor's storefront on the platform.
 *
 * Relationship:
 *   - owner (1-to-1 with User) — unique constraint ensures one
 *     seller cannot accidentally open multiple shops.
 *   - products (1-to-many with Product) — list of the shop's listings.
 *
 * Verification lifecycle: pending → verified | rejected
 *   Admin/SuperAdmin reviews shop applications and updates verificationStatus.
 *   Only 'verified' shops can list products visible to buyers.
 */
const ShopSchema = new mongoose.Schema(
  {
    /* ── Ownership ────────────────────────────────────────────── */
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      /* Enforces one shop per seller account */
      unique: true,
    },

    /* ── Shop Identity ───────────────────────────────────────── */
    shopName: {
      type: String,
      required: true,
      unique: true,   // Shop names are globally unique on the platform
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    /* Cloudinary URL (or similar) for shop logo image */
    logo: { type: String },
    /* Cloudinary URL for shop banner/cover image */
    banner: { type: String },
    /* Category key matching the platform's allCategories list */
    category: { type: String },

    /* ── Location ────────────────────────────────────────────── */
    location: {
      address: { type: String, trim: true },
      city: { type: String, trim: true },
      /* Coordinates for map-based delivery distance calculation */
      coordinates: {
        lat: { type: Number },
        lng: { type: Number },
      },
    },

    /* ── Verification Status (controlled by admin) ───────────── */
    verificationStatus: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
    },

    /* ── Aggregate Buyer Rating ──────────────────────────────── */
    rating: { type: Number, default: 0, min: 0, max: 5 },
    totalRatings: { type: Number, default: 0 },

    /* ── Product References ──────────────────────────────────── */
    /* Stores ObjectIds of products belonging to this shop.
       Use Product.seller field as the primary source of truth;
       this array enables fast shop-level product queries. */
    products: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
      },
    ],

    /* ── Social / Contact ────────────────────────────────────── */
    phone: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },

    /* ── Platform Metrics ────────────────────────────────────── */
    totalSales: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 },
  },
  {
    /* Automatically adds createdAt and updatedAt fields */
    timestamps: true,
  }
);

const Shop = mongoose.model("Shop", ShopSchema);
module.exports = Shop;
