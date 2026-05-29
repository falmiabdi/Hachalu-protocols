const mongoose = require("mongoose");

/**
 * PLATFORM CONFIG MODEL — Multi-Vendor Marketplace
 *
 * Formerly suggested as "SuperAdmin.js" — renamed to PlatformConfig
 * per architecture recommendation: keeps User as the single source of
 * truth for authentication. This model stores only global platform
 * variables, not admin identity.
 *
 * Design: Singleton pattern — only ONE document should ever exist.
 * Access via: PlatformConfig.findOne() or PlatformConfig.getConfig()
 *
 * Managed by users with role === 'superadmin'.
 *
 * commissionSettings:
 *   platformFee        → % taken from each sale (e.g., 5 = 5%)
 *   deliveryFeePercent → % of delivery fee kept by platform
 *
 * premiumPlans:
 *   Subscription tiers sellers can pay for (e.g., Basic, Pro, Enterprise).
 *   Features array holds human-readable benefit strings.
 *
 * maintenanceMode:
 *   When true, the API can return 503 responses and the frontend
 *   shows a maintenance banner to buyers/sellers.
 *
 * supportedLanguages:
 *   Platform-wide enabled language codes. Match client/src/config/index.js.
 *
 * supportedCurrencies:
 *   For multi-currency display. 'ETB' (Ethiopian Birr) is the base.
 */
const PlatformConfigSchema = new mongoose.Schema(
  {
    /* ── Platform Identity ───────────────────────────────────── */
    platformName: {
      type: String,
      default: "Marketplace",
      trim: true,
    },
    platformEmail: {
      type: String,
      trim: true,
      lowercase: true,
    },
    logoUrl: { type: String },

    /* ── Commission / Fee Settings ───────────────────────────── */
    commissionSettings: {
      /* Percentage of each sale the platform keeps (e.g., 5 = 5%) */
      platformFee: {
        type: Number,
        default: 5,
        min: 0,
        max: 100,
      },
      /* Percentage of delivery fee kept by the platform */
      deliveryFeePercent: {
        type: Number,
        default: 10,
        min: 0,
        max: 100,
      },
      /* Escrow hold period in days before seller payout is released */
      escrowHoldDays: {
        type: Number,
        default: 3,
        min: 0,
      },
    },

    /* ── Premium Seller Subscription Plans ───────────────────── */
    /* Each plan is shown in the seller onboarding / upgrade flow */
    premiumPlans: [
      {
        planName: { type: String, required: true },   // 'Basic', 'Pro', 'Enterprise'
        price: { type: Number, required: true },       // Monthly price in ETB
        currency: { type: String, default: "ETB" },
        features: [{ type: String }],                 // Human-readable benefit strings
        maxProducts: { type: Number, default: 50 },   // Product listing cap
        featuredSlots: { type: Number, default: 0 },  // Homepage featured spots
        isActive: { type: Boolean, default: true },
      },
    ],

    /* ── Platform Maintenance ────────────────────────────────── */
    /* Toggle to true to display maintenance banner & block purchases */
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    maintenanceMessage: {
      type: String,
      default: "We are currently undergoing maintenance. Please check back soon.",
    },

    /* ── Supported Languages ─────────────────────────────────── */
    /* Language codes that are active on the platform UI */
    supportedLanguages: {
      type: [String],
      default: ["en", "am", "om"], // English, Amharic, Afaan Oromo
    },

    /* ── Supported Payment Providers ────────────────────────── */
    /* Toggle payment gateways on/off without code changes */
    paymentProviders: {
      paypal: { type: Boolean, default: true },
      chapa: { type: Boolean, default: false },   // Ethiopian gateway
      telebirr: { type: Boolean, default: false }, // Ethiopian mobile money
      cod: { type: Boolean, default: true },       // Cash on delivery
    },

    /* ── Category Management ─────────────────────────────────── */
    /* Total number of active categories (for admin dashboard display) */
    totalCategories: { type: Number, default: 100 },
  },
  {
    /* Automatically adds createdAt and updatedAt fields */
    timestamps: true,
  }
);

/**
 * Static helper: retrieves the single platform config document.
 * Creates one with defaults if none exists (safe for first launch).
 */
PlatformConfigSchema.statics.getConfig = async function () {
  let config = await this.findOne();
  if (!config) {
    config = await this.create({});
  }
  return config;
};

const PlatformConfig = mongoose.model("PlatformConfig", PlatformConfigSchema);
module.exports = PlatformConfig;
