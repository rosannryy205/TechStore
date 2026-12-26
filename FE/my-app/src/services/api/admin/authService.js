import { httpRequest } from "../httpClient";

export const adminAuthService = {
  login(credentials) {
    return httpRequest("/api/admin/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
      notifySessionRejection: false,
    });
  },
  sendRegistrationCode(email, signal) {
    return httpRequest("/api/admin/auth/register/send-code", {
      method: "POST",
      body: JSON.stringify({ email }),
      notifySessionRejection: false,
      signal,
    });
  },
  register(profile, signal) {
    return httpRequest("/api/admin/auth/register", {
      method: "POST",
      body: JSON.stringify(profile),
      notifySessionRejection: false,
      signal,
    });
  },
};
