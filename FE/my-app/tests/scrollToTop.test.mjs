import assert from "node:assert/strict";
import { after, afterEach, beforeEach, test } from "node:test";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import { createServer } from "vite";

const dom = new JSDOM('<div id="root"></div>', { url: "http://localhost/contact" });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Event = dom.window.Event;
globalThis.requestAnimationFrame = (cb) => setTimeout(() => cb(Date.now()), 0);
globalThis.cancelAnimationFrame = (id) => clearTimeout(id);
dom.window.requestAnimationFrame = globalThis.requestAnimationFrame;
dom.window.cancelAnimationFrame = globalThis.cancelAnimationFrame;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: "custom" });
const { default: App } = await vite.ssrLoadModule("/src/App.jsx");
const { default: ScrollToTop } = await vite.ssrLoadModule("/src/components/common/scrollToTop.js");

const rootElement = document.getElementById("root");
const root = createRoot(rootElement);
const originalFetch = globalThis.fetch;
const originalScrollTo = dom.window.scrollTo;
const originalMatchMedia = dom.window.matchMedia;

let scrollCalls = [];
let currentScrollY = 0;
let mockUser = null;

function setScrollY(value) {
  currentScrollY = value;
  Object.defineProperty(dom.window, "scrollY", {
    configurable: true,
    writable: true,
    value,
  });
}

beforeEach(() => {
  scrollCalls = [];
  setScrollY(0);
  mockUser = null;

  dom.window.scrollTo = (arg1, arg2) => {
    if (typeof arg1 === "object" && arg1 !== null) {
      scrollCalls.push(arg1);
      setScrollY(arg1.top ?? 0);
    } else {
      scrollCalls.push({ left: arg1, top: arg2 });
      setScrollY(arg2 ?? 0);
    }
  };

  dom.window.matchMedia = () => ({
    matches: false,
    media: "",
    addEventListener: () => {},
    removeEventListener: () => {},
  });

  globalThis.fetch = async (url) => {
    const target = String(url);
    if (target.includes("/api/auth/me")) {
      return Response.json({ data: { user: mockUser } }, { status: mockUser ? 200 : 401 });
    }
    if (target.includes("/api/products")) {
      return Response.json({ success: true, data: [], total: 0, page: 1, totalPages: 1 }, { status: 200 });
    }
    if (target.includes("/api/orders")) {
      return Response.json(
        { success: true, data: [], total: 0, page: 1, totalPages: 1, countsByStatus: {} },
        { status: 200 },
      );
    }
    return Response.json({ success: true, data: [] }, { status: 200 });
  };
});

afterEach(async () => {
  await act(async () => root.render(null));
  globalThis.fetch = originalFetch;
  dom.window.scrollTo = originalScrollTo;
  dom.window.matchMedia = originalMatchMedia;
});

after(async () => {
  await act(async () => root.unmount());
  await vite.close();
  dom.window.close();
});

const flush = () => act(() => new Promise((resolve) => setTimeout(resolve, 40)));

async function mountApp(path) {
  dom.window.history.replaceState(null, "", path);
  await act(async () => {
    root.render(React.createElement(App));
  });
  await flush();
}

async function clickLink(selector) {
  const link = document.querySelector(selector);
  assert.ok(link, `tìm thấy link ${selector}`);
  await act(async () => {
    link.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true, cancelable: true }));
  });
  await flush();
}

function assertInstantTopScroll() {
  assert.equal(currentScrollY, 0);
  assert.deepEqual(scrollCalls.at(-1), { top: 0, left: 0, behavior: "instant" });
}

async function mountScrollMemoryRouter(initialEntry) {
  let nav;
  function Probe() {
    nav = useNavigate();
    return null;
  }

  await act(async () => {
    root.render(
      React.createElement(
        MemoryRouter,
        { initialEntries: [initialEntry] },
        React.createElement(ScrollToTop),
        React.createElement(Routes, null, React.createElement(Route, { path: "*", element: React.createElement(Probe) })),
      ),
    );
  });

  return (to) => act(async () => nav(to));
}

test("giao diện khách: chuyển trang từ link ở footer tự động cuộn lên đầu trang tức thì", async () => {
  await mountApp("/contact");
  setScrollY(1800);
  scrollCalls.length = 0;

  await clickLink('#site-footer a[href="/privacy"]');

  assert.equal(dom.window.location.pathname, "/privacy");
  assertInstantTopScroll();

  // Chờ gate loading của MainLayout kết thúc (1500ms) để chắc chắn không rơi xuống Footer.
  await act(() => new Promise((resolve) => setTimeout(resolve, 1600)));
  assert.equal(currentScrollY, 0);
});

test("giao diện admin: chuyển trang từ sidebar, Back và footer admin tự động cuộn lên đầu trang", async () => {
  mockUser = { id: 1, name: "Quản trị", role: "admin" };
  await mountApp("/admin/orders");
  setScrollY(1400);
  scrollCalls.length = 0;

  await clickLink('a[href="/admin/orders?status=processing"]');
  assert.equal(dom.window.location.pathname + dom.window.location.search, "/admin/orders?status=processing");
  assertInstantTopScroll();

  setScrollY(950);
  scrollCalls.length = 0;
  await act(async () => {
    dom.window.history.back();
  });
  await flush();
  assert.equal(dom.window.location.pathname + dom.window.location.search, "/admin/orders");
  assertInstantTopScroll();

  setScrollY(1200);
  scrollCalls.length = 0;
  await clickLink('#admin-footer a[href="/admin/settings/general"]');
  assert.equal(dom.window.location.pathname, "/admin/settings/general");
  assertInstantTopScroll();
});

test("cùng route /products: link footer cuộn lên đầu trang, còn đổi filter nội trang không cuộn nhảy", async () => {
  await mountApp("/products?cate=iphone");
  setScrollY(500);
  scrollCalls.length = 0;

  const saleCheckbox = document.querySelector('input[type="checkbox"]');
  assert.ok(saleCheckbox, "tìm thấy control lọc trong ProductFilter");
  await act(async () => {
    saleCheckbox.click();
  });
  await flush();
  assert.equal(currentScrollY, 500);

  setScrollY(1900);
  scrollCalls.length = 0;
  await clickLink('#site-footer a[href="/products"]');

  assert.equal(dom.window.location.pathname, "/products");
  assertInstantTopScroll();
});

test("cùng route /product_detail: đổi sản phẩm qua query tự động cuộn lên đầu trang", async () => {
  const navigateTo = await mountScrollMemoryRouter("/product_detail?id=1");
  setScrollY(1600);
  scrollCalls.length = 0;

  await navigateTo("/product_detail?id=2");
  assertInstantTopScroll();
});

test("shipper giữ nguyên xử lý ?order và cuộn đầu trang khi rời sang giao diện khác", async () => {
  const navigateTo = await mountScrollMemoryRouter("/shipper?scope=available");
  setScrollY(450);
  scrollCalls.length = 0;

  await navigateTo("/shipper?scope=available&order=5");
  assert.equal(currentScrollY, 450);
  assert.equal(scrollCalls.length, 0);

  await navigateTo("/");
  assertInstantTopScroll();
});

test("fallback scrollTo tạm tắt smooth-scroll khi trình duyệt không hỗ trợ behavior instant", async () => {
  let observedBehavior;
  dom.window.document.documentElement.style.scrollBehavior = "smooth";
  dom.window.scrollTo = (arg1, arg2) => {
    if (typeof arg1 === "object" && arg1 !== null) {
      throw new TypeError("Unsupported ScrollToOptions");
    }
    observedBehavior = dom.window.document.documentElement.style.scrollBehavior;
    scrollCalls.push({ left: arg1, top: arg2 });
    setScrollY(arg2 ?? 0);
  };

  const navigateTo = await mountScrollMemoryRouter("/cart");
  setScrollY(1000);
  scrollCalls.length = 0;

  await navigateTo("/checkout");
  assert.equal(currentScrollY, 0);
  assert.equal(observedBehavior, "auto");
  assert.equal(dom.window.document.documentElement.style.scrollBehavior, "smooth");
  assert.deepEqual(scrollCalls.at(-1), { left: 0, top: 0 });
});
