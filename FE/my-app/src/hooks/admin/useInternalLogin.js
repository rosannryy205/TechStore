import { useState } from "react";
import { useAuth } from "@/contexts/authContext";
import { adminAuthService } from "@/services/api/admin/authService";
import { InvalidApiResponseError } from "@/services/api/httpClient";

export function useInternalLogin() {
  const { loading, refreshMe, user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function login(credentials) {
    if (isSubmitting || loading) return;

    setError("");
    setIsSubmitting(true);
    try {
      await adminAuthService.login(credentials);
      if (!(await refreshMe())) throw new Error("Không thể xác nhận phiên đăng nhập. Vui lòng thử lại.");
    } catch (failure) {
      if (failure instanceof InvalidApiResponseError) await refreshMe();
      setError(failure?.status === 401
        ? "Email hoặc mật khẩu không đúng."
        : failure?.message || "Đăng nhập thất bại. Vui lòng thử lại.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return { error, isLoadingSession: loading, isSubmitting, login, role: user?.role };
}
