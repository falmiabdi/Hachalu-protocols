const prisma = require("../lib/prisma");

async function logAudit(actor, action, targetType, targetId, meta = {}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: actor?.id ? Number(actor.id) : undefined,
        actorName: actor?.userName,
        actorRole: actor?.role,
        action,
        targetType,
        targetId: targetId ? String(targetId) : undefined,
        meta: Object.keys(meta).length ? meta : undefined,
      },
    });
  } catch (e) {
    console.error("[audit]", action, e.message);
  }
}

module.exports = { logAudit };
