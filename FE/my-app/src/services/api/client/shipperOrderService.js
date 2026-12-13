import { httpRequest } from "@/services/api/httpClient";

const ORDERS_URL = "/api/shipper/orders";

export const shipperOrderService = {
  async list(scope, page, signal) {
    const query = new URLSearchParams({ scope, page });
    const { data } = await httpRequest(`${ORDERS_URL}?${query}`, { signal });
    return data;
  },
  async getDestination(id, candidate, signal) {
    const query = candidate ? `?${new URLSearchParams({ candidate })}` : "";
    const { data } = await httpRequest(`${ORDERS_URL}/${id}/destination${query}`, { signal });
    return data;
  },
  async getDirections(id, origin, destination, signal) {
    const { data } = await httpRequest(`${ORDERS_URL}/${id}/directions`, {
      method: "POST",
      body: JSON.stringify({ origin, destination }),
      signal,
    });
    return data;
  },
  claim(id) {
    return httpRequest(`${ORDERS_URL}/${id}/claim`, { method: "PUT" });
  },
  finish(id, result) {
    return httpRequest(`${ORDERS_URL}/${id}/result`, { method: "PATCH", body: JSON.stringify(result) });
  },
};
