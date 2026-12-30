import { useEffect, useRef, useState } from "react";
import { adminAuthService } from "@/services/api/admin/authService";

export function useInternalRegistration() {
  const [pendingAction, setPendingAction] = useState(null);
  const [sentEmail, setSentEmail] = useState(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const activeRequest = useRef(null);

  useEffect(() => () => activeRequest.current?.abort(), []);

  async function runRequest(action, request, onSuccess) {
    if (activeRequest.current) return false;
    const controller = new AbortController();
    activeRequest.current = controller;
    setPendingAction(action);
    setFeedback(null);

    try {
      await request(controller.signal);
      if (controller.signal.aborted) return false;
      onSuccess();
      return true;
    } catch (error) {
      if (controller.signal.aborted) return false;
      let message = error.message || "Vui lòng thử lại.";
      if (error.status === 409) message = "Tài khoản đã được sử dụng.";
      if (error.payload?.code === "OTP_ATTEMPTS_EXCEEDED") {
        setSentEmail(null);
        message = error.payload.message || "Mã xác thực đã hết lượt thử. Vui lòng yêu cầu mã mới.";
      } else if (error.payload?.code === "INVALID_VERIFICATION_CODE") {
        message = "Mã xác thực không hợp lệ hoặc đã hết hạn.";
      } else if (error.status === 429) {
        message = error.payload?.message || "Bạn đã gửi quá nhiều yêu cầu. Vui lòng chờ rồi thử lại.";
      }
      setFeedback({ type: "error", message });
      return false;
    } finally {
      activeRequest.current = null;
      if (!controller.signal.aborted) setPendingAction(null);
    }
  }

  function sendCode(email) {
    const normalizedEmail = email.trim().toLowerCase();
    return runRequest("send", (signal) => adminAuthService.sendRegistrationCode(normalizedEmail, signal), () => {
      setSentEmail(normalizedEmail);
      setFeedback({ type: "success", message: `Mã xác thực đã được gửi đến ${normalizedEmail}.` });
    });
  }

  function register(form) {
    if (activeRequest.current) return;
    const email = form.get("email").trim().toLowerCase();
    if (email !== sentEmail) {
      setFeedback({ type: "error", message: "Hãy gửi mã xác thực đến địa chỉ email đang dùng để đăng ký." });
      return;
    }

    const profile = {
      name: form.get("name").trim(),
      phone: form.get("phone").trim(),
      address: form.get("address").trim(),
      email,
      password: form.get("password"),
      code: form.get("code"),
    };
    return runRequest("register", (signal) => adminAuthService.register(profile, signal), () => setIsRegistered(true));
  }

  return { pendingAction, isRegistered, feedback, sendCode, register };
}
