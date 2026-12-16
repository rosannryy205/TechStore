import { Link, Navigate } from "react-router-dom";
import PasswordInput from "@/auth/passwordInput";
import InlineAlert from "@/components/InlineAlert";
import InternalAuthLayout, { ACTION_CLASS, INPUT_CLASS, LABEL_CLASS, LINK_CLASS } from "@/components/admin/auth/internalAuthLayout";
import { useInternalLogin } from "@/hooks/admin/useInternalLogin";

export default function InternalLogin() {
  const { error, isLoadingSession, isSubmitting, login, role } = useInternalLogin();

  if (role === "shipper") return <Navigate to="/shipper" replace />;
  if (role === "admin" || role === "staff") return <Navigate to="/admin/dashboard" replace />;

  function handleSubmit(event) {
    event.preventDefault();
    const credentials = new FormData(event.currentTarget);
    void login({ email: credentials.get("email"), password: credentials.get("password") });
  }

  return (
    <InternalAuthLayout title="Đăng nhập nội bộ">
      <form onSubmit={handleSubmit} aria-busy={isSubmitting} className="space-y-4">
        {error && <InlineAlert variant="error" message={error} />}
        <div className="space-y-1.5">
          <label htmlFor="internal-login-email" className={LABEL_CLASS}>Email</label>
          <input id="internal-login-email" name="email" type="email" autoComplete="username" required className={INPUT_CLASS} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="internal-login-password" className={LABEL_CLASS}>Mật khẩu</label>
          <PasswordInput id="internal-login-password" name="password" autoComplete="current-password" required className={INPUT_CLASS} />
        </div>
        <button type="submit" disabled={isLoadingSession || isSubmitting} className={`${ACTION_CLASS} w-full`}>
          {isSubmitting ? "Đang đăng nhập…" : "Đăng nhập"}
        </button>
      </form>
      {import.meta.env.DEV && <Link to="/admin/register" className={`${LINK_CLASS} mt-3`}>Xem mẫu đăng ký nội bộ</Link>}
    </InternalAuthLayout>
  );
}
