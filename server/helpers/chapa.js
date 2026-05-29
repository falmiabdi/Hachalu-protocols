const https = require("https");

const CHAPA_SECRET_KEY = process.env.CHAPA_SECRET_KEY || "mock_chapa_secret_key";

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
 * Perform a HTTPS GET request using Node's built-in https module
 */
const httpsGet = (url, headers) => {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const options = {
      hostname: parsedUrl.hostname,
      path: parsedUrl.pathname + parsedUrl.search,
      method: "GET",
      headers,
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

    req.end();
  });
};

/**
 * Initialize a Chapa payment transaction
 */
const initializeChapaPayment = async (paymentData) => {
  try {
    if (CHAPA_SECRET_KEY === "mock_chapa_secret_key") {
      console.log("[Chapa Mock] Initializing payment transaction reference:", paymentData.txRef);
      return {
        success: true,
        checkout_url: `${paymentData.returnUrl}?tx_ref=${paymentData.txRef}&status=success`,
      };
    }

    const response = await httpsPost(
      "https://api.chapa.co/v1/transaction/initialize",
      {
        Authorization: `Bearer ${CHAPA_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      {
        amount: paymentData.amount.toString(),
        currency: paymentData.currency || "ETB",
        email: paymentData.email,
        first_name: paymentData.firstName,
        last_name: paymentData.lastName,
        tx_ref: paymentData.txRef,
        callback_url: paymentData.callbackUrl,
        return_url: paymentData.returnUrl,
        "customization[title]": "Marketplace Order",
        "customization[description]": "Multi-Vendor Marketplace Purchase",
      }
    );

    return response;
  } catch (error) {
    console.error("Chapa Initialization Error:", error.message);
    throw new Error(error.message || "Failed to initialize Chapa payment.");
  }
};

/**
 * Verify a Chapa transaction using its transaction reference
 */
const verifyChapaPayment = async (txRef) => {
  try {
    if (CHAPA_SECRET_KEY === "mock_chapa_secret_key") {
      console.log("[Chapa Mock] Verifying transaction reference:", txRef);
      return {
        success: true,
        data: {
          status: "success",
          amount: 100,
          currency: "ETB",
          tx_ref: txRef,
        },
      };
    }

    const response = await httpsGet(
      `https://api.chapa.co/v1/transaction/verify/${txRef}`,
      {
        Authorization: `Bearer ${CHAPA_SECRET_KEY}`,
      }
    );

    return response;
  } catch (error) {
    console.error("Chapa Verification Error:", error.message);
    throw new Error(error.message || "Failed to verify Chapa payment.");
  }
};

module.exports = {
  initializeChapaPayment,
  verifyChapaPayment,
};
