import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";

async function renderPage(t, path, fetch, initialPath = "/") {
  const dom = new JSDOM("<div id='root'></div>", { url: `http://localhost${initialPath}`, pretendToBeVisual: true });
  dom.window.scrollTo = () => {};
  const originalFormData = globalThis.FormData;
  const originalRequestAnimationFrame = globalThis.requestAnimationFrame;
  const originalCancelAnimationFrame = globalThis.cancelAnimationFrame;
  globalThis.requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window);
  globalThis.cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(dom.window);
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
    globalThis.requestAnimationFrame = originalRequestAnimationFrame;
    globalThis.cancelAnimationFrame = originalCancelAnimationFrame;
  });

  t.mock.method(globalThis, "fetch", fetch);
  const { default: Page } = await vite.ssrLoadModule(path);
  await act(async () => root.render(path === "/src/App.jsx" ? React.createElement(Page) : React.createElement(MemoryRouter, null, React.createElement(Page))));
  return container;
}

test("chỉ gửi hồ sơ chờ duyệt khi email khớp với email đã nhận mã", async (t) => {
  const requests = [];
  const container = await renderPage(t, "/src/pages/admin/internalRegisterPreview.jsx", async (url, options) => {
    const path = new URL(url).pathname;
    requests.push({ path, body: JSON.parse(options.body) });
    return path.endsWith("/send-code")
      ? Response.json({ success: true, data: { sent: true } })
      : Response.json({ success: true, data: { id: 21 } }, { status: 201 });
  });

  const profile = { name: "Lan Nguyễn", phone: "0912345678", address: "Hà Nội", email: "lan.ops@example.test", password: "Lan@2026Example", code: "123456" };
  for (const [name, value] of Object.entries(profile)) {
    container.querySelector(`[name=${name}]`).value = value;
  }
  const email = container.querySelector("[name=email]");
  const send = [...container.querySelectorAll("button")].find((button) => button.textContent === "Gửi mã");
  await act(async () => send.click());
  assert.deepEqual(requests, [{ path: "/api/admin/auth/register/send-code", body: { email: profile.email } }]);
  assert.equal(document.activeElement, container.querySelector("[name=code]"));
  document.activeElement.value = profile.code;

  email.value = "other@example.test";
  const submit = container.querySelector("button[type=submit]");
  await act(async () => submit.click());
  assert.equal(requests.length, 1);

  email.value = profile.email;
  await act(async () => submit.click());
  assert.deepEqual(requests[1], { path: "/api/admin/auth/register", body: profile });
  assert.match(container.textContent, /chờ phê duyệt/);
  assert.equal(container.querySelector("[name=password]"), null);
});

test("báo mã OTP sai và yêu cầu gửi mã mới khi đã hết lượt thử", async (t) => {
  const submissions = [];
  const container = await renderPage(t, "/src/pages/admin/internalRegisterPreview.jsx", async (url, options) => {
    if (new URL(url).pathname.endsWith("/send-code")) return Response.json({ data: { sent: true } });
    submissions.push(JSON.parse(options.body).code);
    if (submissions.length === 1) {
      return Response.json({ code: "INVALID_VERIFICATION_CODE", message: "Verification code is invalid or expired" }, { status: 400 });
    }
    if (submissions.length === 2) {
      return Response.json({ code: "OTP_ATTEMPTS_EXCEEDED", message: "Bạn đã thử quá nhiều lần. Vui lòng yêu cầu mã mới." }, { status: 429 });
    }
    return Response.json({ data: { id: 21 } }, { status: 201 });
  });
  const profile = { name: "Lan Nguyễn", phone: "0912345678", address: "Hà Nội", email: "lan.ops@example.test", password: "Lan@2026Example" };
  for (const [name, value] of Object.entries(profile)) {
    container.querySelector(`[name=${name}]`).value = value;
  }
  const send = [...container.querySelectorAll("button")].find((button) => button.textContent === "Gửi mã");
  const code = container.querySelector("[name=code]");
  const submit = container.querySelector("button[type=submit]");
  await act(async () => send.click());
  code.value = "123456";
  await act(async () => submit.click());
  assert.match(container.querySelector('[role="alert"]').textContent, /Mã xác thực không hợp lệ hoặc đã hết hạn/);

  code.value = "234567";
  await act(async () => submit.click());
  assert.match(container.querySelector('[role="alert"]').textContent, /yêu cầu mã mới/);

  await act(async () => submit.click());
  assert.deepEqual(submissions, ["123456", "234567"]);
  await act(async () => send.click());
  assert.equal(code.value, "");
  code.value = "654321";
  await act(async () => submit.click());
  assert.deepEqual(submissions, ["123456", "234567", "654321"]);
  assert.match(container.textContent, /chờ phê duyệt/);
});

test("quản trị viên mở chi tiết và chỉ gửi một lần yêu cầu duyệt hồ sơ Staff", async (t) => {
  const pending = { id: 21, name: "Lan Nguyễn", email: "lan.ops@example.test", created_at: "2026-12-20T10:00:00Z" };
  const approvals = [];
  let resolveApproval;
  const container = await renderPage(t, "/src/pages/admin/deliveryAccess.jsx", async (url, options) => {
    const path = new URL(url).pathname;
    if (path === "/api/admin/users/pending") return Response.json({ success: true, data: [pending] });
    if (path === "/api/admin/users/pending/21") {
      return Response.json({ success: true, data: { ...pending, phone: "0912345678", address: "Hà Nội" } });
    }
    if (path === "/api/admin/users/pending/21/approve") {
      assert.equal(options.method, "POST");
      approvals.push(JSON.parse(options.body));
      return new Promise((resolve) => { resolveApproval = resolve; });
    }
    assert.fail(`Unexpected request: ${path}`);
  });

  const findButton = (label) => [...container.querySelectorAll("button")].find((button) => button.textContent.trim() === label);
  assert.match(container.textContent, /Chờ phê duyệt.*Lan Nguyễn/s);
  assert.doesNotMatch(container.textContent, /0912345678|Hà Nội/);
  await act(async () => findButton("Xem hồ sơ").click());
  assert.match(container.textContent, /0912345678.*Hà Nội/s);

  await act(async () => container.querySelector("[name=role][value=staff]").click());
  const approve = findButton("Xác nhận phê duyệt");
  assert.equal(approve.disabled, true);
  await act(async () => container.querySelector("[name=staff_task_roles][value=orders]").click());
  await act(async () => container.querySelector("[name=staff_task_roles][value=products]").click());
  await act(async () => {
    approve.click();
    approve.click();
  });
  assert.deepEqual(approvals, [{ role: "staff", staff_task_roles: ["orders", "products"] }]);
  await act(async () => resolveApproval(Response.json({ success: true, data: { ...pending, role: "staff", status: 1, can_approve_orders: true } })));
  assert.match(container.textContent, /Đã phê duyệt.*Không có hồ sơ chờ phê duyệt/s);
  assert.doesNotMatch(container.textContent, /0912345678|Hà Nội/);
});

test("phản hồi chi tiết đến muộn không đổi hồ sơ đang xem, hồ sơ đã duyệt ở phiên khác được dọn khỏi danh sách", async (t) => {
  const first = { id: 21, name: "Lan Nguyễn", email: "lan.ops@example.test" };
  const second = { id: 22, name: "Minh Nguyễn", email: "minh.ops@example.test" };
  let resolveFirst;
  const container = await renderPage(t, "/src/pages/admin/deliveryAccess.jsx", async (url, options) => {
    switch (new URL(url).pathname) {
      case "/api/admin/users/pending":
        return Response.json({ data: [first, second] });
      case "/api/admin/users/pending/21":
        return new Promise((resolve) => { resolveFirst = resolve; });
      case "/api/admin/users/pending/22":
        return Response.json({ data: { ...second, phone: "0911111111", address: "Huế" } });
      case "/api/admin/users/pending/22/approve":
        assert.deepEqual(JSON.parse(options.body), { role: "shipper", can_approve_orders: false });
        return Response.json({ message: "Hồ sơ đã được xử lý" }, { status: 409 });
      default:
        assert.fail(`Unexpected request: ${url}`);
    }
  });

  await act(async () => container.querySelector(`[aria-label="Xem hồ sơ ${first.email}"]`).click());
  await act(async () => container.querySelector(`[aria-label="Xem hồ sơ ${second.email}"]`).click());
  await act(async () => resolveFirst(Response.json({ data: { ...first, address: "Hà Nội" } })));
  assert.match(container.textContent, /Hồ sơ của Minh Nguyễn.*Huế/s);
  assert.doesNotMatch(container.textContent, /Hồ sơ của Lan Nguyễn|Hà Nội/);

  await act(async () => container.querySelector("[name=role][value=shipper]").click());
  const approve = [...container.querySelectorAll("button")].find((button) => button.textContent.trim() === "Xác nhận phê duyệt");
  await act(async () => approve.click());
  assert.match(container.textContent, /Hồ sơ đã được xử lý ở phiên khác/);
  assert.doesNotMatch(container.textContent, /Minh Nguyễn|0911111111|Huế/);
  assert.equal(document.activeElement.textContent.trim(), "Chờ phê duyệt");
});

test("chuyển Staff M2 sang vai trò tác vụ cần xác nhận và có thể thu hồi toàn bộ vai trò", async (t) => {
  const updates = [];
  const staff = {
    id: 35, name: "Nhân viên M2", role: "staff", status: 1, email: "m2@example.test",
    staff_access_mode: "m2", staff_task_roles: null, can_approve_orders: true,
  };
  const container = await renderPage(t, "/src/pages/admin/deliveryAccess.jsx", async (url, options) => {
    switch (new URL(url).pathname) {
      case "/api/admin/users/pending": return Response.json({ data: [] });
      case "/api/admin/users/delivery-access": return Response.json({ data: staff });
      case "/api/admin/users/35/staff-roles": {
        assert.equal(options.method, "PUT");
        const request = JSON.parse(options.body);
        updates.push(request);
        return Response.json({ data: { ...staff, staff_access_mode: "task_roles", ...request } });
      }
      default: throw new Error(`Unexpected URL: ${url}`);
    }
  });
  const button = (label) => [...container.querySelectorAll("button")].find((item) => item.textContent.trim() === label);
  container.querySelector("[name=email]").value = staff.email;
  await act(async () => button("Tìm tài khoản").click());
  assert.match(container.textContent, /Hiện được duyệt đơn, chưa được hủy đơn/);
  const orders = () => container.querySelector("[name=staff_task_roles][value=orders]");
  assert.equal(orders().checked, false);
  await act(async () => orders().click());
  await act(async () => button("Lưu vai trò tác vụ").click());
  assert.deepEqual(updates, []);
  await act(async () => button("Xác nhận chuyển và lưu").click());
  assert.deepEqual(updates, [{ staff_task_roles: ["orders"] }]);
  assert.equal(orders().checked, true);
  await act(async () => orders().click());
  await act(async () => button("Lưu vai trò tác vụ").click());
  assert.deepEqual(updates[1], { staff_task_roles: [] });
});

test("Staff giữ tác vụ khi tải lại quyền gặp lỗi tạm thời và từ chối dữ liệu vai trò sai kiểu", async (t) => {
  let staffRoles = ["inventory"];
  let isNetworkError = false;
  const container = await renderPage(t, "/src/App.jsx", async (url) => {
    if (new URL(url).pathname !== "/api/auth/me") throw new Error(`Unexpected URL: ${url}`);
    if (isNetworkError) return Response.json({}, { status: 503 });
    return Response.json({ data: { user: { id: 35, role: "staff", staff_access_mode: "task_roles", staff_task_roles: staffRoles } } });
  }, "/admin/products/categories");

  assert.equal(window.location.pathname, "/admin/products/inventory");
  assert.ok(container.querySelector('a[href="/admin/products/inventory"]'));
  assert.equal(container.querySelector('a[href="/admin/products/categories"], a[href="/admin/dashboard"], a[href="/admin/customers/roles"]'), null);

  isNetworkError = true;
  await act(async () => window.dispatchEvent(new window.Event("focus")));
  assert.equal(window.location.pathname, "/admin/products/inventory");

  isNetworkError = false;
  staffRoles = "inventory";
  await act(async () => window.dispatchEvent(new window.Event("focus")));
  assert.equal(window.location.pathname, "/admin");
  assert.match(container.textContent, /Chưa có vai trò tác vụ/);
});

test("403 tác vụ thay lượt đọc quyền đang chờ và đưa Staff về trang trống", async (t) => {
  let sessionReads = 0;
  let resolveStaleSession;
  let resolveForbidden;
  const session = (staffRoles) =>
    Response.json({ data: { user: { id: 36, role: "staff", staff_access_mode: "task_roles", staff_task_roles: staffRoles } } });
  const container = await renderPage(t, "/src/App.jsx", async (url) => {
    switch (new URL(url).pathname) {
      case "/api/auth/me":
        sessionReads += 1;
        if (sessionReads === 1) return session(["variant_attributes"]);
        if (sessionReads === 2) return new Promise((resolve) => { resolveStaleSession = resolve; });
        return session([]);
      case "/api/admin/variant-attributes":
        return new Promise((resolve) => { resolveForbidden = resolve; });
      default: throw new Error(`Unexpected URL: ${url}`);
    }
  }, "/admin/products/attributes");

  await act(async () => window.dispatchEvent(new window.Event("focus")));
  await act(async () => window.dispatchEvent(new window.Event("focus")));
  assert.equal(sessionReads, 2);
  await act(async () => resolveForbidden(Response.json({ code: "STAFF_TASK_FORBIDDEN" }, { status: 403 })));
  await act(async () => resolveStaleSession(session(["variant_attributes"])));
  assert.equal(sessionReads, 3);
  assert.equal(window.location.pathname, "/admin");
  assert.match(container.textContent, /Chưa có vai trò tác vụ/);
});
