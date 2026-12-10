import { useEffect, useState } from "react";
import { shipperOrderService } from "@/services/api/client/shipperOrderService";

const REFRESH_INTERVAL_MS = 15_000;

export function useShipperOrders(scope, page) {
  const [snapshot, setSnapshot] = useState(null);
  const [revision, setRevision] = useState(0);
  const key = `${scope}:${page}:${revision}`;

  useEffect(() => {
    const controller = new AbortController();
    let isFetching = false;

    async function load() {
      if (isFetching || document.visibilityState === "hidden") return;
      isFetching = true;
      try {
        const data = await shipperOrderService.list(scope, page, controller.signal);
        if (!controller.signal.aborted) setSnapshot({ key, data, error: "" });
      } catch (failure) {
        if (!controller.signal.aborted) setSnapshot({ key, data: null, error: failure.message });
      } finally {
        isFetching = false;
      }
    }

    load();
    const timer = window.setInterval(load, REFRESH_INTERVAL_MS);
    document.addEventListener("visibilitychange", load);
    window.addEventListener("focus", load);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
      window.removeEventListener("focus", load);
    };
  }, [scope, page, key]);

  const current = snapshot?.key === key ? snapshot : null;
  return {
    data: current?.data,
    error: current?.error,
    isLoading: !current,
    refresh: () => setRevision((value) => value + 1),
  };
}
