const crypto = require("crypto");
const https = require("https");

const TELEBIRR_APP_ID = process.env.TELEBIRR_APP_ID || "mock_app_id";
const TELEBIRR_APP_KEY = process.env.TELEBIRR_APP_KEY || "mock_app_key";
const TELEBIRR_SHORT_CODE = process.env.TELEBIRR_SHORT_CODE || "mock_short_code";
const TELEBIRR_API_URL = process.env.TELEBIRR_API_URL || "https://api.telebirr.com";

/**
 * Perform a HTTPS POST request using Node's built-in https module
 */
const httpsPost = (url, headers, body) => {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const options = {
      hostname: parsedUrl.hostname,
      path: parsedUrl.pathname + parsedUrl.search,
      method: "POST",
      headers: {
        ...headers,
        "Content-Length": Buffer.byteLength(JSON.stringify(body)),
      },
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => {
        data += chunk;
      });
      res.on("end", () => {
        try {
          const parsed = JSON.parse(data);
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(parsed);
          } else {
            reject(new Error(parsed.message || `Request failed with status ${res.statusCode}`));
          }
        } catch (e) {
          reject(new Error(`Failed to parse response JSON: ${data}`));
        }
      });
    });

    req.on("error", (e) => {
      reject(e);
    });

    req.write(JSON.stringify(body));
    req.end();
  });
};

/**
 * Initialize a Telebirr H5 payment request
 */
const initializeTelebirrPayment = async (paymentData) => {
  try {
    if (TELEBIRR_APP_ID === "mock_app_id" || TELEBIRR_APP_KEY === "mock_app_key") {
      console.log("[Telebirr Mock] Initializing payment for order ID:", paymentData.outTradeNo);
      return {
        success: true,
        checkout_url: `${paymentData.returnUrl}?outTradeNo=${paymentData.outTradeNo}&status=success`,
      };
    }

    // Standard Telebirr pay payload format
    const requestData = {
      appId: TELEBIRR_APP_ID,
      outTradeNo: paymentData.outTradeNo,
      subject: paymentData.subject,
      totalAmount: paymentData.amount.toString(),
      shortCode: TELEBIRR_SHORT_CODE,
      notifyUrl: paymentData.notifyUrl,
      returnUrl: paymentData.returnUrl,
      timeoutExpress: "120m",
      receiveMerchant: "Marketplace Inc",
    };

    // Telebirr requires sorting keys alphabetically and signing with AppKey
    const sortedKeys = Object.keys(requestData).sort();
    let signString = sortedKeys.map(key => `${key}=${requestData[key]}`).join("&");
    signString += `&key=${TELEBIRR_APP_KEY}`;

    const sign = crypto.createHash("sha256").update(signString).digest("hex").toUpperCase();
    requestData.sign = sign;

    const response = await httpsPost(`${TELEBIRR_API_URL}/payment/h5`, {
      "Content-Type": "application/json",
    }, requestData);

    return response;
  } catch (error) {
    console.error("Telebirr H5 Initialization Error:", error.message);
    throw new Error("Failed to initialize Telebirr payment.");
  }
};

module.exports = {
  initializeTelebirrPayment,
};
