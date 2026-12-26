import { API_BASE_URL } from "@/constants/api";

export const STAFF_ACCESS_CHANGED_EVENT = "auth:staff-access-changed";
export const AUTH_UNAUTHORIZED_EVENT = "auth:unauthorized";

/**
 * Wrapper HTTP gọn gàng, tự động thêm credentials và parse json
 */
export async function httpRequest(endpoint, { notifySessionRejection = true, ...options } = {}) {
  const url = endpoint.startsWith("http") ? endpoint : `${API_BASE_URL}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;
  
  const headers = { ...options.headers };
  // Only set application/json if body is not FormData
  if (options.body && !(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(url, {
    credentials: "include",
    ...options,
    headers,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    // 403 do thiếu quyền vẫn giữ phiên. Chỉ báo mất phiên với 401 hoặc tài khoản bị khóa, trừ yêu cầu đã hủy hoặc đã tắt thông báo.
    const isSessionRejected = response.status === 401
      || (response.status === 403 && payload?.code === "ACCOUNT_LOCKED");
    if (notifySessionRejection && isSessionRejected && !options.signal?.aborted && typeof window !== "undefined") {
      window.dispatchEvent(new window.CustomEvent(AUTH_UNAUTHORIZED_EVENT, { detail: payload }));
    }

    if (response.status === 403 && payload?.code === "STAFF_TASK_FORBIDDEN" &&
      !options.signal?.aborted && typeof window !== "undefined") {
      window.dispatchEvent(new window.CustomEvent(STAFF_ACCESS_CHANGED_EVENT));
    }

    const errorMsg = payload?.message || `Lỗi HTTP: ${response.status}`;
    const error = new Error(errorMsg);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
}
