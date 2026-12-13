import { useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ShipperDeliveryDetail from "@/components/admin/shipper/shipperDeliveryDetail";
import ShipperPreviewHeader from "@/components/admin/shipper/shipperPreviewHeader";
import { SHIPPER_SPLIT_VIEW_QUERY, SHIPPER_THEME } from "@/components/admin/shipper/shipperTheme";
import { useAuth } from "@/contexts/authContext";
import { useShipperDestination } from "@/hooks/client/useShipperDestination";
import { useShipperOrders } from "@/hooks/client/useShipperOrders";
import { useShipperRoute } from "@/hooks/client/useShipperRoute";
import { shipperOrderService } from "@/services/api/client/shipperOrderService";

const SCOPES = { available: "Đơn cần giao", mine: "Đơn của tôi" };
const LIST_CONTROL = "min-h-11 rounded-full px-3 text-sm text-[#0066cc] hover:bg-[#f5f5f7] disabled:opacity-60";

export default function Shipper() {
  const { logout } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const scope = searchParams.get("scope") === "mine" ? "mine" : "available";
  const pageParam = searchParams.get("page") || "1";
  const page = /^[1-9][0-9]{0,5}$/.test(pageParam) ? Number(pageParam) : 1;
  const selectedId = searchParams.get("order");
  const { data, error, isLoading, refresh } = useShipperOrders(scope, page);
  const selectedOrder = data?.orders.find((order) => String(order.id) === selectedId);
  const isOrderRetained = Boolean(selectedOrder) || Boolean(selectedId && isLoading);
  const destinationState = useShipperDestination(selectedOrder);
  const routeState = useShipperRoute({
    orderId: selectedId,
    destination: destinationState.destination,
    isOrderRetained,
    onOrderUnavailable: refresh,
  });
  const isDetailOpen = Boolean(selectedOrder);
  const [busy, setBusy] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const actionPending = useRef(false);
  const headingRef = useRef(null);
  const listHeadingRef = useRef(null);
  const hadDetail = useRef(false);

  useLayoutEffect(() => {
    if (isDetailOpen) {
      hadDetail.current = true;
      if (!window.matchMedia(SHIPPER_SPLIT_VIEW_QUERY).matches) window.scrollTo(0, 0);
      headingRef.current?.focus({ preventScroll: true });
    } else if (hadDetail.current && !isLoading) {
      hadDetail.current = false;
      listHeadingRef.current?.focus();
    }
  }, [isDetailOpen, selectedId, isLoading]);

  function handleShowOrders() {
    setSearchParams({ scope, page: data?.page ?? page });
  }

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await logout();
    } catch (failure) {
      setActionError(failure.message);
      setIsLoggingOut(false);
    }
  }

  async function handleAction(action, onSuccess) {
    if (actionPending.current) return;
    actionPending.current = true;
    setBusy(true);
    setActionError("");
    setMessage("");
    try {
      await action();
      onSuccess();
      refresh();
    } catch (failure) {
      setActionError(failure.message);
      if (failure.status === 404 || failure.payload?.code === "ORDER_UNAVAILABLE") refresh();
    } finally {
      actionPending.current = false;
      setBusy(false);
    }
  }

  function handleClaim(id) {
    return handleAction(() => shipperOrderService.claim(id), () => {
      setMessage("Đã nhận đơn. Bạn có thể xem thông tin giao hàng trong Đơn của tôi.");
      setSearchParams({ scope: "mine", order: id });
    });
  }

  function handleFinish(id, result) {
    return handleAction(() => shipperOrderService.finish(id, result), () => {
      setMessage(result.target_status === "completed" ? "Đã xác nhận giao thành công." : "Đã ghi nhận giao thất bại.");
      handleShowOrders();
    });
  }

  return (
    <div className={SHIPPER_THEME}>
      <a href="#shipper-main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-10 focus:rounded-lg focus:bg-white focus:p-3">Bỏ qua điều hướng</a>
      <ShipperPreviewHeader isPreview={false} isDetailOpen={isDetailOpen} isLoggingOut={isLoggingOut} onShowOrders={handleShowOrders} onLogout={handleLogout} />
      <main id="shipper-main" tabIndex={-1} className="mx-auto w-full max-w-[1440px] scroll-mt-[var(--shipper-header-height)] px-[17px] pt-6 pb-[max(32px,env(safe-area-inset-bottom))] min-[834px]:px-6">
        <h1 className="mb-4 text-balance text-[28px] font-semibold min-[834px]:text-[40px]">Giao hàng</h1>
        <p role="status" className={message ? "mb-3 text-sm font-semibold text-[#0066cc]" : "sr-only"}>{message}</p>
        {actionError && <p role="alert" className="mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{actionError}</p>}
        <div className="grid items-start gap-[17px] min-[834px]:grid-cols-[minmax(17rem,1fr)_minmax(0,2.35fr)]">
          <section aria-labelledby="shipper-list-heading" className={`min-w-0 rounded-[18px] border border-[#e0e0e0] bg-white p-[17px] min-[834px]:p-6 ${isDetailOpen ? "max-[834px]:hidden" : ""}`}>
            <nav aria-label="Danh sách giao hàng" className="mb-3 flex flex-wrap gap-1">
              {Object.entries(SCOPES).map(([key, label]) => (
                <button key={key} type="button" aria-pressed={scope === key} disabled={busy} className={`${LIST_CONTROL} aria-pressed:bg-[#e8f4ff] aria-pressed:font-semibold`} onClick={() => {
                  setActionError("");
                  setMessage("");
                  setSearchParams({ scope: key });
                }}>{label}</button>
              ))}
            </nav>
            <h2 ref={listHeadingRef} id="shipper-list-heading" tabIndex={-1} className="sr-only focus:not-sr-only">{SCOPES[scope]}</h2>
            {isLoading && <p role="status">Đang tải đơn…</p>}
            {error && <div role="alert"><p>{error}</p><button type="button" className={LIST_CONTROL} onClick={refresh}>Thử lại</button></div>}
            {selectedId && data && !selectedOrder && <p role="status" className="mb-3 text-sm">Đơn đã chọn không còn trong danh sách này.</p>}
            {data?.orders.length === 0 && <p>Chưa có đơn trong danh sách này.</p>}
            <ul className="divide-y divide-[#e0e0e0]">
              {data?.orders.map((order) => (
                <li key={order.id}>
                  <button type="button" aria-current={order.id === selectedOrder?.id || undefined} disabled={busy} onClick={() => setSearchParams({ scope, page: data.page, order: order.id })} className="min-h-16 w-full scroll-mt-[calc(var(--shipper-header-height)+8px)] border-l-2 border-transparent px-3 py-2 text-left hover:bg-[#f5f5f7] aria-[current=true]:border-[#0066cc] aria-[current=true]:bg-[#f5f5f7]">
                    <span className="block font-semibold" translate="no">{order.order_code}</span>
                    <span className="block break-words">{order.receiver_name || "Chưa có tên người nhận"}</span>
                    <span className="block break-words text-sm text-[#333333]">{order.address || "Chưa có địa chỉ giao"}</span>
                  </button>
                </li>
              ))}
            </ul>
            {data?.totalPages > 1 && (
              <nav aria-label="Phân trang đơn giao" className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                <button type="button" className={LIST_CONTROL} disabled={data.page <= 1 || busy} onClick={() => setSearchParams({ scope, page: data.page - 1 })}>Trang trước</button>
                <span className="tabular-nums">{data.page} / {data.totalPages}</span>
                <button type="button" className={LIST_CONTROL} disabled={data.page >= data.totalPages || busy} onClick={() => setSearchParams({ scope, page: data.page + 1 })}>Trang sau</button>
              </nav>
            )}
          </section>
          {selectedOrder && (
            <ShipperDeliveryDetail
              key={selectedOrder.id}
              order={selectedOrder}
              destinationState={destinationState}
              routeState={routeState}
              headingRef={headingRef}
              busy={busy}
              onClaim={handleClaim}
              onFinish={handleFinish}
            />
          )}
        </div>
      </main>
    </div>
  );
}
