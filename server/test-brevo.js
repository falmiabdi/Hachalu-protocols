// Quick Brevo sanity check.
// Usage:  node test-brevo.js  [recipient@example.com]
// Reads .env from the same folder; prints HTTP status + body.

require("dotenv").config({ path: __dirname + "/.env" });
const https = require("https");

const to = process.argv[2] || process.env.EMAIL_FROM?.match(/<([^>]+)>/)?.[1] || process.env.GMAIL_USER;
const fromMatch = (process.env.EMAIL_FROM || "").match(/^\s*(.*?)\s*<\s*([^>]+)\s*>\s*$/);
const sender = fromMatch
  ? { name: fromMatch[1] || "Hachaaluu Protocols", email: fromMatch[2] }
  : { name: "Hachaaluu Protocols", email: process.env.EMAIL_FROM || "noreply@hachaalu.com" };

console.log("[brevo-test] EMAIL_SERVICE =", process.env.EMAIL_SERVICE);
console.log("[brevo-test] BREVO_API_KEY =", process.env.BREVO_API_KEY ? `set (${process.env.BREVO_API_KEY.slice(0, 12)}…)` : "MISSING");
console.log("[brevo-test] sender        =", sender);
console.log("[brevo-test] to            =", to);

if (!process.env.BREVO_API_KEY) {
  console.error("[brevo-test] BREVO_API_KEY is not set in .env — aborting.");
  process.exit(1);
}
if (!to) {
  console.error("[brevo-test] No recipient. Pass one as: node test-brevo.js you@example.com");
  process.exit(1);
}

const body = JSON.stringify({
  sender,
  to: [{ email: to }],
  subject: "Hachaaluu Protocols Brevo test",
  htmlContent: "<p>If you can read this, Brevo accepted the send.</p>",
  textContent: "If you can read this, Brevo accepted the send.",
});

const req = https.request(
  "https://api.brevo.com/v3/smtp/email",
  {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY,
      "content-type": "application/json",
      accept: "application/json",
    },
  },
  (res) => {
    let data = "";
    res.on("data", (c) => (data += c));
    res.on("end", () => {
      console.log("[brevo-test] HTTP", res.statusCode);
      console.log("[brevo-test] BODY", data);
      if (res.statusCode >= 200 && res.statusCode < 300) {
        console.log("[brevo-test] ✓ Brevo accepted the message. Check the inbox (and spam).");
      } else {
        console.log("[brevo-test] ✗ Brevo rejected the send. Read the body above for the reason.");
      }
    });
  }
);
req.on("error", (e) => console.error("[brevo-test] network error:", e.message));
req.write(body);
req.end();
