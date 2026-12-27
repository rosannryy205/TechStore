import assert from "node:assert/strict";
import { after, afterEach, beforeEach, test } from "node:test";
import { JSDOM } from "jsdom";
import { createServer } from "vite";
import React, { act } from "react";
import { canAccessAdminPath } from "../src/utils/adminTaskAccess.js";

const dom = new JSDOM("<div id='root'></div>", { url: "http://localhost/" });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const { createRoot } = await import("react-dom/client");
const { createMemoryRouter, RouterProvider } = await import("react-router-dom");
const root = createRoot(document.getElementById("root"));
const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: "custom" });
const { AuthProvider } = await vite.ssrLoadModule("/src/contexts/authContext.jsx");

const originalFetch = globalThis.fetch;
const requests = [];
const products = [{ id: 11, name: "Điện thoại mẫu" }, { id: 22, name: "Máy tính bảng" }];
const respond = (request, body, status = 200) => act(async () => {
  request.resolve(Response.json(body, { status }));
});
const findRequest = (pathname) => requests.find(({ url }) => new URL(url).pathname === pathname);
const reviewRequests = () => requests.filter(({ url }) => new URL(url).pathname === "/api/reviews");

beforeEach(() => {
  globalThis.fetch = (url, options) => new Promise((resolve) => requests.push({ url, options, resolve }));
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

async function mount(entry = "/admin/comments") {
  const { default: ReviewManagement } = await vite.ssrLoadModule("/src/pages/admin/reviews/reviewManagement.jsx");
  const router = createMemoryRouter([{ path: "/admin/comments", Component: ReviewManagement }], {
    initialEntries: [entry],
  });
  await act(async () => {
    root.render(React.createElement(AuthProvider, null, React.createElement(RouterProvider, { router })));
  });
  await respond(findRequest("/api/auth/me"), { data: { user: { id: 7, role: "admin" } } });
  return router;
}

function changeValue(element, value) {
  const { set } = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), "value");
  return act(async () => {
    set.call(element, value);
    element.dispatchEvent(new dom.window.Event(element.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
  });
}

test("chỉ Admin có đường dẫn đánh giá trong khu quản trị", () => {
  assert.equal(canAccessAdminPath({ role: "admin" }, "/admin/comments?productId=11"), true);
  for (const user of [null, { role: "customer" }, { role: "shipper" },
    { role: "staff", staff_access_mode: "legacy" },
    { role: "staff", staff_access_mode: "task_roles", staff_task_roles: ["products"] }]) {
    assert.equal(canAccessAdminPath(user, "/admin/comments"), false);
  }
});

test("tìm theo tên hoặc ID, chỉ tải khi chọn và bỏ phản hồi GET sản phẩm cũ", async () => {
  const router = await mount();
  assert.match(document.body.textContent, /Đang tải sản phẩm/);
  await respond(findRequest("/api/admin/products"), { data: products });
  assert.equal(reviewRequests().length, 0);

  const search = document.getElementById("review-product-search");
  const picker = document.getElementById("review-product");
  await changeValue(search, "Máy tính");
  assert.deepEqual([...picker.options].map(({ value }) => value), ["", "22"]);
  await changeValue(search, "11");
  assert.deepEqual([...picker.options].map(({ value }) => value), ["", "11"]);
  assert.equal(reviewRequests().length, 0);

  await changeValue(picker, "11");
  assert.match(document.querySelector('[role="status"]').textContent, /Đang tải đánh giá/);
  const old = reviewRequests().at(-1);
  assert.equal(new URL(old.url).searchParams.get("productId"), "11");
  await changeValue(search, "");
  await changeValue(picker, "22");
  assert.equal(router.state.location.search, "?productId=22");
  assert.equal(old.options.signal.aborted, true);
  await respond(reviewRequests().at(-1), { data: [{ id: 9, status: "approved", content: "Đánh giá mới" }] });
  await respond(old, { data: [{ id: 8, status: "pending", content: "Đánh giá cũ" }] });
  assert.match(document.body.textContent, /Đánh giá mới/);
  assert.match(document.body.textContent, /Đã duyệt/);
  assert.doesNotMatch(document.body.textContent, /Đánh giá cũ/);
  assert.ok(document.querySelector('[aria-label="Trả lời bình luận"]'));
  assert.equal(document.querySelector('[aria-label="Thích bình luận"]'), null);
  assert.equal(document.querySelector("form"), null);
  assert.equal(requests.filter(({ url }) => new URL(url).pathname === "/api/admin/products").length, 1);
});

test("URL trực tiếp khôi phục sản phẩm và cho thử lại khi tải danh sách lỗi", async () => {
  await mount("/admin/comments?productId=22");
  await respond(findRequest("/api/admin/products"), { message: "Không tải được sản phẩm" }, 503);
  assert.match(document.querySelector('[role="alert"]').textContent, /Không tải được sản phẩm/);
  await act(async () => document.querySelector('[role="alert"] button').click());
  await respond(requests.at(-1), { data: products });
  assert.equal(document.getElementById("review-product").value, "22");
  await respond(reviewRequests().at(-1), { message: "Không tải được đánh giá" }, 503);
  assert.match(document.querySelector('[role="alert"]').textContent, /Không thể tải bình luận/);
  const retry = [...document.querySelectorAll("button")].find((button) => button.textContent.trim() === "Thử lại");
  assert.ok(retry);
  await act(async () => retry.click());
  await respond(reviewRequests().at(-1), { data: [] });
  assert.match(document.body.textContent, /Chưa có đánh giá nào/);
});
