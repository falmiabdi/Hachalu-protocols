const bcrypt = require("bcryptjs");
const prisma = require("../../lib/prisma");
const {
  sendEmail,
  emailTemplates,
  appUrls,
  buildSellerRegistrationText,
} = require("../../helpers/email");

/* ─────────────────────────────────────────────────────────────
   GENERATE RANDOM PASSWORD
   Creates an 8-character random password for initial login.
───────────────────────────────────────────────────────────── */
const generateRandomPassword = () => {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%";
  let password = "";
  for (let i = 0; i < 8; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
};

const generateUniqueUsernameFromEmail = async (email) => {
  const base = email
    .split("@")[0]
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "")
    .slice(0, 25);

  let username = base || "seller";
  let suffix = 0;

  while (await prisma.user.findUnique({ where: { userName: username } })) {
    suffix += 1;
    username = `${base || "seller"}${suffix}`;
    if (suffix > 1000) break;
  }

  return username;
};

/* ─────────────────────────────────────────────────────────────
   REGISTER SELLER (Admin action)
   Admin provides basic seller info.
   System generates password and sends email.

   Flow:
     1. Validate required fields (email, name)
     2. Check for duplicate email
     3. Generate random initial password
     4. Create User + SellerProfile (transaction)
     5. Create Shop record with verificationStatus = "pending"
     6. Send email with credentials
     7. Return success
───────────────────────────────────────────────────────────── */
const registerSeller = async (req, res) => {
  try {
    const { email, name } = req.body;

    /* ── 1. Validate required fields ──────────────────────────── */
    if (!email || !name) {
      return res.status(400).json({
        success: false,
        message: "Email and business name are required.",
      });
    }

    if (!email.includes("@")) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    /* ── 2. Check for duplicate email (and fix orphan seller accounts) ─ */
    const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existingUser) {
      if (existingUser.role === "seller") {
        const existingShop = await prisma.shop.findUnique({ where: { sellerId: existingUser.id } });
        if (!existingShop) {
          /* Prior registration created user but shop failed — allow retry */
          await prisma.user.delete({ where: { id: existingUser.id } });
        } else {
          return res.status(409).json({
            success: false,
            code: "DUPLICATE_SELLER",
            field: "email",
            message:
              "This email is already registered as a seller. Check the list below or use a different email.",
            existingRole: "seller",
          });
        }
      } else {
        const roleLabels = {
          user: "buyer",
          admin: "admin",
          superadmin: "super admin",
          delivery_agent: "delivery agent",
        };
        const roleLabel = roleLabels[existingUser.role] || existingUser.role;

        return res.status(409).json({
          success: false,
          code: "DUPLICATE_EMAIL",
          field: "email",
          message:
            existingUser.role === "user"
              ? "This email belongs to a buyer account. Register the seller with a different email address."
              : `This email is already used by a ${roleLabel} account. Please use a different email.`,
          existingRole: existingUser.role,
        });
      }
    }

    /* ── 3. Generate initial password and unique username ─────── */
    const initialPassword = generateRandomPassword();
    const hashedPassword = await bcrypt.hash(initialPassword, 12);
    const userName = await generateUniqueUsernameFromEmail(normalizedEmail);

    /* ── 4. Create User + SellerProfile in a transaction ──────── */
    let newUser;
    try {
      const txResult = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            userName,
            email: normalizedEmail,
            password: hashedPassword,
            role: "seller",
            requiresPasswordChange: true,
            emailVerified: true,
          },
        });

        await tx.sellerProfile.create({
          data: {
            userId: user.id,
            businessName: name,
            phone: "",
            country: "Ethiopia",
          },
        });

        return user;
      });
      newUser = txResult;
    } catch (userSaveError) {
      throw userSaveError;
    }

    /* ── 5. Create Shop record ───────────────────────────────── */
    let newShop;
    try {
      newShop = await prisma.shop.create({
        data: {
          sellerId: newUser.id,
          shopName: name,
          phone: "",
          country: "Ethiopia",
          status: "active",
          verificationStatus: "pending",
        },
      });
    } catch (shopSaveError) {
      await prisma.user.delete({ where: { id: newUser.id } }).catch(() => {});
      throw shopSaveError;
    }

    /* ── 5b. Persistence read-back guard ────────────────────────── */
    const persisted = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, role: true },
    });
    if (!persisted) {
      await prisma.shop.delete({ where: { id: newShop.id } }).catch(() => {});
      await prisma.user.delete({ where: { id: newUser.id } }).catch(() => {});
      console.error(
        `[registerSeller] read-back FAILED for ${normalizedEmail} — account not queryable after save. ` +
          `Check that this process and the login process share the same DATABASE_URL.`
      );
      return res.status(500).json({
        success: false,
        message:
          "The seller account could not be confirmed in the database. No email was sent. " +
          "Verify the server's DATABASE_URL and try again.",
      });
    }
    console.log(
      `[registerSeller] read-back OK | id=${persisted.id} email=${normalizedEmail} — ` +
        `account is recognizable by login.`
    );

    /* ── 6. Send email with credentials (Gmail / SMTP via nodemailer) ─ */
    const loginUrl = appUrls.login();
    const emailSubject = "Welcome to Hachaaluu Protocols - Your Seller Account is Ready";
    const emailHtml = emailTemplates.sellerRegistration(
      name,
      normalizedEmail,
      initialPassword,
      loginUrl
    );
    const emailText = buildSellerRegistrationText(
      name,
      normalizedEmail,
      initialPassword,
      loginUrl
    );

    let credentialsSent = false;
    try {
      console.log(`[registerSeller] Login URL for email: ${loginUrl}`);
      await sendEmail(normalizedEmail, emailSubject, emailHtml, emailText);
      credentialsSent = true;
    } catch (emailError) {
      console.warn("[registerSeller] Email send failed:", emailError.message);
      // Seller is already created — admin can share password manually
    }

    /* ── 7. Respond with success ─────────────────────────────── */
    return res.status(201).json({
      success: true,
      message: credentialsSent
        ? "Seller registered successfully. Login credentials were sent by email."
        : "Seller registered successfully. Email could not be sent — configure Gmail/SMTP in server/.env and share the password manually.",
      data: {
        userId: newUser.id,
        email: newUser.email,
        name,
        shopId: newShop.id,
        credentialsSent,
        ...(credentialsSent ? {} : { note: "Check server console or add GMAIL_USER / GMAIL_PASSWORD to .env" }),
      },
    });
  } catch (e) {
    console.error("[registerSeller]", e);

    if (e.code === "P2002") {
      const field = (e.meta?.target && e.meta.target[0]) || "unknown";
      const duplicateMessages = {
        email: "An account with this email already exists. Use a different email.",
        userName:
          "Could not create a unique username for this email. Try a different email address.",
        sellerId: "This seller already has a shop linked to their account.",
      };

      const mappedField = field === "sellerId" ? "email" : field;

      return res.status(409).json({
        success: false,
        code:
          field === "email"
            ? "DUPLICATE_EMAIL"
            : field === "sellerId"
              ? "DUPLICATE_SELLER"
              : "DUPLICATE_KEY",
        field: mappedField,
        message:
          duplicateMessages[field] ||
          "Duplicate value detected. Please use different details.",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to register seller. Please try again.",
    });
  }
};

/* ─────────────────────────────────────────────────────────────
   GET ALL REGISTERED SELLERS (Admin view)
   Lists all sellers with their shop status.
───────────────────────────────────────────────────────────── */
const getAllSellers = async (req, res) => {
  try {
    const sellersWithShops = await prisma.user.findMany({
      where: { role: "seller" },
      select: {
        id: true,
        email: true,
        userName: true,
        createdAt: true,
        sellerProfile: true,
        shop: {
          select: {
            id: true,
            shopName: true,
            verificationStatus: true,
            status: true,
            phone: true,
            country: true,
            region: true,
            city: true,
            subCity: true,
            kebele: true,
            address: true,
          },
        },
      },
    });

    res.status(200).json({
      success: true,
      data: sellersWithShops,
    });
  } catch (e) {
    console.error("[getAllSellers]", e);
    res.status(500).json({
      success: false,
      message: "Failed to fetch sellers.",
    });
  }
};

/* ─────────────────────────────────────────────────────────────
   GET PENDING SELLER REGISTRATIONS
   Lists sellers awaiting admin moderation (approvalStatus='pending').
───────────────────────────────────────────────────────────── */
const getPendingSellers = async (req, res) => {
  try {
    const sellers = await prisma.user.findMany({
      where: {
        role: "seller",
        approvalStatus: "pending",
      },
      select: {
        id: true,
        email: true,
        userName: true,
        createdAt: true,
        approvalStatus: true,
        sellerProfile: true,
      },
      orderBy: { createdAt: "desc" },
    });

    res.status(200).json({ success: true, data: sellers });
  } catch (e) {
    console.error("[getPendingSellers]", e);
    res.status(500).json({ success: false, message: "Failed to fetch pending sellers." });
  }
};

/* ─────────────────────────────────────────────────────────────
   APPROVE SELLER REGISTRATION
   Admin approves a pending seller. Activates the shop stub and
   emails the seller that their account is now live.
───────────────────────────────────────────────────────────── */
const approveSellerRegistration = async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await prisma.user.findUnique({ where: { id: Number(userId) } });
    if (!user || user.role !== "seller") {
      return res.status(404).json({ success: false, message: "Seller not found." });
    }
    if (user.approvalStatus === "approved") {
      return res.status(400).json({ success: false, message: "Seller is already approved." });
    }

    const updatedUser = await prisma.user.update({
      where: { id: Number(userId) },
      data: {
        approvalStatus: "approved",
        approvalReviewedById: req.user.id,
        approvalReviewedAt: new Date(),
        approvalRejectionReason: "",
      },
    });

    /* Activate the shop stub created during registration. */
    await prisma.shop.updateMany({
      where: { sellerId: user.id },
      data: { status: "active" },
    });

    /* Notify the seller. */
    const loginUrl = appUrls.login();
    try {
      await sendEmail(
        user.email,
        "Your Hachaaluu Protocols seller account has been approved",
        `<div style="font-family:Arial,sans-serif">
           <h2>Welcome to Hachaaluu Protocols!</h2>
           <p>Your seller application has been approved by our team.</p>
           <p>You can now <a href="${loginUrl}">log in</a> and start setting up your shop.</p>
         </div>`,
        `Your Hachaaluu Protocols seller account has been approved. Log in at ${loginUrl} to get started.`
      );
    } catch (mailErr) {
      console.warn("[approveSellerRegistration] email failed:", mailErr.message);
    }

    return res.status(200).json({
      success: true,
      message: "Seller approved.",
      data: { userId: updatedUser.id, approvalStatus: updatedUser.approvalStatus },
    });
  } catch (e) {
    console.error("[approveSellerRegistration]", e);
    res.status(500).json({ success: false, message: "Failed to approve seller." });
  }
};

/* ─────────────────────────────────────────────────────────────
   REJECT SELLER REGISTRATION
   Admin rejects a pending seller with a required reason. The
   seller is blocked from logging in and gets an email explaining
   why.
───────────────────────────────────────────────────────────── */
const rejectSellerRegistration = async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body || {};

    if (!reason || !String(reason).trim()) {
      return res.status(400).json({
        success: false,
        message: "A rejection reason is required so the seller knows what to fix.",
      });
    }

    const user = await prisma.user.findUnique({ where: { id: Number(userId) } });
    if (!user || user.role !== "seller") {
      return res.status(404).json({ success: false, message: "Seller not found." });
    }
    if (user.approvalStatus === "approved") {
      return res.status(400).json({
        success: false,
        message: "Cannot reject an already-approved seller — suspend the account instead.",
      });
    }

    const rejectionReason = String(reason).trim();
    const updatedUser = await prisma.user.update({
      where: { id: Number(userId) },
      data: {
        approvalStatus: "rejected",
        approvalReviewedById: req.user.id,
        approvalReviewedAt: new Date(),
        approvalRejectionReason: rejectionReason,
      },
    });

    try {
      await sendEmail(
        user.email,
        "Your Hachaaluu Protocols seller application was not approved",
        `<div style="font-family:Arial,sans-serif">
           <h2>Seller application update</h2>
           <p>Unfortunately, your seller application was not approved.</p>
           <p><strong>Reason:</strong> ${rejectionReason}</p>
           <p>If you believe this was a mistake, reply to this email or contact support.</p>
         </div>`,
        `Your Hachaaluu Protocols seller application was not approved. Reason: ${rejectionReason}`
      );
    } catch (mailErr) {
      console.warn("[rejectSellerRegistration] email failed:", mailErr.message);
    }

    return res.status(200).json({
      success: true,
      message: "Seller rejected.",
      data: { userId: updatedUser.id, approvalStatus: updatedUser.approvalStatus },
    });
  } catch (e) {
    console.error("[rejectSellerRegistration]", e);
    res.status(500).json({ success: false, message: "Failed to reject seller." });
  }
};

module.exports = {
  registerSeller,
  getAllSellers,
  getPendingSellers,
  approveSellerRegistration,
  rejectSellerRegistration,
};
