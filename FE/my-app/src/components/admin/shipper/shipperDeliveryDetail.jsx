import { useLayoutEffect, useRef, useState } from "react";
import { ORDER_STATUS_MAP } from "@/constants/orderStatus";
import { formatVnd } from "@/utils/formatCurrency";
import ShipperMap from "./shipperMap";

const PRIMARY = "min-h-11 rounded-full bg-[#0066cc] px-[22px] py-[11px] text-white hover:bg-[#0055a8] disabled:opacity-60";
const SECONDARY = "min-h-11 rounded-full border border-[#0066cc] px-[22px] py-[11px] text-[#0066cc] hover:bg-[#f5f5f7] disabled:opacity-60";

export default function ShipperDeliveryDetail({ order, destinationState, headingRef, busy, onClaim, onFinish }) {
  const [outcome, setOutcome] = useState("");
  const formRef = useRef(null);
  const completedRef = useRef(null);
  const failedRef = useRef(null);
  const lastOutcome = useRef("");
  const isAvailable = order.order_status === "shipping";
  const isCod = order.payment_method === "cod";
  const isFailure = outcome === "delivery_failed";
  const { destination, candidates, selectedCandidate, error, isLoading, selectCandidate, retry } = destinationState;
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

  async function handleSubmit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    await onFinish(order.id, {
      target_status: outcome,
      ...(isFailure ? { reason: fields.get("reason").trim() } : { cod_collected: fields.has("cod_collected") }),
    });
  }

  return (
    <section id="shipper-order-detail" aria-labelledby="shipper-order-heading" className="min-w-0 rounded-[18px] border border-[#e0e0e0] bg-white p-[17px] min-[834px]:p-6">
      <p className="text-sm text-[#333333]" translate="no">{order.order_code}</p>
      <h2 id="shipper-order-heading" ref={headingRef} tabIndex={-1} className="mt-1 text-balance break-words text-[28px] font-semibold">
        {order.receiver_name || "Chưa có tên người nhận"}
      </h2>
      <p className="mt-1 font-semibold text-[#0066cc]">{ORDER_STATUS_MAP[order.order_status].label}</p>
      <dl className="mt-6 space-y-3">
        <div>
          <dt className="text-sm font-semibold text-[#333333]">Địa chỉ giao</dt>
          <dd className="break-words">{order.address || "Chưa có địa chỉ giao"}</dd>
        </div>
        {!isAvailable && (
          <div>
            <dt className="text-sm font-semibold text-[#333333]">Điện thoại</dt>
            <dd className="break-words">{order.receiver_phone || "Chưa có số điện thoại"}</dd>
          </div>
        )}
        {isCod && (
          <div>
            <dt className="text-sm font-semibold text-[#333333]">Tiền cần thu</dt>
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
                <textarea name="reason" required maxLength={1000} rows={3} className="mt-1 block w-full rounded-lg border border-[#e0e0e0] p-3" />
              </label>
            )}
            {!isFailure && isCod && (
              <label className="flex min-h-11 items-center gap-3">
                <input name="cod_collected" type="checkbox" required className="size-5 accent-[#0066cc]" />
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

      <div className="mt-6 flex min-w-0 flex-col gap-2">
        {suggestedPlace && (
          <div>
            <p className="text-sm font-semibold text-[#333333]">Vị trí gợi ý</p>
            <p className="break-words font-semibold">{suggestedPlace.name}</p>
            <p className="break-words text-sm text-[#333333]">{suggestedPlace.address}</p>
          </div>
        )}
        {candidates.length > 1 && (
          <label className="flex min-w-0 flex-col gap-1 text-sm font-semibold text-[#333333]">
            Đổi vị trí
            <select
              className="min-h-11 w-full min-w-0 rounded-lg border border-[#e0e0e0] bg-white px-3 text-sm font-normal focus-visible:outline-2 focus-visible:outline-[#0071e3]"
              value={selectedCandidate || candidates[0].id}
              onChange={(event) => selectCandidate(event.target.value)}
            >
              {candidates.map(({ id, name, address }) => (
                <option key={id} value={id}>{[name, address].filter(Boolean).join(" · ")}</option>
              ))}
            </select>
          </label>
        )}
        {destination && <ShipperMap key={selectedCandidate} destination={destination} destinationName={order.order_code} />}
        {isLoading && <p role="status" className="text-sm text-[#333333]">Đang tìm điểm giao…</p>}
        {error && (
          <div className="text-sm">
            <p role="alert" className="text-rose-800">{error}</p>
            <button type="button" className={`mt-2 ${SECONDARY}`} onClick={retry}>Thử tải lại bản đồ</button>
          </div>
        )}
        {!destination && !isLoading && !error && (
          <p role="status" className="text-sm text-[#333333]">Chưa xác định được điểm giao trên bản đồ.</p>
        )}
      </div>
    </section>
  );
}
