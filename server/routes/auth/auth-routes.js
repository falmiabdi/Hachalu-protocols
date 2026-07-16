const express = require("express");
const rateLimit = require("express-rate-limit");
const {
  registerUser,
  loginUser,
  logoutUser,
  authMiddleware,
  changePasswordFirstTime,
  changePassword,
  verifyTwoFactor,
  resendOtp,
  verifyRegistration,
  resendRegistrationOtp,
  forgotPassword,
  resetPassword,
  getAccountMedia,
  updateAccountMedia,
  uploadAccountFile,
} = require("../../controllers/auth/auth-controller");
const { upload } = require("../../helpers/cloudinary");

const router = express.Router();

// Throttle auth attempts to slow brute-force (per IP).
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // 30 attempts per window per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts. Please try again later." },
});

/*
 * POST /api/auth/register
 * Multi-role registration for users and delivery agents (not sellers).
 * Body fields:
 *   Required: userName, email, password
 *   Optional: role (default: 'user'), vehicleType, licenseNumber, language
 */
router.post("/register", authLimiter, registerUser);

/*
 * POST /api/auth/resend-otp   { email }
 * Re-issues the email-verification OTP for an unverified account.
 */
router.post("/resend-otp", authLimiter, resendOtp);

/*
 * Verify-before-persist registration:
 *   POST /api/auth/verify-registration      { email, code }
 *     → validates the OTP for a PENDING registration and creates the
 *       real User. Does NOT auto-login (client redirects to /login).
 *   POST /api/auth/resend-registration-otp  { email }
 *     → re-issues the code for a pending registration.
 */
router.post("/verify-registration", authLimiter, verifyRegistration);
router.post("/resend-registration-otp", authLimiter, resendRegistrationOtp);

/*
 * Password reset (OTP-based)
 *   POST /api/auth/forgot-password { email }
 *   POST /api/auth/reset-password  { email, code, newPassword, confirmPassword }
 */
router.post("/forgot-password", authLimiter, forgotPassword);
router.post("/reset-password", authLimiter, resetPassword);

/*
 * POST /api/auth/login
 * Returns JWT cookie + user payload with role.
 * Frontend reads 'role' to redirect to the correct dashboard.
 */
router.post("/login", authLimiter, loginUser);

/*
 * POST /api/auth/verify-2fa
 * Completes admin/superadmin login with the emailed OTP.
 * Body: { email, code }
 */
router.post("/verify-2fa", authLimiter, verifyTwoFactor);

/*
 * POST /api/auth/logout
 * Clears the JWT cookie.
 */
router.post("/logout", logoutUser);

/*
 * POST /api/auth/change-password-first-time
 * First-time password change for sellers registered by admin.
 * Requires: requiresPasswordChange === true in user account
 * Body: { newPassword, confirmPassword }
 */
router.post("/change-password-first-time", authMiddleware, changePasswordFirstTime);

/*
 * POST /api/auth/change-password
 * Authenticated password change (verifies current password).
 * Body: { currentPassword, newPassword, confirmPassword }
 */
router.post("/change-password", authMiddleware, changePassword);

/*
 * Account media (avatar + banner) — any authenticated role.
 *   GET /api/auth/account/media
 *   PUT /api/auth/account/media   { profilePhoto?, profileBanner? }
 */
router.get("/account/media", authMiddleware, getAccountMedia);
router.put("/account/media", authMiddleware, updateAccountMedia);

/*
 * POST /api/auth/upload  (multipart/form-data, field "file")
 * Uploads an image/PDF to Cloudinary, returns { url }. Use this instead of
 * sending base64 in JSON to avoid 413 Payload Too Large.
 */
router.post("/upload", authMiddleware, upload.single("file"), uploadAccountFile);

const prisma = require("../../lib/prisma");

/*
 * GET /api/auth/check-auth
 * Validates the JWT cookie. Used by frontend on app load
 * to restore session and determine authenticated role.
 */
router.get("/check-auth", authMiddleware, async (req, res) => {
  const { attachProfileFields } = require("../../controllers/auth/auth-controller");
  const dbUser = await prisma.user.findUnique({
    where: { id: Number(req.user.id) },
    select: {
      id: true,
      requiresPasswordChange: true,
      role: true,
      userName: true,
      email: true,
      language: true,
      profilePhoto: true,
      profileBanner: true,
      emailVerified: true,
      sellerProfile: { select: { isVerified: true, profileImage: true } },
      deliveryProfile: {
        select: {
          verificationBadges: { select: { badgeType: true, status: true } },
        },
      },
    },
  });

  if (!dbUser) {
    return res.status(401).json({
      success: false,
      message: "User not found. Please log in again.",
    });
  }

  let userPayload = {
    ...req.user,
    requiresPasswordChange: !!dbUser.requiresPasswordChange,
  };

  if (dbUser.role === "seller") {
    const shop = await prisma.shop.findUnique({ where: { sellerId: Number(req.user.id) } });
    userPayload.shopStatus = shop ? shop.status : "pending";
    userPayload.verificationStatus = shop ? shop.verificationStatus : "pending";
  }

  userPayload = attachProfileFields(userPayload, dbUser);

  res.status(200).json({
    success: true,
    message: "Authenticated user!",
    user: userPayload,
  });
});

module.exports = router;
