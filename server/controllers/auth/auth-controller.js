const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../../models/User");
const Shop = require("../../models/Shop");
const { sendEmail } = require("../../helpers/email");

const normalizeEmail = (email) =>
  typeof email === "string" ? email.trim().toLowerCase() : "";

const ensureDbConnected = (res) => {
  if (mongoose.connection.readyState === 1) return true;
  res.status(503).json({
    success: false,
    message:
      "Database is not connected. Check MONGO_URI in server/.env and restart the server.",
  });
  return false;
};

/* ─────────────────────────────────────────────────────────────
   JWT SECRET
   Reads from environment variable. Falls back to a dev-only
   string — NEVER deploy with the fallback in production.
───────────────────────────────────────────────────────────── */
const JWT_SECRET = process.env.JWT_SECRET || "CLIENT_SECRET_KEY";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "60m";

/* ─────────────────────────────────────────────────────────────
   HELPER — Build sanitized user payload for JWT & responses
   Keeps sensitive fields (password) out of tokens and responses.
───────────────────────────────────────────────────────────── */
const buildUserPayload = (user) => ({
  id: user._id,
  userName: user.userName,
  email: user.email,
  role: user.role,
  language: user.language || "en",
  requiresPasswordChange: !!user.requiresPasswordChange,
});

const attachSellerShopFields = async (userPayload) => {
  if (userPayload.role !== "seller") return userPayload;
  const shop = await Shop.findOne({ sellerId: userPayload.id });
  userPayload.shopStatus = shop ? shop.status : "pending";
  userPayload.verificationStatus = shop ? shop.verificationStatus : "pending";
  return userPayload;
};

const setAuthCookie = (res, userPayload) => {
  const token = jwt.sign(userPayload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });

  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  });

  return token;
};

/* ─────────────────────────────────────────────────────────────
   REGISTER USER
   Supports multi-role registration in a single endpoint.

   Flow:
     1. Validate required fields based on role
     2. Check for duplicate email / username
     3. Hash password and create User
     4. If role === 'seller', also create a pending Shop record
        so the vendor has an immediate shop stub to fill in
     5. Return 201 — frontend redirects based on role
───────────────────────────────────────────────────────────── */
const registerUser = async (req, res) => {
  const {
    userName,
    email,
    password,
    role = "user",
    businessName,
    phone,
    region,
    city,
    subCity,
    kebele,
    sellerCategory,
    vehicleType,
    licenseNumber,
    language = "en",
  } = req.body;

  try {
    if (!ensureDbConnected(res)) return;

    const normalizedEmail = normalizeEmail(email);
    const publicRegistrationRoles = ["user", "delivery_agent"];

    /* ── Prevent self-registration for sellers ────────────────── */
    if (role === "seller") {
      return res.status(403).json({
        success: false,
        message: "Sellers must be registered by admin. Please contact admin to create your account.",
      });
    }

    if (!publicRegistrationRoles.includes(role)) {
      return res.status(403).json({
        success: false,
        message: "This account role cannot be registered from the public page.",
      });
    }

    /* ── 1. Basic field validation ────────────────────────────── */
    if (!userName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "userName, email and password are required.",
      });
    }

    /* ── 2. Validate role-specific required fields ───────────────── */
    if (role === "delivery_agent") {
      if (!vehicleType || !licenseNumber) {
        return res.status(400).json({
          success: false,
          message: "For delivery agent registration: vehicleType and licenseNumber are required.",
        });
      }
    }

    /* ── 3. Duplicate check ───────────────────────────────────── */
    const existingEmail = await User.findOne({ email: normalizedEmail });
    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const trimmedUserName = userName?.trim();
    const existingUsername = await User.findOne({ userName: trimmedUserName });
    if (existingUsername) {
      return res.status(409).json({
        success: false,
        message: "This username is already taken.",
      });
    }

    /* ── 4. Hash password ─────────────────────────────────────── */
    const hashPassword = await bcrypt.hash(password, 12);

    /* ── 5. Build role-specific sub-documents ────────────────── */
    const deliveryInfo =
      role === "delivery_agent"
        ? {
            vehicleType: vehicleType || "",
            licenseNumber: licenseNumber || "",
            isAvailable: true,
          }
        : undefined;

    /* ── 6. Create the User document ──────────────────────────── */
    const newUser = new User({
      userName: trimmedUserName,
      email: normalizedEmail,
      password: hashPassword,
      role,
      language,
      requiresPasswordChange: false,
      ...(deliveryInfo && { deliveryInfo }),
    });

    await newUser.save();

    /* ── 7. Respond ───────────────────────────────────────────── */
    return res.status(201).json({
      success: true,
      message: "Registration successful.",
      role,
    });
  } catch (e) {
    console.error("[registerUser]", e);
    if (e.code === 11000) {
      const field = Object.keys(e.keyPattern || {})[0] || "field";
      return res.status(409).json({
        success: false,
        message:
          field === "email"
            ? "An account with this email already exists."
            : "This username is already taken.",
      });
    }
    res.status(500).json({
      success: false,
      message: "Registration failed. Please try again.",
    });
  }
};

/* ─────────────────────────────────────────────────────────────
   LOGIN USER
   Returns role in response so frontend can route to the
   correct dashboard (shop / seller / admin / superadmin /
   delivery_agent).
───────────────────────────────────────────────────────────── */
const loginUser = async (req, res) => {
  const { email, password } = req.body;

  try {
    if (!ensureDbConnected(res)) return;

    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    /* ── 1. Find user ─────────────────────────────────────────── */
    const checkUser = await User.findOne({ email: normalizedEmail });
    if (!checkUser) {
      return res.status(404).json({
        success: false,
        message: "No account found with this email. Please register first.",
      });
    }

    /* ── 1b. Ban check ────────────────────────────────────────── */
    if (checkUser.isBanned) {
      return res.status(403).json({
        success: false,
        message: "This account has been suspended. Contact support.",
      });
    }

    /* ── 2. Password check ────────────────────────────────────── */
    const checkPasswordMatch = await bcrypt.compare(password, checkUser.password);
    if (!checkPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: "Incorrect password. Please try again.",
      });
    }

    /* ── 2b. Two-factor (email OTP) for admin & superadmin ────── */
    if (checkUser.role === "admin" || checkUser.role === "superadmin") {
      // Generate a 6-digit code, store its hash + 10-min expiry, email it.
      const code = String(Math.floor(100000 + Math.random() * 900000));
      checkUser.twoFactorCode = await bcrypt.hash(code, 10);
      checkUser.twoFactorExpires = new Date(Date.now() + 10 * 60 * 1000);
      await checkUser.save();

      try {
        await sendEmail(
          checkUser.email,
          "Your StarGebeya admin login code",
          `<p>Your one-time login code is:</p>
           <p style="font-size:24px;font-weight:bold;letter-spacing:4px">${code}</p>
           <p>It expires in 10 minutes. If you did not try to log in, change your password.</p>`,
          `Your StarGebeya admin login code is ${code} (valid 10 minutes).`
        );
      } catch (mailErr) {
        console.error("[2FA] email send failed:", mailErr.message);
      }

      return res.status(200).json({
        success: true,
        twoFactorRequired: true,
        email: checkUser.email,
        message: "A verification code has been sent to your email.",
      });
    }

    /* ── 3. Build session (including first-time seller password change) ─ */
    let userPayload = buildUserPayload(checkUser);
    userPayload = await attachSellerShopFields(userPayload);
    setAuthCookie(res, userPayload);

    if (checkUser.requiresPasswordChange) {
      return res.status(200).json({
        success: true,
        requiresPasswordChange: true,
        message: "Please set a new password to continue.",
        user: userPayload,
      });
    }

    /* ── 4. Normal login ─────────────────────────────────────── */
    return res.status(200).json({
      success: true,
      message: "Logged in successfully.",
      user: userPayload,
    });
  } catch (e) {
    console.error("[loginUser]", e);
    res.status(500).json({
      success: false,
      message: "Login failed. Please try again.",
    });
  }
};

/* ─────────────────────────────────────────────────────────────
   VERIFY TWO-FACTOR CODE (admin / superadmin)
   Completes login after the emailed OTP is confirmed.
   Body: { email, code }
───────────────────────────────────────────────────────────── */
const verifyTwoFactor = async (req, res) => {
  try {
    const { email, code } = req.body;
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !code) {
      return res.status(400).json({ success: false, message: "Email and code are required." });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user || !user.twoFactorCode || !user.twoFactorExpires) {
      return res.status(400).json({ success: false, message: "No pending verification. Please log in again." });
    }

    if (user.twoFactorExpires.getTime() < Date.now()) {
      user.twoFactorCode = null;
      user.twoFactorExpires = null;
      await user.save();
      return res.status(400).json({ success: false, message: "Code expired. Please log in again." });
    }

    const matches = await bcrypt.compare(String(code), user.twoFactorCode);
    if (!matches) {
      return res.status(401).json({ success: false, message: "Incorrect verification code." });
    }

    // Consume the code and establish the session.
    user.twoFactorCode = null;
    user.twoFactorExpires = null;
    await user.save();

    let userPayload = buildUserPayload(user);
    userPayload = await attachSellerShopFields(userPayload);
    setAuthCookie(res, userPayload);

    return res.status(200).json({
      success: true,
      message: "Logged in successfully.",
      user: userPayload,
    });
  } catch (e) {
    console.error("[verifyTwoFactor]", e);
    res.status(500).json({ success: false, message: "Verification failed. Please try again." });
  }
};

/* ─────────────────────────────────────────────────────────────
   LOGOUT USER
   Clears the JWT cookie on the client.
───────────────────────────────────────────────────────────── */
const logoutUser = (req, res) => {
  res
    .clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    })
    .status(200)
    .json({
      success: true,
      message: "Logged out successfully.",
    });
};

/* ─────────────────────────────────────────────────────────────
   AUTH MIDDLEWARE
   Verifies JWT from cookie. Attaches decoded user to req.user.
   Used on every protected route.
───────────────────────────────────────────────────────────── */
const authMiddleware = async (req, res, next) => {
  const token = req.cookies.token;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized. Please log in.",
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // { id, userName, email, role, language }
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Session expired or invalid. Please log in again.",
    });
  }
};

/* ─────────────────────────────────────────────────────────────
   REQUIRE ROLE MIDDLEWARE (factory)
   Usage: requireRole("admin") or requireRole(["admin","superadmin"])

   Place AFTER authMiddleware in route chain:
     router.get("/admin/stats", authMiddleware, requireRole("admin"), handler)

   Design: superadmin implicitly has access to all admin-restricted
   routes — it is the highest privilege role.
───────────────────────────────────────────────────────────── */
const requireRole = (roles) => {
  // Normalize to array so both string and array inputs work
  const allowedRoles = Array.isArray(roles) ? roles : [roles];

  // superadmin always has access — add implicitly
  if (!allowedRoles.includes("superadmin")) {
    allowedRoles.push("superadmin");
  }

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please log in.",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${allowedRoles.join(" or ")}.`,
      });
    }

    next();
  };
};

/* ─────────────────────────────────────────────────────────────
   REQUIRE VERIFIED SELLER MIDDLEWARE
   Blocks sellers whose shop verificationStatus is not 'verified'.
   Used on seller product/order creation routes.
───────────────────────────────────────────────────────────── */
const requireVerifiedSeller = async (req, res, next) => {
  try {
    // Only applies to sellers — other roles pass through
    if (req.user.role !== "seller") return next();

    const shop = await Shop.findOne({ sellerId: req.user.id });

    if (!shop) {
      return res.status(404).json({
        success: false,
        message: "No shop found for this seller. Please complete your shop profile.",
      });
    }

    if (shop.verificationStatus !== "verified") {
      return res.status(403).json({
        success: false,
        message: `Your shop is currently '${shop.verificationStatus}'. Wait for admin approval to access this feature.`,
        verificationStatus: shop.verificationStatus,
      });
    }

    // Attach shop to request for downstream controllers
    req.shop = shop;
    next();
  } catch (e) {
    console.error("[requireVerifiedSeller]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* ─────────────────────────────────────────────────────────────
   CHANGE PASSWORD - FIRST TIME (Sellers registered by admin)
   Forces sellers to change initial password before accessing account.
───────────────────────────────────────────────────────────── */
const changePasswordFirstTime = async (req, res) => {
  try {
    const { newPassword, confirmPassword } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please log in.",
      });
    }

    if (!newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "New password and confirmation are required.",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match.",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long.",
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (!user.requiresPasswordChange) {
      return res.status(400).json({
        success: false,
        message: "Password change is not required for this account.",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    user.password = hashedPassword;
    user.requiresPasswordChange = false;
    await user.save();

    let userPayload = buildUserPayload(user);
    userPayload = await attachSellerShopFields(userPayload);
    setAuthCookie(res, userPayload);

    return res.status(200).json({
        success: true,
        message: "Password changed successfully.",
        user: userPayload,
      });
  } catch (e) {
    console.error("[changePasswordFirstTime]", e);
    res.status(500).json({
      success: false,
      message: "Failed to change password. Please try again.",
    });
  }
};

/* ─────────────────────────────────────────────────────────────
   CHANGE PASSWORD (any authenticated user)
   Verifies the current password before setting a new one.
   Body: { currentPassword, newPassword, confirmPassword }
───────────────────────────────────────────────────────────── */
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    const userId = req.user?.id;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ success: false, message: "All password fields are required." });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, message: "New passwords do not match." });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters long." });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const matches = await bcrypt.compare(currentPassword, user.password);
    if (!matches) {
      return res.status(401).json({ success: false, message: "Current password is incorrect." });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    user.requiresPasswordChange = false;
    await user.save();

    return res.status(200).json({ success: true, message: "Password changed successfully." });
  } catch (e) {
    console.error("[changePassword]", e);
    res.status(500).json({ success: false, message: "Failed to change password. Please try again." });
  }
};

module.exports = {
  registerUser,
  loginUser,
  logoutUser,
  authMiddleware,
  requireRole,
  requireVerifiedSeller,
  changePasswordFirstTime,
  changePassword,
  verifyTwoFactor,
  JWT_SECRET,
};
