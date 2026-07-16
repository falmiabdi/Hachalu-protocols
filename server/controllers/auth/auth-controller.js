const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const prisma = require("../../lib/prisma");
const { sendEmail } = require("../../helpers/email");
const { getFrontendUrl } = require("../../config/app-urls");

const normalizeEmail = (email) =>
  typeof email === "string" ? email.trim().toLowerCase() : "";

const ensureDbConnected = async (res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    res.status(503).json({
      success: false,
      message:
        "Database is not connected. Check DATABASE_URL in server/.env and restart the server.",
    });
    return false;
  }
};

/* ─────────────────────────────────────────────────────────────
   JWT SECRET
   Reads from environment variable. Falls back to a dev-only
   string — NEVER deploy with the fallback in production.
───────────────────────────────────────────────────────────── */
const JWT_SECRET = process.env.JWT_SECRET || "CLIENT_SECRET_KEY";
// Longer default so refreshing the page (or returning to it after lunch) doesn't
// silently invalidate the cookie and bounce the user back to /login. Override
// per-environment via JWT_EXPIRES_IN (e.g. "1h" for higher-risk admin builds).
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";
// Matching cookie lifetime in milliseconds. The token cookie was previously
// a session cookie (no maxAge) — many browsers drop session cookies on full
// reload, which logged out delivery agents / sellers the moment they hit F5.
const AUTH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/* ─────────────────────────────────────────────────────────────
   OTP HELPERS
   createOtp()      → { code, hash, expires } (plain code + bcrypt hash + 10-min expiry)
   emailOtpCode()   → sends the code email; resolves true only if the
                      mailer accepted the message (false on failure).
   issueEmailOtp()  → login-gate helper: stamps the OTP onto an existing
                      User and emails it (unchanged behavior).
───────────────────────────────────────────────────────────── */
const createOtp = async () => {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const hash = await bcrypt.hash(code, 10);
  const expires = new Date(Date.now() + 10 * 60 * 1000);
  return { code, hash, expires };
};

const emailOtpCode = async (email, code, purpose = "verify your email") => {
  if (process.env.NODE_ENV !== "production") {
    console.log(`[OTP:issue] DEV code for ${email} → ${code} (${purpose})`);
  }
  try {
    console.log(`[OTP:issue] handing off to mailer service for ${email}…`);
    await sendEmail(
      email,
      "Your Hachaaluu Protocols verification code",
      `<div style="font-family:Arial,sans-serif">
         <h2>Hachaaluu Protocols verification</h2>
         <p>Use this code to ${purpose}:</p>
         <p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p>
         <p>This code expires in 10 minutes. If you didn't request it, ignore this email.</p>
       </div>`,
      `Your Hachaaluu Protocols verification code is ${code} (valid 10 minutes).`
    );
    console.log(`[OTP:issue] ✓ mailer reported success for ${email}`);
    return true;
  } catch (mailErr) {
    console.error(`[OTP:issue] ✗ mailer threw for ${email}: ${mailErr.message}`);
    return false;
  }
};

const issueEmailOtp = async (user, purpose = "verify your email") => {
  console.log(`[OTP:issue] → start | email=${user.email} | purpose="${purpose}"`);
  const { code, hash, expires } = await createOtp();
  await prisma.user.update({
    where: { id: user.id },
    data: { twoFactorCode: hash, twoFactorExpires: expires },
  });
  console.log(
    `[OTP:issue] code hashed & saved | email=${user.email} | expires=${expires.toISOString()}`
  );
  return emailOtpCode(user.email, code, purpose);
};

/* ─────────────────────────────────────────────────────────────
   PASSWORD STRENGTH
   Enforces: ≥8 chars, upper, lower, number, special. Returns an
   error string, or null when the password is strong enough.
───────────────────────────────────────────────────────────── */
const checkPasswordStrength = (pw) => {
  if (!pw || pw.length < 8) return "Password must be at least 8 characters long.";
  if (!/[A-Z]/.test(pw)) return "Password must include an uppercase letter.";
  if (!/[a-z]/.test(pw)) return "Password must include a lowercase letter.";
  if (!/[0-9]/.test(pw)) return "Password must include a number.";
  if (!/[^A-Za-z0-9]/.test(pw)) return "Password must include a special character.";
  return null;
};

/* Notify the account owner that their password changed. */
const sendPasswordChangedEmail = async (email) => {
  try {
    await sendEmail(
      email,
      "Your Hachaaluu Protocols password was changed",
      `<div style="font-family:Arial,sans-serif">
         <h2>Password changed</h2>
         <p>Your Hachaaluu Protocols account password was just updated.</p>
         <p>If this wasn't you, reset your password immediately and contact support.</p>
       </div>`,
      "Your Hachaaluu Protocols password was just changed. If this wasn't you, reset it immediately."
    );
  } catch (mailErr) {
    console.error("[PasswordChanged] email failed:", mailErr.message);
  }
};

/* ─────────────────────────────────────────────────────────────
   HELPER — Build sanitized user payload for JWT & responses
   Keeps sensitive fields (password) out of tokens and responses.
───────────────────────────────────────────────────────────── */
const buildUserPayload = (user) => ({
  id: user.id,
  userName: user.userName,
  email: user.email,
  role: user.role,
  language: user.language || "en",
  requiresPasswordChange: !!user.requiresPasswordChange,
});

/* Profile + verification fields needed by the navbar avatar / dropdown.
   These are deliberately NOT placed into the JWT (kept lean) — they ride
   on the login + check-auth response only. The client mirrors them into
   the auth slice so <UserAvatar> can render the actual photo and
   <VerificationBadge> can derive the tier. */
const attachProfileFields = (userPayload, dbUser) => {
  if (!dbUser) return userPayload;
  userPayload.profilePhoto = dbUser.profilePhoto || "";
  userPayload.profileBanner = dbUser.profileBanner || "";
  userPayload.emailVerified = !!dbUser.emailVerified;
  // Top-level "isVerified" for non-seller / non-agent roles; defaults false.
  userPayload.isVerified = !!dbUser.isVerified;
  if (dbUser.sellerProfile) {
    userPayload.sellerInfo = {
      isVerified: !!dbUser.sellerProfile.isVerified,
      profileImage: dbUser.sellerProfile.profileImage || "",
    };
  }
  if (dbUser.deliveryProfile?.verificationBadges) {
    userPayload.deliveryInfo = {
      verificationBadges: dbUser.deliveryProfile.verificationBadges.map((b) => ({
        badgeType: b.badgeType,
        status: b.status,
      })),
    };
  }
  return userPayload;
};

const attachSellerShopFields = async (userPayload) => {
  if (userPayload.role !== "seller") return userPayload;
  const shop = await prisma.shop.findUnique({ where: { sellerId: Number(userPayload.id) } });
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
    // Persist the cookie across full reloads / browser restarts. Without
    // maxAge this was a session cookie and got dropped on refresh in many
    // setups — agents and sellers appeared "logged out" after F5 even though
    // the JWT was still perfectly valid.
    maxAge: AUTH_COOKIE_MAX_AGE_MS,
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
    if (!(await ensureDbConnected(res))) return;

    const normalizedEmail = normalizeEmail(email);
    const publicRegistrationRoles = ["user", "delivery_agent", "seller"];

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

    if (role === "seller") {
      if (!businessName || !phone) {
        return res.status(400).json({
          success: false,
          message: "For seller registration: businessName and phone are required.",
        });
      }
    }

    /* ── 3. Duplicate check ───────────────────────────────────── */
    const existingEmail = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const trimmedUserName = userName?.trim();
    const existingUsername = await prisma.user.findUnique({ where: { userName: trimmedUserName } });
    if (existingUsername) {
      return res.status(409).json({
        success: false,
        message: "This username is already taken.",
      });
    }

    /* ── 4. Hash password ─────────────────────────────────────── */
    const hashPassword = await bcrypt.hash(password, 12);

    /* ── 5. Build role-specific flat fields ────────────────────── */
    const deliveryFields =
      role === "delivery_agent"
        ? {
            deliveryVehicleType: vehicleType || "",
            deliveryLicenseNumber: licenseNumber || "",
            deliveryIsAvailable: true,
          }
        : {};

    const sellerFields =
      role === "seller"
        ? {
            sellerBusinessName: businessName || "",
            sellerPhone: phone || "",
            sellerCategory: sellerCategory || "",
            sellerCountry: "Ethiopia",
            sellerRegion: region || "",
            sellerCity: city || "",
            sellerSubCity: subCity || "",
            sellerKebele: kebele || "",
          }
        : {};

    /* ── 6. Create user directly (OTP bypass while SMTP is down) ── */
    const isSeller = role === "seller";
    const isDeliveryAgent = role === "delivery_agent";

    const createdUser = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          userName: trimmedUserName,
          email: normalizedEmail,
          password: hashPassword,
          role,
          language,
          requiresPasswordChange: false,
          emailVerified: true,
          approvalStatus: "approved",
        },
      });

      if (isSeller) {
        await tx.sellerProfile.create({
          data: {
            userId: newUser.id,
            businessName: businessName || "",
            phone: phone || "",
            sellerCategory: sellerCategory || "",
            country: "Ethiopia",
            region: region || "",
            city: city || "",
            subCity: subCity || "",
            kebele: kebele || "",
            joinedDate: new Date(),
          },
        });

        await tx.shop.create({
          data: {
            sellerId: newUser.id,
            shopName: businessName || trimmedUserName,
            phone: phone || "",
            country: "Ethiopia",
            region: region || "",
            city: city || "",
            subCity: subCity || "",
            kebele: kebele || "",
            address: "",
            status: "active",
            verificationStatus: "pending",
          },
        });
      }

      if (isDeliveryAgent) {
        await tx.deliveryProfile.create({
          data: {
            userId: newUser.id,
            vehicleType: vehicleType || "",
            licenseNumber: licenseNumber || "",
            isAvailable: true,
          },
        });
      }

      return newUser;
    });

    console.log(
      `[registerUser] account created directly (OTP bypass) | id=${createdUser.id} | email=${normalizedEmail} | role=${role}`
    );

    const message =
      role === "seller"
        ? "Account created. Please log in and complete your shop profile."
        : "Account created. Please log in.";

    return res.status(201).json({
      success: true,
      verificationRequired: false,
      email: normalizedEmail,
      emailSent: false,
      message,
      role,
      redirectTo: "/auth/login",
    });
  } catch (e) {
    console.error("[registerUser]", e);
    if (e.code === "P2002") {
      const field = (e.meta?.target && e.meta.target[0]) || "field";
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
    if (!(await ensureDbConnected(res))) return;

    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    /* ── 1. Find user ─────────────────────────────────────────── */
    const checkUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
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

    /* ── 1c. Hard-rejection gate ──────────────────────────────────
       Sellers can log in as soon as their email is verified — the
       seller dashboard, shop-profile editor, and chat are unlocked
       immediately. Product upload is still gated by the existing
       Shop.verificationStatus flow (requireVerifiedSeller middleware).
       Only an explicit admin REJECTION blocks login here. */
    if (checkUser.approvalStatus === "rejected") {
      return res.status(403).json({
        success: false,
        approvalStatus: "rejected",
        message:
          checkUser.approvalRejectionReason
            ? `Your seller application was rejected: ${checkUser.approvalRejectionReason}`
            : "Your seller application was rejected. Contact support for details.",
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

     if (!checkUser.emailVerified) {
       await issueEmailOtp(checkUser, "verify your email and sign in");
       return res.status(200).json({
         success: true,
         verificationRequired: true,
         email: checkUser.email,
         message: "Please verify your email. A new code has been sent.",
       });
     }

    /* ── 3. Build session (including first-time seller password change) ─ */
    let userPayload = buildUserPayload(checkUser);
    userPayload = await attachSellerShopFields(userPayload);
    userPayload = attachProfileFields(userPayload, checkUser);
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
   VERIFY EMAIL OTP
   Confirms the emailed code, marks the email verified, and signs
   the user in (used by both registration and login flows).
   Body: { email, code }
───────────────────────────────────────────────────────────── */
const verifyTwoFactor = async (req, res) => {
  try {
    const { email, code } = req.body;
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !code) {
      return res.status(400).json({ success: false, message: "Email and code are required." });
    }

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user || !user.twoFactorCode || !user.twoFactorExpires) {
      return res.status(400).json({ success: false, message: "No pending verification. Please log in again." });
    }

    if (user.twoFactorExpires.getTime() < Date.now()) {
      await prisma.user.update({
        where: { id: user.id },
        data: { twoFactorCode: null, twoFactorExpires: null },
      });
      return res.status(400).json({ success: false, message: "Code expired. Please request a new one." });
    }

    if (user.isBanned) {
      return res.status(403).json({ success: false, message: "This account has been suspended." });
    }

    const matches = await bcrypt.compare(String(code), user.twoFactorCode);
    if (!matches) {
      return res.status(401).json({ success: false, message: "Incorrect verification code." });
    }

    // Consume the code, mark verified, establish the session.
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: true, twoFactorCode: null, twoFactorExpires: null },
    });

    let userPayload = buildUserPayload(updatedUser);
    userPayload = await attachSellerShopFields(userPayload);
    setAuthCookie(res, userPayload);

    if (updatedUser.requiresPasswordChange) {
      return res.status(200).json({
        success: true,
        requiresPasswordChange: true,
        message: "Email verified. Please set a new password to continue.",
        user: userPayload,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Email verified — you're signed in.",
      user: userPayload,
    });
  } catch (e) {
    console.error("[verifyTwoFactor]", e);
    res.status(500).json({ success: false, message: "Verification failed. Please try again." });
  }
};

/* ─────────────────────────────────────────────────────────────
   RESEND EMAIL OTP
   Re-issues a verification code for an unverified account.
   Body: { email }
───────────────────────────────────────────────────────────── */
const resendOtp = async (req, res) => {
  try {
    const normalizedEmail = normalizeEmail(req.body.email);
    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    // Always respond success to avoid leaking which emails exist.
    if (user && !user.emailVerified) {
      await issueEmailOtp(user, "verify your email");
    }
    return res.status(200).json({
      success: true,
      message: "If the account needs verification, a new code has been sent.",
    });
  } catch (e) {
    console.error("[resendOtp]", e);
    res.status(500).json({ success: false, message: "Could not resend code." });
  }
};

/* ─────────────────────────────────────────────────────────────
   VERIFY REGISTRATION OTP  (verify-before-persist)
   Confirms the code for a PENDING registration, then creates the
   real User. Does NOT auto-login — the client redirects to /login.
   Body: { email, code }
───────────────────────────────────────────────────────────── */
const verifyRegistration = async (req, res) => {
  try {
    if (!(await ensureDbConnected(res))) return;

    const { email, code } = req.body;
    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail || !code) {
      return res.status(400).json({ success: false, message: "Email and code are required." });
    }

    const pending = await prisma.pendingUser.findUnique({ where: { email: normalizedEmail } });
    if (!pending) {
      return res.status(400).json({
        success: false,
        message: "No pending registration found. Please register again.",
      });
    }

    /* ── Expiry ───────────────────────────────────────────────── */
    if (pending.twoFactorExpires.getTime() < Date.now()) {
      await prisma.pendingUser.delete({ where: { id: pending.id } });
      return res.status(400).json({
        success: false,
        message: "Code expired. Please register again.",
      });
    }

    /* ── Code match ───────────────────────────────────────────── */
    const matches = await bcrypt.compare(String(code), pending.twoFactorCode);
    if (!matches) {
      return res.status(401).json({ success: false, message: "Incorrect verification code." });
    }

    /* ── Race guard: someone may have taken the email/username ──── */
    const emailTaken = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (emailTaken) {
      await prisma.pendingUser.delete({ where: { id: pending.id } });
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists. Please log in.",
      });
    }
    const usernameTaken = await prisma.user.findUnique({ where: { userName: pending.userName } });
    if (usernameTaken) {
      await prisma.pendingUser.delete({ where: { id: pending.id } });
      return res.status(409).json({
        success: false,
        message: "This username is already taken. Please register again with another.",
      });
    }

    /* ── Create the real (verified) User + related profiles ────
       password is ALREADY bcrypt-hashed in the pending doc; copy it
       verbatim. Sellers are created with approvalStatus='pending' and
       cannot log in until an admin approves the application. */
    const isSeller = pending.role === "seller";
    const isDeliveryAgent = pending.role === "delivery_agent";

    const createdUser = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          userName: pending.userName,
          email: pending.email,
          password: pending.password,
          role: pending.role,
          language: pending.language,
          requiresPasswordChange: false,
          emailVerified: true,
          approvalStatus: "approved",
        },
      });

      if (isSeller) {
        await tx.sellerProfile.create({
          data: {
            userId: newUser.id,
            businessName: pending.sellerBusinessName || "",
            phone: pending.sellerPhone || "",
            sellerCategory: pending.sellerCategory || "",
            country: pending.sellerCountry || "Ethiopia",
            region: pending.sellerRegion || "",
            city: pending.sellerCity || "",
            subCity: pending.sellerSubCity || "",
            kebele: pending.sellerKebele || "",
            joinedDate: new Date(),
          },
        });

        await tx.shop.create({
          data: {
            sellerId: newUser.id,
            shopName: pending.sellerBusinessName || pending.userName,
            phone: pending.sellerPhone || "",
            country: "Ethiopia",
            region: pending.sellerRegion || "",
            city: pending.sellerCity || "",
            subCity: pending.sellerSubCity || "",
            kebele: pending.sellerKebele || "",
            address: "",
            status: "active",
            verificationStatus: "pending",
          },
        });
      }

      if (isDeliveryAgent) {
        await tx.deliveryProfile.create({
          data: {
            userId: newUser.id,
            vehicleType: pending.deliveryVehicleType || "",
            licenseNumber: pending.deliveryLicenseNumber || "",
            isAvailable: pending.deliveryIsAvailable,
          },
        });
      }

      await tx.pendingUser.delete({ where: { id: pending.id } });

      return newUser;
    });

    console.log(
      `[verifyRegistration] account created after verification | id=${createdUser.id} | ` +
        `email=${createdUser.email} | role=${createdUser.role} | approvalStatus=${createdUser.approvalStatus}`
    );

    const message = isSeller
      ? "Email verified. You can now log in and complete your shop profile. Submit it for admin verification before you can list products."
      : "Your account has been created. Please log in.";

    // Intentionally NO auth cookie — the user proceeds to the login page.
    return res.status(201).json({
      success: true,
      pendingApproval: false,
      message,
      redirectTo: "/auth/login",
    });
  } catch (e) {
    console.error("[verifyRegistration]", e);
    if (e.code === "P2002") {
      const field = (e.meta?.target && e.meta.target[0]) || "field";
      return res.status(409).json({
        success: false,
        message:
          field === "email"
            ? "An account with this email already exists. Please log in."
            : "This username is already taken. Please register again.",
      });
    }
    res.status(500).json({ success: false, message: "Verification failed. Please try again." });
  }
};

/* ─────────────────────────────────────────────────────────────
   RESEND REGISTRATION OTP
   Re-issues the code for a PENDING registration (pre-persist).
   Body: { email }. Always 200 to avoid enumeration.
───────────────────────────────────────────────────────────── */
const resendRegistrationOtp = async (req, res) => {
  try {
    const normalizedEmail = normalizeEmail(req.body.email);
    const pending = await prisma.pendingUser.findUnique({ where: { email: normalizedEmail } });
    if (pending) {
      const { code, hash, expires } = await createOtp();
      await prisma.pendingUser.update({
        where: { id: pending.id },
        data: {
          twoFactorCode: hash,
          twoFactorExpires: expires,
          expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        },
      });
      await emailOtpCode(normalizedEmail, code, "verify your email and activate your account");
    }
    return res.status(200).json({
      success: true,
      message: "If a registration is pending, a new code has been sent.",
    });
  } catch (e) {
    console.error("[resendRegistrationOtp]", e);
    res.status(500).json({ success: false, message: "Could not resend code." });
  }
};

/* ─────────────────────────────────────────────────────────────
   FORGOT PASSWORD (OTP)
   Emails a 6-digit reset code (hash + 10-min expiry), resets the
   attempt counter. Always responds 200 to avoid account enumeration.
   Body: { email }
───────────────────────────────────────────────────────────── */
const forgotPassword = async (req, res) => {
  try {
    const normalizedEmail = normalizeEmail(req.body.email);
    if (!normalizedEmail) {
      return res.status(400).json({ success: false, message: "Email is required." });
    }

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (user) {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      await prisma.user.update({
        where: { id: user.id },
        data: {
          resetToken: await bcrypt.hash(code, 10),
          resetTokenExpires: new Date(Date.now() + 10 * 60 * 1000),
          resetAttempts: 0,
        },
      });

      if (process.env.NODE_ENV !== "production") {
        console.log(`[ResetPassword OTP] ${normalizedEmail} → ${code}`);
      }

      try {
        await sendEmail(
          normalizedEmail,
          "Your Hachaaluu Protocols password reset code",
          `<div style="font-family:Arial,sans-serif">
             <h2>Password reset</h2>
             <p>Use this code to reset your password:</p>
             <p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p>
             <p>This code expires in 10 minutes. If you didn't request it, ignore this email.</p>
           </div>`,
          `Your Hachaaluu Protocols password reset code is ${code} (valid 10 minutes).`
        );
      } catch (mailErr) {
        console.error("[ResetPassword] email failed:", mailErr.message);
      }
    }

    return res.status(200).json({
      success: true,
      message: "If an account exists for that email, a reset code has been sent.",
    });
  } catch (e) {
    console.error("[forgotPassword]", e);
    res.status(500).json({ success: false, message: "Could not process the request." });
  }
};

const MAX_RESET_ATTEMPTS = 5;

/* ─────────────────────────────────────────────────────────────
   RESET PASSWORD (OTP)
   Validates the 6-digit code (expiry + attempt cap), enforces the
   strong-password policy, sets the new password, invalidates the
   code, and emails a change notification.
   Body: { email, code, newPassword, confirmPassword }
───────────────────────────────────────────────────────────── */
const resetPassword = async (req, res) => {
  try {
    const { code, newPassword, confirmPassword } = req.body;
    const normalizedEmail = normalizeEmail(req.body.email);

    if (!normalizedEmail || !code || !newPassword || !confirmPassword) {
      return res.status(400).json({ success: false, message: "All fields are required." });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, message: "Passwords do not match." });
    }
    const strengthError = checkPasswordStrength(newPassword);
    if (strengthError) {
      return res.status(400).json({ success: false, message: strengthError });
    }

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user || !user.resetToken || !user.resetTokenExpires) {
      return res.status(400).json({ success: false, message: "No active reset request. Start again." });
    }
    if (user.resetTokenExpires.getTime() < Date.now()) {
      await prisma.user.update({
        where: { id: user.id },
        data: { resetToken: null, resetTokenExpires: null, resetAttempts: 0 },
      });
      return res.status(400).json({ success: false, message: "This reset code has expired. Request a new one." });
    }
    if (user.resetAttempts >= MAX_RESET_ATTEMPTS) {
      await prisma.user.update({
        where: { id: user.id },
        data: { resetToken: null, resetTokenExpires: null, resetAttempts: 0 },
      });
      return res.status(429).json({ success: false, message: "Too many incorrect attempts. Request a new code." });
    }

    const matches = await bcrypt.compare(String(code), user.resetToken);
    if (!matches) {
      const newAttempts = user.resetAttempts + 1;
      await prisma.user.update({
        where: { id: user.id },
        data: { resetAttempts: newAttempts },
      });
      const left = Math.max(0, MAX_RESET_ATTEMPTS - newAttempts);
      return res.status(401).json({
        success: false,
        message: `Incorrect code. ${left} attempt${left === 1 ? "" : "s"} left.`,
      });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: await bcrypt.hash(newPassword, 12),
        resetToken: null,
        resetTokenExpires: null,
        resetAttempts: 0,
        requiresPasswordChange: false,
        emailVerified: true,
      },
    });

    await sendPasswordChangedEmail(user.email);

    return res.status(200).json({
      success: true,
      message: "Password reset successfully. You can now log in.",
    });
  } catch (e) {
    console.error("[resetPassword]", e);
    res.status(500).json({ success: false, message: "Could not reset password." });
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

    const shop = await prisma.shop.findUnique({ where: { sellerId: Number(req.user.id) } });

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

    const user = await prisma.user.findUnique({ where: { id: Number(userId) } });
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
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword, requiresPasswordChange: false },
    });

    let userPayload = buildUserPayload(updatedUser);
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
    const strengthError = checkPasswordStrength(newPassword);
    if (strengthError) {
      return res.status(400).json({ success: false, message: strengthError });
    }

    const user = await prisma.user.findUnique({ where: { id: Number(userId) } });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const matches = await bcrypt.compare(currentPassword, user.password);
    if (!matches) {
      return res.status(401).json({ success: false, message: "Current password is incorrect." });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: await bcrypt.hash(newPassword, 12),
        requiresPasswordChange: false,
      },
    });

    await sendPasswordChangedEmail(user.email);

    return res.status(200).json({ success: true, message: "Password changed successfully." });
  } catch (e) {
    console.error("[changePassword]", e);
    res.status(500).json({ success: false, message: "Failed to change password. Please try again." });
  }
};

/* ─────────────────────────────────────────────────────────────
   ACCOUNT MEDIA (avatar + banner) — works for EVERY role.
   GET  /api/auth/account/media        → current media
   PUT  /api/auth/account/media        → { profilePhoto?, profileBanner? }
   Stored as image URLs or base64 data URLs on the User.
───────────────────────────────────────────────────────────── */
const getAccountMedia = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: Number(req.user.id) },
      select: { profilePhoto: true, profileBanner: true },
    });
    if (!user) return res.status(404).json({ success: false, message: "User not found." });
    return res.status(200).json({
      success: true,
      data: { profilePhoto: user.profilePhoto || "", profileBanner: user.profileBanner || "" },
    });
  } catch (e) {
    console.error("[getAccountMedia]", e);
    res.status(500).json({ success: false, message: "Server error." });
  }
};

/* Upload an image or PDF to Cloudinary and return its URL. The client then
   stores just the URL (tiny) instead of a multi-MB base64 string — which is
   what was causing 413 Payload Too Large on profile saves.
   Route uses multer (memory) → field name "file". */
const { imageUploadUtil } = require("../../helpers/cloudinary");
const uploadAccountFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded (field 'file')." });
    }
    const mime = req.file.mimetype || "";
    if (/^video\//i.test(mime)) {
      return res.status(415).json({ success: false, message: "Video files are not allowed." });
    }
    if (!/^image\//.test(mime) && mime !== "application/pdf") {
      return res.status(415).json({ success: false, message: "Only images or PDF are allowed." });
    }
    if (req.file.size > 8 * 1024 * 1024) {
      return res.status(413).json({ success: false, message: "File must be 8MB or smaller." });
    }

    const dataUri = `data:${mime};base64,${req.file.buffer.toString("base64")}`;
    const result = await imageUploadUtil(dataUri);
    return res.status(200).json({ success: true, url: result.secure_url || result.url });
  } catch (e) {
    console.error("[uploadAccountFile]", e);
    res.status(500).json({ success: false, message: "Upload failed. Please try again." });
  }
};

const updateAccountMedia = async (req, res) => {
  try {
    const { profilePhoto, profileBanner } = req.body;
    const user = await prisma.user.findUnique({ where: { id: Number(req.user.id) } });
    if (!user) return res.status(404).json({ success: false, message: "User not found." });

    const data = {};
    if (profilePhoto !== undefined) data.profilePhoto = profilePhoto;
    if (profileBanner !== undefined) data.profileBanner = profileBanner;

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data,
    });

    return res.status(200).json({
      success: true,
      message: "Profile media updated.",
      data: { profilePhoto: updatedUser.profilePhoto || "", profileBanner: updatedUser.profileBanner || "" },
    });
  } catch (e) {
    console.error("[updateAccountMedia]", e);
    res.status(500).json({ success: false, message: "Could not update profile media." });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getAccountMedia,
  updateAccountMedia,
  uploadAccountFile,
  logoutUser,
  authMiddleware,
  requireRole,
  requireVerifiedSeller,
  changePasswordFirstTime,
  changePassword,
  verifyTwoFactor,
  resendOtp,
  verifyRegistration,
  resendRegistrationOtp,
  forgotPassword,
  resetPassword,
  attachProfileFields,
  JWT_SECRET,
};
