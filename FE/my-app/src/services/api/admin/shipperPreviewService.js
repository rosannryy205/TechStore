import { httpRequest } from "@/services/api/httpClient";

export const shipperPreviewService = {
  async getDirections(origin, destination, signal) {
    const result = await httpRequest("/api/admin/shipper-preview/directions", {
      method: "POST",
      body: JSON.stringify({ origin, destination }),
      signal,
    });
    return result.data;
  },
};
