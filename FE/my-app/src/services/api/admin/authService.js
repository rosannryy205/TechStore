import { httpRequest } from "../httpClient";

export const adminAuthService = {
  login(credentials) {
    return httpRequest("/api/admin/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
      notifySessionRejection: false,
    });
  },
};
