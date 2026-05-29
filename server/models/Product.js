const mongoose = require("mongoose");

/**
 * PRODUCT MODEL — Multi-Vendor Marketplace
 *
 * Each product now belongs to a Shop (seller field).
 * Products with seller = null are treated as "Platform Default" products
 * created before the multi-vendor feature — this prevents the current
 * admin panel from breaking while vendor dashboards are being built.
 *
 * stockStatus automatically mirrors totalStock but can be set manually
 * by the seller for pre-orders or custom visibility control.
 *
 * deliveryOptions: Sellers set their own delivery preferences per product.
 *   - available: whether this product ships
 *   - estimatedDays: expected delivery window
 *   - deliveryFee: seller's charge (platform may add its own fee on top)
 *   - pickupAvailable: allows local pickup from seller's location
 */
const productSchema = new mongoose.Schema(
  {
    /* ── Media ───────────────────────────────────────────────── */
    image: { type: String },

    /* ── Core Listing Info ───────────────────────────────────── */
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    category: { type: String },
    brand: { type: String, trim: true },

    /* ── Pricing ─────────────────────────────────────────────── */
    price: { type: Number, required: true, min: 0 },
    /* salePrice: if set and lower than price, this is the effective price */
    salePrice: { type: Number, min: 0 },

    /* ── Inventory ───────────────────────────────────────────── */
    totalStock: { type: Number, default: 0, min: 0 },
    /* Computed status — drives "In Stock / Low Stock / Out of Stock" UI */
    stockStatus: {
      type: String,
      enum: ["in_stock", "low_stock", "out_of_stock"],
      default: "in_stock",
    },

    /* ── Reviews ─────────────────────────────────────────────── */
    averageReview: { type: Number, default: 0, min: 0, max: 5 },

    /* ── Seller / Shop Reference ─────────────────────────────── */
    /* null for legacy platform products (safe default).
       Populated once a seller claims or creates a product. */
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      default: null,
    },

    /* ── Delivery Options (set per product by seller) ─────────── */
    deliveryOptions: {
      /* Whether this product can be delivered to buyers */
      available: { type: Boolean, default: true },
      /* Expected delivery time window in calendar days */
      estimatedDays: { type: Number, default: 3, min: 1 },
      /* Delivery fee in local currency (ETB by default) */
      deliveryFee: { type: Number, default: 0, min: 0 },
      /* Allow buyer to pick up locally from seller's location */
      pickupAvailable: { type: Boolean, default: false },
    },
  },
  {
    /* Automatically adds createdAt and updatedAt fields */
    timestamps: true,
  }
);

module.exports = mongoose.model("Product", productSchema);