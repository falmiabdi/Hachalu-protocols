const mongoose = require("mongoose");

const ShopSchema = new mongoose.Schema(
  {
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    /* Legacy field — kept in sync with sellerId for old DB indexes */
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    shopName: {
      type: String,
      required: true,
      trim: true,
    },
    logo: {
      type: String,
      default: "",
    },
    banner: {
      type: String,
      default: "",
    },
    location: {
      country: { type: String, default: "Ethiopia" },
      region: { type: String, trim: true },
      city: { type: String, trim: true },
      subCity: { type: String, trim: true },
      kebele: { type: String, trim: true },
      address: { type: String, trim: true },
      latitude: { type: Number },
      longitude: { type: Number }
    },
    phone: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    socialLinks: {
      telegram: { type: String, trim: true },
      whatsapp: { type: String, trim: true },
      facebook: { type: String, trim: true },
    },
    /* Government-issued commercial / trade license number. Free-form
       string — different regions issue different formats (e.g. Ethiopian
       TIN/TRN). Optional today; required at admin verification time. */
    commercialLicense: {
      type: String,
      trim: true,
      default: "",
    },
    /* Tax Identification Number (TIN). Separate from the commercial
       license because Ethiopian sellers register both with MOT. */
    tinNumber: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["active", "suspended", "inactive"],
      default: "active",
    },
    verificationStatus: {
      type: String,
      enum: ["pending", "submitted", "verified", "rejected"],
      default: "pending",
    },
    rejectionReason: {
      type: String,
      default: "",
    },
    profileSubmittedDate: {
      type: Date,
      default: null,
    },
    verificationApprovedDate: {
      type: Date,
      default: null,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

ShopSchema.pre("save", function setOwnerFromSeller(next) {
  if (this.sellerId) {
    this.owner = this.sellerId;
  }
  next();
});

const Shop = mongoose.model("Shop", ShopSchema);
module.exports = Shop;
