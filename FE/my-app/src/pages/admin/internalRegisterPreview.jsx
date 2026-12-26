import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import PasswordInput from "@/auth/passwordInput";
import InlineAlert from "@/components/InlineAlert";
import InternalAuthLayout, { ACTION_CLASS, INPUT_CLASS, LABEL_CLASS, LINK_CLASS } from "@/components/admin/auth/internalAuthLayout";
import { useInternalRegistration } from "@/hooks/admin/useInternalRegistration";

const CONTACT_FIELDS = [
  { name: "name", label: "Họ và tên", autoComplete: "name", maxLength: 255, pattern: ".*\\S.*" },
  { name: "phone", label: "Số điện thoại", autoComplete: "tel", type: "tel", maxLength: 20, pattern: "\\s*\\+?[0-9]{7,15}\\s*", title: "Nhập từ 7 đến 15 chữ số, có thể bắt đầu bằng dấu +" },
  { name: "address", label: "Địa chỉ liên hệ", autoComplete: "street-address", maxLength: 1000, pattern: ".*\\S.*" },
  { name: "email", label: "Email", autoComplete: "email", type: "email", maxLength: 255 },
];

export default function InternalRegister() {
  const { pendingAction, isRegistered, feedback, sendCode, register } = useInternalRegistration();
  const codeInput = useRef(null);
  const successHeading = useRef(null);
  const isBusy = pendingAction !== null;

  useEffect(() => {
    if (isRegistered) successHeading.current?.focus();
  }, [isRegistered]);

  async function handleSendCode(event) {
    const emailInput = event.currentTarget.form.elements.namedItem("email");
    if (!emailInput.reportValidity()) return;
    if (await sendCode(emailInput.value) && codeInput.current) {
      codeInput.current.value = "";
      codeInput.current.focus();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    void register(new FormData(event.currentTarget));
  }

  return (
    <InternalAuthLayout title="Đăng ký tài khoản nội bộ">
      {isRegistered ? (
        <div ref={successHeading} tabIndex={-1} className="rounded-[11px] focus-visible:outline-2 focus-visible:outline-[#0071e3]">
          <InlineAlert variant="success" title="Hồ sơ đang chờ phê duyệt" message="Bạn có thể đăng nhập sau khi quản trị viên duyệt hồ sơ." />
        </div>
      ) : (
        <form onSubmit={handleSubmit} aria-busy={isBusy} className="space-y-4">
          {feedback && <InlineAlert variant={feedback.type} message={feedback.message} />}
          {CONTACT_FIELDS.map(({ name, label, ...inputProps }) => (
            <div key={name} className="space-y-1.5">
              <label htmlFor={`internal-register-${name}`} className={LABEL_CLASS}>{label}</label>
              <input id={`internal-register-${name}`} name={name} className={INPUT_CLASS} required readOnly={isBusy} {...inputProps} />
            </div>
          ))}
          <div className="space-y-1.5">
            <label htmlFor="internal-register-password" className={LABEL_CLASS}>Mật khẩu</label>
            <PasswordInput id="internal-register-password" name="password" autoComplete="new-password" required readOnly={isBusy} className={INPUT_CLASS} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="internal-register-code" className={LABEL_CLASS}>Mã xác thực email</label>
            <div className="flex flex-wrap gap-2">
              <input id="internal-register-code" ref={codeInput} name="code" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required readOnly={isBusy} className={`${INPUT_CLASS} min-w-32 flex-1`} />
              <button type="button" aria-disabled={isBusy} className={`${ACTION_CLASS} aria-disabled:opacity-50`} onClick={handleSendCode}>
                {pendingAction === "send" ? "Đang gửi…" : "Gửi mã"}
              </button>
            </div>
          </div>
          <button type="submit" aria-disabled={isBusy} className={`${ACTION_CLASS} w-full aria-disabled:opacity-50`}>
            {pendingAction === "register" ? "Đang đăng ký…" : "Đăng ký"}
          </button>
        </form>
      )}
      <Link to="/admin/login" className={`${LINK_CLASS} mt-3`}>Quay lại đăng nhập</Link>
    </InternalAuthLayout>
  );
}
