const paypal = require("paypal-rest-sdk");

const mode = (process.env.PAYPAL_MODE || "").trim();
const client_id = (process.env.PAYPAL_CLIENT_ID || "").trim();
const client_secret = (process.env.PAYPAL_CLIENT_SECRET || process.env.PAYPAL_SECRET || "").trim();

if (!mode || (mode !== "sandbox" && mode !== "live")) {
  throw new Error('PAYPAL_MODE must be set to "sandbox" or "live" in environment variables');
}

if (!client_id || !client_secret) {
  throw new Error("PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET must be set in environment variables");
}

paypal.configure({
  mode,
  client_id,
  client_secret,
});

module.exports = paypal;
