import { httpRequest } from "../httpClient";

export const loginWithGoogle = (credential, signal) => httpRequest("/api/auth/google", {
  method: "POST",
  body: JSON.stringify({ credential }),
  notifySessionRejection: false,
  signal,
});
