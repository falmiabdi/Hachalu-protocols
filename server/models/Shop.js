const mongoose = require("mongoose");

const ShopSchema = new mongoose.Schema(
  {
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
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
    status: {
      type: String,
      enum: ["active", "suspended", "inactive"],
      default: "active",
    },
    verificationStatus: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
    },
    rejectionReason: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

const Shop = mongoose.model("Shop", ShopSchema);
module.exports = Shop;
