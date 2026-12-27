import { httpRequest, InvalidApiResponseError } from "@/services/api/httpClient";

async function submitAuth(endpoint, body) {
  const payload = await httpRequest(endpoint, {
    method: "POST",
    body: JSON.stringify(body),
    notifySessionRejection: false,
  });
  if (payload.success !== true) throw new InvalidApiResponseError();
  return payload;
}

export const clientAuthService = {
  login(credentials) {
    return submitAuth("/api/auth/login", credentials);
  },
  sendRegistrationCode(email) {
    return submitAuth("/api/register/send-code", { email });
  },
  register(profile) {
    return submitAuth("/api/register", profile);
  },
};
