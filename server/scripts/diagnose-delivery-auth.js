/*
 * Diagnostic: inspect delivery-agent accounts and any role anomalies.
 *
 * Run from the server/ directory:
 *   node scripts/diagnose-delivery-auth.js
 *
 * Optionally fix a single account's role to "delivery_agent":
 *   node scripts/diagnose-delivery-auth.js --fix=agent@example.com
 */
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");

const fixArg = process.argv.find((a) => a.startsWith("--fix="));
const fixEmail = fixArg ? fixArg.split("=")[1].trim().toLowerCase() : null;

(async () => {
  if (!process.env.MONGO_URI) {
    console.error("✖ MONGO_URI not set in server/.env");
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI);
  console.log("✔ Connected to MongoDB\n");

  // 1. Show every distinct role value actually present in the DB.
  const roles = await User.distinct("role");
  console.log("Distinct role values in DB:", roles, "\n");

  // 2. List accounts that look delivery-related (exact role OR fuzzy match).
  const candidates = await User.find({
    $or: [
      { role: "delivery_agent" },
      { role: /deliver/i },
      { deliveryInfo: { $exists: true, $ne: null } },
    ],
  }).select("userName email role emailVerified isBanned approvalStatus deliveryInfo");

  if (!candidates.length) {
    console.log("⚠ No delivery-related accounts found at all.");
    console.log("   → The agent never finished email verification, so the");
    console.log("     real User record was never created. Re-register and");
    console.log("     enter the OTP, or seed an account.\n");
  } else {
    console.log(`Found ${candidates.length} delivery-related account(s):\n`);
    for (const u of candidates) {
      const roleOk = u.role === "delivery_agent";
      console.log(`• ${u.email}  (${u.userName})`);
      console.log(`    role:          ${u.role}  ${roleOk ? "✔" : "✖ NOT delivery_agent"}`);
      console.log(`    emailVerified: ${u.emailVerified}  ${u.emailVerified ? "✔" : "✖ login will force OTP"}`);
      console.log(`    isBanned:      ${u.isBanned}`);
      console.log(`    approvalStatus:${u.approvalStatus ?? "(none)"}`);
      console.log(`    _id:           ${u._id}\n`);
    }
  }

  // 3. Optional fix.
  if (fixEmail) {
    const u = await User.findOne({ email: fixEmail });
    if (!u) {
      console.log(`✖ --fix: no account with email ${fixEmail}`);
    } else {
      u.role = "delivery_agent";
      u.emailVerified = true; // unblock login
      if (u.approvalStatus === "rejected") u.approvalStatus = "approved";
      await u.save();
      console.log(`✔ Fixed ${fixEmail}: role=delivery_agent, emailVerified=true`);
    }
  }

  await mongoose.disconnect();
  process.exit(0);
})().catch((e) => {
  console.error("Diagnostic failed:", e.message);
  process.exit(1);
});
