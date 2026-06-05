const AuditLog = require("../models/AuditLog");

/**
 * Fire-and-forget audit entry. Never throws into the request path —
 * a logging failure must not break the action it records.
 *   logAudit(req.user, "user.ban", "user", userId, { isBanned: true })
 */
async function logAudit(actor, action, targetType, targetId, meta = {}) {
  try {
    await AuditLog.create({
      actor: actor?.id,
      actorName: actor?.userName,
      actorRole: actor?.role,
      action,
      targetType,
      targetId: targetId ? String(targetId) : undefined,
      meta,
    });
  } catch (e) {
    console.error("[audit]", action, e.message);
  }
}

module.exports = { logAudit };
