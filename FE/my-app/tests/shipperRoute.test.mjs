import assert from "node:assert/strict";
import { after, test } from "node:test";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { createServer } from "vite";

const dom = new JSDOM("<div id='root'></div>", { url: "https://localhost/" });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: "custom" });
const { useShipperRoute } = await vite.ssrLoadModule("/src/hooks/client/useShipperRoute.js");
const root = createRoot(document.getElementById("root"));

after(async () => {
  await act(async () => root.unmount());
  await vite.close();
  dom.window.close();
});

function setupGeolocationMock() {
  let nextWatchId = 1;
  const activeWatches = new Map();
  const clearedIds = [];

  const geolocation = {
    watchPosition(onSuccess, onError) {
      const id = nextWatchId++;
      activeWatches.set(id, { onSuccess, onError });
      return id;
    },
    clearWatch(id) {
      clearedIds.push(id);
      activeWatches.delete(id);
    },
  };

  Object.defineProperty(globalThis.navigator, "geolocation", {
    configurable: true,
    value: geolocation,
  });

  return {
    activeWatches,
    clearedIds,
    emitPosition(latitude, longitude, accuracy = 15) {
      for (const watch of activeWatches.values()) {
        watch.onSuccess({ coords: { latitude, longitude, accuracy } });
      }
    },
    emitError(code) {
      for (const watch of activeWatches.values()) {
        watch.onError({ code });
      }
    },
  };
}

test("useShipperRoute xử lý watchPosition, ngưỡng auto-reroute, đổi gợi ý, Nhận đơn và dừng dọn tài nguyên", async (t) => {
  let nowMs = 1_000_000;
  t.mock.method(Date, "now", () => nowMs);
  const geo = setupGeolocationMock();

  const requests = [];
  t.mock.method(globalThis, "fetch", (url, options) => new Promise((resolve) => {
    requests.push({ url, signal: options.signal, body: JSON.parse(options.body), resolve });
  }));

  let state;
  let unavailableCount = 0;
  function Harness({ orderId, destination, isOrderRetained }) {
    state = useShipperRoute({
      orderId,
      destination,
      isOrderRetained,
      onOrderUnavailable: () => {
        unavailableCount += 1;
      },
    });
    return null;
  }

  const renderHook = (props) => act(async () => {
    root.render(React.createElement(Harness, props));
  });
  const respond = (request, body, status = 200) => act(async () => {
    request.resolve(Response.json(body, { status }));
  });

  const destA = { latitude: 10.7798, longitude: 106.69985 };
  const destB = { latitude: 10.781, longitude: 106.701 };
  const baseRoute = {
    geometry: { type: "LineString", coordinates: [[106.6995, 10.7757], [106.69985, 10.7798]] },
    distance_m: 1319.4,
    duration_s: 162.6,
    is_arrived: false,
  };

  // 1. Chặn khi không phải Secure Context.
  Object.defineProperty(dom.window, "isSecureContext", { configurable: true, value: false });
  await renderHook({ orderId: 101, destination: destA, isOrderRetained: true });
  await act(async () => state.startTracking());
  assert.equal(state.isTracking, false);
  assert.match(state.error, /HTTPS/i);
  assert.equal(geo.activeWatches.size, 0);

  // 2. Bật watchPosition hợp lệ và tính tuyến đầu tiên.
  Object.defineProperty(dom.window, "isSecureContext", { configurable: true, value: true });
  await act(async () => state.startTracking());
  assert.equal(state.isTracking, true);
  assert.equal(state.status, "locating");
  assert.equal(geo.activeWatches.size, 1);

  await act(async () => geo.emitPosition(10.7757, 106.6995, 15));
  assert.equal(requests.length, 1);
  assert.ok(requests[0].url.endsWith("/api/shipper/orders/101/directions"));
  await respond(requests[0], { success: true, data: baseRoute });
  assert.deepEqual(state.route, baseRoute);
  assert.equal(state.fitTrigger, 1);

  // 3. Di chuyển >= 50m nhưng chưa đủ cooldown 20s -> chưa gọi lại.
  nowMs += 10_000;
  await act(async () => geo.emitPosition(10.7765, 106.6995, 12));
  assert.equal(requests.length, 1);

  // 4. Qua cooldown 20s nhưng di chuyển nhỏ (< 50m và lệch tuyến < 40m) -> chỉ dời chấm GPS, không đổi fitTrigger.
  nowMs += 15_000;
  await act(async () => geo.emitPosition(10.77575, 106.69952, 12));
  assert.equal(requests.length, 1);
  assert.equal(state.fitTrigger, 1);
  assert.deepEqual(state.origin, { latitude: 10.77575, longitude: 106.69952 });

  // 5. Đủ cooldown 20s nhưng GPS yếu (> 100m) -> bỏ qua auto-reroute và hiện cảnh báo yếu.
  await act(async () => geo.emitPosition(10.7766, 106.6995, 150));
  assert.equal(state.isWeakGps, true);
  assert.equal(requests.length, 1);

  // 6. Tín hiệu tốt trở lại (>= 50m và qua 20s) -> tự động tính lại tuyến, giữ nguyên fitTrigger.
  await act(async () => geo.emitPosition(10.7767, 106.6995, 18));
  assert.equal(requests.length, 2);
  const rerouted = { ...baseRoute, distance_m: 980, duration_s: 120 };
  await respond(requests[1], { success: true, data: rerouted });
  assert.deepEqual(state.route, rerouted);
  assert.equal(state.fitTrigger, 1);

  // 7. Lượt auto-reroute gặp lỗi tạm thời (504) -> giữ nguyên tuyến cũ và báo cảnh báo nhẹ.
  nowMs += 25_000;
  await act(async () => geo.emitPosition(10.7775, 106.6995, 15));
  assert.equal(requests.length, 3);
  await respond(requests[2], { message: "Timeout" }, 504);
  assert.deepEqual(state.route, rerouted);
  assert.match(state.warning, /giữ tuyến gần nhất/i);
  assert.equal(state.error, "");

  // 8. Căn giữa tuyến và Tính lại tuyến thủ công.
  await act(async () => state.recenterRoute());
  assert.equal(state.fitTrigger, 2);
  await act(async () => state.recalculateRoute());
  assert.equal(requests.length, 4);
  await respond(requests[3], { success: true, data: rerouted });
  assert.equal(state.fitTrigger, 3);

  // 9. Đổi Điểm giao hàng khi đang loading: hủy request cũ, không kẹt status loading, rồi tính tuyến điểm mới.
  await act(async () => state.recalculateRoute());
  assert.equal(requests.length, 5);
  assert.equal(state.status, "loading");
  await renderHook({ orderId: 101, destination: undefined, isOrderRetained: true });
  await act(async () => Promise.resolve());
  assert.equal(requests[4].signal.aborted, true);
  assert.equal(state.status, "idle");

  await renderHook({ orderId: 101, destination: destB, isOrderRetained: true });
  await act(async () => Promise.resolve());
  assert.equal(requests.length, 6);
  assert.deepEqual(requests[5].body.destination, destB);
  const routeB = { ...baseRoute, distance_m: 1500 };
  await respond(requests[5], { success: true, data: routeB });
  assert.equal(state.fitTrigger, 4);

  // 10. Bấm Nhận đơn khi request tuyến đầu ĐANG loading (destA -> undefined -> destA) -> tự gọi lại khi có destA.
  await act(async () => state.recalculateRoute());
  assert.equal(requests.length, 7);
  assert.equal(state.status, "loading");
  await renderHook({ orderId: 101, destination: undefined, isOrderRetained: true });
  await act(async () => Promise.resolve());
  assert.equal(requests[6].signal.aborted, true);
  await renderHook({ orderId: 101, destination: destB, isOrderRetained: true });
  await act(async () => Promise.resolve());
  // Vì trước đó vừa abort ở bước trên (và routeB đã có từ bước 9, test case mới trên order 104 cho initial loading).
  assert.equal(state.isTracking, true);
  assert.equal(geo.activeWatches.size, 1);

  // 10b. Bấm Nhận đơn giữa lúc request tuyến đầu ĐANG loading (route === null) -> giữ GPS và tự tính lại tuyến!
  await renderHook({ orderId: 104, destination: destA, isOrderRetained: true });
  await act(async () => state.startTracking());
  await act(async () => geo.emitPosition(10.7757, 106.6995, 15));
  assert.equal(requests.length, 8);
  assert.equal(state.status, "loading");
  await renderHook({ orderId: 104, destination: undefined, isOrderRetained: true });
  await act(async () => Promise.resolve());
  assert.equal(requests[7].signal.aborted, true);
  await renderHook({ orderId: 104, destination: destA, isOrderRetained: true });
  await act(async () => Promise.resolve());
  assert.equal(requests.length, 9);
  await respond(requests[8], { success: true, data: baseRoute });
  assert.deepEqual(state.route, baseRoute);
  assert.equal(state.isTracking, true);

  // 10c. Lỗi GPS tạm thời sau khi có tuyến -> hiện cảnh báo và tự xóa khi có tọa độ hợp lệ trở lại.
  await act(async () => geo.emitError(2));
  assert.match(state.warning, /giữ tuyến gần nhất/i);
  await act(async () => geo.emitPosition(10.77572, 106.69951, 12));
  assert.equal(state.warning, "");

  // 11. HTTP 422 ("Không tìm thấy tuyến") -> dừng watch, hiện lỗi và cho phép Thử lại (AC-07).
  await act(async () => state.recalculateRoute());
  assert.equal(requests.length, 10);
  await respond(requests[9], { message: "Không tìm thấy tuyến đường giữa vị trí hiện tại và điểm giao." }, 422);
  assert.equal(state.isTracking, false);
  assert.equal(state.route, null);
  assert.equal(geo.activeWatches.size, 0);
  assert.match(state.error, /Không tìm thấy tuyến đường/);

  // 11b. Đơn không còn khả dụng (404) -> dừng watch và báo callback.
  await act(async () => state.startTracking());
  await act(async () => geo.emitPosition(10.7757, 106.6995, 15));
  assert.equal(requests.length, 11);
  await respond(requests[10], { message: "Not found" }, 404);
  assert.equal(unavailableCount, 1);
  assert.equal(state.isTracking, false);
  assert.equal(state.route, null);
  assert.equal(geo.activeWatches.size, 0);

  // 12. Mở đơn khác hoặc từ chối quyền GPS -> dừng watch cũ và đặt trạng thái sạch.
  await renderHook({ orderId: 102, destination: destA, isOrderRetained: true });
  await act(async () => state.startTracking());
  assert.equal(geo.activeWatches.size, 1);
  await act(async () => geo.emitError(1));
  assert.equal(state.isTracking, false);
  assert.match(state.error, /quyền vị trí/i);
  assert.equal(geo.activeWatches.size, 0);

  // 13. Chuyển sang đơn mới khi đang watch -> clearWatch tự động.
  await act(async () => state.startTracking());
  assert.equal(geo.activeWatches.size, 1);
  await renderHook({ orderId: 103, destination: destB, isOrderRetained: true });
  assert.equal(geo.activeWatches.size, 0);
  assert.equal(state.isTracking, false);
});
