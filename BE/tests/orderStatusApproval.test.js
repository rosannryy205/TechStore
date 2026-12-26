const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { Sequelize } = require("sequelize");
const jwt = require("jsonwebtoken");
require("dotenv").config({ quiet: true });

// Schema tạm của tiến trình: không sync, seed hoặc xóa DB cửa hàng.
const database = `techstore_order_test_${process.pid}`;
process.env.DB_NAME = database;
process.env.JWT_SECRET = randomUUID();
const models = require("../src/models");
const { sequelize, User, Order, OrderItem, ProductVariant, Product, Category, Brand, OrderStatusHistory: History, OrderCancellationAttempt: Attempt, OrderEmailOutbox: Outbox } = models;
const { processNextEmail, buildOrderEmail } = require("../src/services/orderEmailService");
let connection, server, baseUrl, variant;
const cookie = (id) => `auth_token=${jwt.sign({ userId: id }, process.env.JWT_SECRET)}`;
async function api(path, { user = 1, method = "GET", body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, { method, headers: { Cookie: cookie(user), "Content-Type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
  return { status: response.status, ...await response.json() };
}
async function order(changes = {}) {
  const row = await Order.create({ user_id: 3, receiver_name: "Khách test", receiver_phone: "0901234567", receiver_email: "orders@example.test", address: "Địa chỉ test", payment_method: "cod", payment_status: "pending", order_status: "pending", total_amount: 100, ...changes });
  await OrderItem.create({ order_id: row.id, product_variant_id: variant.id, quantity: 2, price: 50, total: 100 });
  return row;
}
const advance = (row, from, target, user = 1) => api(`/api/admin/orders/${row.id}/status`, { user, method: "PATCH", body: { expected_status: from, target_status: target } });
const cancel = (row, { user = 1, key = randomUUID(), from = row.order_status, reason = "Khách yêu cầu hủy", client = false } = {}) => api(`/api/${client ? "orders" : "admin/orders"}/${row.id}/cancel`, { user, method: "PUT", body: { expected_status: from, request_id: key, reason } });

before(async () => {
  assert.match(database, /^techstore_order_test_\d+$/);
  connection = new Sequelize("mysql", process.env.DB_USER || "root", process.env.DB_PASSWORD || "", { host: process.env.DB_HOST || "localhost", port: process.env.DB_PORT || 3306, dialect: "mysql", logging: false });
  await connection.query(`CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  sequelize.options.logging = false;
  await sequelize.sync();
  await require("../src/migrations/addOrderStatusApproval").migrate();
  await require("../src/migrations/addOrderStatusApproval").migrate();
  await require("../src/migrations/addShipperDelivery").migrate();
  await require("../src/migrations/addShipperDelivery").migrate();
  await User.bulkCreate([
    { id: 1, name: "Admin", email: "admin@example.test", role: "admin", status: 1 },
    { id: 2, name: "Staff", email: "staff@example.test", role: "staff", can_approve_orders: true, status: 1 },
    { id: 3, name: "Khách", email: "customer@example.test", role: "customer", status: 1 },
    { id: 4, name: "Khách khác", email: "other@example.test", role: "customer", status: 1 },
    { id: 5, name: "Bị khóa", email: "locked@example.test", role: "staff", status: 0 },
    { id: 6, name: "Shipper A", email: "shipper-a@example.test", role: "shipper", status: 1 },
    { id: 7, name: "Shipper B", email: "shipper-b@example.test", role: "shipper", status: 1 },
    { id: 8, name: "Ứng viên Shipper", email: "candidate@example.test", role: "customer", status: 1 },
    { id: 9, name: "Shipper bị khóa", email: "locked-shipper@example.test", role: "shipper", status: 0 },
  ]);
  await Category.create({ id: 1, name: "Test", slug: "order-test", status: 1 });
  await Brand.create({ id: 1, name: "Test", slug: "order-test", status: 1 });
  await Product.create({ id: 1, name: "Điện thoại", slug: "order-test", description: "", category_id: 1, brand_id: 1, status: 1 });
  variant = await ProductVariant.create({ product_id: 1, sku: "ORDER-TEST", price: 50, sale_price: 0, stock: 1000, sold_count: 1000 });
  const app = require("../src/app");
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await sequelize.close();
  if (connection) { await connection.query(`DROP DATABASE IF EXISTS \`${database}\``); await connection.close(); }
});

test("Vai trò Đơn hàng cấp quyền hủy theo quy tắc hiện có và không cấp bước của Shipper", async () => {
  const staff = await User.create({ email: "orders-task@example.test", role: "staff", can_approve_orders: true, internal_approved_at: new Date() });
  const row = await order();
  const path = `/api/admin/orders/${row.id}`;
  const assignment = `/api/admin/users/${staff.id}/staff-roles`;
  assert.equal((await api(path, { user: staff.id })).data.can_cancel, false);
  const m2Denied = await cancel(row, { user: staff.id });
  assert.equal(m2Denied.status, 403);
  assert.equal(m2Denied.code, "STAFF_TASK_FORBIDDEN");

  assert.equal((await api(assignment, { method: "PUT", body: { staff_task_roles: ["orders"] } })).status, 200);
  assert.equal((await api(path, { user: staff.id })).data.can_cancel, true);
  assert.equal((await advance(row, "pending", "confirmed", staff.id)).status, 200);
  const cancelled = await cancel(row, { user: staff.id, from: "confirmed" });
  assert.equal(cancelled.status, 200);
  assert.equal((await api(path)).data.order_status, "cancelled");
  assert.equal((await api("/api/shipper/orders", { user: staff.id })).status, 403);

  assert.equal((await api(assignment, { method: "PUT", body: { staff_task_roles: [] } })).status, 200);
  const remaining = await order();
  const denied = await cancel(remaining, { user: staff.id });
  assert.equal(denied.status, 403);
  assert.equal(denied.code, "STAFF_TASK_FORBIDDEN");
  const unchanged = await api(`/api/admin/orders/${remaining.id}`);
  assert.equal(unchanged.data.order_status, "pending");
  assert.deepEqual(unchanged.data.status_history, []);
  assert.deepEqual(unchanged.data.email_notifications, []);
});

test("Admin cấp và thu hồi quyền duyệt của Staff đang đăng nhập", async () => {
  const row = await order();
  const path = "/api/admin/users/2/order-approval";
  const changePermission = (granted, user = 1) => api(path, {
    method: "PUT",
    user,
    body: { can_approve_orders: granted },
  });

  assert.equal((await changePermission(true, 2)).status, 403);
  assert.equal((await changePermission(false)).status, 200);
  const detail = await api(`/api/admin/orders/${row.id}`, { user: 2 });
  assert.equal(detail.data.next_status, null);
  assert.equal(Object.hasOwn(detail.data, "shipper_id"), false);
  assert.equal((await advance(row, "pending", "confirmed", 2)).status, 403);
  const bulk = await api("/api/admin/orders/bulk-status", {
    user: 2,
    method: "POST",
    body: { target_status: "confirmed", orders: [{ id: row.id, expected_status: "pending" }] },
  });
  assert.equal(bulk.data.updatedCount, 0);
  assert.equal(bulk.data.results[0].code, "FORBIDDEN");
  assert.equal((await changePermission(true)).status, 200);
  assert.equal((await advance(row, "pending", "confirmed", 2)).status, 200);
});

test("chỉ Admin cấp tài khoản Shipper, tài khoản Shipper dùng API giao hàng", async () => {
  const lookup = "/api/admin/users/delivery-access?email=candidate%40example.test";
  const grant = "/api/admin/users/8/shipper";
  assert.equal((await api(lookup, { user: 2 })).status, 403);
  assert.equal((await api(lookup)).data.role, "customer");
  assert.equal((await api(grant, { user: 8, method: "PUT" })).status, 403);
  assert.equal((await api(grant, { method: "PUT" })).data.role, "shipper");
  assert.equal((await api("/api/orders", { user: 8, method: "POST", body: {} })).status, 403);
  assert.equal((await api("/api/orders", { user: 8 })).status, 403);
  assert.equal((await api("/api/cart", { user: 8 })).status, 403);
  assert.equal((await api("/api/shipper/orders?scope=available", { user: 8 })).status, 200);
});

test("gợi ý điểm giao từ địa chỉ tự do và giới hạn lựa chọn theo đơn", async (t) => {
  const address = "AEON Tân An gần quốc lộ";
  const orderToDeliver = await order({ address, order_status: "shipping" });
  const noAddress = await order({ address: "", order_status: "shipping" });
  const endpoint = `/api/shipper/orders/${orderToDeliver.id}`;
  const originalFetch = globalThis.fetch;
  const previousKey = process.env.VIETMAP_API_KEY;
  t.after(() => {
    if (previousKey === undefined) delete process.env.VIETMAP_API_KEY;
    else process.env.VIETMAP_API_KEY = previousKey;
  });
  delete process.env.VIETMAP_API_KEY;
  assert.equal((await api(`${endpoint}/destination`, { user: 6 })).status, 503);
  process.env.VIETMAP_API_KEY = "fixture-key";

  const longRefId = `vm:ADDRESS:${"A".repeat(600)}`;
  const matches = [
    { ref_id: "vm:ADDRESS:fixture", name: "Aeon Tân An Tuyến Tránh Quốc Lộ 1", address: "Phường Long An, Tỉnh Tây Ninh" },
    { ref_id: longRefId, name: "Galaxy Cinema Æon Tân An", address: "Phường Long An, Tỉnh Tây Ninh" },
    { ref_id: "vm:ADDRESS:third", name: "Địa điểm thứ ba", address: "Tây Ninh" },
    { ref_id: "vm:ADDRESS:fourth", name: "Địa điểm thứ tư", address: "Tây Ninh" },
  ];
  const fallbackMatch = { ref_id: "geocode:fallback", name: "35 Quốc Lộ 1a", address: "Phường Thới An, Quận 12, TP.HCM" };
  const candidates = matches.slice(0, 3).map(({ ref_id: id, name, address }) => ({ id, name, address }));
  const place = { name: "Aeon Tân An Tuyến Tránh Quốc Lộ 1", lat: 10.5507, lng: 106.3975 };
  const otherPlace = { lat: 10.5505, lng: 106.3975 };
  const requests = [];
  let autocomplete = [null, { ref_id: `vm:ADDRESS:${"Z".repeat(1025)}`, name: "Quá dài", address: "Tây Ninh" }, matches[0], matches[0], ...matches.slice(1)];
  let search = [];
  let location = place;
  let upstreamStatus = 200;
  let timedOut = false;
  let claimDuringLookup;
  t.mock.method(globalThis, "fetch", async (input, options) => {
    const url = new URL(input);
    if (url.origin === baseUrl) return originalFetch(input, options);
    assert.equal(url.origin, "https://maps.vietmap.vn");
    requests.push(url);
    if (timedOut) throw new DOMException("Timeout", "TimeoutError");
    if (upstreamStatus !== 200) return new Response(null, { status: upstreamStatus });
    if (url.pathname === "/api/autocomplete/v4") return Response.json(autocomplete);
    if (url.pathname === "/api/search/v4") return Response.json(search);
    assert.equal(url.pathname, "/api/place/v4");
    if (claimDuringLookup) await claimDuringLookup();
    return Response.json(url.searchParams.get("refid") === matches[1].ref_id ? otherPlace : location);
  });

  assert.equal((await fetch(`${baseUrl}${endpoint}/destination`)).status, 401);
  assert.equal((await api(`${endpoint}/destination`, { user: 3 })).status, 403);
  assert.equal((await api("/api/shipper/orders/invalid/destination", { user: 6 })).status, 400);
  assert.equal((await api(`${endpoint}/destination?candidate=x&candidate=y`, { user: 6 })).status, 400);
  assert.equal((await api(`${endpoint}/destination?candidate=${"a".repeat(1025)}`, { user: 6 })).status, 400);
  const noResults = { destination: null, candidates: [], selectedCandidate: null };
  assert.deepEqual((await api(`/api/shipper/orders/${noAddress.id}/destination`, { user: 6 })).data, noResults);
  assert.equal(requests.length, 0);

  const response = await fetch(`${baseUrl}${endpoint}/destination`, { headers: { Cookie: cookie(6) } });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const expected = {
    destination: { latitude: place.lat, longitude: place.lng }, candidates, selectedCandidate: candidates[0].id,
  };
  assert.deepEqual((await response.json()).data, expected);
  assert.equal(requests[0].pathname, "/api/autocomplete/v4");
  assert.deepEqual(Object.fromEntries(requests[0].searchParams), {
    apikey: "fixture-key", text: address, display_type: "3",
  });
  assert.equal(requests[1].pathname, "/api/place/v4");
  assert.deepEqual(Object.fromEntries(requests[1].searchParams), { apikey: "fixture-key", refid: "vm:ADDRESS:fixture" });

  const lookup = () => api(`${endpoint}/destination`, { user: 6 });
  const pick = (id) => api(`${endpoint}/destination?${new URLSearchParams({ candidate: id })}`, { user: 6 });
  assert.deepEqual((await pick(candidates[1].id)).data, {
    destination: { latitude: otherPlace.lat, longitude: otherPlace.lng }, candidates, selectedCandidate: candidates[1].id,
  });
  const beforeInvalid = requests.length;
  assert.equal((await pick(matches[3].ref_id)).code, "MAP_CANDIDATE_UNAVAILABLE");
  assert.equal(requests.length, beforeInvalid + 1);
  assert.equal(requests.at(-1).pathname, "/api/autocomplete/v4");
  const shortAddress = "84/1 Quốc lộ 1";
  const shortOrder = await order({ address: shortAddress, order_status: "shipping" });
  assert.deepEqual((await api(`/api/shipper/orders/${shortOrder.id}/destination`, { user: 6 })).data, expected);
  assert.equal(requests.at(-2).pathname, "/api/autocomplete/v4");
  assert.equal(requests.at(-2).searchParams.get("text"), shortAddress);

  autocomplete = [];
  search = [fallbackMatch];
  assert.deepEqual((await lookup()).data, {
    destination: { latitude: place.lat, longitude: place.lng },
    candidates: [{ id: fallbackMatch.ref_id, name: fallbackMatch.name, address: fallbackMatch.address }],
    selectedCandidate: fallbackMatch.ref_id,
  });
  assert.equal(requests.at(-3).pathname, "/api/autocomplete/v4");
  assert.equal(requests.at(-2).pathname, "/api/search/v4");
  assert.equal(requests.at(-1).pathname, "/api/place/v4");
  search = [];
  assert.deepEqual((await lookup()).data, noResults);

  autocomplete = { invalid: true };
  const beforeInvalidBody = requests.length;
  assert.equal((await lookup()).status, 502);
  assert.equal(requests.length, beforeInvalidBody + 1);
  autocomplete = matches;
  location = { ...place, lng: 181 };
  assert.equal((await lookup()).status, 502);
  location = place;
  upstreamStatus = 423;
  const beforeLimit = requests.length;
  assert.equal((await lookup()).status, 429);
  assert.equal(requests.length, beforeLimit + 1);
  upstreamStatus = 200;
  timedOut = true;
  const beforeTimeout = requests.length;
  assert.equal((await lookup()).status, 504);
  assert.equal(requests.length, beforeTimeout + 1);
  timedOut = false;

  claimDuringLookup = async () => {
    assert.equal((await api(`${endpoint}/claim`, { user: 7, method: "PUT" })).status, 200);
  };
  assert.equal((await lookup()).status, 404);
  claimDuringLookup = null;
  const lastLookup = requests.length;
  assert.equal((await lookup()).status, 404);
  assert.equal(requests.length, lastLookup);
  assert.deepEqual((await api(`${endpoint}/destination`, { user: 7 })).data, expected);
  await orderToDeliver.update({ order_status: "completed" });
  assert.equal((await api(`${endpoint}/destination`, { user: 7 })).status, 404);
});

test("hai Shipper tranh cùng đơn, chỉ người nhận xem được điện thoại và xác nhận COD", async (t) => {
  const row = await order({ order_status: "shipping" });
  const apiOrders = "/api/shipper/orders";
  const list = (scope, user) => api(`${apiOrders}?scope=${scope}`, { user });
  const claim = (user) => api(`${apiOrders}/${row.id}/claim`, { user, method: "PUT" });
  const finish = (user, body) => api(`${apiOrders}/${row.id}/result`, { user, body, method: "PATCH" });

  assert.equal((await list("available", 1)).status, 403);
  assert.equal((await list("available", 9)).code, "ACCOUNT_LOCKED");
  const before = (await list("available", 6)).data.orders.find(({ id }) => id === row.id);
  assert.equal(before.address, "Địa chỉ test");
  assert.equal(Object.hasOwn(before, "receiver_phone"), false);

  const originalCreate = History.create.bind(History);
  const guard = t.mock.method(History, "create", async (values, options) => {
    if (values.to_status === "awaiting_receipt") throw new Error("Injected write failure");
    return originalCreate(values, options);
  });
  assert.equal((await claim(6)).status, 500);
  assert.equal((await row.reload()).order_status, "shipping");
  assert.equal(row.shipper_id, null);
  guard.mock.restore();

  const outcomes = await Promise.all([claim(6), claim(7)]);
  assert.deepEqual(outcomes.map(({ status }) => status).sort(), [200, 409]);
  const [owner, other] = outcomes[0].status === 200 ? [6, 7] : [7, 6];
  assert.equal((await row.reload()).shipper_id, owner);
  assert.equal((await claim(owner)).status, 200);
  assert.equal((await list("mine", owner)).data.orders.find(({ id }) => id === row.id).receiver_phone, "0901234567");
  assert.equal((await list("mine", other)).data.orders.some(({ id }) => id === row.id), false);
  assert.equal((await list("available", other)).data.orders.some(({ id }) => id === row.id), false);
  assert.equal((await finish(other, { target_status: "completed", cod_collected: true })).status, 404);
  for (const user of [1, 2, 3]) {
    assert.equal((await finish(user, { target_status: "completed", cod_collected: true })).status, 403);
  }
  assert.equal((await finish(9, { target_status: "completed", cod_collected: true })).code, "ACCOUNT_LOCKED");
  assert.equal((await finish(owner, { target_status: "completed", cod_collected: "true" })).status, 400);
  assert.equal((await finish(owner, { target_status: "completed" })).code, "COD_REQUIRED");
  await row.update({ total_amount: null });
  assert.equal((await finish(owner, { target_status: "completed", cod_collected: true })).code, "NEEDS_REVIEW");
  await row.update({ total_amount: 100 });

  const failHistory = t.mock.method(History, "create", async (values, options) => {
    if (values.to_status === "completed") throw new Error("Injected write failure");
    return originalCreate(values, options);
  });
  assert.equal((await finish(owner, { target_status: "completed", cod_collected: true })).status, 500);
  assert.equal((await row.reload()).order_status, "awaiting_receipt");
  assert.equal(row.payment_status, "pending");
  failHistory.mock.restore();

  const complete = () => finish(owner, { target_status: "completed", cod_collected: true });
  assert.deepEqual((await Promise.all([complete(), complete()])).map(({ status }) => status).sort(), [200, 409]);
  assert.equal((await row.reload()).order_status, "completed");
  assert.equal(row.payment_status, "paid");
  assert.equal(await History.count({ where: { order_id: row.id } }), 2);
});

test("ghi thất bại cuối cùng kèm lý do, giữ trạng thái thanh toán và tồn kho", async () => {
  const row = await order({ order_status: "shipping", payment_method: "vnpay", payment_status: "paid" });
  const prepaid = await order({ order_status: "shipping", payment_method: "momo", payment_status: "paid" });
  const stock = (await variant.reload()).stock;
  const endpoint = `/api/shipper/orders/${row.id}`;
  assert.equal((await api(`${endpoint}/claim`, { user: 6, method: "PUT" })).status, 200);
  const finish = (reason) => api(`${endpoint}/result`, { user: 6, method: "PATCH", body: { target_status: "delivery_failed", reason } });
  assert.equal((await finish("   ")).status, 400);
  assert.equal((await row.reload()).order_status, "awaiting_receipt");
  assert.equal(row.shipper_id, 6);
  assert.equal((await finish("  Khách từ chối nhận hàng  ")).status, 200);
  assert.equal((await row.reload()).order_status, "delivery_failed");
  assert.equal(row.payment_status, "paid");
  assert.equal((await variant.reload()).stock, stock);
  const history = await History.findOne({ where: { order_id: row.id, to_status: "delivery_failed" } });
  assert.equal(history.reason, "Khách từ chối nhận hàng");
  assert.equal((await api("/api/admin/orders?status=delivery_failed")).data.some(({ id }) => id === row.id), true);

  assert.equal((await api(`/api/shipper/orders/${prepaid.id}/claim`, { user: 6, method: "PUT" })).status, 200);
  const success = await api(`/api/shipper/orders/${prepaid.id}/result`, { user: 6, method: "PATCH", body: { target_status: "completed" } });
  assert.equal(success.data.payment_status, "paid");
});

test("Admin/Staff tiến tuần tự đến Shipping, không completed, không tự paid/trừ kho", async () => {
  const row = await order();
  const stock = (await variant.reload()).stock;
  assert.equal((await advance(row, "pending", "processing")).status, 409);
  assert.equal((await advance(row, "pending", "confirmed", 2)).status, 200);
  assert.equal((await advance(row, "pending", "confirmed")).status, 409);
  assert.equal((await advance(row, "confirmed", "processing")).status, 200);
  assert.equal((await advance(row, "processing", "shipping", 2)).status, 200);
  assert.equal((await advance(row, "shipping", "completed")).status, 400);
  await row.reload();
  assert.equal(row.order_status, "shipping");
  assert.equal(row.payment_status, "pending");
  assert.equal((await variant.reload()).stock, stock);
  assert.equal(await History.count({ where: { order_id: row.id } }), 3);
  assert.equal(await Outbox.count({ where: { order_id: row.id } }), 1);
});

test("online phải paid trước giao, đơn legacy không được suy đoán; auth/quyền độc lập", async () => {
  const row = await order({ payment_method: "vnpay", order_status: "processing" });
  assert.equal((await advance(row, "processing", "shipping")).code, "PAYMENT_REQUIRED");
  await row.update({ payment_status: "paid" });
  assert.equal((await advance(row, "processing", "shipping")).status, 200);
  const legacy = await order({ payment_status: null });
  assert.equal((await advance(legacy, "pending", "confirmed")).code, "NEEDS_REVIEW");
  assert.equal((await api("/api/admin/orders", { user: 3 })).status, 403);
  assert.equal((await api("/api/admin/orders", { user: 5 })).status, 403);
  const unauthenticated = await fetch(`${baseUrl}/api/admin/orders`);
  assert.equal(unauthenticated.status, 401);
});

test("hủy lặp/đồng thời hoàn kho và ghi lịch sử/email đúng một lần", async () => {
  const row = await order();
  const key = randomUUID();
  const beforeStock = (await variant.reload()).stock;
  const beforeSold = variant.sold_count;
  const results = await Promise.all([cancel(row, { key }), cancel(row, { key })]);
  assert.deepEqual(results.map((result) => result.status), [200, 200]);
  await variant.reload();
  assert.equal(variant.stock, beforeStock + 2);
  assert.equal(variant.sold_count, beforeSold - 2);
  assert.equal(await History.count({ where: { order_id: row.id } }), 1);
  assert.equal(await Attempt.count({ where: { order_id: row.id } }), 1);
  assert.equal(await Outbox.count({ where: { order_id: row.id } }), 1);
  assert.equal((await cancel(row, { key, reason: "Nội dung khác" })).code, "REQUEST_REUSED");
});

test("hủy paid/thao tác trên dữ liệu cũ tạo email thất bại có lý do, không đổi đơn/kho", async () => {
  const row = await order({ payment_status: "paid" });
  const beforeStock = (await variant.reload()).stock;
  const failed = await cancel(row);
  assert.equal(failed.status, 409);
  const mail = await Outbox.findOne({ where: { order_id: row.id } });
  assert.equal(mail.payload.event, "cancel_failed");
  assert.match(mail.payload.reason, /thanh toán/);
  assert.equal((await row.reload()).order_status, "pending");
  assert.equal((await variant.reload()).stock, beforeStock);
  assert.equal(await History.count({ where: { order_id: row.id } }), 0);
  const count = await Outbox.count();
  assert.equal((await cancel(row, { user: 4, client: true })).status, 404);
  assert.equal(await Outbox.count(), count);
});

test("khách tự hủy Pending, không lộ lịch sử nhân viên, ngày hủy có bằng chứng", async () => {
  const row = await order({ receiver_email: null });
  assert.equal((await cancel(row, { user: 3, client: true })).status, 200);
  const mail = await Outbox.findOne({ where: { order_id: row.id } });
  assert.equal(mail.recipient, "customer@example.test");
  const response = await api("/api/orders/my-orders", { user: 3 });
  const data = response.data.find((item) => item.id === row.id);
  assert.ok(data.cancelled_at);
  assert.ok(data.status_changed_at);
  assert.equal(data.cancellation_reason, "Khách yêu cầu hủy");
  assert.equal(data.status_history, undefined);
  assert.equal(data.cancelled_by, undefined);
  assert.equal(data.email_notifications, undefined);
});

test("duyệt đồng thời khách hủy chỉ một thao tác được áp dụng", async () => {
  const row = await order();
  const results = await Promise.all([advance(row, "pending", "confirmed"), cancel(row, { user: 3, client: true })]);
  assert.deepEqual(results.map((result) => result.status).sort(), [200, 409]);
  assert.equal(await History.count({ where: { order_id: row.id } }), 1);
});

test("bulk từng đơn độc lập, validate đúng đích/phần tử trùng, phân trang/sort/filter ở BE", async () => {
  const first = await order({ receiver_name: "Nhóm kiểm tra", total_amount: 900 });
  const second = await order({ receiver_name: "Nhóm kiểm tra", total_amount: 100 });
  const terminal = await order({ order_status: "cancelled" });
  const response = await api("/api/admin/orders/bulk-status", { method: "POST", body: { target_status: "confirmed", orders: [first, terminal].map((row) => ({ id: row.id, expected_status: row.order_status })) } });
  assert.equal(response.data.updatedCount, 1);
  assert.equal(response.data.failedCount, 1);
  for (const body of [
    { target_status: "shipping", orders: [{ id: second.id, expected_status: "pending" }] },
    { target_status: "confirmed", orders: [second, second].map((row) => ({ id: row.id, expected_status: "pending" })) },
  ]) assert.equal((await api("/api/admin/orders/bulk-status", { method: "POST", body })).status, 400);
  const listing = await api(`/api/admin/orders?search=${encodeURIComponent("Nhóm kiểm tra")}&sortBy=total_asc&limit=1&page=99`);
  assert.equal(listing.total, 2);
  assert.equal(listing.page, 2);
  assert.equal(listing.data[0].id, first.id);
  const fallback = await api(`/api/admin/orders?search=TS-${second.id}`);
  assert.equal(fallback.total, 1);
  assert.equal(fallback.data[0].order_code, `TS-${second.id}`);
  const detail = await api(`/api/admin/orders/${first.id}`);
  assert.equal(detail.data.status_history.length, 1);
  assert.ok(detail.data.status_history[0].actor.name);
});

test("lỗi ghi outbox rollback cả trạng thái và history, không SMTP trong transaction", async () => {
  const row = await order({ order_status: "processing" });
  Outbox.addHook("beforeCreate", "fail-test", () => { throw new Error("temporary-test-failure"); });
  try { assert.equal((await advance(row, "processing", "shipping")).status, 500); }
  finally { Outbox.removeHook("beforeCreate", "fail-test"); }
  assert.equal((await row.reload()).order_status, "processing");
  assert.equal(await History.count({ where: { order_id: row.id } }), 0);
});

test("outbox retry hữu hạn, phục hồi lease, nội dung HTML an toàn và không sửa đơn", async () => {
  await Outbox.destroy({ where: {} });
  const row = await order({ order_status: "processing" });
  assert.equal((await advance(row, "processing", "shipping")).status, 200);
  const start = Date.now();
  let sends = 0;
  for (let index = 0; index < 3; index++) {
    await processNextEmail({ now: new Date(start + index * 600000), sendMail: async () => { sends++; throw new Error("SMTP test with secret"); } });
  }
  const job = await Outbox.findOne({ where: { order_id: row.id } });
  assert.equal(job.status, "failed");
  assert.equal(job.attempts, 3);
  assert.equal(sends, 3);
  assert.equal(job.last_error, "SMTP_DELIVERY_FAILED");
  assert.equal((await row.reload()).order_status, "shipping");
  await job.update({ status: "sending", attempts: 1, lease_until: new Date(0) });
  await processNextEmail({ sendMail: async () => ({ accepted: [job.recipient], rejected: [] }) });
  assert.equal((await job.reload()).status, "sent");
  const mail = buildOrderEmail({ id: 999, recipient: "safe@example.test", payload: { event: "cancel_failed", order_code: "TS-1", reason: '<script>alert("x")</script>', occurred_at: new Date().toISOString() } });
  assert.match(mail.text, /Lý do:/);
  assert.ok(!mail.html.includes("<script>"));
});

test("lỗi kỹ thuật khi hủy được rollback, ghi email thất bại riêng sau khi DB phục hồi", async () => {
  const row = await order();
  const key = randomUUID();
  const stock = (await variant.reload()).stock;
  History.addHook("beforeCreate", "fail-cancel", () => { throw new Error("internal test SQL details"); });
  try {
    const response = await cancel(row, { key });
    assert.equal(response.status, 500);
    assert.equal(response.code, "CANCELLATION_FAILED");
    assert.ok(!response.message.includes("SQL"));
  } finally { History.removeHook("beforeCreate", "fail-cancel"); }
  assert.equal((await row.reload()).order_status, "pending");
  assert.equal((await variant.reload()).stock, stock);
  assert.equal(await History.count({ where: { order_id: row.id } }), 0);
  const email = await Outbox.findOne({ where: { order_id: row.id } });
  assert.equal(email.payload.event, "cancel_failed");
  assert.ok(email.payload.reason.includes("lỗi hệ thống"));
  assert.equal((await cancel(row, { key })).status, 500);
  assert.equal(await Outbox.count({ where: { order_id: row.id } }), 1);
});

test("dữ liệu kho sai không hoàn một phần, vẫn ghi nhận hủy thất bại có lý do", async () => {
  const row = await order();
  await OrderItem.update({ quantity: -1 }, { where: { order_id: row.id } });
  const stock = (await variant.reload()).stock;
  assert.equal((await cancel(row)).status, 409);
  assert.equal((await variant.reload()).stock, stock);
  assert.equal((await row.reload()).order_status, "pending");
  const email = await Outbox.findOne({ where: { order_id: row.id } });
  assert.match(email.payload.reason, /Số lượng/);
});

test("thiếu recipient không chặn nghiệp vụ; query trùng và payload không hợp lệ bị chặn", async () => {
  await User.update({ email: null }, { where: { id: 4 } });
  const row = await order({ user_id: 4, receiver_email: null, order_status: "processing" });
  assert.equal((await advance(row, "processing", "shipping")).status, 200);
  const email = await Outbox.findOne({ where: { order_id: row.id } });
  assert.equal(email.status, "skipped");
  assert.equal(email.last_error, "MISSING_VALID_RECIPIENT");
  assert.equal((await api("/api/admin/orders?status=pending&status=confirmed")).status, 400);
  assert.equal((await api(`/api/admin/orders/${row.id}/cancel`, { method: "PUT", body: { expected_status: "shipping", reason: "", request_id: "bad" } })).status, 400);
});
