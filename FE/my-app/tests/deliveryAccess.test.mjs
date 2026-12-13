import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { createServer } from "vite";

test("tra cứu mới xóa tài khoản và xác nhận cấp Shipper cũ ngay cả khi API trả 404", async (t) => {
  const dom = new JSDOM("<div id='root'></div>", { url: "http://localhost/" });
  const originalFormData = globalThis.FormData;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.FormData = dom.window.FormData;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import("react-dom/client");
  const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: "custom" });
  const container = document.getElementById("root");
  const root = createRoot(container);

  t.after(async () => {
    await act(async () => root.unmount());
    await vite.close();
    dom.window.close();
    globalThis.FormData = originalFormData;
  });

  const requests = [];
  t.mock.method(globalThis, "fetch", (url) => new Promise((resolve) => requests.push({ url, resolve })));
  const { default: DeliveryAccess } = await vite.ssrLoadModule("/src/pages/admin/deliveryAccess.jsx");
  await act(async () => root.render(React.createElement(DeliveryAccess)));

  const input = container.querySelector("input");
  const submit = container.querySelector("button[type=submit]");
  const resultStatus = container.querySelector('[role="status"]');
  const customer = { id: 17, name: "Khách thử nghiệm", email: "linh@example.test", role: "customer", status: 1 };
  input.value = customer.email;
  await act(async () => submit.click());
  await act(async () => requests[0].resolve(Response.json({ data: customer })));

  const grantButton = [...container.querySelectorAll("button")].find((button) => button.textContent.trim() === "Cấp vai trò Shipper");
  await act(async () => grantButton.click());
  assert.match(container.textContent, /Xác nhận cấp vai trò Shipper/);

  input.value = "khong-co@example.test";
  await act(async () => submit.click());
  assert.equal(new URL(requests[1].url).searchParams.get("email"), "khong-co@example.test");
  assert.equal(submit.disabled, true);
  assert.match(container.textContent, /Đang tìm tài khoản/);
  assert.doesNotMatch(container.textContent, /Khách thử nghiệm|Xác nhận cấp vai trò Shipper/);

  await act(async () => requests[1].resolve(Response.json({}, { status: 404 })));
  assert.equal(container.querySelector('[role="status"]'), resultStatus);
  assert.match(resultStatus.textContent, /Không tìm thấy tài khoản/);
  assert.doesNotMatch(container.textContent, /Khách thử nghiệm|Xác nhận cấp vai trò Shipper/);
  assert.equal(submit.disabled, false);
  assert.equal(document.activeElement, input);
});
