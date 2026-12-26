import { useEffect, useRef, useState } from "react";
import StaffTaskChoices from "./staffTaskChoices";
import InlineAlert from "@/components/InlineAlert";
import { ACTION_CLASS, LINK_CLASS } from "@/components/admin/auth/internalAuthLayout";
import { usePendingInternalAccounts } from "@/hooks/admin/usePendingInternalAccounts";
import { formatDateVi } from "@/utils/formatDate";

const CAPTION = "text-sm leading-[1.43] text-(--access-muted)";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--access-focus)";

export default function PendingInternalAccounts({ className, refreshCount }) {
  const {
    accounts, listError, selectedAccount, profile, detailError, isSaving, feedback,
    reloadAccounts, openProfile, closeProfile, approveProfile,
  } = usePendingInternalAccounts(refreshCount);
  const [role, setRole] = useState("");
  const [roles, setRoles] = useState([]);
  const heading = useRef(null);
  const profileHeading = useRef(null);
  const profileTrigger = useRef(null);
  const selectedId = selectedAccount?.id;

  useEffect(() => {
    if (selectedId != null) profileHeading.current?.focus();
    else if (profileTrigger.current) {
      (profileTrigger.current.isConnected ? profileTrigger.current : heading.current)?.focus();
      profileTrigger.current = null;
    }
  }, [selectedId]);

  function handleApprove(event) {
    event.preventDefault();
    void approveProfile(role, roles);
  }

  return (
    <section aria-labelledby="pending-heading" className={className}>
      <h2 id="pending-heading" ref={heading} tabIndex={-1} className={`w-fit rounded text-[21px] leading-[1.19] font-semibold ${FOCUS}`}>
        Chờ phê duyệt
      </h2>
      {feedback && !selectedAccount && <InlineAlert variant={feedback.type} message={feedback.message} className="mt-4" />}
      {listError ? (
        <div className="mt-4">
          <InlineAlert variant="error" title="Không thể tải hồ sơ chờ" message={listError} />
          <button type="button" className={`${LINK_CLASS} mt-2`} onClick={reloadAccounts}>Thử lại</button>
        </div>
      ) : !accounts?.length ? (
        <p role="status" className={`${CAPTION} mt-4`}>{accounts ? "Không có hồ sơ chờ phê duyệt." : "Đang tải hồ sơ…"}</p>
      ) : (
        <ul className="mt-4 divide-y divide-(--access-hairline) border-y border-(--access-hairline)">
          {accounts.map((account) => (
            <li key={account.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3">
              <div className="min-w-0 flex-1 basis-40 wrap-anywhere">
                <p className="font-semibold">{account.name}</p>
                <p className={CAPTION}>{account.email}</p>
                <p className={CAPTION}>Nộp {formatDateVi(account.created_at)}</p>
              </div>
              <button
                type="button"
                className={`${LINK_CLASS} px-2 disabled:opacity-60`}
                aria-label={`Xem hồ sơ ${account.email}`}
                aria-expanded={selectedId === account.id}
                disabled={isSaving}
                onClick={(event) => {
                  profileTrigger.current = event.currentTarget;
                  setRole("");
                  setRoles([]);
                  void openProfile(account);
                }}
              >
                Xem hồ sơ
              </button>
            </li>
          ))}
        </ul>
      )}
      {selectedAccount && (
        <div className="mt-4 space-y-3 rounded-[11px] bg-(--access-parchment) p-[17px]">
          <h3 ref={profileHeading} tabIndex={-1} className={`w-fit rounded font-semibold wrap-anywhere ${FOCUS}`}>
            Hồ sơ của {selectedAccount.name}
          </h3>
          {detailError ? (
            <>
              <InlineAlert variant="error" title="Không thể tải chi tiết hồ sơ" message={detailError} />
              <button type="button" className={LINK_CLASS} onClick={() => openProfile(selectedAccount)}>Thử lại</button>
            </>
          ) : !profile ? (
            <p role="status" className={CAPTION}>Đang tải chi tiết hồ sơ…</p>
          ) : (
            <>
              <dl className="space-y-2 wrap-anywhere">
                <div><dt className={CAPTION}>Email</dt><dd>{profile.email}</dd></div>
                <div><dt className={CAPTION}>Số điện thoại</dt><dd>{profile.phone}</dd></div>
                <div><dt className={CAPTION}>Địa chỉ liên hệ</dt><dd>{profile.address}</dd></div>
              </dl>
              <form onSubmit={handleApprove} aria-busy={isSaving} className="space-y-3">
                <fieldset disabled={isSaving}>
                  <legend className="font-semibold">Vai trò và quyền sẽ cấp</legend>
                  <label className="flex min-h-11 items-center gap-2">
                    <input type="radio" name="role" value="staff" checked={role === "staff"} onChange={() => setRole("staff")} required className="accent-[#0066cc]" />
                    Nhân viên
                  </label>
                  <label className="flex min-h-11 items-center gap-2">
                    <input type="radio" name="role" value="shipper" checked={role === "shipper"} onChange={() => setRole("shipper")} className="accent-[#0066cc]" />
                    Shipper
                  </label>
                </fieldset>
                {role === "staff" && (
                  <>
                    <StaffTaskChoices selected={roles} onToggle={setRoles} disabled={isSaving} />
                    {!roles.length && <p className={CAPTION}>Chọn ít nhất một vai trò tác vụ.</p>}
                  </>
                )}
                {feedback && <InlineAlert variant={feedback.type} message={feedback.message} />}
                <button type="submit" className={`${ACTION_CLASS} aria-disabled:opacity-50`} disabled={isSaving || (role === "staff" && !roles.length)}>
                  {isSaving ? "Đang phê duyệt…" : "Xác nhận phê duyệt"}
                </button>
              </form>
            </>
          )}
          <button type="button" className={`${LINK_CLASS} disabled:opacity-60`} disabled={isSaving} onClick={closeProfile}>Đóng hồ sơ</button>
        </div>
      )}
    </section>
  );
}
