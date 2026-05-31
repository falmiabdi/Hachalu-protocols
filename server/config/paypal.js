const paypalSDKClient = {
  // These are sandbox credentials - replace with production before deploying
  clientId: process.env.PAYPAL_CLIENT_ID || "AQl3IQWC2Dn-LXwBQG8J85gK1z3YXMKDNpY-LY0rkWXgfC9qqLVUMSbqMJfm6wTTdaVi1l4FzHN0XN7k",
  secret: process.env.PAYPAL_SECRET || "EEzJNhvNjKaUx9V2NbZo-EJMiTbN7n2QgY4V9mW1w0H8g-x2TRf5P0l4i8H9j2K3",
  mode: process.env.PAYPAL_MODE || "sandbox", // sandbox or live
};

module.exports = paypalSDKClient;
