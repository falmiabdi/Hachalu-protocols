const nodemailer = require("nodemailer");
const https = require("https");
const { appUrls } = require("../config/app-urls");

/* ─────────────────────────────────────────────────────────────
   BREVO TRANSPORT MODE
   Brevo issues two different credentials:
     • SMTP key  (xsmtpsib-…) → works over SMTP relay
     • API  key  (xkeysib-…)  → works over the HTTPS REST API only
   The key in this project is an API key, so we send over HTTPS.
   If EMAIL_SERVICE=brevo and a key is present we use the HTTP API;
   no SMTP login/SMTP-key required.
───────────────────────────────────────────────────────────── */
// Only the HTTPS REST API accepts xkeysib- keys; xsmtpsib- keys MUST go over SMTP.
const USE_BREVO_API =
  process.env.EMAIL_SERVICE === "brevo" &&
  !!process.env.BREVO_API_KEY &&
  process.env.BREVO_API_KEY.startsWith("xkeysib-");

// Parse an RFC-style "Name <email>" string into Brevo's sender object.
const parseSender = (raw) => {
  const fallback = { name: "Hachaaluu Protocols", email: process.env.GMAIL_USER || "noreply@hachaalu.com" };
  if (!raw) return fallback;
  const m = raw.match(/^\s*(.*?)\s*<\s*([^>]+)\s*>\s*$/);
  if (m) return { name: m[1] || fallback.name, email: m[2] };
  return { name: fallback.name, email: raw.trim() };
};

// POST a transactional email through Brevo's HTTPS API. Resolves with the
// parsed JSON body and the HTTP status so the caller can log the real result.
const sendViaBrevoApi = ({ sender, to, subject, htmlContent, textContent }) =>
  new Promise((resolve, reject) => {
    const body = JSON.stringify({
      sender,
      to: [{ email: to }],
      subject,
      htmlContent,
      ...(textContent ? { textContent } : {}),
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
          let parsed = {};
          try { parsed = data ? JSON.parse(data) : {}; } catch { parsed = { raw: data }; }
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve({ statusCode: res.statusCode, ...parsed });
          } else {
            const err = new Error(parsed.message || `Brevo API HTTP ${res.statusCode}`);
            err.responseCode = res.statusCode;
            err.code = parsed.code || "EBREVO";
            reject(err);
          }
        });
      }
    );
    req.on("error", reject);
    req.write(body);
    req.end();
  });

/* ─────────────────────────────────────────────────────────────
   EMAIL SERVICE SETUP
   Provider priority:
     1. Brevo SMTP   (EMAIL_SERVICE=brevo)  ← OTP / transactional mail
     2. Gmail        (EMAIL_SERVICE=gmail)  ← legacy dev fallback
     3. Generic SMTP (SMTP_* vars)
     4. Mock         (localhost:1025)
   All credentials come from environment variables — never hardcode.
───────────────────────────────────────────────────────────── */

// Create transporter based on environment
const createTransporter = () => {
  // 1. Brevo (formerly Sendinblue) SMTP relay.
  //    Host/port default to Brevo's published relay so only the
  //    login + API key are strictly required in .env.
  if (process.env.EMAIL_SERVICE === "brevo") {
    const cfg = {
      host: process.env.BREVO_SMTP_HOST || "smtp-relay.brevo.com",
      port: Number(process.env.BREVO_SMTP_PORT) || 587,
      secure: process.env.BREVO_SMTP_SECURE === "true", // 587 → STARTTLS (false); 465 → true
      auth: {
        user: process.env.BREVO_SMTP_USER, // your Brevo SMTP login (e.g. 8xxxxxx@smtp-brevo.com)
        pass: process.env.BREVO_API_KEY, // Brevo SMTP key / API key
      },
    };
    console.log(
      `[Email:init] provider=brevo host=${cfg.host} port=${cfg.port} secure=${cfg.secure} ` +
        `user=${cfg.auth.user ? "set" : "MISSING"} pass=${cfg.auth.pass ? "set" : "MISSING"}`
    );
    return nodemailer.createTransport(cfg);
  }

  if (process.env.EMAIL_SERVICE === "gmail") {
    console.log(
      `[Email:init] provider=gmail user=${process.env.GMAIL_USER ? "set" : "MISSING"} ` +
        `pass=${process.env.GMAIL_PASSWORD ? "set" : "MISSING"}`
    );
    return nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_PASSWORD,
      },
    });
  }

  if (
    process.env.SMTP_HOST &&
    process.env.SMTP_PORT &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASSWORD
  ) {
    console.log(
      `[Email:init] provider=generic-smtp host=${process.env.SMTP_HOST} ` +
        `port=${process.env.SMTP_PORT} secure=${process.env.SMTP_SECURE === "true"}`
    );
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    });
  }

  // Fallback: Mock transporter for development
  console.warn(
    `[Email:init] provider=MOCK (localhost:1025) — EMAIL_SERVICE='${process.env.EMAIL_SERVICE || "unset"}' ` +
      `and no SMTP_* vars set. Mail will NOT reach real inboxes; messages are dropped unless a local SMTP sink is running.`
  );
  return nodemailer.createTransport({
    host: "localhost",
    port: 1025,
    secure: false,
  });
};

const transporter = USE_BREVO_API ? null : createTransporter();

/* Probe the SMTP connection at startup so credential/host problems
   surface immediately instead of silently at first send. Skipped in
   Brevo HTTP-API mode, which has no persistent SMTP connection. */
if (USE_BREVO_API) {
  const s = parseSender(process.env.EMAIL_FROM);
  console.log(
    `[Email:init] provider=brevo-api (HTTPS) key=set sender="${s.name} <${s.email}>" — ` +
      `bypassing SMTP. NOTE: sender email MUST be a verified Brevo sender or sends are rejected.`
  );
} else {
  transporter
    .verify()
    .then(() => console.log("[Email:init] transporter.verify() OK — SMTP server reachable & accepting auth"))
    .catch((err) =>
      console.error(
        `[Email:init] transporter.verify() FAILED — ${err.code || ""} ${err.message}. ` +
          `Outgoing mail will fail until this is fixed.`
      )
    );
}

/* ─────────────────────────────────────────────────────────────
   SEND EMAIL
   Sends an email with HTML formatting.

   Usage:
     sendEmail(
       "user@example.com",
       "Welcome!",
       "<h1>Welcome to SuitGebeya</h1>"
     )
───────────────────────────────────────────────────────────── */
const sendEmail = async (to, subject, htmlBody, textBody) => {
  console.log(`[Email:send] ⏸ SMTP DISABLED — skipping email to=${to} subject="${subject}"`);
  return { success: true, messageId: "smtp-disabled" };
  const from =
    process.env.EMAIL_FROM || process.env.GMAIL_USER || "noreply@hachaalu.com";
  console.log(`[Email:send] → attempting send | to=${to} from=${from} subject="${subject}"`);

  /* ── Brevo HTTPS API path ─────────────────────────────────── */
  if (USE_BREVO_API) {
    try {
      const sender = parseSender(from);
      const result = await sendViaBrevoApi({
        sender,
        to,
        subject,
        htmlContent: htmlBody,
        textContent: textBody,
      });
      console.log(
        `[Email:send] ✓ accepted by Brevo API | to=${to} | http=${result.statusCode} | ` +
          `messageId=${result.messageId || "n/a"}`
      );
      return result;
    } catch (error) {
      console.error(
        `[Email:send] ✗ Brevo API FAILED to ${to} | code=${error.code || "n/a"} | ` +
          `responseCode=${error.responseCode || "n/a"} | message=${error.message} — ` +
          `common cause: sender "${parseSender(from).email}" is not a verified Brevo sender.`
      );
      throw error;
    }
  }

  /* ── SMTP / nodemailer path ───────────────────────────────── */
  try {
    const mailOptions = {
      from,
      to,
      subject,
      html: htmlBody,
      ...(textBody ? { text: textBody } : {}),
    };

    const result = await transporter.sendMail(mailOptions);
    // Surface exactly what the SMTP server reported so we can tell a real
    // delivery from a silently-dropped mock send.
    console.log(
      `[Email:send] ✓ accepted by SMTP server | to=${to} | messageId=${result.messageId} | ` +
        `response="${result.response}" | accepted=${JSON.stringify(result.accepted)} | ` +
        `rejected=${JSON.stringify(result.rejected)}`
    );
    if (Array.isArray(result.rejected) && result.rejected.length > 0) {
      console.warn(
        `[Email:send] ⚠ SMTP server REJECTED recipient(s): ${JSON.stringify(result.rejected)} — ` +
          `email will not arrive even though sendMail did not throw.`
      );
    }
    return result;
  } catch (error) {
    console.error(
      `[Email:send] ✗ FAILED to send to ${to} | code=${error.code || "n/a"} | ` +
        `command=${error.command || "n/a"} | responseCode=${error.responseCode || "n/a"} | ` +
        `message=${error.message}`
    );
    throw error;
  }
};

/* ─────────────────────────────────────────────────────────────
   EMAIL TEMPLATES
───────────────────────────────────────────────────────────── */

const emailTemplates = {
  sellerRegistration: (name, email, password, loginUrl) => `
    <html>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <h2>Welcome to SuitGebeya</h2>
        <p>Dear ${name},</p>
        <p>Your SuitGebeya seller account has been created by our admin team.</p>

        <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p><strong>Email:</strong> ${email}</p>
          <p><strong>Initial Password:</strong> ${password}</p>
        </div>

        <h3>Next Steps:</h3>
        <ol>
          <li><strong>Log in</strong> to your account</li>
          <li><strong>Change your password immediately</strong> (required)</li>
          <li><strong>Complete your shop profile</strong> (logo, banner, description, location)</li>
          <li><strong>Wait for admin verification</strong> before uploading products</li>
        </ol>

        <p>
          <a href="${loginUrl}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Log in to Hachaaluu Protocols
          </a>
        </p>

        <p style="font-size: 13px; color: #555; word-break: break-all;">
          Or open this link in your browser:<br />
          <a href="${loginUrl}">${loginUrl}</a>
        </p>

        <p style="color: #666; font-size: 12px; margin-top: 30px;">
          If you did not request this account, please contact us immediately at support@suitgebeya.com
        </p>

        <p style="color: #666; font-size: 12px;">
          Best regards,<br>
          SuitGebeya Team
        </p>
      </body>
    </html>
  `,

  shopVerified: (shopName, dashboardUrl) => `
    <html>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <h2>Congratulations! Your Shop is Verified</h2>
        <p>Dear Seller,</p>
        <p>Your shop <strong>"${shopName}"</strong> has been verified and approved by our admin team.</p>

        <h3>You can now:</h3>
        <ul>
          <li>Upload products to your catalog</li>
          <li>Receive orders from customers</li>
          <li>Manage your storefront</li>
          <li>View orders and earnings</li>
        </ul>

        <p>
          <a href="${dashboardUrl}" style="background-color: #28a745; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Go to Dashboard
          </a>
        </p>

        <p style="color: #666; font-size: 12px; margin-top: 30px;">
          Best regards,<br>
          SuitGebeya Team
        </p>
      </body>
    </html>
  `,

  deliveryAwaitingConfirmation: (buyerName, agentName, orderId, viewOrderUrl) => `
    <html>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <h2>Your order has been delivered — please confirm receipt</h2>
        <p>Dear ${buyerName || "Buyer"},</p>
        <p>Your delivery agent <strong>${agentName || "the assigned agent"}</strong> has marked your order as delivered.</p>
        <p>To release the escrowed funds to the seller and the delivery agent, please open your order details and sign the receipt confirmation. Until you do, your money stays safely in escrow.</p>
        <p>
          <a href="${viewOrderUrl}" style="background-color: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Review &amp; confirm order
          </a>
        </p>
        <p style="font-size: 13px; color: #555;">Order reference: ${orderId}</p>
        <p style="color: #666; font-size: 12px; margin-top: 30px;">
          If anything is wrong, do NOT confirm — contact support and we will open a formal dispute on your behalf.
        </p>
      </body>
    </html>
  `,

  escrowReleasedSeller: (sellerName, orderId, amount, currency = "USD") => `
    <html>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <h2>Funds released for order ${orderId}</h2>
        <p>Dear ${sellerName || "Seller"},</p>
        <p>The buyer has confirmed receipt. <strong>${currency} ${amount}</strong> has been released from escrow and is scheduled for payout.</p>
        <p style="color: #666; font-size: 12px; margin-top: 30px;">Thank you for selling on the platform.</p>
      </body>
    </html>
  `,

  escrowReleasedAgent: (agentName, orderId, earnings, currency = "USD") => `
    <html>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <h2>Delivery confirmed — payout released</h2>
        <p>Dear ${agentName || "Agent"},</p>
        <p>The buyer has confirmed receipt of order <strong>${orderId}</strong>. Your net earnings of <strong>${currency} ${earnings}</strong> have been credited to your delivery wallet, and this job has been recorded as a successful confirmed delivery for your trust score.</p>
        <p style="color: #666; font-size: 12px; margin-top: 30px;">Keep it up.</p>
      </body>
    </html>
  `,

  refundIssued: (buyerName, orderId, reason) => `
    <html>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <h2>Refund issued for order ${orderId}</h2>
        <p>Dear ${buyerName || "Buyer"},</p>
        <p>Our admin team has reviewed your order and issued a refund. The escrowed funds will be returned to your original payment method.</p>
        <div style="background-color: #fff3cd; padding: 15px; border-left: 4px solid #ffc107; margin: 20px 0; border-radius: 5px;">
          <p><strong>Reason on file:</strong></p>
          <p>${reason || "—"}</p>
        </div>
        <p style="color: #666; font-size: 12px; margin-top: 30px;">If you have follow-up questions, reply to this email.</p>
      </body>
    </html>
  `,

  shopRejected: (shopName, rejectionReason, editProfileUrl) => `
    <html>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <h2>Shop Verification - Action Required</h2>
        <p>Dear Seller,</p>
        <p>Your shop profile submission for <strong>"${shopName}"</strong> was not approved at this time.</p>

        <div style="background-color: #fff3cd; padding: 15px; border-left: 4px solid #ffc107; margin: 20px 0; border-radius: 5px;">
          <p><strong>Rejection Reason:</strong></p>
          <p>${rejectionReason}</p>
        </div>

        <h3>What to do next:</h3>
        <ol>
          <li>Review the rejection reason above</li>
          <li>Update your shop profile with the necessary changes</li>
          <li>Resubmit for verification</li>
        </ol>

        <p>
          <a href="${editProfileUrl}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
            Edit Profile
          </a>
        </p>

        <p style="color: #666; font-size: 12px; margin-top: 30px;">
          If you have questions, contact us at support@suitgebeya.com<br>
          Best regards,<br>
          SuitGebeya Team
        </p>
      </body>
    </html>
  `,
};

const buildSellerRegistrationText = (name, email, password, loginUrl) =>
  `Dear ${name},

Your Hachaaluu Protocols seller account has been created by our admin team.

Email: ${email}
Initial Password: ${password}

Log in here (local / dev):
${loginUrl}

Steps:
1. Change your password immediately (required)
2. Complete your shop profile
3. Wait for admin verification before uploading products

Best regards,
Hachaaluu Protocols Team`;

const buildDeliveryConfirmationText = (buyerName, agentName, orderId, viewOrderUrl) =>
  `Dear ${buyerName || "Buyer"},

Your delivery agent ${agentName || "the assigned agent"} has marked order ${orderId} as delivered.

To release the escrowed funds, open your order details and sign the receipt confirmation:
${viewOrderUrl}

Until you confirm, your money stays safely in escrow. If anything is wrong, do NOT confirm — contact support and we will open a formal dispute on your behalf.`;

const buildEscrowReleasedText = (recipientName, orderId, amount, currency = "USD") =>
  `Dear ${recipientName || "—"},

Escrow has been released for order ${orderId}. Amount credited: ${currency} ${amount}.

Thank you.`;

const buildRefundText = (buyerName, orderId, reason) =>
  `Dear ${buyerName || "Buyer"},

A refund has been issued for order ${orderId}. The escrowed funds will return to your original payment method.

Reason on file: ${reason || "—"}`;

module.exports = {
  sendEmail,
  emailTemplates,
  appUrls,
  buildSellerRegistrationText,
  buildDeliveryConfirmationText,
  buildEscrowReleasedText,
  buildRefundText,
};
