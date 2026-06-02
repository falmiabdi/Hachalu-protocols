/**
 * Frontend URLs for emails and redirects.
 * Set FRONTEND_URL in server/.env (e.g. http://localhost:5173 for local dev).
 */
const getFrontendUrl = () =>
  (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");

const appUrls = {
  login: () => `${getFrontendUrl()}/auth/login`,
  sellerDashboard: () => `${getFrontendUrl()}/seller/dashboard`,
  sellerShop: () => `${getFrontendUrl()}/seller/shop`,
  sellerChangePassword: () => `${getFrontendUrl()}/seller/change-password`,
};

module.exports = { getFrontendUrl, appUrls };
