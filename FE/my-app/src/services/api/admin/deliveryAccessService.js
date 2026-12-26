import { httpRequest } from "@/services/api/httpClient";

const USERS_URL = "/api/admin/users";
const PENDING_USERS_URL = `${USERS_URL}/pending`;

export const deliveryAccessService = {
  async find(email) {
    const query = new URLSearchParams({ email });
    const { data } = await httpRequest(`${USERS_URL}/delivery-access?${query}`);
    return data;
  },
  async setStaffRoles(id, roles) {
    const { data } = await httpRequest(`${USERS_URL}/${id}/staff-roles`, {
      method: "PUT",
      body: JSON.stringify({ staff_task_roles: roles }),
    });
    return data;
  },
  async grantShipper(id) {
    const { data } = await httpRequest(`${USERS_URL}/${id}/shipper`, { method: "PUT" });
    return data;
  },
  async revokeShipper(id, reason) {
    const { data } = await httpRequest(`${USERS_URL}/${id}/shipper/revoke`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
    return data;
  },
  async getPendingAccounts(signal) {
    const { data } = await httpRequest(PENDING_USERS_URL, { signal });
    return data;
  },
  async getPendingAccount(id, signal) {
    const { data } = await httpRequest(`${PENDING_USERS_URL}/${id}`, { signal });
    return data;
  },
  async approvePendingAccount(id, role, roles, signal) {
    const { data } = await httpRequest(`${PENDING_USERS_URL}/${id}/approve`, {
      method: "POST",
      body: JSON.stringify(role === "staff" ? { role, staff_task_roles: roles } : { role, can_approve_orders: false }),
      signal,
    });
    return data;
  },
};
