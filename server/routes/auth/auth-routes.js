const express = require("express");
const {
  registerUser,
  loginUser,
  logoutUser,
  authMiddleware,
} = require("../../controllers/auth/auth-controller");

const router = express.Router();

/*
 * POST /api/auth/register
 * Multi-role registration. Body fields:
 *   Required: userName, email, password
 *   Optional: role (default: 'user'), businessName, phone,
 *             location, sellerCategory, vehicleType,
 *             licenseNumber, language
 */
router.post("/register", registerUser);

/*
 * POST /api/auth/login
 * Returns JWT cookie + user payload with role.
 * Frontend reads 'role' to redirect to the correct dashboard.
 */
router.post("/login", loginUser);

/*
 * POST /api/auth/logout
 * Clears the JWT cookie.
 */
router.post("/logout", logoutUser);

/*
 * GET /api/auth/check-auth
 * Validates the JWT cookie. Used by frontend on app load
 * to restore session and determine authenticated role.
 */
router.get("/check-auth", authMiddleware, (req, res) => {
  res.status(200).json({
    success: true,
    message: "Authenticated user!",
    user: req.user, // { id, userName, email, role, language }
  });
});

module.exports = router;
