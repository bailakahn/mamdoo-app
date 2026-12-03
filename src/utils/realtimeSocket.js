import socketIOClient from "socket.io-client";
import { AppState, Platform } from "react-native";
import * as Application from "expo-application";

// The one way the app opens its live connection, for all four surfaces (rider,
// ride driver, carpool rider, carpool driver). It connects to the backend itself
// (the separate proxy is gone) and signs in with the same token as the API: the
// server decides whose events this phone receives, the phone never says.
const REALTIME_URL = process.env.EXPO_PUBLIC_REALTIME_URL || process.env.EXPO_PUBLIC_PROVIDER_URL;

// Refusals that a retry cannot fix. An old version gets the update screen through
// the settings check; a blocked account is signed out by the API.
const FINAL_REFUSALS = ["updateRequired", "incompatibleAppVersion", "userBlocked"];
const RETRY_FIRST_MS = 3000;
const RETRY_MAX_MS = 30000;

// `getToken` is read on every (re)connection, so a refreshed token is picked up.
export function openRealtimeSocket({ app, getToken }) {
  const socket = socketIOClient(REALTIME_URL, {
    auth: (send) => send({ token: getToken(), app, version: Application.nativeApplicationVersion, platform: Platform.OS }),
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 500,
    reconnectionDelayMax: 3000,
    timeout: 10000,
  });

  let closed = false;
  let retryTimer = null;
  let retryMs = RETRY_FIRST_MS;

  const reconnect = () => {
    if (!closed && !socket.connected) socket.connect();
  };

  socket.on("connect", () => {
    retryMs = RETRY_FIRST_MS;
  });

  // socket.io retries lost connections by itself, but not a refusal by the
  // server (for example "unavailable" during a database hiccup), so those are
  // retried here, more and more slowly.
  socket.on("connect_error", (err) => {
    if (closed || socket.active || FINAL_REFUSALS.includes(err?.message)) return;
    clearTimeout(retryTimer);
    retryTimer = setTimeout(reconnect, retryMs);
    retryMs = Math.min(retryMs * 2, RETRY_MAX_MS);
  });

  const subscription = AppState.addEventListener("change", (state) => {
    if (state === "active") reconnect();
  });

  const close = () => {
    closed = true;
    clearTimeout(retryTimer);
    subscription.remove();
    socket.disconnect();
  };

  return { socket, close };
}
