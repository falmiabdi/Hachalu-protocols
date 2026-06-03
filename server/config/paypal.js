const paypalSDKClient = {
  // These are sandbox credentials - replace with production before deploying
  clientId: process.env.PAYPAL_CLIENT_ID || "",
  secret: process.env.PAYPAL_CLIENT_SECRET || process.env.PAYPAL_SECRET || "",
  mode: process.env.PAYPAL_MODE || "sandbox", // sandbox or live
};

module.exports = paypalSDKClient;
