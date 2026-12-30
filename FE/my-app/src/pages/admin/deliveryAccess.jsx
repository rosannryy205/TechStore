import { useEffect, useRef } from "react";
import { MagnifyingGlassIcon, UserCircleIcon } from "@heroicons/react/24/outline";
import InlineAlert from "@/components/InlineAlert";
import StaffTaskRoleForm from "@/components/admin/access/staffTaskRoleForm";
import PendingInternalAccounts from "@/components/admin/access/pendingInternalAccounts";
import { useAdminDeliveryAccess } from "@/hooks/admin/useAdminDeliveryAccess";

const ROLE_LABELS = {
  admin: "Quản trị viên",
  staff: "Nhân viên",
  customer: "Khách hàng",
  shipper: "Shipper",
  pending_internal: "Chưa cấp vai trò",
};
const ACCOUNT_STATUS_LABELS = { 0: "Đã khóa", 1: "Đang hoạt động", 2: "Chờ phê duyệt" };

const DESIGN_TOKENS = {
  "--access-primary": "#0066cc",
  "--access-focus": "#0071e3",
  "--access-ink": "#1d1d1f",
  "--access-muted": "#333333",
  "--access-canvas": "#ffffff",
  "--access-parchment": "#f5f5f7",
  "--access-hairline": "#e0e0e0",
  "--access-display": "SF Pro Display, system-ui, -apple-system, sans-serif",
  fontFamily: "SF Pro Text, system-ui, -apple-system, sans-serif",
};

const CARD = "min-w-0 rounded-[18px] border border-(--access-hairline) bg-(--access-canvas) p-[17px] min-[420px]:p-6";
const CAPTION = "text-sm leading-[1.43] tracking-[-0.224px] text-(--access-muted)";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--access-focus)";
const BUTTON = `min-h-11 rounded-full px-[22px] py-[11px] motion-safe:active:scale-95 disabled:opacity-60 aria-disabled:opacity-60 ${FOCUS}`;
const PRIMARY_BUTTON = `${BUTTON} bg-(--access-primary) text-white`;
const SECONDARY_BUTTON = `${BUTTON} border border-(--access-primary) bg-(--access-canvas) text-(--access-primary)`;

export default function DeliveryAccess() {
  const {
    account,
    feedback,
    isBusy,
    isSearching,
    isSaving,
    isConfirmingShipper,
    canGrantShipper,
    canRevokeShipper,
    pendingRefresh,
    findAccount,
    saveStaffRoles,
    grantShipper,
    revokeShipper,
    openShipperConfirmation,
    closeShipperConfirmation,
  } = useAdminDeliveryAccess();
  const emailInput = useRef(null);
  const resultHeading = useRef(null);
  const cancelConfirmation = useRef(null);
  const shipperTrigger = useRef(null);
  const shouldRestoreTrigger = useRef(false);

  useEffect(() => {
    if (!account) return;
    if (isConfirmingShipper) {
      cancelConfirmation.current?.focus();
    } else if (shouldRestoreTrigger.current) {
      shouldRestoreTrigger.current = false;
      shipperTrigger.current?.focus();
    } else {
      resultHeading.current?.focus();
    }
  }, [account, isConfirmingShipper]);

  useEffect(() => {
    if (feedback?.type === "not-found" || feedback?.type === "search-error") {
      emailInput.current?.focus();
    }
  }, [feedback]);

  const hasSaved = feedback?.type === "success";
  const isNotFound = feedback?.type === "not-found";
  const searchError = feedback?.type === "search-error" ? feedback.message : null;

  function handleFind(event) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get("email").trim();
    return findAccount(email);
  }

  function handleCancelConfirmation() {
    shouldRestoreTrigger.current = true;
    closeShipperConfirmation();
  }

  function handleRevoke(event) {
    event.preventDefault();
    return revokeShipper(new FormData(event.currentTarget).get("reason"));
  }

  return (
    <section
      aria-labelledby="delivery-access-heading"
      className="@container flex-1 bg-(--access-parchment) text-[17px] leading-[1.47] tracking-[-0.374px] text-(--access-ink)"
      style={DESIGN_TOKENS}
    >
      <div className="mx-auto max-w-[980px] px-[17px] py-8 min-[641px]:px-6 min-[641px]:py-12">
        <header className="mb-6 min-[641px]:mb-8">
          <h1
            id="delivery-access-heading"
            className="text-balance text-[28px] leading-[1.14] font-semibold [font-family:var(--access-display)] min-[420px]:text-[34px] min-[1069px]:text-[40px]"
          >
            Phân quyền
          </h1>
          <p className="mt-2 text-(--access-muted)">Phê duyệt hồ sơ nội bộ và quản lý vai trò tác vụ, giao hàng.</p>
        </header>

        <PendingInternalAccounts refreshCount={pendingRefresh} className={`${CARD} mb-6`} />

        <div className="grid items-start gap-6 @min-[834px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <section aria-labelledby="access-search-heading" className={CARD}>
            <h2 id="access-search-heading" className="text-[21px] leading-[1.19] font-semibold">Tra cứu tài khoản</h2>
            <form onSubmit={handleFind} className="mt-6 space-y-3">
              <label htmlFor="access-email" className={`${CAPTION} block font-semibold`}>Email tài khoản</label>
              <div className="relative">
                <MagnifyingGlassIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-5 size-3.5 -translate-y-1/2 text-(--access-muted)" />
                <input
                  id="access-email"
                  ref={emailInput}
                  type="email"
                  name="email"
                  autoComplete="off"
                  spellCheck={false}
                  required
                  readOnly={isBusy}
                  placeholder="ten@example.com"
                  className={`h-11 w-full rounded-full border border-(--access-hairline) bg-(--access-canvas) pr-5 pl-12 placeholder:text-(--access-muted) ${FOCUS}`}
                />
              </div>
              <button type="submit" className={`${PRIMARY_BUTTON} w-full`} disabled={isBusy}>
                {isSearching ? "Đang tìm…" : "Tìm tài khoản"}
              </button>
            </form>
            {searchError && <InlineAlert variant="error" title="Không thể tra cứu" message={searchError} className="mt-3" />}
          </section>

          <section aria-labelledby="access-result-heading" className={CARD}>
            <h2
              id="access-result-heading"
              ref={resultHeading}
              tabIndex={-1}
              className={`w-fit rounded-[5px] text-[21px] leading-[1.19] font-semibold ${FOCUS}`}
            >
              Thông tin tài khoản
            </h2>
            {account && (
              <div className="mt-6">
                <p className="font-semibold wrap-anywhere">{account.name || account.email}</p>
                {account.name && <p className={`${CAPTION} mt-1 wrap-anywhere`}>{account.email}</p>}
                <dl className="mt-[17px] grid grid-cols-2 gap-3 rounded-[11px] bg-(--access-parchment) p-[17px]">
                  <div>
                    <dt className={CAPTION}>Vai trò</dt>
                    <dd className="mt-1 font-semibold">{ROLE_LABELS[account.role] ?? account.role}</dd>
                  </div>
                  <div>
                    <dt className={CAPTION}>Trạng thái tài khoản</dt>
                    <dd className="mt-1 font-semibold">{ACCOUNT_STATUS_LABELS[account.status] ?? "Không xác định"}</dd>
                  </div>
                </dl>

                {account.role === "staff" && account.status === 1 && (
                  <StaffTaskRoleForm
                    key={`${account.id}:${account.staff_access_mode}`}
                    account={account}
                    isBusy={isBusy}
                    onSave={saveStaffRoles}
                    primaryClass={PRIMARY_BUTTON}
                    secondaryClass={SECONDARY_BUTTON}
                  />
                )}

                {canGrantShipper && (
                  <div className="mt-6 border-t border-(--access-hairline) pt-[17px]">
                    {isConfirmingShipper ? (
                      <div className="space-y-3 rounded-[11px] bg-(--access-parchment) p-[17px]">
                        <h3 className="font-semibold">Xác nhận cấp vai trò Shipper</h3>
                        <p className={`${CAPTION} wrap-anywhere`}>
                          Tài khoản <strong className="font-semibold">{account.email}</strong> sẽ chuyển từ Khách hàng sang Shipper để thực hiện công việc giao hàng.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <button type="button" ref={cancelConfirmation} className={SECONDARY_BUTTON} disabled={isBusy} onClick={handleCancelConfirmation}>
                            Quay lại
                          </button>
                          <button type="button" className={PRIMARY_BUTTON} aria-disabled={isBusy} onClick={grantShipper}>
                            Xác nhận cấp Shipper
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button type="button" ref={shipperTrigger} className={PRIMARY_BUTTON} disabled={isBusy} onClick={openShipperConfirmation}>
                        Cấp vai trò Shipper
                      </button>
                    )}
                  </div>
                )}

                {account.role === "shipper" && (
                  <div className="mt-6 border-t border-(--access-hairline) pt-[17px]">
                    {!canRevokeShipper ? (
                      <p className={CAPTION}>
                        {account.status === 1
                          ? "Không thể thu hồi vì chưa xác định được nguồn cấp quyền Shipper."
                          : "Chỉ có thể thu hồi quyền của Shipper đang hoạt động."}
                      </p>
                    ) : isConfirmingShipper ? (
                      <form onSubmit={handleRevoke} aria-labelledby="revoke-shipper-heading" className="space-y-3 rounded-[11px] bg-(--access-parchment) p-[17px]">
                        <h3 id="revoke-shipper-heading" className="font-semibold">Xác nhận thu hồi quyền Shipper</h3>
                        <p className={`${CAPTION} wrap-anywhere`}>
                          Tài khoản <strong>{account.email}</strong> sẽ chuyển về{" "}
                          {account.shipper_revoke_target === "pending_internal" ? "Chờ phê duyệt nội bộ" : "Khách hàng đang hoạt động"}.
                          Phiên đăng nhập hiện tại sẽ hết hiệu lực.
                        </p>
                        <label htmlFor="shipper-revoke-reason" className={`${CAPTION} block font-semibold`}>Lý do thu hồi (tối đa 500 ký tự)</label>
                        <textarea id="shipper-revoke-reason" name="reason" required maxLength={500} rows={3} readOnly={isBusy}
                          className={`block min-h-11 w-full rounded-[11px] border border-(--access-hairline) bg-(--access-canvas) p-3 ${FOCUS}`} />
                        <div className="flex flex-wrap gap-2">
                          <button type="button" ref={cancelConfirmation} className={SECONDARY_BUTTON} disabled={isBusy} onClick={handleCancelConfirmation}>
                            Quay lại
                          </button>
                          <button type="submit" className={PRIMARY_BUTTON} aria-disabled={isBusy}>Xác nhận thu hồi</button>
                        </div>
                      </form>
                    ) : (
                      <button type="button" ref={shipperTrigger} className={SECONDARY_BUTTON} disabled={isBusy} onClick={openShipperConfirmation}>
                        Thu hồi quyền Shipper
                      </button>
                    )}
                  </div>
                )}

                {feedback?.type === "update-error" && <InlineAlert variant="error" title="Không thể lưu thay đổi" message={feedback.message} className="mt-3" />}
              </div>
            )}

            <div role="status">
              {!account && (
                <div className="mt-6 flex min-h-40 flex-col items-center justify-center gap-2 rounded-[11px] bg-(--access-parchment) p-[17px] text-center">
                  <UserCircleIcon aria-hidden="true" className="mb-1 size-8 text-(--access-muted)" />
                  <p className="font-semibold">
                    {isSearching ? "Đang tìm tài khoản…" : isNotFound ? "Không tìm thấy tài khoản" : "Chưa có kết quả"}
                  </p>
                  {!isSearching && (
                    <p className={CAPTION}>
                      {isNotFound ? "Kiểm tra email rồi tìm lại." : "Kết quả tra cứu sẽ hiển thị tại đây."}
                    </p>
                  )}
                </div>
              )}
              {isSaving && <p className={`${CAPTION} mt-3`}>Đang lưu thay đổi…</p>}
              {hasSaved && <p className={`${CAPTION} mt-3 rounded-[11px] bg-(--access-parchment) p-3 font-semibold`}>{feedback.message}</p>}
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
