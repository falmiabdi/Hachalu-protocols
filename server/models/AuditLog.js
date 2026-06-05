const mongoose = require("mongoose");

/**
 * AUDIT LOG — records privileged admin/superadmin actions for
 * accountability (bans, role changes, deletions, resets, verifications).
 */
const AuditLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    actorName: { type: String },
    actorRole: { type: String },
    action: { type: String, required: true }, // e.g. "user.ban", "user.role"
    targetType: { type: String }, // "user" | "shop" | ...
    targetId: { type: String },
    meta: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

AuditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model("AuditLog", AuditLogSchema);
