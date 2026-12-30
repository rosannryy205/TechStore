import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { createServer } from "vite";

test("tra cứu thay thế xác nhận cũ và thu hồi Shipper nội bộ sau khi xử lý đơn đang mở", async (t) => {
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
  let pendingReads = 0;
  t.mock.method(globalThis, "fetch", (url, options) => {
    if (new URL(url).pathname === "/api/admin/users/pending") {
      pendingReads += 1;
      return Promise.resolve(Response.json({ data: [] }));
    }
    return new Promise((resolve) => requests.push({ url, options, resolve }));
  });
  const { default: DeliveryAccess } = await vite.ssrLoadModule("/src/pages/admin/deliveryAccess.jsx");
  await act(async () => root.render(React.createElement(DeliveryAccess)));

  const input = container.querySelector("input");
  const submit = container.querySelector("button[type=submit]");
  const resultPanel = container.querySelector('[aria-labelledby="access-result-heading"]');
  const resultStatus = resultPanel.querySelector('[role="status"]');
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
  assert.equal(resultPanel.querySelector('[role="status"]'), resultStatus);
  assert.match(resultStatus.textContent, /Không tìm thấy tài khoản/);
  assert.doesNotMatch(container.textContent, /Khách thử nghiệm|Xác nhận cấp vai trò Shipper/);
  assert.equal(submit.disabled, false);
  assert.equal(document.activeElement, input);

  input.value = customer.email;
  await act(async () => submit.click());
  await act(async () => requests[2].resolve(Response.json({
    data: { ...customer, role: "shipper", shipper_revoke_target: "pending_internal" },
  })));
  const revokeButton = [...resultPanel.querySelectorAll("button")]
    .find((button) => button.textContent.trim() === "Thu hồi quyền Shipper");
  await act(async () => revokeButton.click());
  const form = resultPanel.querySelector("form");
  const cancel = form.querySelector("button[type=button]");
  assert.equal(document.activeElement, cancel);
  assert.match(form.textContent, /Chờ phê duyệt nội bộ/);
  await act(async () => cancel.click());
  assert.equal(document.activeElement.textContent.trim(), "Thu hồi quyền Shipper");
  await act(async () => document.activeElement.click());

  const reason = resultPanel.querySelector("textarea");
  const confirm = resultPanel.querySelector("button[type=submit]");
  reason.value = "   ";
  await act(async () => confirm.click());
  assert.match(resultPanel.textContent, /1 đến 500 ký tự/);
  assert.equal(requests.length, 3);
  reason.value = "  Kết thúc phân công  ";
  await act(async () => {
    confirm.click();
    confirm.click();
  });
  assert.equal(requests.length, 4);
  assert.equal(new URL(requests[3].url).pathname, "/api/admin/users/17/shipper/revoke");
  assert.equal(requests[3].options.method, "POST");
  assert.deepEqual(JSON.parse(requests[3].options.body), { reason: "Kết thúc phân công" });
  await act(async () => requests[3].resolve(Response.json({
    code: "SHIPPER_ACTIVE_ORDERS", active_order_count: 2,
  }, { status: 409 })));
  assert.match(resultPanel.textContent, /Còn 2 đơn/);
  assert.equal(reason.value, "  Kết thúc phân công  ");

  await act(async () => confirm.click());
  await act(async () => requests[4].resolve(Response.json({
    data: { ...customer, role: "pending_internal", status: 2 },
  })));
  assert.match(resultPanel.textContent, /Chờ phê duyệt/);
  assert.match(resultPanel.textContent, /Chưa cấp vai trò/);
  assert.match(resultStatus.textContent, /Đã thu hồi quyền Shipper/);
  assert.equal(resultPanel.querySelector("form"), null);
  assert.equal(document.activeElement.id, "access-result-heading");
  assert.equal(pendingReads, 2);

  await act(async () => submit.click());
  await act(async () => requests[5].resolve(Response.json({
    data: { ...customer, role: "shipper", status: 0, shipper_revoke_target: null },
  })));
  assert.match(resultPanel.textContent, /Đã khóa/);
  assert.match(resultPanel.textContent, /Chỉ có thể thu hồi quyền của Shipper đang hoạt động/);
  assert.equal(resultPanel.querySelector("button"), null);

  await act(async () => submit.click());
  await act(async () => requests[6].resolve(Response.json({
    data: { ...customer, role: "shipper", shipper_revoke_target: "customer" },
  })));
  await act(async () => resultPanel.querySelector("button").click());
  assert.match(resultPanel.textContent, /Khách hàng đang hoạt động/);
  resultPanel.querySelector("textarea").value = "Kết thúc phân công";
  await act(async () => resultPanel.querySelector("button[type=submit]").click());
  await act(async () => requests[7].resolve(Response.json({ code: "SHIPPER_REVOKE_CONFLICT" }, { status: 409 })));
  assert.match(container.textContent, /Vui lòng tra cứu lại/);
  assert.equal(resultPanel.querySelector("form"), null);
  assert.equal(document.activeElement, input);
});
