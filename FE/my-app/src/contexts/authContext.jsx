/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import { AUTH_UNAUTHORIZED_EVENT, STAFF_ACCESS_CHANGED_EVENT, httpRequest } from "@/services/api/httpClient";

/**
 * AuthContext
 * - isAuthenticated: true/false
 * - user: object from GET /api/auth/me
 * - refreshMe(): gọi /api/auth/me để cập nhật session
 * - logout(): gọi /api/auth/logout để xoá cookie
 */
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const pendingRefresh = useRef(null);

  const clearSession = useCallback(() => {
    pendingRefresh.current?.controller.abort();
    pendingRefresh.current = null;
    setUser(null);
    setLoading(false);
  }, []);

  /**
   * refreshMe
   * - gọi /api/auth/me với credentials:'include'
   * - nếu 401 => user = null
   */
  const refreshMe = useCallback(async ({ background = false, replaceBackground = false } = {}) => {
    const pending = pendingRefresh.current;
    if (background && pending && !(replaceBackground && pending.background)) return;
    // Hủy lượt đọc phiên trước và kiểm tra cả trong finally để phản hồi cũ không khôi phục người đã đăng xuất hay tắt loading của lượt mới.
    pending?.controller.abort();
    const controller = new AbortController();
    pendingRefresh.current = { controller, background };
    if (!background) setLoading(true);

    try {
      const payload = await httpRequest("/api/auth/me", { signal: controller.signal });
      if (!controller.signal.aborted) {
        const sessionUser = payload?.data?.user;
        if (!sessionUser?.id) throw new Error("Phản hồi phiên không hợp lệ.");
        setUser(sessionUser);
        return sessionUser;
      }
    } catch (error) {
      if (!controller.signal.aborted && (!background || error.status === 401)) setUser(null);
    } finally {
      if (!controller.signal.aborted) {
        pendingRefresh.current = null;
        setLoading(false);
      }
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await httpRequest("/api/auth/logout", {
        method: "POST",
      });
    } finally {
      clearSession();
    }
  }, [clearSession]);

  // Lần mount đầu: tự gọi me để khôi phục session
  useEffect(() => {
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, clearSession);

    const initializeAuth = async () => {
      await refreshMe();
    };

    initializeAuth();
    return () => {
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, clearSession);
      pendingRefresh.current?.controller.abort();
    };
  }, [clearSession, refreshMe]);

  const isStaff = user?.role === "staff";
  useEffect(() => {
    if (!isStaff) return;
    const syncStaffAccess = () => void refreshMe({ background: true });
    const syncDeniedStaffAccess = () => void refreshMe({ background: true, replaceBackground: true });
    const syncVisibleStaffAccess = () => {
      if (document.visibilityState !== "hidden") syncStaffAccess();
    };

    window.addEventListener("focus", syncStaffAccess);
    window.addEventListener(STAFF_ACCESS_CHANGED_EVENT, syncDeniedStaffAccess);
    document.addEventListener("visibilitychange", syncVisibleStaffAccess);
    return () => {
      window.removeEventListener("focus", syncStaffAccess);
      window.removeEventListener(STAFF_ACCESS_CHANGED_EVENT, syncDeniedStaffAccess);
      document.removeEventListener("visibilitychange", syncVisibleStaffAccess);
    };
  }, [isStaff, refreshMe]);

  const value = useMemo(() => {
    return {
      user,
      isAuthenticated: !!user,
      loading,
      refreshMe,
      logout,
    };
  }, [user, loading, refreshMe, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}

export function useCustomerAuth() {
  const auth = useAuth();
  const user = auth.user?.role === "customer" ? auth.user : null;
  return { ...auth, user, isAuthenticated: Boolean(user) };
}
