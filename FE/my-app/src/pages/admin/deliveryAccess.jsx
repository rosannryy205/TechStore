import { useState } from "react";
import { deliveryAccessService } from "@/services/api/admin/deliveryAccessService";

const BUTTON = "min-h-11 rounded-full bg-[#0066cc] px-[22px] text-white hover:bg-[#0055a8] disabled:opacity-60";

export default function DeliveryAccess() {
  const [account, setAccount] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isConfirmingShipper, setIsConfirmingShipper] = useState(false);

  async function handleFind(event) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get("email").trim();
    setAccount(null);
    setIsConfirmingShipper(false);
    await handleRequest(() => deliveryAccessService.find(email));
  }

  async function handleRequest(request, successMessage = "") {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const updated = await request();
      setAccount(updated);
      setIsConfirmingShipper(false);
      setMessage(successMessage);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="delivery-access-heading" className="mx-auto w-full max-w-3xl px-[17px] py-6 sm:p-8">
      <h1 id="delivery-access-heading" className="mb-6 text-balance text-[28px] font-semibold text-[#1d1d1f] sm:text-[34px]">Quyền duyệt và giao hàng</h1>
      <div className="rounded-[18px] border border-[#e0e0e0] bg-white p-[17px] sm:p-6">
        <form onSubmit={handleFind} className="flex flex-wrap items-end gap-3">
          <label className="min-w-0 flex-1 basis-48 text-sm font-semibold">
            Email tài khoản
            <input type="email" name="email" autoComplete="off" spellCheck={false} required className="mt-1 block h-11 w-full rounded-lg border border-[#e0e0e0] px-3 font-normal focus-visible:outline-2 focus-visible:outline-[#0071e3]" />
          </label>
          <button type="submit" className={BUTTON} disabled={busy}>Tìm tài khoản</button>
        </form>
        <p role="status" className={message || busy ? "mt-3 text-sm text-[#0066cc]" : "sr-only"}>{busy ? "Đang xử lý…" : message}</p>
        {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
        {account && (
          <section aria-label="Tài khoản đã tìm" className="mt-6 border-t border-[#e0e0e0] pt-4">
            <p className="break-words font-semibold">{account.name || account.email}</p>
            <p className="break-all text-sm text-[#333333]">{account.email}</p>
            <p className="mb-3 text-sm">{account.role} · {account.status === 1 ? "Đang hoạt động" : "Đã khóa"}</p>
            {account.role === "staff" && (
              <>
                <p className="mb-3">{account.can_approve_orders ? "Đã cấp quyền duyệt đơn" : "Chưa cấp quyền duyệt đơn"}</p>
                <button type="button" className={BUTTON} disabled={busy} onClick={() => handleRequest(
                  () => deliveryAccessService.setApproval(account.id, !account.can_approve_orders),
                  account.can_approve_orders ? "Đã thu hồi quyền duyệt đơn." : "Đã cấp quyền duyệt đơn.",
                )}>{account.can_approve_orders ? "Thu hồi quyền duyệt" : "Cấp quyền duyệt"}</button>
              </>
            )}
            {account.role === "customer" && account.status === 1 && (
              isConfirmingShipper ? (
                <div className="space-y-3">
                  <p>Tài khoản này sẽ được dùng cho công việc giao hàng.</p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className={BUTTON} disabled={busy} onClick={() => handleRequest(() => deliveryAccessService.grantShipper(account.id), "Đã cấp vai trò Shipper.")}>Xác nhận cấp Shipper</button>
                    <button type="button" className="min-h-11 rounded-full px-4 text-[#0066cc] hover:bg-[#f5f5f7]" disabled={busy} onClick={() => setIsConfirmingShipper(false)}>Quay lại</button>
                  </div>
                </div>
              ) : (
                <button type="button" className={BUTTON} disabled={busy} onClick={() => setIsConfirmingShipper(true)}>Cấp vai trò Shipper</button>
              )
            )}
          </section>
        )}
      </div>
    </section>
  );
}
