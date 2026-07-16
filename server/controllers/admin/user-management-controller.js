const bcrypt = require("bcryptjs");
const prisma = require("../../lib/prisma");
const { logAudit } = require("../../helpers/audit");

/* ── List users (optional role filter + search) ──────────────── */
const getAllUsers = async (req, res) => {
  try {
    const { role, search } = req.query;
    const where = {};
    if (role) where.role = role;
    if (search) {
      where.OR = [
        { userName: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        userName: true,
        email: true,
        role: true,
        isBanned: true,
        createdAt: true,
        requiresPasswordChange: true,
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    res.status(200).json({ success: true, data: users });
  } catch (e) {
    console.error("[getAllUsers]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ── Change a user's role ────────────────────────────────────── */
const updateUserRole = async (req, res) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;
    const allowed = ["user", "seller", "admin", "superadmin", "delivery_agent"];
    if (!allowed.includes(role)) {
      return res.status(400).json({ success: false, message: "Invalid role." });
    }

    // Only superadmin may grant admin/superadmin roles
    if (["admin", "superadmin"].includes(role) && req.user.role !== "superadmin") {
      return res.status(403).json({ success: false, message: "Only a superadmin can assign admin roles." });
    }

    let user;
    try {
      user = await prisma.user.update({
        where: { id: Number(userId) },
        data: { role },
        select: { id: true, userName: true, email: true, role: true, isBanned: true },
      });
    } catch (err) {
      if (err.code === "P2025") {
        return res.status(404).json({ success: false, message: "User not found." });
      }
      throw err;
    }

    logAudit(req.user, "user.role", "user", String(userId), { role });
    res.status(200).json({ success: true, message: `Role updated to ${role}.`, data: user });
  } catch (e) {
    console.error("[updateUserRole]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ── Ban / unban a user ──────────────────────────────────────── */
const setBanStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    const { isBanned } = req.body;

    let target;
    try {
      target = await prisma.user.findUnique({ where: { id: Number(userId) } });
    } catch (_) {
      return res.status(404).json({ success: false, message: "User not found." });
    }
    if (!target) return res.status(404).json({ success: false, message: "User not found." });
    if (target.role === "superadmin") {
      return res.status(403).json({ success: false, message: "A superadmin cannot be banned." });
    }

    const updated = await prisma.user.update({
      where: { id: Number(userId) },
      data: { isBanned: !!isBanned },
    });

    logAudit(req.user, "user.ban", "user", String(userId), { isBanned: updated.isBanned });
    res.status(200).json({
      success: true,
      message: updated.isBanned ? "User suspended." : "User reinstated.",
      data: { id: updated.id, isBanned: updated.isBanned },
    });
  } catch (e) {
    console.error("[setBanStatus]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ── Delete a user ───────────────────────────────────────────── */
const deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;
    if (Number(userId) === req.user.id) {
      return res.status(400).json({ success: false, message: "You cannot delete your own account." });
    }
    let target;
    try {
      target = await prisma.user.findUnique({ where: { id: Number(userId) } });
    } catch (_) {
      return res.status(404).json({ success: false, message: "User not found." });
    }
    if (!target) return res.status(404).json({ success: false, message: "User not found." });
    if (target.role === "superadmin") {
      return res.status(403).json({ success: false, message: "A superadmin cannot be deleted." });
    }

    await prisma.user.delete({ where: { id: Number(userId) } });
    logAudit(req.user, "user.delete", "user", String(userId), { email: target.email });
    res.status(200).json({ success: true, message: "User deleted." });
  } catch (e) {
    console.error("[deleteUser]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ── Reset a user's password to a temporary one ──────────────── */
const resetUserPassword = async (req, res) => {
  try {
    const { userId } = req.params;
    let user;
    try {
      user = await prisma.user.findUnique({ where: { id: Number(userId) } });
    } catch (_) {
      return res.status(404).json({ success: false, message: "User not found." });
    }
    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    // Generate a readable temporary password (no Math.random in tests; here OK)
    const tempPassword = `Sg-${Math.random().toString(36).slice(2, 8)}${Math.floor(
      Math.random() * 90 + 10
    )}`;
    const hashedPassword = await bcrypt.hash(tempPassword, 12);

    await prisma.user.update({
      where: { id: Number(userId) },
      data: {
        password: hashedPassword,
        requiresPasswordChange: true,
      },
    });

    logAudit(req.user, "user.resetPassword", "user", String(userId), {});
    res.status(200).json({
      success: true,
      message: "Password reset. Share the temporary password with the user.",
      data: { tempPassword },
    });
  } catch (e) {
    console.error("[resetUserPassword]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

module.exports = {
  getAllUsers,
  updateUserRole,
  setBanStatus,
  deleteUser,
  resetUserPassword,
};
