import { useLayoutEffect, useRef, useState } from "react";
import { ORDER_STATUS_MAP } from "@/constants/orderStatus";
import { formatVnd } from "@/utils/formatCurrency";
import ShipperMap from "./shipperMap";

const PRIMARY = "min-h-11 cursor-pointer rounded-full bg-(--shipper-primary) px-[22px] py-[11px] text-white hover:bg-[#0055a8] disabled:cursor-not-allowed disabled:opacity-60";
const SECONDARY = "min-h-11 cursor-pointer rounded-full border border-(--shipper-primary) bg-(--shipper-canvas) px-[22px] py-[11px] text-(color:--shipper-primary) hover:bg-(--shipper-parchment) disabled:cursor-not-allowed disabled:opacity-60";
const PEARL = "min-h-11 cursor-pointer rounded-[11px] border-[3px] border-[#f0f0f0] bg-[#fafafc] px-[14px] py-[8px] text-[14px] leading-[1.43] tracking-[-0.224px] text-(color:--shipper-muted) hover:bg-[#f0f0f0] disabled:cursor-not-allowed disabled:opacity-60";
const DISTANCE_FORMAT = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });

function formatRouteDistance(distanceMeters) {
  if (!Number.isFinite(distanceMeters) || distanceMeters < 0) return "";
  if (distanceMeters < 1000) return `${Math.round(distanceMeters)} m`;
  return `${DISTANCE_FORMAT.format(distanceMeters / 1000)} km`;
}

export default function ShipperDeliveryDetail({ order, destinationState, routeState, headingRef, busy, onClaim, onFinish }) {
  const [outcome, setOutcome] = useState("");
  const formRef = useRef(null);
  const completedRef = useRef(null);
  const failedRef = useRef(null);
  const startRouteRef = useRef(null);
  const recalculateRouteRef = useRef(null);
  const pendingRouteFocusRef = useRef(null);
  const lastOutcome = useRef("");
  const isAvailable = order.order_status === "shipping";
  const isCod = order.payment_method === "cod";
  const isFailure = outcome === "delivery_failed";
  const { destination, candidates, selectedCandidate, error, isLoading, selectCandidate, retry } = destinationState;
  const {
    isTracking = false,
    status: routeStatus = "idle",
    origin = null,
    originAccuracy = null,
    isWeakGps = false,
    route = null,
    error: routeError = "",
    warning: routeWarning = "",
    fitTrigger = 0,
    startTracking,
    stopTracking,
    recalculateRoute,
    recenterRoute,
  } = routeState ?? {};
  const suggestedPlace = candidates.find(({ id }) => id === selectedCandidate);

  useLayoutEffect(() => {
    if (outcome) {
      lastOutcome.current = outcome;
      formRef.current?.querySelector("textarea, input, button[type=submit]")?.focus();
    } else if (lastOutcome.current) {
      (lastOutcome.current === "completed" ? completedRef : failedRef).current?.focus();
      lastOutcome.current = "";
    }
  }, [outcome]);

  useLayoutEffect(() => {
    const focusTarget = pendingRouteFocusRef.current;
    if (!focusTarget) return;
    pendingRouteFocusRef.current = null;
    if (focusTarget === "tracking" && isTracking) {
      recalculateRouteRef.current?.focus();
    } else if (focusTarget === "idle" && !isTracking) {
      startRouteRef.current?.focus();
    }
  }, [isTracking]);

  function handleStartTracking() {
    pendingRouteFocusRef.current = "tracking";
    startTracking?.();
  }

  function handleStopTracking() {
    pendingRouteFocusRef.current = "idle";
    stopTracking?.();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    await onFinish(order.id, {
      target_status: outcome,
      ...(isFailure ? { reason: fields.get("reason").trim() } : { cod_collected: fields.has("cod_collected") }),
    });
  }

  return (
    <section id="shipper-order-detail" aria-labelledby="shipper-order-heading" className="min-w-0 rounded-[18px] border border-(--shipper-hairline) bg-(--shipper-canvas) p-[17px] min-[834px]:p-6">
      <p className="text-sm text-(color:--shipper-muted)" translate="no">{order.order_code}</p>
      <h2 id="shipper-order-heading" ref={headingRef} tabIndex={-1} className="mt-1 text-balance break-words text-[28px] font-semibold">
        {order.receiver_name || "Chưa có tên người nhận"}
      </h2>
      <p className="mt-1 font-semibold text-(color:--shipper-primary)">{ORDER_STATUS_MAP[order.order_status].label}</p>
      <dl className="mt-6 space-y-3">
        <div>
          <dt className="text-sm font-semibold text-(color:--shipper-muted)">Địa chỉ giao</dt>
          <dd className="break-words">{order.address || "Chưa có địa chỉ giao"}</dd>
        </div>
        {!isAvailable && (
          <div>
            <dt className="text-sm font-semibold text-(color:--shipper-muted)">Điện thoại</dt>
            <dd className="break-words">{order.receiver_phone || "Chưa có số điện thoại"}</dd>
          </div>
        )}
        {isCod && (
          <div>
            <dt className="text-sm font-semibold text-(color:--shipper-muted)">Tiền cần thu</dt>
            <dd className="tabular-nums">{order.total_amount == null ? "Chưa có số tiền" : formatVnd(Number(order.total_amount))}</dd>
          </div>
        )}
      </dl>

      {isAvailable ? (
        <button type="button" className={`mt-6 ${PRIMARY}`} disabled={busy} onClick={() => onClaim(order.id)}>
          {busy ? "Đang nhận đơn…" : "Nhận đơn"}
        </button>
      ) : outcome ? (
        <form key={outcome} ref={formRef} className="mt-6" onSubmit={handleSubmit}>
          <fieldset disabled={busy} className="min-w-0 space-y-3">
            <legend className="font-semibold">{isFailure ? "Kết thúc giao hàng thất bại" : "Xác nhận giao thành công"}</legend>
            {isFailure && (
              <label className="block">
                Lý do giao thất bại
                <textarea name="reason" required maxLength={1000} rows={3} className="mt-1 block w-full rounded-lg border border-(--shipper-hairline) p-3" />
              </label>
            )}
            {!isFailure && isCod && (
              <label className="flex min-h-11 items-center gap-3">
                <input name="cod_collected" type="checkbox" required className="size-5 accent-(--shipper-primary)" />
                Đã thu tiền COD
              </label>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="submit" className={PRIMARY}>{busy ? "Đang lưu…" : isFailure ? "Xác nhận thất bại" : "Xác nhận thành công"}</button>
              <button type="button" className={SECONDARY} onClick={() => setOutcome("")}>Quay lại</button>
            </div>
          </fieldset>
        </form>
      ) : (
        <div className="mt-6 flex flex-wrap gap-2">
          <button ref={completedRef} type="button" className={PRIMARY} onClick={() => setOutcome("completed")} disabled={busy || (isCod && order.total_amount == null)}>Giao thành công</button>
          <button ref={failedRef} type="button" className={SECONDARY} onClick={() => setOutcome("delivery_failed")} disabled={busy}>Giao thất bại</button>
        </div>
      )}

      <div className="mt-6 flex min-w-0 flex-col gap-3">
        {suggestedPlace && (
          <div>
            <p className="text-sm font-semibold text-(color:--shipper-muted)">Vị trí gợi ý</p>
            <p className="break-words font-semibold">{suggestedPlace.name}</p>
            <p className="break-words text-sm text-(color:--shipper-muted)">{suggestedPlace.address}</p>
          </div>
        )}
        {candidates.length > 1 && (
          <label className="flex min-w-0 flex-col gap-1 text-sm font-semibold text-(color:--shipper-muted)">
            Đổi vị trí
            <select
              className="min-h-11 w-full min-w-0 rounded-lg border border-(--shipper-hairline) bg-(--shipper-canvas) px-3 text-sm font-normal focus-visible:outline-2 focus-visible:outline-(--shipper-focus)"
              value={selectedCandidate || candidates[0].id}
              onChange={(event) => selectCandidate(event.target.value)}
            >
              {candidates.map(({ id, name, address }) => (
                <option key={id} value={id}>{[name, address].filter(Boolean).join(" · ")}</option>
              ))}
            </select>
          </label>
        )}

        {destination && routeState && (
          <div className="flex min-w-0 flex-col gap-2 rounded-lg border border-(--shipper-hairline) bg-(--shipper-parchment) p-3">
            <div role="status" className="min-w-0 space-y-1 text-sm">
              {routeStatus === "locating" && <p className="text-(color:--shipper-muted)">Đang lấy vị trí hiện tại…</p>}
              {routeStatus === "loading" && <p className="text-(color:--shipper-muted)">Đang tính tuyến đường…</p>}
              {route && (
                <p className="tabular-nums font-semibold text-(color:--shipper-ink) text-[17px] leading-[1.24]">
                  {route.is_arrived
                    ? "Bạn đã ở gần điểm giao"
                    : `${formatRouteDistance(route.distance_m)} · ~${Math.max(1, Math.round(route.duration_s / 60))} phút`}
                </p>
              )}
              {(isTracking || route) && (
                <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-(color:--shipper-muted)">
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className="inline-block size-2.5 rounded-full bg-(--shipper-focus) ring-2 ring-(--shipper-canvas)" />
                    Vị trí của bạn
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className="inline-block size-2.5 rounded-full bg-[#d92d20] ring-2 ring-(--shipper-canvas)" />
                    Điểm giao
                  </span>
                </p>
              )}
              {isWeakGps && (
                <p className="text-amber-900">Tín hiệu GPS yếu (sai số lớn hơn 100 m), tạm dừng tự động tính lại tuyến.</p>
              )}
              {routeWarning && <p className="text-amber-900">{routeWarning}</p>}
            </div>

            {routeError && (
              <p role="alert" className="text-sm text-rose-800">{routeError}</p>
            )}

            <div className="flex flex-wrap gap-2">
              {!isTracking ? (
                <button
                  ref={startRouteRef}
                  type="button"
                  className={PRIMARY}
                  disabled={busy}
                  onClick={handleStartTracking}
                >
                  {routeError ? "Thử lại" : "Chỉ đường"}
                </button>
              ) : (
                <>
                  <button
                    ref={recalculateRouteRef}
                    type="button"
                    className={PRIMARY}
                    disabled={busy || routeStatus === "loading"}
                    onClick={recalculateRoute}
                  >
                    {routeStatus === "loading" ? "Đang tính tuyến…" : "Tính lại tuyến"}
                  </button>
                  <button
                    type="button"
                    className={SECONDARY}
                    disabled={busy || (!origin && !route)}
                    onClick={recenterRoute}
                  >
                    Căn giữa tuyến
                  </button>
                  <button
                    type="button"
                    className={PEARL}
                    disabled={busy}
                    onClick={handleStopTracking}
                  >
                    Dừng theo dõi
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {destination && (
          <ShipperMap
            key={selectedCandidate}
            destination={destination}
            destinationName={order.order_code}
            geometry={route?.geometry}
            origin={origin}
            originAccuracy={originAccuracy}
            fitTrigger={fitTrigger}
            autoFitOnGeometry={false}
            allowTouchDrag={isTracking}
          />
        )}
        {isLoading && <p role="status" className="text-sm text-(color:--shipper-muted)">Đang tìm điểm giao…</p>}
        {error && (
          <div className="text-sm">
            <p role="alert" className="text-rose-800">{error}</p>
            <button type="button" className={`mt-2 ${SECONDARY}`} onClick={retry}>Thử tải lại bản đồ</button>
          </div>
        )}
        {!destination && !isLoading && !error && (
          <p role="status" className="text-sm text-(color:--shipper-muted)">Chưa xác định được điểm giao trên bản đồ.</p>
        )}
      </div>
    </section>
  );
}
