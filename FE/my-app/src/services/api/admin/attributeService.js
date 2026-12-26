import { httpRequest } from "@/services/api/httpClient";

export const attributeService = {
  async getAttributes() {
    const res = await httpRequest("/api/admin/variant-attributes");
    return res?.data ?? [];
  },

  createAttribute(attributeData) {
    return httpRequest("/api/admin/variant-attributes", {
      method: "POST",
      body: JSON.stringify(attributeData),
    });
  },
};
