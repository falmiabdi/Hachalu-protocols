const bcrypt = require("bcryptjs");
const User = require("../../models/User");
const Shop = require("../../models/Shop");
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

  while (await User.findOne({ userName: username })) {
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
     4. Create User with requiresPasswordChange = true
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
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      if (existingUser.role === "seller") {
        const existingShop = await Shop.findOne({ sellerId: existingUser._id });
        if (!existingShop) {
          /* Prior registration created user but shop failed — allow retry */
          await User.findByIdAndDelete(existingUser._id);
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

    /* ── 4. Create User record ───────────────────────────────── */
    let newUser;
    try {
      newUser = new User({
        userName,
        email: normalizedEmail,
        password: hashedPassword,
        role: "seller",
        requiresPasswordChange: true,
        emailVerified: true, // admin-provisioned: email already trusted
        sellerInfo: {
          businessName: name,
          phone: "",
          location: {
            country: "Ethiopia",
            region: "",
            city: "",
            subCity: "",
            kebele: "",
            latitude: null,
            longitude: null,
          },
        },
      });

      await newUser.save();
    } catch (userSaveError) {
      throw userSaveError;
    }

    /* ── 5. Create Shop record ───────────────────────────────── */
    let newShop;
    try {
      newShop = new Shop({
        sellerId: newUser._id,
        owner: newUser._id,
        shopName: name,
        phone: "",
        location: {
          country: "Ethiopia",
          region: "",
          city: "",
          subCity: "",
          kebele: "",
          address: "",
          latitude: null,
          longitude: null,
        },
        status: "active",
        verificationStatus: "pending",
      });

      await newShop.save();
    } catch (shopSaveError) {
      await User.findByIdAndDelete(newUser._id);
      throw shopSaveError;
    }

    /* ── 5b. Persistence read-back guard ──────────────────────────
       Before telling the admin "registered" and emailing credentials,
       confirm the account is actually queryable by the SAME lookup the
       login flow uses (findOne by normalized email). This guarantees
       the seller is recognized immediately after registration; if the
       write didn't land (write-concern/replication issue, wrong DB),
       we fail loudly instead of sending a login link to a phantom row. */
    const persisted = await User.findOne({ email: normalizedEmail }).select("_id role");
    if (!persisted) {
      // Roll back the half-created records and surface a clear error.
      await Shop.findByIdAndDelete(newShop._id).catch(() => {});
      await User.findByIdAndDelete(newUser._id).catch(() => {});
      console.error(
        `[registerSeller] read-back FAILED for ${normalizedEmail} — account not queryable after save. ` +
          `Check that this process and the login process share the same MONGO_URI.`
      );
      return res.status(500).json({
        success: false,
        message:
          "The seller account could not be confirmed in the database. No email was sent. " +
          "Verify the server's MONGO_URI and try again.",
      });
    }
    console.log(
      `[registerSeller] read-back OK | id=${persisted._id} email=${normalizedEmail} — ` +
        `account is recognizable by login.`
    );

    /* ── 6. Send email with credentials (Gmail / SMTP via nodemailer) ─ */
    const loginUrl = appUrls.login();
    const emailSubject = "Welcome to StarGebeya - Your Seller Account is Ready";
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
        userId: newUser._id,
        email: newUser.email,
        name,
        shopId: newShop._id,
        credentialsSent,
        ...(credentialsSent ? {} : { note: "Check server console or add GMAIL_USER / GMAIL_PASSWORD to .env" }),
      },
    });
  } catch (e) {
    console.error("[registerSeller]", e);

    if (e.code === 11000) {
      const field = Object.keys(e.keyPattern || {})[0] || "unknown";
      const duplicateMessages = {
        email: "An account with this email already exists. Use a different email.",
        userName:
          "Could not create a unique username for this email. Try a different email address.",
        sellerId: "This seller already has a shop linked to their account.",
        owner:
          "Shop could not be created due to a database index conflict. Restart the server once, then try again.",
      };

      const mappedField =
        field === "owner" || field === "sellerId" ? "email" : field;

      return res.status(409).json({
        success: false,
        code:
          field === "email"
            ? "DUPLICATE_EMAIL"
            : field === "owner" || field === "sellerId"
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
    const sellers = await User.find({ role: "seller" })
      .select("email userName sellerInfo createdAt")
      .populate({
        path: "Shop",
        model: "Shop",
        select: "shopName verificationStatus status phone location",
      })
      .lean();

    // Manually populate Shop for each seller
    const sellersWithShops = await Promise.all(
      sellers.map(async (seller) => {
        const shop = await Shop.findOne({ sellerId: seller._id });
        return {
          ...seller,
          shop,
        };
      })
    );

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
    const sellers = await User.find({
      role: "seller",
      approvalStatus: "pending",
    })
      .select("email userName sellerInfo createdAt approvalStatus")
      .sort({ createdAt: -1 })
      .lean();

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
    const user = await User.findById(userId);
    if (!user || user.role !== "seller") {
      return res.status(404).json({ success: false, message: "Seller not found." });
    }
    if (user.approvalStatus === "approved") {
      return res.status(400).json({ success: false, message: "Seller is already approved." });
    }

    user.approvalStatus = "approved";
    user.approvalReviewedBy = req.user.id;
    user.approvalReviewedAt = new Date();
    user.approvalRejectionReason = "";
    await user.save();

    /* Activate the shop stub created during registration. */
    await Shop.updateOne(
      { sellerId: user._id },
      { $set: { status: "active" } }
    );

    /* Notify the seller. */
    const loginUrl = appUrls.login();
    try {
      await sendEmail(
        user.email,
        "Your StarGebeya seller account has been approved",
        `<div style="font-family:Arial,sans-serif">
           <h2>Welcome to StarGebeya!</h2>
           <p>Your seller application has been approved by our team.</p>
           <p>You can now <a href="${loginUrl}">log in</a> and start setting up your shop.</p>
         </div>`,
        `Your StarGebeya seller account has been approved. Log in at ${loginUrl} to get started.`
      );
    } catch (mailErr) {
      console.warn("[approveSellerRegistration] email failed:", mailErr.message);
    }

    return res.status(200).json({
      success: true,
      message: "Seller approved.",
      data: { userId: user._id, approvalStatus: user.approvalStatus },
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

    const user = await User.findById(userId);
    if (!user || user.role !== "seller") {
      return res.status(404).json({ success: false, message: "Seller not found." });
    }
    if (user.approvalStatus === "approved") {
      return res.status(400).json({
        success: false,
        message: "Cannot reject an already-approved seller — suspend the account instead.",
      });
    }

    user.approvalStatus = "rejected";
    user.approvalReviewedBy = req.user.id;
    user.approvalReviewedAt = new Date();
    user.approvalRejectionReason = String(reason).trim();
    await user.save();

    try {
      await sendEmail(
        user.email,
        "Your StarGebeya seller application was not approved",
        `<div style="font-family:Arial,sans-serif">
           <h2>Seller application update</h2>
           <p>Unfortunately, your seller application was not approved.</p>
           <p><strong>Reason:</strong> ${user.approvalRejectionReason}</p>
           <p>If you believe this was a mistake, reply to this email or contact support.</p>
         </div>`,
        `Your StarGebeya seller application was not approved. Reason: ${user.approvalRejectionReason}`
      );
    } catch (mailErr) {
      console.warn("[rejectSellerRegistration] email failed:", mailErr.message);
    }

    return res.status(200).json({
      success: true,
      message: "Seller rejected.",
      data: { userId: user._id, approvalStatus: user.approvalStatus },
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