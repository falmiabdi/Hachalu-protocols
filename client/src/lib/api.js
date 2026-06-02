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
