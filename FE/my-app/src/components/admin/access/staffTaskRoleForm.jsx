import { useState } from "react";
import StaffTaskChoices from "./staffTaskChoices";

export default function StaffTaskRoleForm({ account, isBusy, onSave, primaryClass, secondaryClass }) {
  const isTransition = account.staff_access_mode !== "task_roles";
  const [roles, setRoles] = useState(() => Array.isArray(account.staff_task_roles) ? account.staff_task_roles : []);
  const [isConfirming, setIsConfirming] = useState(false);

  function handleSubmit(event) {
    event.preventDefault();
    if (isBusy) return;
    if (isTransition && !isConfirming) {
      setIsConfirming(true);
      return;
    }
    void onSave(roles);
  }

  return (
    <form onSubmit={handleSubmit} aria-busy={isBusy} className="mt-6 space-y-3 border-t border-(--access-hairline) pt-[17px]">
      {account.staff_access_mode === "m2" && (
        <p className="text-sm">
          {account.can_approve_orders ? "Hiện được duyệt đơn, chưa được hủy đơn. " : "Hiện chưa được duyệt đơn. "}
          Vai trò Quản lý đơn hàng cấp cả quyền hủy đơn.
        </p>
      )}
      <StaffTaskChoices selected={roles} onToggle={setRoles} disabled={isBusy || isConfirming} />
      {!roles.length && <p className="text-sm">Nhân viên sẽ chưa được mở tác vụ nào.</p>}
      {isConfirming && (
        <p role="status" className="rounded-[11px] bg-(--access-parchment) p-3 text-sm">
          Xác nhận chuyển tài khoản sang cơ chế vai trò tác vụ. Sau khi lưu, nhân viên chỉ truy cập được các tác vụ đã chọn.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {isConfirming && (
          <button type="button" className={secondaryClass} disabled={isBusy} onClick={() => setIsConfirming(false)}>
            Quay lại
          </button>
        )}
        <button type="submit" className={primaryClass} disabled={isBusy}>
          {isConfirming ? "Xác nhận chuyển và lưu" : "Lưu vai trò tác vụ"}
        </button>
      </div>
    </form>
  );
}
