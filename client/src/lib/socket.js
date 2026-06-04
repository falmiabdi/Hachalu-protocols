import { io } from "socket.io-client";
import { API_BASE_URL } from "@/lib/api";

/**
 * Socket.io singleton.
 *
 * One shared connection per browser tab, authenticated via the same
 * httpOnly JWT cookie used by the REST API (withCredentials forwards it).
 * Call getSocket() to lazily connect; disconnectSocket() on logout.
 */
let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(API_BASE_URL, {
      withCredentials: true,
      autoConnect: true,
      transports: ["websocket", "polling"],
    });
  }
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
