import { useState } from "react";
import ConfirmDialog from "@/components/confirmDialog";
import { useShipperDirections } from "@/hooks/admin/useShipperDirections";
import ShipperMap from "./shipperMap";

const distanceFormat = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
const DIRECTION_BUTTON = "min-h-11 cursor-pointer rounded-full border border-(--shipper-primary) px-[22px] py-[11px] disabled:cursor-wait disabled:opacity-[0.64] max-[834px]:w-full";
const OUTCOME_BUTTON = "min-h-11 cursor-pointer rounded-full border border-(--shipper-primary) px-3 py-2 text-[14px] leading-[1.43]";
const OUTCOME_LABELS = {
  delivered: "Giao thành công",
  failed: "Giao thất bại",
};

export default function ShipperOrderDetail({ isDetailOpen, order, headingRef, previewOutcome, onRecordPreviewOutcome }) {
  const [pendingOutcome, setPendingOutcome] = useState(null);
  const { directions, status, errorMessage, requestDirections } = useShipperDirections(order.destination);
  const directionsLabel = {
    idle: directions ? "Tính lại tuyến" : "Chỉ đường",
    locating: "Đang lấy vị trí…",
    loading: "Đang tính tuyến…",
  }[status];

  function handleConfirmOutcome() {
    onRecordPreviewOutcome(order.order_code, pendingOutcome);
    setPendingOutcome(null);
    headingRef.current?.focus({ preventScroll: true });
  }

  return (
    <section
      className={`min-w-0 bg-(--shipper-canvas) min-[834px]:rounded-[18px] min-[834px]:border min-[834px]:border-(--shipper-hairline) ${isDetailOpen ? "max-[834px]:flex max-[834px]:min-h-[calc(100dvh-var(--shipper-header-height))] max-[834px]:flex-col" : "max-[834px]:hidden"}`}
      aria-labelledby="shipper-order-heading"
    >
      <div className="px-[17px] pt-[17px] pb-3 min-[834px]:px-6 min-[834px]:pt-6">
        <h2 id="shipper-order-heading" tabIndex={-1} ref={headingRef} className="font-[family-name:var(--shipper-display-font)] text-[28px] leading-[1.19] font-semibold tracking-[-0.28px]">
          {order.destinationName}
        </h2>
        <p className="mt-1 text-[14px] leading-[1.43] font-semibold tracking-[-0.224px] text-(color:--shipper-muted)">{order.order_code}</p>
        <p className="mt-1">{order.address}</p>
        {previewOutcome ? (
          <p className="mt-3 text-[14px] font-semibold" role="status">
            Kết quả đơn mẫu · {OUTCOME_LABELS[previewOutcome]}
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-2 min-[834px]:flex min-[834px]:flex-wrap" role="group" aria-label="Kết quả giao đơn mẫu">
            <button type="button" className={`${OUTCOME_BUTTON} bg-(--shipper-primary) text-white`} onClick={() => setPendingOutcome("delivered")}>
              {OUTCOME_LABELS.delivered}
            </button>
            <button type="button" className={`${OUTCOME_BUTTON} bg-(--shipper-canvas) text-(color:--shipper-primary)`} onClick={() => setPendingOutcome("failed")}>
              {OUTCOME_LABELS.failed}
            </button>
          </div>
        )}
      </div>

      <div className="mx-2 max-[834px]:flex max-[834px]:min-w-0 max-[834px]:flex-1 min-[834px]:mx-6">
        <ShipperMap
          destination={order.destination}
          destinationName={order.destinationName}
          geometry={directions?.geometry}
          origin={directions?.origin}
        />
      </div>

      <div className="sticky bottom-0 z-[2] bg-(--shipper-canvas) px-[17px] pt-[17px] pb-[max(17px,env(safe-area-inset-bottom))] min-[834px]:static min-[834px]:rounded-b-[18px] min-[834px]:px-6 min-[834px]:pb-6">
        <div role="status">
          {status !== "idle" && <span className="sr-only">{directionsLabel}</span>}
          {directions && (
            <div className="mb-3">
              <p className="text-[14px] leading-[1.43] tracking-[-0.224px] text-(color:--shipper-muted)">{directions.originLabel}</p>
              <p className="tabular-nums font-semibold">
                {directions.is_arrived ? (
                  "Bạn đã ở gần điểm giao"
                ) : (
                  <>
                    {distanceFormat.format(directions.distance_m / 1000)} km
                    <span aria-hidden="true"> · </span>
                    {" ~"}{Math.max(1, Math.round(directions.duration_s / 60))} phút
                  </>
                )}
              </p>
            </div>
          )}
        </div>
        {errorMessage && <p className="mb-3" role="alert">{errorMessage}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={`${DIRECTION_BUTTON} bg-(--shipper-primary) text-white`} disabled={status !== "idle"} onClick={() => requestDirections()}>
            {directionsLabel}
          </button>
          <button type="button" className={`${DIRECTION_BUTTON} bg-(--shipper-canvas) text-(color:--shipper-primary)`} disabled={status === "loading"} onClick={() => requestDirections(true)}>
            Dùng điểm xuất phát mẫu
          </button>
        </div>
      </div>

      {pendingOutcome && (
        <ConfirmDialog
          isOpen
          title={OUTCOME_LABELS[pendingOutcome]}
          message={`Xác nhận kết quả cho đơn mẫu ${order.order_code} trong bản xem thử?`}
          confirmLabel="Xác nhận"
          cancelLabel="Quay lại"
          onConfirm={handleConfirmOutcome}
          onCancel={() => setPendingOutcome(null)}
        />
      )}
    </section>
  );
}
