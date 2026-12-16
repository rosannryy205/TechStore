import { useCallback, useEffect, useRef, useState } from "react";
import { shipperOrderService } from "@/services/api/client/shipperOrderService";
import { calculateDistanceMeters, distancePointToRouteMeters } from "@/utils/geoDistance";

export const REROUTE_MOVE_THRESHOLD_M = 50;
export const REROUTE_DEVIATION_THRESHOLD_M = 40;
export const REROUTE_COOLDOWN_MS = 20_000;
export const MAX_ACCURACY_METERS = 100;

const WATCH_OPTIONS = { enableHighAccuracy: true, maximumAge: 5_000, timeout: 10_000 };

const INITIAL_SESSION = {
  orderId: null,
  isTracking: false,
  status: "idle",
  origin: null,
  originAccuracy: null,
  isWeakGps: false,
  route: null,
  error: "",
  warning: "",
  fitTrigger: 0,
};

const GEOLOCATION_ERRORS = {
  1: "Bạn chưa cấp quyền vị trí. Hãy bật quyền vị trí trong trình duyệt rồi thử lại.",
  2: "Không xác định được vị trí GPS. Hãy kiểm tra tín hiệu rồi thử lại.",
  3: "Lấy vị trí GPS quá lâu. Hãy di chuyển ra nơi thoáng và thử lại.",
};

const ROUTE_HTTP_ERRORS = {
  404: "Đơn không còn khả dụng để chỉ đường.",
  503: "Dịch vụ bản đồ chưa được cấu hình.",
  504: "Dịch vụ chỉ đường phản hồi quá chậm. Vui lòng thử lại.",
};

function createInitialRuntime() {
  return {
    orderId: null,
    isTracking: false,
    origin: null,
    originAccuracy: null,
    isWeakGps: false,
    route: null,
    hasAttemptedRoute: false,
    lastRoutedOrigin: null,
    lastRequestedAt: 0,
    lastDestinationKey: null,
    warningSource: null,
    inFlight: false,
  };
}

function formatCoordKey(coordinates) {
  if (!coordinates) return null;
  return `${coordinates.latitude},${coordinates.longitude}`;
}

function mapDirectionsError(failure) {
  if (failure.status === 422 || failure.status === 429) {
    return failure.message || "Chưa lấy được tuyến đường. Vui lòng thử lại.";
  }
  return ROUTE_HTTP_ERRORS[failure.status] ?? "Chưa lấy được tuyến đường. Vui lòng thử lại.";
}

export function useShipperRoute({ orderId, destination, isOrderRetained = true, onOrderUnavailable }) {
  const normalizedOrderId = orderId != null ? String(orderId) : null;
  const scopeKey = isOrderRetained && normalizedOrderId ? normalizedOrderId : null;
  const [session, setSession] = useState(INITIAL_SESSION);
  const [prevScopeKey, setPrevScopeKey] = useState(scopeKey);

  if (prevScopeKey !== scopeKey) {
    setPrevScopeKey(scopeKey);
    setSession(INITIAL_SESSION);
  }

  const watchIdRef = useRef(null);
  const requestControllerRef = useRef(null);
  const sessionTokenRef = useRef(0);
  const runtimeRef = useRef(createInitialRuntime());
  const destinationRef = useRef(destination);
  const unavailableCallbackRef = useRef(onOrderUnavailable);
  const fetchRouteRef = useRef(null);

  useEffect(() => {
    destinationRef.current = destination;
  }, [destination]);

  useEffect(() => {
    unavailableCallbackRef.current = onOrderUnavailable;
  }, [onOrderUnavailable]);

  const stopResources = useCallback(() => {
    // Tăng mã phiên trước khi dừng GPS để bỏ cả callback đã xếp hàng và phản hồi tìm đường của phiên cũ.
    sessionTokenRef.current += 1;
    if (watchIdRef.current != null && typeof navigator !== "undefined" && navigator.geolocation?.clearWatch) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }
    watchIdRef.current = null;
    requestControllerRef.current?.abort();
    requestControllerRef.current = null;
    runtimeRef.current = createInitialRuntime();
  }, []);

  const fetchRoute = useCallback(async (origin, targetDestination, options = {}) => {
    const {
      isAutoReroute = false,
      shouldFitBounds = false,
      originAccuracy = runtimeRef.current.originAccuracy,
      isWeakGps = runtimeRef.current.isWeakGps,
    } = options;
    const targetOrderId = runtimeRef.current.orderId;
    if (!targetOrderId || !targetDestination) return;

    requestControllerRef.current?.abort();
    const controller = new AbortController();
    requestControllerRef.current = controller;

    const requestToken = sessionTokenRef.current;
    const now = Date.now();
    runtimeRef.current.inFlight = true;
    runtimeRef.current.hasAttemptedRoute = true;
    runtimeRef.current.lastRequestedAt = now;

    setSession((previous) => ({
      ...previous,
      orderId: targetOrderId,
      origin,
      originAccuracy,
      isWeakGps,
      status: "loading",
      error: isAutoReroute ? previous.error : "",
      warning: isAutoReroute ? previous.warning : "",
    }));

    try {
      const route = await shipperOrderService.getDirections(
        targetOrderId,
        origin,
        targetDestination,
        controller.signal,
      );
      if (controller.signal.aborted || requestToken !== sessionTokenRef.current) return;

      runtimeRef.current.inFlight = false;
      runtimeRef.current.route = route;
      runtimeRef.current.lastRoutedOrigin = origin;
      runtimeRef.current.lastDestinationKey = formatCoordKey(targetDestination);
      runtimeRef.current.warningSource = null;
      setSession((previous) => ({
        ...previous,
        orderId: targetOrderId,
        status: "idle",
        route,
        error: "",
        warning: "",
        fitTrigger: shouldFitBounds ? previous.fitTrigger + 1 : previous.fitTrigger,
      }));
    } catch (failure) {
      if (controller.signal.aborted || requestToken !== sessionTokenRef.current) return;
      runtimeRef.current.inFlight = false;
      const message = mapDirectionsError(failure);

      if (failure.status === 404) {
        stopResources();
        setSession({
          ...INITIAL_SESSION,
          orderId: targetOrderId,
          error: message,
        });
        unavailableCallbackRef.current?.();
        return;
      }

      if (isAutoReroute && runtimeRef.current.route) {
        runtimeRef.current.warningSource = "route";
        setSession((previous) => ({
          ...previous,
          status: "idle",
          warning: `${message} Đang giữ tuyến gần nhất.`,
        }));
        return;
      }

      // Chỉ lần tự tính lại có tuyến cũ mới giữ được tuyến khi lỗi khác 404. Các trường hợp còn lại dừng GPS để thử lại.
      stopResources();
      setSession({
        ...INITIAL_SESSION,
        orderId: targetOrderId,
        error: message,
      });
    }
  }, [stopResources]);

  useEffect(() => {
    fetchRouteRef.current = fetchRoute;
  }, [fetchRoute]);

  useEffect(() => () => {
    stopResources();
  }, [scopeKey, stopResources]);

  useEffect(() => {
    const runtime = runtimeRef.current;
    if (!scopeKey || !runtime.isTracking || runtime.orderId !== scopeKey) {
      return undefined;
    }

    if (!destination) {
      requestControllerRef.current?.abort();
      runtime.inFlight = false;
      let cancelled = false;
      Promise.resolve().then(() => {
        if (!cancelled) {
          setSession((previous) => (
            previous.status === "loading" && !runtimeRef.current.inFlight
              ? { ...previous, status: "idle" }
              : previous
          ));
        }
      });
      return () => {
        cancelled = true;
      };
    }

    const nextKey = formatCoordKey(destination);
    const needsInitialOrRecovery = !runtime.route && !runtime.inFlight;
    if (!runtime.origin || !nextKey || (!needsInitialOrRecovery && nextKey === runtime.lastDestinationKey)) {
      return undefined;
    }

    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled && runtimeRef.current.isTracking && runtimeRef.current.orderId === scopeKey) {
        void fetchRouteRef.current?.(runtimeRef.current.origin, destination, {
          isAutoReroute: false,
          shouldFitBounds: true,
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [scopeKey, destination]);

  const stopTracking = useCallback(() => {
    stopResources();
    setSession(INITIAL_SESSION);
  }, [stopResources]);

  const startTracking = useCallback(() => {
    if (!scopeKey || !destinationRef.current) return;

    stopResources();

    if (typeof navigator === "undefined" || !navigator.geolocation || !window.isSecureContext) {
      setSession({
        ...INITIAL_SESSION,
        orderId: scopeKey,
        error: "Trình duyệt chưa hỗ trợ lấy GPS hoặc kết nối không dùng HTTPS. Vui lòng kiểm tra quyền vị trí rồi thử lại.",
      });
      return;
    }

    const sessionToken = sessionTokenRef.current;
    runtimeRef.current = {
      ...createInitialRuntime(),
      orderId: scopeKey,
      isTracking: true,
    };
    setSession({
      ...INITIAL_SESSION,
      orderId: scopeKey,
      isTracking: true,
      status: "locating",
    });

    const handlePosition = (position) => {
      if (sessionTokenRef.current !== sessionToken) return;
      const { latitude, longitude, accuracy } = position?.coords ?? {};
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

      const nextOrigin = { latitude, longitude };
      const nextAccuracy = Number.isFinite(accuracy) && accuracy >= 0 ? accuracy : null;
      const isWeakGps = nextAccuracy !== null && nextAccuracy > MAX_ACCURACY_METERS;
      const runtime = runtimeRef.current;
      runtime.origin = nextOrigin;
      runtime.originAccuracy = nextAccuracy;
      runtime.isWeakGps = isWeakGps;

      const shouldClearGpsWarning = runtime.warningSource === "gps";
      if (shouldClearGpsWarning) {
        runtime.warningSource = null;
      }

      const currentDestination = destinationRef.current;
      if (!runtime.hasAttemptedRoute && !runtime.inFlight && currentDestination) {
        void fetchRouteRef.current?.(nextOrigin, currentDestination, {
          isAutoReroute: false,
          shouldFitBounds: true,
          originAccuracy: nextAccuracy,
          isWeakGps,
        });
        return;
      }

      setSession((previous) => ({
        ...previous,
        origin: nextOrigin,
        originAccuracy: nextAccuracy,
        isWeakGps,
        ...(shouldClearGpsWarning ? { warning: "" } : {}),
      }));

      // Sau tuyến đầu, bỏ qua GPS yếu và chờ hết khoảng nghỉ. Chỉ tìm lại khi đã đi đủ xa từ lần tính tuyến thành công hoặc lệch khỏi đường.
      if (!runtime.route || isWeakGps || runtime.inFlight || !currentDestination) {
        return;
      }

      const elapsed = Date.now() - runtime.lastRequestedAt;
      if (elapsed < REROUTE_COOLDOWN_MS) return;

      const movedDistance = calculateDistanceMeters(runtime.lastRoutedOrigin, nextOrigin);
      const deviationDistance = distancePointToRouteMeters(nextOrigin, runtime.route.geometry);
      if (movedDistance >= REROUTE_MOVE_THRESHOLD_M || deviationDistance >= REROUTE_DEVIATION_THRESHOLD_M) {
        void fetchRouteRef.current?.(nextOrigin, currentDestination, {
          isAutoReroute: true,
          shouldFitBounds: false,
          originAccuracy: nextAccuracy,
          isWeakGps,
        });
      }
    };

    const handleWatchError = (geoError) => {
      if (sessionTokenRef.current !== sessionToken) return;
      const code = geoError?.code;
      const message = GEOLOCATION_ERRORS[code] ?? GEOLOCATION_ERRORS[2];

      if (code === 1 || !runtimeRef.current.route) {
        stopResources();
        setSession({
          ...INITIAL_SESSION,
          orderId: scopeKey,
          error: message,
        });
        return;
      }

      runtimeRef.current.warningSource = "gps";
      setSession((previous) => ({
        ...previous,
        warning: `${message} Đang giữ tuyến gần nhất.`,
      }));
    };

    const watchId = navigator.geolocation.watchPosition(handlePosition, handleWatchError, WATCH_OPTIONS);
    if (sessionTokenRef.current === sessionToken) {
      watchIdRef.current = watchId;
    } else if (navigator.geolocation?.clearWatch) {
      navigator.geolocation.clearWatch(watchId);
    }
  }, [scopeKey, stopResources]);

  const recalculateRoute = useCallback(() => {
    const runtime = runtimeRef.current;
    if (!scopeKey || !runtime.isTracking || !runtime.origin || !destinationRef.current) {
      startTracking();
      return;
    }

    void fetchRouteRef.current?.(runtime.origin, destinationRef.current, {
      isAutoReroute: false,
      shouldFitBounds: true,
      originAccuracy: runtime.originAccuracy,
      isWeakGps: runtime.isWeakGps,
    });
  }, [scopeKey, startTracking]);

  const recenterRoute = useCallback(() => {
    if (!scopeKey || !runtimeRef.current.isTracking) return;
    setSession((previous) => ({
      ...previous,
      fitTrigger: previous.fitTrigger + 1,
    }));
  }, [scopeKey]);

  const activeSession = scopeKey && session.orderId === scopeKey ? session : INITIAL_SESSION;
  return {
    ...activeSession,
    startTracking,
    stopTracking,
    recalculateRoute,
    recenterRoute,
  };
}
