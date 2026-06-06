import axios from "axios";
import { API_BASE_URL } from "@/lib/api";

/**
 * Upload an image or PDF and get back a hosted URL.
 *
 * Sends the file as multipart/form-data to /api/auth/upload (Cloudinary),
 * so the page stores a short URL instead of a multi-MB base64 string — this
 * is what prevents "413 Payload Too Large" on profile/document saves.
 *
 * @param {File} file
 * @returns {Promise<string>} the uploaded file URL
 */
export async function uploadFile(file) {
  const form = new FormData();
  form.append("file", file);
  const res = await axios.post(`${API_BASE_URL}/api/auth/upload`, form, {
    withCredentials: true,
    headers: { "Content-Type": "multipart/form-data" },
  });
  if (!res.data?.url) throw new Error(res.data?.message || "Upload failed");
  return res.data.url;
}
