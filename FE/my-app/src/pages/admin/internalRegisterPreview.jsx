import { Link } from "react-router-dom";
import PasswordInput from "@/auth/passwordInput";
import InternalAuthLayout, { ACTION_CLASS, INPUT_CLASS, LABEL_CLASS, LINK_CLASS } from "@/components/admin/auth/internalAuthLayout";

const CONTACT_FIELDS = [
  { name: "name", label: "Họ và tên", autoComplete: "name", maxLength: 255 },
  { name: "phone", label: "Số điện thoại", autoComplete: "tel", type: "tel", maxLength: 20 },
  { name: "address", label: "Địa chỉ liên hệ", autoComplete: "street-address" },
  { name: "email", label: "Email", autoComplete: "email", type: "email", maxLength: 255 },
];

export default function InternalRegisterPreview() {
  return (
    <InternalAuthLayout title="Đăng ký tài khoản nội bộ">
      <p className="mb-5 text-sm text-[#333333]">Bản xem trước giao diện. Chức năng gửi mã và tạo tài khoản sẽ mở ở mốc tiếp theo.</p>
      <form onSubmit={(event) => event.preventDefault()} className="space-y-4">
        {CONTACT_FIELDS.map(({ name, label, ...inputProps }) => (
          <div key={name} className="space-y-1.5">
            <label htmlFor={`internal-register-${name}`} className={LABEL_CLASS}>{label}</label>
            <input id={`internal-register-${name}`} name={name} className={INPUT_CLASS} required {...inputProps} />
          </div>
        ))}
        <div className="space-y-1.5">
          <label htmlFor="internal-register-password" className={LABEL_CLASS}>Mật khẩu</label>
          <PasswordInput id="internal-register-password" name="password" autoComplete="new-password" required className={INPUT_CLASS} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="internal-register-code" className={LABEL_CLASS}>Mã xác thực email</label>
          <div className="flex flex-wrap gap-2">
            <input id="internal-register-code" name="code" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required className={`${INPUT_CLASS} min-w-32 flex-1`} />
            <button type="button" disabled className={ACTION_CLASS}>Gửi mã</button>
          </div>
        </div>
        <button type="submit" disabled className={`${ACTION_CLASS} w-full`}>Đăng ký</button>
      </form>
      <Link to="/admin/login" className={`${LINK_CLASS} mt-3`}>Quay lại đăng nhập</Link>
    </InternalAuthLayout>
  );
}
