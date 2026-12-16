import { useEffect, useState } from "react";
import { shipperOrderService } from "@/services/api/client/shipperOrderService";

export function useShipperDestination(order) {
  const orderId = order?.id;
  const address = order?.address?.trim();
  const [revision, setRevision] = useState(0);
  const [selection, setSelection] = useState(null);
  const [snapshot, setSnapshot] = useState(null);
  // Gợi ý thuộc một đơn và địa chỉ cụ thể. Đổi địa chỉ làm mất hiệu lực lựa chọn cũ dù ID đơn không đổi.
  const orderKey = orderId && address ? JSON.stringify([orderId, address]) : null;
  const candidate = selection?.orderKey === orderKey ? selection.candidate : undefined;
  const key = orderKey ? JSON.stringify([orderKey, candidate, revision]) : null;
  const current = key && snapshot?.key === key ? snapshot : null;

  useEffect(() => {
    if (!key || current) return;

    const controller = new AbortController();
    async function loadDestination() {
      try {
        const result = await shipperOrderService.getDestination(orderId, candidate, controller.signal);
        if (!controller.signal.aborted) setSnapshot({ ...result, key, orderKey });
      } catch (failure) {
        if (!controller.signal.aborted) {
          const error = failure.status === 503
            ? "Dịch vụ bản đồ chưa được cấu hình."
            : failure.status === 404
              ? "Đơn không còn khả dụng để xem bản đồ."
              : failure.message;
          setSnapshot((previous) => ({
            key,
            orderKey,
            error,
            candidates: previous?.orderKey === orderKey ? previous.candidates : [],
          }));
        }
      }
    }

    loadDestination();
    return () => controller.abort();
  }, [key, orderId, orderKey, candidate, current]);

  return {
    destination: current?.destination,
    candidates: orderKey && snapshot?.orderKey === orderKey ? snapshot.candidates ?? [] : [],
    selectedCandidate: candidate ?? current?.selectedCandidate,
    error: current?.error,
    isLoading: Boolean(key && !current),
    selectCandidate: (id) => setSelection({ orderKey, candidate: id }),
    retry: () => setRevision((value) => value + 1),
  };
}
