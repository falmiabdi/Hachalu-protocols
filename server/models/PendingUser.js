const mongoose = require("mongoose");

/**
 * PENDING USER MODEL — Pre-verification holding area.
 *
 * Holds an in-flight registration AFTER the user submits the form but
 * BEFORE they verify the emailed OTP. The real `User` document is only
 * created once verification succeeds (see verifyRegistration), so the
 * `users` collection is never polluted by abandoned/unverified signups.
 *
 * The `password` stored here is ALREADY bcrypt-hashed (hashed in
 * registerUser); it is copied verbatim onto the real User on verify.
 * `twoFactorCode` is a bcrypt hash of the 6-digit OTP.
 *
 * Abandoned pendings self-destruct via the `expiresAt` TTL index.
 */
const PendingUserSchema = new mongoose.Schema(
  {
    userName: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true, // one pending registration per email; re-submits upsert
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true }, // already bcrypt-hashed

    role: {
      type: String,
      enum: ["user", "delivery_agent"], // only public self-registration roles
      default: "user",
    },

    language: {
      type: String,
      enum: ["en", "am", "om"],
      default: "en",
    },

    // Mirrors User.deliveryInfo shape for delivery_agent registrations.
    deliveryInfo: {
      vehicleType: { type: String },
      licenseNumber: { type: String, trim: true },
      isAvailable: { type: Boolean, default: true },
    },

    /* ── OTP (bcrypt hash + expiry) ────────────────────────────── */
    twoFactorCode: { type: String, required: true },
    twoFactorExpires: { type: Date, required: true },

    /* ── TTL cleanup ───────────────────────────────────────────── */
    // Mongo deletes the document once the clock passes `expiresAt`.
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

// TTL index: remove the doc at the instant `expiresAt` is reached.
PendingUserSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const PendingUser = mongoose.model("PendingUser", PendingUserSchema);
module.exports = PendingUser;
