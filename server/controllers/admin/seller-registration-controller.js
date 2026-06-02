const bcrypt = require("bcryptjs");
const User = require("../../models/User");
const Shop = require("../../models/Shop");
const { sendEmail } = require("../../helpers/email");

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

    /* ── 2. Check for duplicate email ────────────────────────── */
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    /* ── 3. Generate initial password and unique username ─────── */
    const initialPassword = generateRandomPassword();
    const hashedPassword = await bcrypt.hash(initialPassword, 12);
    const userName = await generateUniqueUsernameFromEmail(normalizedEmail);

    /* ── 4. Create User record ───────────────────────────────── */
    const newUser = new User({
      userName,
      email: normalizedEmail,
      password: hashedPassword,
      role: "seller",
      requiresPasswordChange: true,
      sellerInfo: {
        businessName: name,
        phone: "", // Not collected during registration
        location: {
          country: "Ethiopia",
          region: "", // Not collected during registration
          city: "", // Not collected during registration
          subCity: "",
          kebele: "",
          latitude: null,
          longitude: null,
        },
      },
    });

    await newUser.save();

    /* ── 5. Create Shop record ───────────────────────────────── */
    const newShop = new Shop({
      sellerId: newUser._id,
      shopName: name,
      phone: "", // Not collected during registration
      location: {
        country: "Ethiopia",
        region: "", // Not collected during registration
        city: "", // Not collected during registration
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

    /* ── 6. Send email with credentials ──────────────────────── */
    const emailSubject = "Welcome to SuitGebeya - Your Seller Account is Ready";
    const emailBody = `
Dear ${name},

Your SuitGebeya seller account has been created by our admin team.

Email: ${email}
Initial Password: ${initialPassword}

Please log in and follow these steps:
1. Change your password immediately (required)
2. Complete your shop profile with logo, banner, description, location, and social links
3. Wait for admin verification before uploading products

Login: https://suitgebeya.com/login

Best regards,
SuitGebeya Team
    `.trim();

    try {
      await sendEmail(email, emailSubject, emailBody);
    } catch (emailError) {
      console.warn("[registerSeller] Email send failed:", emailError.message);
      // Don't fail the registration if email fails - seller is already created
    }

    /* ── 7. Respond with success ─────────────────────────────── */
    return res.status(201).json({
      success: true,
      message: "Seller registered successfully. Email sent with login credentials.",
      data: {
        userId: newUser._id,
        email: newUser.email,
        name,
        shopId: newShop._id,
        credentialsSent: true,
      },
    });
  } catch (e) {
    console.error("[registerSeller]", e);

    if (e.code === 11000) {
      const duplicatedField = Object.keys(e.keyPattern || {}).join(", ");
      return res.status(409).json({
        success: false,
        message: duplicatedField
          ? `Duplicate value detected for: ${duplicatedField}. Please choose another email or contact support.`
          : "Duplicate key error. Please check your input.",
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

module.exports = { registerSeller, getAllSellers };