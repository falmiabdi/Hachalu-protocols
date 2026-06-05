const bcrypt = require("bcryptjs");
const User = require("../../models/User");
const { logAudit } = require("../../helpers/audit");

/* ── List users (optional role filter + search) ──────────────── */
const getAllUsers = async (req, res) => {
  try {
    const { role, search } = req.query;
    const query = {};
    if (role) query.role = role;
    if (search) {
      const rx = new RegExp(search, "i");
      query.$or = [{ userName: rx }, { email: rx }];
    }

    const users = await User.find(query)
      .select("userName email role isBanned createdAt requiresPasswordChange")
      .sort({ createdAt: -1 })
      .limit(200);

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

    const user = await User.findByIdAndUpdate(userId, { role }, { new: true })
      .select("userName email role isBanned");
    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    logAudit(req.user, "user.role", "user", userId, { role });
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

    const target = await User.findById(userId);
    if (!target) return res.status(404).json({ success: false, message: "User not found." });
    if (target.role === "superadmin") {
      return res.status(403).json({ success: false, message: "A superadmin cannot be banned." });
    }

    target.isBanned = !!isBanned;
    await target.save();

    logAudit(req.user, "user.ban", "user", userId, { isBanned: target.isBanned });
    res.status(200).json({
      success: true,
      message: target.isBanned ? "User suspended." : "User reinstated.",
      data: { _id: target._id, isBanned: target.isBanned },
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
    if (userId === req.user.id) {
      return res.status(400).json({ success: false, message: "You cannot delete your own account." });
    }
    const target = await User.findById(userId);
    if (!target) return res.status(404).json({ success: false, message: "User not found." });
    if (target.role === "superadmin") {
      return res.status(403).json({ success: false, message: "A superadmin cannot be deleted." });
    }

    await target.deleteOne();
    logAudit(req.user, "user.delete", "user", userId, { email: target.email });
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
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    // Generate a readable temporary password (no Math.random in tests; here OK)
    const tempPassword = `Sg-${Math.random().toString(36).slice(2, 8)}${Math.floor(
      Math.random() * 90 + 10
    )}`;
    user.password = await bcrypt.hash(tempPassword, 12);
    user.requiresPasswordChange = true;
    await user.save();

    logAudit(req.user, "user.resetPassword", "user", userId, {});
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
