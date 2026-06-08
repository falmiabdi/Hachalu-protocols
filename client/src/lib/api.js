import axios from "axios";

/** Backend base URL — defaults to local server when .env is missing */
export const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "http://localhost:5000";

export function getApiErrorMessage(error, fallback = "Request failed") {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

/* ─────────────────────────────────────────────────────────────
   Global 401 handler.

   Previously a stale or expired JWT cookie left the frontend in
   a half-authenticated state: Redux still said isAuthenticated=true
   (because an earlier checkAuth had succeeded), but every fresh API
   call returned 401 — which surfaced as silent "no data" screens
   like an empty marketplace or empty messages inbox.

   The interceptor turns any 401 from our own backend into:
     1. A `token` cookie clear (so the next page load won't try the
        same dead token).
     2. A hard reload to /auth/login.
   The user lands on the login page with a clean slate instead of
   wondering why nothing loads.

   We skip the redirect for /api/auth/* endpoints — those endpoints
   are EXPECTED to return 401 during normal sign-in (wrong password,
   first-time check-auth) and shouldn't bounce the page.
───────────────────────────────────────────────────────────── */
let alreadyRedirecting = false;
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || "";
    const isOurBackend = url.startsWith(API_BASE_URL);
    const isAuthEndpoint = url.includes("/api/auth/");
    const isCheckAuth = url.includes("/api/auth/check-auth");

    // check-auth IS our session probe — when IT 401s the auth slice
    // already flips state to logged-out, so let it through normally.
    // Other /api/auth/* endpoints (login, verify-2fa, etc.) need to
    // surface their 401s to the form for "wrong password" UX.
    if (
      status === 401 &&
      isOurBackend &&
      !isAuthEndpoint &&
      !alreadyRedirecting &&
      typeof window !== "undefined"
    ) {
      alreadyRedirecting = true;
      // Leave a breadcrumb: a stale/expired cookie otherwise bounces the
      // user to /auth/login with no visible reason (e.g. the delivery
      // dashboard "won't authenticate"). This says exactly which call died.
      console.warn(
        `[auth] 401 from ${url} — clearing token cookie and redirecting to login. ` +
          `If you were logged in, your session cookie expired or was missing; log in again.`
      );
      // Wipe the dead cookie so the next reload doesn't immediately
      // retry the same token.
      document.cookie = "token=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
      // Hard reload to flush every Redux slice + socket connection.
      // Preserve the page they were on so they can come back after
      // logging in.
      const returnTo = window.location.pathname + window.location.search;
      window.location.href = `/auth/login?returnTo=${encodeURIComponent(returnTo)}`;
    }
    // Suppress the check-auth signal so it doesn't double-trigger
    // when the next request comes in.
    if (status === 401 && isCheckAuth) alreadyRedirecting = false;
    return Promise.reject(error);
  }
);
