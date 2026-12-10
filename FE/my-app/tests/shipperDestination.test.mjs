import assert from "node:assert/strict";
import { after, test } from "node:test";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { createServer } from "vite";

const dom = new JSDOM("<div id='root'></div>", { url: "http://localhost/" });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: "custom" });
const { useShipperDestination } = await vite.ssrLoadModule("/src/hooks/client/useShipperDestination.js");
const root = createRoot(document.getElementById("root"));

after(async () => {
  await act(async () => root.unmount());
  await vite.close();
  dom.window.close();
});

test("đổi đơn bỏ phản hồi cũ, đổi gợi ý và giữ ghim khi nhận đơn", async (t) => {
  const requests = [];
  let state;
  t.mock.method(globalThis, "fetch", (url, options) => new Promise((resolve) => {
    requests.push({ url, signal: options.signal, resolve });
  }));
  function Harness({ order }) {
    state = useShipperDestination(order);
    return null;
  }
  const show = (order) => act(async () => root.render(React.createElement(Harness, { order })));
  const respond = (request, body, status = 200) => act(async () => {
    request.resolve(Response.json(body, { status }));
  });

  const first = { id: 101, address: "Địa chỉ A", order_status: "shipping" };
  const second = { id: 102, address: "Địa chỉ B", order_status: "shipping" };
  await show(first);
  assert.equal(state.isLoading, true);
  await show(second);
  assert.equal(requests[0].signal.aborted, true);
  await respond(requests[0], { success: true, data: { destination: { latitude: 1, longitude: 2 } } });
  assert.equal(state.destination, undefined);
  assert.equal(state.isLoading, true);

  const destination = { latitude: 10.7592, longitude: 106.6759 };
  const candidates = [
    { id: "geocode:1", name: "Điểm đầu", address: "Địa chỉ B1" },
    { id: "geocode:2", name: "Điểm thứ hai", address: "Địa chỉ B2" },
  ];
  await respond(requests[1], { success: true, data: { destination, candidates, selectedCandidate: candidates[0].id } });
  assert.deepEqual(state.destination, destination);
  assert.ok(requests[1].url.endsWith("/102/destination"));

  await act(async () => state.selectCandidate(candidates[1].id));
  assert.deepEqual(state.candidates, candidates);
  assert.equal(state.destination, undefined);
  assert.equal(new URL(requests[2].url).searchParams.get("candidate"), candidates[1].id);
  const otherDestination = { latitude: 10.76, longitude: 106.68 };
  await respond(requests[2], { success: true, data: { destination: otherDestination, candidates, selectedCandidate: candidates[1].id } });

  await show(undefined);
  assert.equal(state.destination, undefined);
  await show({ ...second, order_status: "awaiting_receipt" });
  assert.deepEqual(state.destination, otherDestination);
  assert.equal(state.selectedCandidate, candidates[1].id);
  assert.equal(requests.length, 3);

  await show(first);
  await respond(requests[3], { message: "Thiếu cấu hình" }, 503);
  assert.equal(state.error, "Dịch vụ bản đồ chưa được cấu hình.");
  await act(async () => state.retry());
  assert.equal(state.isLoading, true);
  await respond(requests[4], { success: true, data: { destination: null, candidates: [], selectedCandidate: null } });
  assert.equal(state.destination, null);
  assert.equal(state.error, undefined);

  await show({ id: 103, address: "  " });
  assert.equal(state.isLoading, false);
  assert.equal(requests.length, 5);
});
