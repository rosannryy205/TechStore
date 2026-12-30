import { API_BASE_URL } from "@/constants/api";

export const STAFF_ACCESS_CHANGED_EVENT = "auth:staff-access-changed";
export const AUTH_UNAUTHORIZED_EVENT = "auth:unauthorized";

export class InvalidApiResponseError extends Error {
  constructor() {
    super("Phản hồi API không hợp lệ.");
    this.name = "InvalidApiResponseError";
  }
}

/**
 * Wrapper HTTP gọn gàng, tự động thêm credentials và parse json
 */
export async function httpRequest(endpoint, { notifySessionRejection = true, ...options } = {}) {
  const url = endpoint.startsWith("http") ? endpoint : `${API_BASE_URL}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;

  const headers = new Headers(options.headers);
  if (typeof options.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  options.signal?.throwIfAborted();
  const response = await fetch(url, {
    credentials: "include",
    ...options,
    headers,
  });

  const noContent = response.status === 204 || response.status === 205;
  const payload = noContent ? {} : await response.json().catch(() => undefined);
  options.signal?.throwIfAborted();

  if (!response.ok) {
    // 403 do thiếu quyền vẫn giữ phiên. Chỉ báo mất phiên với 401 hoặc tài khoản bị khóa, trừ yêu cầu đã hủy hoặc đã tắt thông báo.
    const isSessionRejected = response.status === 401
      || (response.status === 403 && payload?.code === "ACCOUNT_LOCKED");
    if (notifySessionRejection && isSessionRejected && typeof window !== "undefined") {
      window.dispatchEvent(new window.CustomEvent(AUTH_UNAUTHORIZED_EVENT, { detail: payload }));
    }

    if (response.status === 403 && payload?.code === "STAFF_TASK_FORBIDDEN" && typeof window !== "undefined") {
      window.dispatchEvent(new window.CustomEvent(STAFF_ACCESS_CHANGED_EVENT));
    }

    const errorMsg = payload?.message || payload?.errors?.[0]?.msg || `Lỗi HTTP: ${response.status}`;
    const error = new Error(errorMsg);
    error.status = response.status;
    error.payload = payload ?? {};
    throw error;
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    // Một thao tác có thể đã ghi dữ liệu dù phản hồi không đọc được.
    throw new InvalidApiResponseError();
  }
  return payload;
}
