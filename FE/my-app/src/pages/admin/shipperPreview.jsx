import { useLayoutEffect, useRef, useState } from "react";
import { ChevronRightIcon, MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import ShipperOrderDetail from "@/components/admin/shipper/shipperOrderDetail";
import ShipperPreviewHeader from "@/components/admin/shipper/shipperPreviewHeader";
import { SHIPPER_THEME, SHIPPER_SPLIT_VIEW_QUERY } from "@/components/admin/shipper/shipperTheme";
import { useAuth } from "@/contexts/authContext";
import { SHIPPER_PREVIEW_ORDERS } from "./shipperPreviewOrders";

function normalizeSearch(value) {
  return value.toLocaleLowerCase("vi").trim().normalize("NFD").replace(/\p{Diacritic}/gu, "").replaceAll("đ", "d");
}

export default function ShipperPreview() {
  const { logout } = useAuth();
  const [selectedOrder, setSelectedOrder] = useState(SHIPPER_PREVIEW_ORDERS[0]);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [previewOutcomes, setPreviewOutcomes] = useState({});
  const [query, setQuery] = useState("");
  const searchRef = useRef(null);
  const orderHeadingRef = useRef(null);
  const selectedButtonRef = useRef(null);
  const hasOpenedDetail = useRef(false);

  useLayoutEffect(() => {
    if (!hasOpenedDetail.current || window.matchMedia(SHIPPER_SPLIT_VIEW_QUERY).matches) return;
    if (isDetailOpen) {
      window.scrollTo({ top: 0, behavior: "instant" });
      orderHeadingRef.current?.focus({ preventScroll: true });
    } else {
      (selectedButtonRef.current ?? searchRef.current)?.focus();
    }
  }, [isDetailOpen]);

  const searchTerm = normalizeSearch(query);
  const visibleOrders = SHIPPER_PREVIEW_ORDERS.filter(({ order_code, destinationName, address }) =>
    normalizeSearch(`${order_code} ${destinationName} ${address}`).includes(searchTerm),
  );

  function handleSelectOrder(order) {
    hasOpenedDetail.current = true;
    setSelectedOrder(order);
    setIsDetailOpen(true);
  }

  function handleShowOrders() {
    setIsDetailOpen(false);
  }

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await logout();
    } catch {
      window.alert("Máy chủ chưa xác nhận đăng xuất. Hãy thử lại khi kết nối ổn định.");
    }
  }

  function handleRecordPreviewOutcome(orderCode, outcome) {
    setPreviewOutcomes((previousOutcomes) => {
      if (previousOutcomes[orderCode]) return previousOutcomes;
      return { ...previousOutcomes, [orderCode]: outcome };
    });
  }

  return (
    <div className={SHIPPER_THEME} data-detail-open={isDetailOpen}>
      <ShipperPreviewHeader
        isDetailOpen={isDetailOpen}
        isLoggingOut={isLoggingOut}
        onShowOrders={handleShowOrders}
        onLogout={handleLogout}
      />

      <main className={`mx-auto w-full max-w-[1440px] px-[17px] pt-6 pb-[max(32px,env(safe-area-inset-bottom))] min-[834px]:px-6 min-[834px]:pt-8 ${isDetailOpen ? "max-[834px]:p-0" : ""}`}>
        <div className={`mb-6 ${isDetailOpen ? "max-[834px]:hidden" : ""}`}>
          <h1 className="font-[family-name:var(--shipper-display-font)] text-[34px] font-semibold leading-[1.1] max-[420px]:text-[28px] min-[834px]:text-[40px]">
            Giao hàng
          </h1>
          <p className="mt-1 text-(color:--shipper-muted)">Xem thử với đơn mẫu</p>
        </div>

        <div className="grid items-stretch gap-[17px] min-[834px]:grid-cols-[minmax(17rem,1fr)_minmax(0,2.35fr)]">
          <section
            className={`min-w-0 rounded-[18px] border border-(--shipper-hairline) bg-(--shipper-canvas) ${isDetailOpen ? "max-[834px]:hidden" : ""}`}
            aria-labelledby="shipper-list-heading"
          >
            <div className="px-[17px] pt-[17px] pb-3 min-[834px]:px-6 min-[834px]:pt-6">
              <h2 id="shipper-list-heading" className="font-[family-name:var(--shipper-display-font)] text-[21px] font-semibold leading-[1.19] tracking-[-0.28px]">
                Đơn giao
              </h2>
              <label className="mt-3 flex min-h-11 items-center gap-2 rounded-full border border-(--shipper-hairline) px-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-(--shipper-focus)">
                <MagnifyingGlassIcon aria-hidden="true" className="size-4 shrink-0" />
                <span className="sr-only">Tìm mã đơn hoặc địa chỉ</span>
                <input
                  ref={searchRef}
                  className="min-h-[42px] w-full min-w-0 scroll-mt-[calc(var(--shipper-header-height)+8px)] focus-visible:outline-none"
                  type="search"
                  placeholder="Tìm mã đơn hoặc địa chỉ"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
            </div>

            {visibleOrders.length > 0 ? (
              <ul className="mx-[17px] mb-[17px] divide-y divide-(--shipper-hairline) min-[834px]:mx-6 min-[834px]:mb-6">
                {visibleOrders.map((order) => {
                  const isSelected = order.order_code === selectedOrder.order_code;
                  return (
                    <li key={order.order_code}>
                      <button
                        ref={isSelected ? selectedButtonRef : null}
                        type="button"
                        className="flex min-h-[68px] w-full cursor-pointer scroll-mt-[calc(var(--shipper-header-height)+8px)] items-center justify-between gap-2 border-l-2 border-transparent p-3 text-left aria-[current=true]:border-(--shipper-primary) aria-[current=true]:bg-(--shipper-parchment)"
                        aria-current={isSelected ? "true" : undefined}
                        onClick={() => handleSelectOrder(order)}
                      >
                        <span className="min-w-0">
                          <span className="block font-semibold">{order.order_code}</span>
                          <span className="block text-[14px] leading-[1.43] tracking-[-0.224px] text-(color:--shipper-muted)">{order.address}</span>
                        </span>
                        <ChevronRightIcon aria-hidden="true" className="size-4 shrink-0 text-(color:--shipper-primary)" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-[17px] pb-6 min-[834px]:px-6" role="status">Không tìm thấy đơn phù hợp.</p>
            )}
          </section>

          <ShipperOrderDetail
            key={selectedOrder.order_code}
            isDetailOpen={isDetailOpen}
            order={selectedOrder}
            headingRef={orderHeadingRef}
            previewOutcome={previewOutcomes[selectedOrder.order_code]}
            onRecordPreviewOutcome={handleRecordPreviewOutcome}
          />
        </div>
      </main>
    </div>
  );
}
