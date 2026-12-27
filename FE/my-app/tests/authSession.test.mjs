import assert from "node:assert/strict";
import { after, afterEach, beforeEach, test } from "node:test";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { createServer } from "vite";

const dom = new JSDOM('<div id="root"></div>', { url: "http://localhost/" });
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.Event = dom.window.Event;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const { createRoot } = await import("react-dom/client");
const { createMemoryRouter, RouterProvider } = await import("react-router-dom");
const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: "custom" });
const { AuthProvider, useAuth } = await vite.ssrLoadModule("/src/contexts/authContext.jsx");
const { AuthModalProvider, useAuthModal } = await vite.ssrLoadModule("/src/contexts/authModalContext.jsx");
const { default: Login } = await vite.ssrLoadModule("/src/auth/login.jsx");
const { cartService } = await vite.ssrLoadModule("/src/services/api/client/cartService.js");
const { reviewService } = await vite.ssrLoadModule("/src/services/api/client/reviewService.js");
const { httpRequest, AUTH_UNAUTHORIZED_EVENT } = await vite.ssrLoadModule("/src/services/api/httpClient.js");
const { API_BASE_URL } = await vite.ssrLoadModule("/src/constants/api.js");
const { defaultProductImage } = await vite.ssrLoadModule("/src/utils/imageHelper.js");
const { default: CommentSection } = await vite.ssrLoadModule("/src/components/comments/commentSection.jsx");
const { useCart } = await vite.ssrLoadModule("/src/hooks/client/useCart.js");
const { useCheckout } = await vite.ssrLoadModule("/src/hooks/client/useCheckout.js");
const { default: OrderSuccess } = await vite.ssrLoadModule("/src/pages/client/orderSuccess.jsx");
const rootElement = document.getElementById("root");
const root = createRoot(rootElement);
const originalFetch = globalThis.fetch;
const requests = [];
let auth;

const respond = (request, payload, status = 200) => act(async () => {
  request.resolve(Response.json(payload, { status }));
});

function SessionProbe({ showReviews = false }) {
  auth = useAuth();
  return showReviews
    ? React.createElement(CommentSection, { productId: 12, user: auth.user, isAuthenticated: auth.isAuthenticated })
    : auth.user?.name ?? "Khách";
}

const mount = (props) => act(async () => {
  root.render(React.createElement(AuthProvider, null, React.createElement(SessionProbe, props)));
});

const mountRoutes = async (routes, initialEntry) => {
  const router = createMemoryRouter(routes, { initialEntries: [initialEntry] });
  await act(async () => {
    root.render(React.createElement(AuthProvider, null, React.createElement(RouterProvider, { router })));
  });
  return router;
};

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

test("HTTP client từ chối phản hồi 2xx sai JSON và phân biệt 204 hợp lệ", async () => {
  for (const body of ["<html>Proxy fallback</html>", "", "null", "[]"]) {
    const result = assert.rejects(httpRequest("/api/cart"), (error) => {
      assert.match(error.message, /Phản hồi API không hợp lệ/);
      assert.equal(error.status, undefined);
      return true;
    });
    requests.at(-1).resolve(new Response(body, { status: 200 }));
    await result;
  }
  const empty = httpRequest("/api/cart", { method: "DELETE" });
  requests.at(-1).resolve(new Response(null, { status: 204 }));
  assert.deepEqual(await empty, {});
});

test("HTTP client giữ status/payload và dùng chi tiết validator khi thiếu message", async () => {
  for (const [status, payload, message] of [
    [400, { errors: [{ msg: "Slug không hợp lệ" }] }, "Slug không hợp lệ"],
    [401, { message: "Unauthorized" }, "Unauthorized"],
    [403, { message: "Forbidden", code: "FORBIDDEN" }, "Forbidden"],
    [404, undefined, "Lỗi HTTP: 404"],
    [429, { message: "Thử lại sau" }, "Thử lại sau"],
    [500, { message: "Lỗi máy chủ" }, "Lỗi máy chủ"],
  ]) {
    const result = assert.rejects(httpRequest("/api/cart"), { status, message, payload: payload ?? {} });
    requests.at(-1).resolve(payload ? Response.json(payload, { status }) : new Response("<html>404</html>", { status }));
    await result;
  }
});

test("HTTP client giữ header có sẵn và bỏ 401 từ request đã hủy", async (t) => {
  const rejectedSession = t.mock.fn();
  window.addEventListener(AUTH_UNAUTHORIZED_EVENT, rejectedSession);
  t.after(() => window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, rejectedSession));
  const controller = new AbortController();
  const result = assert.rejects(httpRequest("/api/cart", {
    method: "POST",
    body: "{}",
    headers: new Headers({ "content-type": "application/vnd.api+json" }),
    credentials: "omit",
    signal: controller.signal,
  }), { name: "AbortError" });
  assert.equal(new Headers(requests.at(-1).options.headers).get("content-type"), "application/vnd.api+json");
  assert.equal(requests.at(-1).options.credentials, "omit");
  controller.abort();
  requests.at(-1).resolve(Response.json({ message: "Unauthorized" }, { status: 401 }));
  await result;
  assert.equal(rejectedSession.mock.callCount(), 0);
});

test("403 theo vai trò giữ phiên, 401 xóa phiên và phản hồi me cũ không khôi phục phiên", async () => {
  await mount();
  const user = { id: 1, name: "Tài khoản kiểm thử" };
  await respond(requests.at(-1), { data: { user } });
  assert.equal(auth.isAuthenticated, true);

  const forbidden = assert.rejects(cartService.getCart(), { status: 403 });
  await respond(requests.at(-1), { message: "Forbidden" }, 403);
  await forbidden;
  assert.equal(auth.isAuthenticated, true);

  await act(async () => { auth.refreshMe(); });
  const pendingProfile = requests.at(-1);
  const unauthorized = assert.rejects(cartService.getCart(), { status: 401 });
  await respond(requests.at(-1), { message: "Unauthorized" }, 401);
  await unauthorized;
  assert.equal(auth.isAuthenticated, false);
  assert.equal(auth.loading, false);

  await respond(pendingProfile, { data: { user } });
  assert.equal(auth.isAuthenticated, false);
  await act(async () => { auth.refreshMe(); });
  await respond(requests.at(-1), { data: { user } });
  assert.equal(auth.isAuthenticated, true);
});

test("đánh giá tải ảnh và video đính kèm từ Backend", async () => {
  await mount({ showReviews: true });
  const reviewList = requests.find(({ url }) => url.includes("/api/reviews?"));
  const imagePath = "/uploads/reviews/1796298589613-861020105.png";
  const videoPath = "/uploads/reviews/review.mp4";
  const externalUrl = "https://example.test/review.png";
  await respond(reviewList, { data: [{
    id: 7,
    rating: 5,
    content: "Review có tệp đính kèm",
    media: [
      { id: 1, type: "image", url: imagePath },
      { id: 2, type: "video", url: videoPath },
      { id: 3, type: "image", url: externalUrl },
    ],
  }] });

  const images = rootElement.querySelectorAll('img[alt="Ảnh đánh giá"]');
  assert.equal(images[0].getAttribute("src"), `${API_BASE_URL}${imagePath}`);
  assert.equal(rootElement.querySelector("video").getAttribute("src"), `${API_BASE_URL}${videoPath}`);
  assert.equal(images[1].getAttribute("src"), externalUrl);
});

test("403 ACCOUNT_LOCKED khi thích review đưa giao diện về trạng thái khách", async () => {
  await mount({ showReviews: true });
  const profile = requests.find(({ url }) => url.endsWith("/api/auth/me"));
  const reviews = requests.find(({ url }) => url.includes("/api/reviews?"));
  await respond(profile, { data: { user: { id: 1, role: "admin" } } });
  await respond(reviews, { data: [{ id: 7, rating: 5, content: "Review kiểm thử" }] });
  assert.ok(document.querySelector('[aria-label="Trả lời bình luận"]'));

  await act(async () => document.querySelector('[aria-label="Thích bình luận"]').click());
  const like = requests.at(-1);
  assert.ok(like.url.endsWith("/api/reviews/7/like"));
  assert.equal(like.options.credentials, "include");
  await respond(like, { code: "ACCOUNT_LOCKED", message: "Tài khoản bị khóa" }, 403);
  assert.equal(auth.isAuthenticated, false);
  assert.equal(document.querySelector('[aria-label="Trả lời bình luận"]'), null);
});

test("Review giữ dữ liệu multipart và cho phép thử tải lại khi API lỗi", async () => {
  const form = new FormData();
  form.set("content", "Review kiểm thử");
  form.append("media", new Blob(["fixture"], { type: "image/png" }), "review.png");
  const submission = reviewService.createReview(form);
  const reviewWrite = requests.at(-1);
  assert.ok(reviewWrite.url.endsWith("/api/reviews"));
  assert.equal(reviewWrite.options.credentials, "include");
  assert.equal(new Headers(reviewWrite.options.headers).get("content-type"), null);
  assert.equal(reviewWrite.options.body.get("media").name, "review.png");
  await respond(reviewWrite, { success: true }, 201);
  await submission;

  await mount({ showReviews: true });
  const profile = requests.find(({ url }) => url.endsWith("/api/auth/me"));
  await respond(profile, { message: "Unauthorized" }, 401);
  const reviewList = requests.find(({ url }) => url.includes("/api/reviews?"));
  await respond(reviewList, { message: "Unavailable" }, 503);
  const retry = Array.from(document.querySelectorAll("button")).find((button) => button.textContent === "Thử lại");
  assert.ok(retry);
  await act(async () => retry.click());
  await respond(requests.at(-1), { data: [{ id: 7, rating: 5, content: "Review đã tải lại" }] });
  assert.match(rootElement.textContent, /Review đã tải lại/);
});

test("Admin giữ bản nháp khi gửi phản hồi lỗi và tải lại sau khi gửi thành công", async () => {
  await mount({ showReviews: true });
  await respond(requests.find(({ url }) => url.endsWith("/api/auth/me")), {
    data: { user: { id: 1, role: "admin" } },
  });
  const comment = { id: 7, rating: 5, content: "Review kiểm thử" };
  const otherComment = { id: 8, rating: 4, content: "Review thứ hai" };
  await respond(requests.find(({ url }) => url.includes("/api/reviews?")), { data: [comment, otherComment] });
  const replyButtons = document.querySelectorAll('[aria-label="Trả lời bình luận"]');
  await act(async () => replyButtons[0].click());
  const reply = document.querySelector('[aria-label="Nội dung phản hồi"]');
  const form = reply.form;
  const enter = (input, value) => act(async () => {
    const { set } = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value");
    set.call(input, value);
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  });
  await enter(reply, "Cảm ơn bạn");
  const submit = () => form.dispatchEvent(new dom.window.Event("submit", { bubbles: true, cancelable: true }));
  await act(async () => { submit(); submit(); });
  const write = requests.at(-1);
  assert.equal(requests.filter(({ url }) => url.endsWith("/7/replies")).length, 1);
  assert.equal(write.options.credentials, "include");
  assert.deepEqual(JSON.parse(write.options.body), { content: "Cảm ơn bạn" });
  await respond(write, { message: "Thử lại sau" }, 503);
  assert.equal(document.querySelector('[aria-label="Nội dung phản hồi"]').value, "Cảm ơn bạn");
  assert.match(rootElement.textContent, /Thử lại sau/);

  await act(async () => { submit(); });
  await respond(requests.at(-1), { success: true, data: {} }, 201);
  assert.equal(reply.value, "Cảm ơn bạn");
  assert.match(rootElement.textContent, /Chưa xác nhận được/);
  await act(async () => rootElement.querySelector('[role=alert] button').click());
  await respond(requests.at(-1), { message: "Tải lại lỗi" }, 503);
  assert.equal(reply.value, "Cảm ơn bạn");

  await act(async () => replyButtons[1].click());
  const otherReply = document.querySelectorAll('[aria-label="Nội dung phản hồi"]')[1];
  await enter(otherReply, "Bản nháp khác");
  await act(async () => { submit(); });
  await respond(requests.at(-1), { success: true, data: { id: 12 } }, 201);
  const read = requests.at(-1);
  assert.match(read.url, /\/api\/reviews\?productId=/);
  await respond(read, { data: [{ ...comment, replies: [{ id: 12, content: "Cảm ơn bạn" }] }, otherComment] });
  assert.match(rootElement.textContent, /Cảm ơn bạn/);
  assert.deepEqual([...document.querySelectorAll('[aria-label="Nội dung phản hồi"]')].map(({ value }) => value), ["Bản nháp khác"]);
});

test("sau khi mất phiên, giỏ không hiển thị lại khi phản hồi cũ đến", async () => {
  function CartPage() {
    const { cartItems } = useCart();
    return cartItems.map(({ name }) => name).join(", ") || "Giỏ rỗng";
  }

  await mountRoutes([{ path: "/cart", Component: CartPage }], "/cart");
  await respond(requests.at(-1), { data: { user: { id: 1, role: "customer" } } });
  const cartRead = requests.at(-1);
  assert.ok(cartRead.url.endsWith("/api/cart"));

  const denied = assert.rejects(cartService.getCart(), { status: 401 });
  await respond(requests.at(-1), { message: "Unauthorized" }, 401);
  await denied;
  await respond(cartRead, { data: { items: [{ variant_id: 2, product: { name: "Sản phẩm phiên cũ" } }] } });
  assert.equal(rootElement.textContent, "Giỏ rỗng");
});

test("đổi tài khoản trong cùng tab ẩn ngay giỏ của tài khoản trước", async () => {
  function CartPage() {
    auth = useAuth();
    const { cartItems } = useCart();
    return cartItems.map(({ name }) => name).join(", ") || "Giỏ rỗng";
  }

  await mountRoutes([{ path: "/cart", Component: CartPage }], "/cart");
  await respond(requests.at(-1), { data: { user: { id: 1, role: "customer" } } });
  await respond(requests.at(-1), {
    data: { items: [{ variant_id: 2, product: { name: "Sản phẩm tài khoản trước" } }] },
  });
  assert.equal(rootElement.textContent, "Sản phẩm tài khoản trước");

  await act(async () => { auth.refreshMe(); });
  await respond(requests.at(-1), { data: { user: { id: 2, role: "customer" } } });
  assert.equal(rootElement.textContent, "Giỏ rỗng");
  await respond(requests.at(-1), {
    data: { items: [{ variant_id: 3, product: { name: "Sản phẩm tài khoản mới" } }] },
  });
  assert.equal(rootElement.textContent, "Sản phẩm tài khoản mới");
});

test("checkout mất phiên quay về giỏ và bỏ qua phản hồi đặt hàng đến muộn", async () => {
  let checkout;
  function CheckoutPage() {
    checkout = useCheckout();
    return checkout.isInvalidCart ? null : "Thông tin Checkout";
  }

  const router = await mountRoutes(
    [
      { path: "/checkout", Component: CheckoutPage },
      { path: "/cart", element: "Giỏ khách" },
      { path: "/order-success", element: "Đã đặt hàng" },
    ],
    { pathname: "/checkout", state: { userId: 1, cartItems: [{ id: 7 }], cartTotal: 50000 } },
  );
  assert.equal(rootElement.textContent, "");
  await respond(requests.at(-1), { data: { user: { id: 1, role: "customer" } } });
  assert.equal(rootElement.textContent, "Thông tin Checkout");

  await act(async () => {
    checkout.updateField("firstName", "Test");
    checkout.updateField("lastName", "Account");
    checkout.updateField("phone", "0901234567");
    checkout.updateField("street", "Test street");
    checkout.updateField("city", "Test city");
  });
  await act(async () => { checkout.handleSubmit({ preventDefault() {} }); });
  const pendingOrder = requests.at(-1);
  assert.ok(pendingOrder.url.endsWith("/api/orders"));

  const denied = assert.rejects(cartService.getCart(), { status: 403 });
  await respond(requests.at(-1), { code: "ACCOUNT_LOCKED" }, 403);
  await denied;
  await respond(pendingOrder, { data: { id: 7, user_id: 1 } }, 201);
  assert.equal(router.state.location.pathname, "/cart");
  assert.equal(rootElement.textContent, "Giỏ khách");
});

test("checkout chuyển đúng ảnh theo mã biến thể sang trang xác nhận", async () => {
  let checkout;
  function CartPage() {
    const { handleCheckout } = useCart();
    return React.createElement("button", { onClick: handleCheckout }, "Checkout");
  }
  function CheckoutPage() {
    checkout = useCheckout();
    return null;
  }

  const images = [
    { variant_id: 9, img_url: "/uploads/products/phone-blue.png" },
    { variant_id: "7", img_url: "/uploads/products/phone-black.png" },
  ];
  const router = await mountRoutes([
    { path: "/cart", Component: CartPage },
    { path: "/checkout", Component: CheckoutPage },
    { path: "/order-success", Component: OrderSuccess },
  ], "/cart");
  await respond(requests.at(-1), { data: { user: { id: 1, role: "customer" } } });
  const cartItems = [7, 9].map((id) => ({
    variant_id: id,
    quantity: 1,
    variant: { id, price: 50000, stock: 2 },
    product: { name: "Phone", images },
  }));
  await respond(requests.at(-1), { data: { items: cartItems } });
  await act(async () => rootElement.querySelector("button").click());
  await act(async () => {
    checkout.updateField("firstName", "Test");
    checkout.updateField("lastName", "Account");
    checkout.updateField("phone", "0901234567");
    checkout.updateField("street", " Test street ");
    checkout.updateField("city", " Test city ");
  });
  await act(async () => { checkout.handleSubmit({ preventDefault() {} }); });
  const pendingOrder = requests.at(-1);
  assert.ok(pendingOrder.url.endsWith("/api/orders"));
  assert.equal(JSON.parse(pendingOrder.options.body).address, "Test street, Test city");

  const orderItems = ["9", "7", "10"].map((variantId, index) => ({
    id: index + 1,
    product_variant_id: variantId,
    price: 50000,
    quantity: 1,
    variant: { product: { name: "Phone" } },
  }));
  await respond(pendingOrder, { data: { id: 8, user_id: 1, items: orderItems } }, 201);
  assert.equal(router.state.location.pathname, "/order-success");
  const sources = Array.from(rootElement.querySelectorAll('img[alt="Phone"]'), (image) => image.getAttribute("src"));
  assert.deepEqual(sources, [
    ...images.map(({ img_url }) => `${API_BASE_URL}${img_url}`),
    defaultProductImage,
  ]);
});

test("trang xác nhận đơn chỉ hiển thị cho chủ phiên đang đăng nhập", async () => {
  const router = await mountRoutes(
    [{ path: "/order-success", Component: OrderSuccess }, { path: "/", element: "Trang chủ" }],
    { pathname: "/order-success", state: { order: { id: 7, user_id: 1, receiver_name: "Người nhận" } } },
  );
  assert.equal(rootElement.textContent, "");
  await respond(requests.at(-1), { data: { user: { id: 1, role: "customer" } } });
  assert.match(rootElement.textContent, /Người nhận/);

  const denied = assert.rejects(cartService.getCart(), { status: 401 });
  await respond(requests.at(-1), { message: "Unauthorized" }, 401);
  await denied;
  assert.equal(router.state.location.pathname, "/");

  await act(async () => router.navigate("/order-success", {
    state: { order: { id: 7, user_id: 1, receiver_name: "Người nhận" } },
  }));
  assert.equal(rootElement.textContent, "Trang chủ");
});

test("login giữ modal và báo lỗi nếu /me không xác thực được phiên sau khi login 200", async () => {
  let modal;
  function LoginProbe() {
    auth = useAuth();
    modal = useAuthModal();
    return React.createElement(Login);
  }
  const router = createMemoryRouter(
    [{ path: "/", Component: LoginProbe }],
    { initialEntries: ["/"] },
  );
  await act(async () => {
    root.render(
      React.createElement(
        AuthProvider,
        null,
        React.createElement(AuthModalProvider, null, React.createElement(RouterProvider, { router })),
      ),
    );
  });
  await respond(requests.at(-1), { message: "Unauthorized" }, 401);
  await act(async () => modal.openLogin());
  assert.equal(modal.isOpen, true);

  const form = rootElement.querySelector("form");
  await act(async () => {
    form.dispatchEvent(new dom.window.Event("submit", { bubbles: true, cancelable: true }));
  });
  await respond(requests.at(-1), { success: true, data: { user: { id: 2, name: "Khách" } } }, 200);
  await respond(requests.at(-1), { message: "Unauthorized" }, 401);

  assert.equal(modal.isOpen, true);
  assert.equal(auth.isAuthenticated, false);
  assert.match(rootElement.textContent, /Không thể xác thực phiên đăng nhập/);

  await act(async () => {
    form.dispatchEvent(new dom.window.Event("submit", { bubbles: true, cancelable: true }));
  });
  await respond(requests.at(-1), { success: true, data: { user: { id: 2, name: "Khách" } } }, 200);
  await respond(requests.at(-1), { data: { user: { id: 2, name: "Khách", role: "customer" } } }, 200);

  assert.equal(modal.isOpen, false);
  assert.equal(auth.isAuthenticated, true);
  assert.equal(auth.user?.name, "Khách");

  await act(async () => modal.openLogin());
  await act(async () => {
    form.dispatchEvent(new dom.window.Event("submit", { bubbles: true, cancelable: true }));
  });
  const login = requests.at(-1);
  assert.ok(login.url.endsWith("/api/auth/login"));
  assert.equal(login.options.credentials, "include");
  await respond(login, { message: "Invalid credentials" }, 401);
  assert.equal(auth.user?.id, 2);
  assert.equal(modal.isOpen, true);
  assert.match(rootElement.textContent, /Invalid credentials/);

  await act(async () => {
    form.dispatchEvent(new dom.window.Event("submit", { bubbles: true, cancelable: true }));
  });
  await act(async () => {
    requests.at(-1).resolve(new Response("<html>Corrupt login response</html>"));
  });
  const reconciled = requests.at(-1);
  assert.ok(reconciled.url.endsWith("/api/auth/me"));
  await respond(reconciled, { data: { user: { id: 3, name: "Phiên mới", role: "customer" } } });
  assert.equal(auth.user?.id, 3);
  assert.equal(modal.isOpen, true);
  assert.match(rootElement.textContent, /Phản hồi API không hợp lệ/);
});
