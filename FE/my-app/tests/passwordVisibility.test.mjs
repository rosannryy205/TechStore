import assert from "node:assert/strict";
import { after, afterEach, beforeEach, test } from "node:test";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";

const dom = new JSDOM('<div id="root"></div>', { url: "http://localhost/" });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const { createRoot } = await import("react-dom/client");
const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: "custom" });
const { default: AuthModal } = await vite.ssrLoadModule("/src/components/authModal.jsx");
const { AuthModalProvider, useAuthModal } = await vite.ssrLoadModule("/src/contexts/authModalContext.jsx");
const { AuthProvider } = await vite.ssrLoadModule("/src/contexts/authContext.jsx");
const root = createRoot(document.getElementById("root"));
const originalFetch = globalThis.fetch;
const requests = [];

function AuthPage() {
  const { openLogin } = useAuthModal();
  return React.createElement(
    React.Fragment,
    null,
    React.createElement("button", { onClick: openLogin }, "Mở đăng nhập"),
    React.createElement(AuthModal),
  );
}

async function clickButton(name) {
  const button = Array.from(document.querySelectorAll("button")).find(
    (candidate) => (candidate.getAttribute("aria-label") ?? candidate.textContent.trim()) === name,
  );
  assert.ok(button, `Không tìm thấy nút ${name}`);
  await act(async () => button.click());
}

async function enterValue(inputId, value) {
  const input = document.getElementById(inputId);
  const { set } = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value");
  await act(async () => {
    set.call(input, value);
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
}

beforeEach(async () => {
  globalThis.fetch = async (url, options) => {
    if (options?.method === "POST") requests.push({ url, body: JSON.parse(options.body) });
    return Response.json({ message: "Phản hồi kiểm thử" }, { status: 400 });
  };

  await act(async () => {
    root.render(React.createElement(
      MemoryRouter,
      null,
      React.createElement(AuthProvider, null,
        React.createElement(AuthModalProvider, null, React.createElement(AuthPage)),
      ),
    ));
  });
  await clickButton("Mở đăng nhập");
});

afterEach(async () => {
  await act(async () => root.render(null));
  globalThis.fetch = originalFetch;
  requests.length = 0;
});

after(async () => {
  await act(async () => root.unmount());
  await vite.close();
  dom.window.close();
});

test("Mật khẩu đăng nhập có thể hiện và ẩn, giữ giá trị và chỉ gửi khi bấm Login", async () => {
  const input = document.getElementById("login-password");
  assert.equal(input.type, "password");
  await enterValue("login-email", "test@example.com");
  await enterValue("login-password", "Demo!123");

  await clickButton("Hiện mật khẩu");
  assert.equal(input.type, "text");
  assert.equal(input.value, "Demo!123");
  await clickButton("Ẩn mật khẩu");
  assert.equal(input.type, "password");
  assert.equal(input.value, "Demo!123");
  assert.deepEqual(requests, []);

  await clickButton("Hiện mật khẩu");
  await clickButton("Login");
  assert.equal(requests.length, 1);
  assert.ok(requests[0].url.endsWith("/api/auth/login"));
  assert.deepEqual(requests[0].body, { email: "test@example.com", password: "Demo!123" });
});

test("Hai ô đăng ký hiển thị độc lập và vẫn kiểm tra mật khẩu xác nhận", async () => {
  await clickButton("Register now");
  const password = document.getElementById("register-password");
  const confirmation = document.getElementById("register-confirm-password");
  assert.equal(password.type, "password");
  assert.equal(confirmation.type, "password");

  await clickButton("Hiện mật khẩu");
  assert.equal(password.type, "text");
  assert.equal(password.value, "");
  assert.equal(confirmation.type, "password");
  await clickButton("Hiện mật khẩu xác nhận");
  assert.equal(password.type, "text");
  assert.equal(confirmation.type, "text");

  await enterValue("register-email", "test@example.com");
  await enterValue("register-password", "Demo!123");
  await enterValue("register-confirm-password", "Demo!456");
  await enterValue("register-verify-code", "123456");
  await clickButton("Ẩn mật khẩu");
  assert.equal(password.type, "password");
  assert.equal(password.value, "Demo!123");
  assert.equal(confirmation.type, "text");
  await clickButton("Ẩn mật khẩu xác nhận");
  assert.equal(confirmation.type, "password");
  assert.equal(confirmation.value, "Demo!456");
  assert.deepEqual(requests, []);

  await clickButton("Register");
  assert.match(document.body.textContent, /Password mismatch/);
  assert.deepEqual(requests, []);

  await enterValue("register-confirm-password", "Demo!123");
  await clickButton("Hiện mật khẩu xác nhận");
  await clickButton("Register");
  assert.equal(requests.length, 1);
  assert.ok(requests[0].url.endsWith("/api/register"));
  assert.deepEqual(requests[0].body, { email: "test@example.com", password: "Demo!123", code: "123456" });
});

test("gửi mã đăng ký giữ cookie và báo lỗi khi phản hồi sai hợp đồng", async (t) => {
  const responses = [new Response("<html>Proxy fallback</html>"), Response.json({}), new Response(null, { status: 204 })];
  const request = t.mock.method(globalThis, "fetch", async () => responses.shift());
  await clickButton("Register now");
  await enterValue("register-email", "test@example.com");
  await clickButton("Send Code");

  const [url, options] = request.mock.calls[0].arguments;
  assert.ok(url.endsWith("/api/register/send-code"));
  assert.equal(options.credentials, "include");
  assert.equal(new Headers(options.headers).get("content-type"), "application/json");
  assert.deepEqual(JSON.parse(options.body), { email: "test@example.com" });
  assert.match(document.querySelector('[role="alert"]').textContent, /Send code failed.*Phản hồi API không hợp lệ/);
  for (let retry = 0; retry < 2; retry++) {
    await clickButton("Send Code");
    assert.match(document.querySelector('[role="alert"]').textContent, /Send code failed.*Phản hồi API không hợp lệ/);
  }
  assert.equal(request.mock.callCount(), 3);
});

test("Mật khẩu được che khi mở lại modal hoặc quay lại form", async () => {
  await enterValue("login-password", "Demo!123");
  await clickButton("Hiện mật khẩu");
  await clickButton("Đóng");
  const closedToggle = document.querySelector('button[aria-controls="login-password"]');
  closedToggle.focus();
  assert.ok(document.activeElement !== closedToggle, "Nút ẩn/hiện phải bỏ qua focus khi modal đóng");

  await clickButton("Mở đăng nhập");
  const password = document.getElementById("login-password");
  assert.equal(password.type, "password");
  assert.equal(password.value, "Demo!123");

  await clickButton("Hiện mật khẩu");
  await clickButton("Register now");
  assert.equal(document.getElementById("register-password").type, "password");
  assert.equal(document.getElementById("register-confirm-password").type, "password");
  await clickButton("Hiện mật khẩu xác nhận");
  await clickButton("Login now");
  assert.equal(document.getElementById("login-password").type, "password");
  await clickButton("Register now");
  assert.equal(document.getElementById("register-confirm-password").type, "password");
});
