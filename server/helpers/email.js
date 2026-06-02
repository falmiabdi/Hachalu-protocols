const nodemailer = require("nodemailer");
const { appUrls } = require("../config/app-urls");

/* ─────────────────────────────────────────────────────────────
   EMAIL SERVICE SETUP
   Supports both Gmail (for dev) and custom SMTP (for production).
───────────────────────────────────────────────────────────── */

// Create transporter based on environment
const createTransporter = () => {
  if (process.env.EMAIL_SERVICE === "gmail") {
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
  return nodemailer.createTransport({
    host: "localhost",
    port: 1025,
    secure: false,
  });
};

const transporter = createTransporter();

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
  try {
    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.GMAIL_USER || "noreply@stargebeya.com",
      to,
      subject,
      html: htmlBody,
      ...(textBody ? { text: textBody } : {}),
    };

    const result = await transporter.sendMail(mailOptions);
    console.log(`[Email] Sent to ${to}: ${subject}`);
    return result;
  } catch (error) {
    console.error(`[Email] Failed to send to ${to}:`, error.message);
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
            Log in to StarGebeya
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

Your StarGebeya seller account has been created by our admin team.

Email: ${email}
Initial Password: ${password}

Log in here (local / dev):
${loginUrl}

Steps:
1. Change your password immediately (required)
2. Complete your shop profile
3. Wait for admin verification before uploading products

Best regards,
StarGebeya Team`;

module.exports = {
  sendEmail,
  emailTemplates,
  appUrls,
  buildSellerRegistrationText,
};
