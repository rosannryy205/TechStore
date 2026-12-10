import { httpRequest } from "@/services/api/httpClient";

const USERS_URL = "/api/admin/users";

export const deliveryAccessService = {
  async find(email) {
    const query = new URLSearchParams({ email });
    const { data } = await httpRequest(`${USERS_URL}/delivery-access?${query}`);
    return data;
  },
  async setApproval(id, canApproveOrders) {
    const { data } = await httpRequest(`${USERS_URL}/${id}/order-approval`, {
      method: "PUT",
      body: JSON.stringify({ can_approve_orders: canApproveOrders }),
    });
    return data;
  },
  async grantShipper(id) {
    const { data } = await httpRequest(`${USERS_URL}/${id}/shipper`, { method: "PUT" });
    return data;
  },
};
