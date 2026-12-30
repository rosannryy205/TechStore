const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { after, before, mock, test } = require("node:test");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { Sequelize } = require("sequelize");

require("dotenv").config({ quiet: true });

const database = `techstore_internal_account_test_${process.pid}`;
process.env.DB_NAME = database;
process.env.DB_DIALECT = "mysql";
process.env.JWT_SECRET = randomUUID();
process.env.NODE_ENV = "development";
Object.assign(process.env, {
  RESEND_API_KEY: "test-resend-key",
  RESEND_FROM: "techstore@example.test",
  LOGIN_RATE_LIMIT_MAX: "20",
});

const { sequelize, User, Order } = require("../src/models");
const EmailVerificationCode = require("../src/models/emailVerificationCodeModel");
const REGISTER_URL = "/api/admin/auth/register";
const LOGIN_URL = "/api/admin/auth/login";
const PENDING_URL = "/api/admin/users/pending";
const PASSWORD = randomUUID();
let connection;
let createdDatabase = false;
let server;
let baseUrl;
let mailFailure = false;
const deliveredCodes = new Map();

const session = (userId) => `auth_token=${jwt.sign({ userId }, process.env.JWT_SECRET)}`;
const profile = (email) => ({
  email,
  password: PASSWORD,
  name: "Nguyễn Ngọc Lan",
  phone: "0901234567",
  address: "12 Nguyễn Trãi, Thành phố Hồ Chí Minh",
});

const request = async (path, { cookie, method = "GET", body } = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body && { "Content-Type": "application/json" }),
      ...(cookie && { Cookie: cookie }),
    },
    body: body && JSON.stringify(body),
  });
  const payload = await response.json().catch(() => null);
  return { status: response.status, payload, cookie: response.headers.get("set-cookie") };
};

const post = (path, body, cookie) => request(path, { method: "POST", body, cookie });

const submitPendingAccount = async (email) => {
  const sent = await post(`${REGISTER_URL}/send-code`, { email });
  assert.equal(sent.status, 200);
  const created = await post(REGISTER_URL, { ...profile(email), code: deliveredCodes.get(email) });
  assert.equal(created.status, 201);
  return created.payload.data.id;
};

before(async () => {
  const originalFetch = globalThis.fetch;
  mock.method(globalThis, "fetch", async (input, options) => {
    if (new URL(input).origin === baseUrl) return originalFetch(input, options);

    assert.equal(input, "https://api.resend.com/emails");
    assert.equal(options.method, "POST");
    assert.equal(new Headers(options.headers).get("authorization"), "Bearer test-resend-key");
    const { from, to, text } = JSON.parse(options.body);
    assert.equal(from, "techstore@example.test");
    assert.ok(Array.isArray(to));
    assert.equal(to.length, 1);
    const code = text.match(/\b\d{6}\b/)?.[0];
    assert.ok(code);
    if (mailFailure) return Response.json({ message: "Synthetic Resend failure" }, { status: 503 });
    deliveredCodes.set(to[0], code);
    return Response.json({ id: randomUUID() });
  });
  assert.match(database, /^techstore_internal_account_test_\d+$/);
  connection = new Sequelize("mysql", process.env.DB_USER || "root", process.env.DB_PASSWORD || "", {
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || 3306,
    dialect: "mysql",
    logging: false,
  });
  await connection.query(`CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  createdDatabase = true;
  sequelize.options.logging = false;
  await sequelize.sync();
  await User.bulkCreate([
    { id: 1, email: "admin@example.test", role: "admin", status: 1 },
    { id: 2, email: "staff@example.test", role: "staff", status: 1 },
    { id: 3, email: "customer@example.test", role: "customer", status: 1 },
    { id: 4, email: "locked@example.test", role: "admin", status: 0 },
    { id: 5, email: "second-admin@example.test", role: "admin", status: 1 },
    { id: 6, email: "customeraccount@gmail.com", role: "customer", status: 1 },
  ].map((actor) => ({ ...actor, name: actor.role })));
  server = require("../src/app").listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  try {
    if (server?.listening) await new Promise((resolve) => server.close(resolve));
  } finally {
    mock.restoreAll();
    await sequelize.close();
    try {
      if (createdDatabase) await connection.query(`DROP DATABASE \`${database}\``);
    } finally {
      await connection?.close();
    }
  }
});

test("OTP nội bộ tạo một hồ sơ chờ, chỉ Admin thấy thông tin và chưa thể đăng nhập", async () => {
  const account = profile("lan.ops@example.test");
  const sent = await post(`${REGISTER_URL}/send-code`, { email: account.email });
  assert.equal(sent.status, 200);
  assert.deepEqual(sent.payload, { success: true, data: { sent: true } });
  const code = deliveredCodes.get(account.email);
  assert.match(code, /^\d{6}$/);

  const registrations = await Promise.all([
    post(REGISTER_URL, { ...account, code }),
    post(REGISTER_URL, { ...account, code }),
  ]);
  assert.deepEqual(registrations.map(({ status }) => status).sort(), [201, 409]);
  const created = registrations.find(({ status }) => status === 201);
  assert.equal(created.cookie, null);
  const id = created.payload.data.id;
  assert.deepEqual(created.payload, { success: true, data: { id } });

  const credentials = { email: account.email, password: account.password };
  const pendingLogin = await post(LOGIN_URL, credentials);
  assert.equal(pendingLogin.status, 403);
  assert.equal(pendingLogin.payload.code, "ACCOUNT_PENDING");
  assert.equal(pendingLogin.cookie, null);
  assert.equal((await post(LOGIN_URL, { ...credentials, password: `wrong-${PASSWORD}` })).status, 401);
  assert.equal((await post("/api/auth/login", credentials)).status, 403);

  for (const cookie of [session(2), session(3), session(4)]) {
    assert.equal((await request(`${PENDING_URL}/${id}`, { cookie })).status, 403);
  }
  assert.equal((await request(PENDING_URL)).status, 401);
  const admin = session(1);
  const list = await request(PENDING_URL, { cookie: admin });
  assert.equal(list.status, 200);
  const pending = list.payload.data.find((row) => row.id === id);
  assert.deepEqual(pending, { id, name: account.name, email: account.email, created_at: pending.created_at });
  const detail = await request(`${PENDING_URL}/${id}`, { cookie: admin });
  assert.equal(detail.status, 200);
  assert.deepEqual(detail.payload.data, { ...pending, phone: account.phone, address: account.address });
  const oldList = await request("/api/users", { cookie: admin });
  assert.equal(oldList.status, 200);
  assert.ok(oldList.payload.data.every((row) => row.id !== id));
});

test("chỉ Admin hoạt động duyệt, Staff mới chỉ làm việc theo quyền duyệt đơn", async () => {
  const email = "staff-moi@example.test";
  const id = await submitPendingAccount(email);
  const approveUrl = `${PENDING_URL}/${id}/approve`;
  const assignment = { role: "staff", can_approve_orders: true };
  assert.equal((await post(approveUrl, assignment, session(2))).status, 403);
  assert.equal((await post(approveUrl, assignment, session(4))).status, 403);
  assert.equal((await post(approveUrl, { ...assignment, can_approve_orders: false }, session(1))).status, 400);
  assert.equal((await post(`${PENDING_URL}/987654321/approve`, assignment, session(1))).status, 404);
  const customerApproval = await post(`${PENDING_URL}/3/approve`, assignment, session(1));
  assert.equal(customerApproval.status, 404);
  assert.equal(customerApproval.payload.code, "NOT_FOUND");
  const approvals = await Promise.all([
    post(approveUrl, assignment, session(1)),
    post(approveUrl, assignment, session(5)),
  ]);
  assert.deepEqual(approvals.map(({ status }) => status).sort(), [200, 409]);
  assert.equal(approvals.find(({ status }) => status === 409).payload.code, "ACCOUNT_ALREADY_APPROVED");
  assert.deepEqual(approvals.find(({ status }) => status === 200).payload.data, {
    id, name: profile(email).name, email, role: "staff", status: 1, can_approve_orders: true,
  });
  assert.equal((await request(`${PENDING_URL}/${id}`, { cookie: session(1) })).status, 404);
  const login = await post(LOGIN_URL, { email, password: PASSWORD });
  assert.equal(login.status, 200);
  assert.equal(login.payload.data.user.role, "staff");
  const cookie = login.cookie.split(";", 1)[0];
  const firstOrder = await Order.create({ user_id: 3, order_status: "pending", payment_method: "cod" });
  const secondOrder = await Order.create({ user_id: 3, order_status: "processing", payment_method: "cod" });
  const ordersPath = "/api/admin/orders";
  const firstPath = `${ordersPath}/${firstOrder.id}`;

  const list = await request(ordersPath, { cookie });
  assert.equal(list.status, 200);
  assert.equal(list.payload.data.find((row) => row.id === firstOrder.id).can_cancel, false);
  const detail = await request(firstPath, { cookie });
  assert.equal(detail.status, 200);
  assert.equal(detail.payload.data.can_cancel, false);
  assert.equal((await request(firstPath, { cookie: session(2) })).payload.data.can_cancel, true);
  assert.equal((await request("/api/admin/brands", { cookie: session(2) })).status, 200);

  const denied = await request(`${firstPath}/cancel`, {
    cookie,
    method: "PUT",
    body: { expected_status: "pending", request_id: randomUUID(), reason: "Kiểm phạm vi quyền" },
  });
  assert.equal(denied.status, 403);
  for (const path of ["brands", "categories", "products", "variant-attributes"]) {
    assert.equal((await request(`/api/admin/${path}`, { cookie })).status, 403);
    assert.equal((await post(`/api/admin/${path}`, { name: "Không được phép" }, cookie)).status, 403);
  }
  assert.equal((await post("/api/admin/shipper-preview/directions", {}, cookie)).status, 403);
  const unchanged = await request(firstPath, { cookie: session(1) });
  assert.equal(unchanged.payload.data.order_status, "pending");
  assert.deepEqual(unchanged.payload.data.status_history, []);
  assert.deepEqual(unchanged.payload.data.email_notifications, []);

  const advanced = await request(`${firstPath}/status`, {
    cookie, method: "PATCH", body: { expected_status: "pending", target_status: "confirmed" },
  });
  assert.equal(advanced.status, 200);
  const processed = await post(`${ordersPath}/bulk-status`, {
    orders: [{ id: firstOrder.id, expected_status: "confirmed" }],
    target_status: "processing",
  }, cookie);
  assert.equal(processed.status, 200);
  assert.equal(processed.payload.data.updatedCount, 1);
  const shipped = await request(`${ordersPath}/${secondOrder.id}/status`, {
    cookie, method: "PATCH", body: { expected_status: "processing", target_status: "shipping" },
  });
  assert.equal(shipped.status, 200);

  const revoked = await request(`/api/admin/users/${id}/order-approval`, {
    cookie: session(1), method: "PUT", body: { can_approve_orders: false },
  });
  assert.equal(revoked.status, 200);
  assert.equal((await request(ordersPath, { cookie })).status, 403);
  assert.equal((await request(firstPath, { cookie })).status, 403);
  assert.equal((await request("/api/admin/brands", { cookie })).status, 403);
});

test("Admin duyệt Staff theo tác vụ và phiên đang mở thấy quyền mới ngay sau khi đổi", async () => {
  const email = "staff-tac-vu@example.test";
  const id = await submitPendingAccount(email);
  const approveUrl = `${PENDING_URL}/${id}/approve`;
  const rolesUrl = `/api/admin/users/${id}/staff-roles`;
  const admin = session(1);
  const setRoles = (roles, cookie = admin, path = rolesUrl) => request(path, {
    cookie, method: "PUT", body: { staff_task_roles: roles },
  });
  for (const roles of [[], ["products", "products"], ["unknown"], null, "products"]) {
    assert.equal((await post(approveUrl, { role: "staff", staff_task_roles: roles }, admin)).status, 400);
  }
  assert.equal((await post(approveUrl, { role: "shipper", staff_task_roles: ["products"] }, admin)).status, 400);
  const granted = await post(approveUrl, { role: "staff", staff_task_roles: ["products"] }, admin);
  assert.equal(granted.status, 200);
  const productAccess = { staff_access_mode: "task_roles", staff_task_roles: ["products"], can_approve_orders: false };
  assert.deepEqual(granted.payload.data, { id, name: profile(email).name, email, role: "staff", status: 1, ...productAccess });

  const login = await post(LOGIN_URL, { email, password: PASSWORD });
  assert.equal(login.status, 200);
  const cookie = login.cookie.split(";", 1)[0];
  const lookup = `/api/admin/users/delivery-access?email=${email}`;
  for (const account of [login.payload.data.user, (await request("/api/auth/me", { cookie })).payload.data.user, (await request(lookup, { cookie: admin })).payload.data]) {
    for (const [field, value] of Object.entries(productAccess)) assert.deepEqual(account[field], value);
    assert.equal(Object.hasOwn(account, "internal_approved_at"), false);
  }
  for (const path of ["products", "brands", "variant-attributes"]) {
    assert.equal((await request(`/api/admin/${path}`, { cookie })).status, 200);
  }
  for (const path of ["brands", "categories", "variant-attributes", "orders/bulk-status", "shipper-preview/directions"]) {
    const denied = await post(`/api/admin/${path}`, {}, cookie);
    assert.equal(denied.status, 403);
    assert.equal(denied.payload.code, "STAFF_TASK_FORBIDDEN");
    assert.equal(denied.cookie, null);
  }
  assert.equal((await setRoles(["orders"], cookie)).status, 403);
  assert.equal((await setRoles(["orders"], session(4))).status, 403);
  assert.equal((await setRoles(["orders"], admin, "/api/admin/users/3/staff-roles")).status, 409);
  assert.equal((await setRoles(["orders", "orders"])).status, 400);
  assert.equal((await request(`/api/admin/users/${id}/order-approval`, {
    cookie: admin, method: "PUT", body: { can_approve_orders: true },
  })).status, 409);

  const roles = ["categories", "orders", "inventory", "banners", "dashboard"];
  const changed = await setRoles(roles);
  assert.equal(changed.status, 200);
  assert.deepEqual(changed.payload.data.staff_task_roles, roles);
  assert.equal(changed.payload.data.can_approve_orders, true);
  assert.equal((await request("/api/admin/brands", { cookie })).status, 200);
  assert.equal((await request("/api/admin/orders", { cookie })).status, 200);
  assert.equal((await request("/api/admin/products", { cookie })).payload.code, "STAFF_TASK_FORBIDDEN");
  assert.equal((await setRoles([])).status, 200);
  const freshUser = (await request("/api/auth/me", { cookie })).payload.data.user;
  assert.deepEqual(freshUser.staff_task_roles, []);
  assert.equal(freshUser.can_approve_orders, false);
  assert.equal(freshUser.staff_access_mode, "task_roles");
  assert.equal((await request("/api/admin/orders", { cookie })).payload.code, "STAFF_TASK_FORBIDDEN");

  const locked = await User.create({ role: "staff", status: 0, email: "locked-staff-m3@example.test" });
  const configured = await setRoles(["dashboard"], admin, `/api/admin/users/${locked.id}/staff-roles`);
  assert.equal(configured.status, 200);
  assert.equal(configured.payload.data.status, 0);
  assert.equal((await request("/api/auth/me", { cookie: session(locked.id) })).payload.code, "ACCOUNT_LOCKED");
});

test("OTP dùng đúng mục đích, chỉ dùng một lần và hết hiệu lực đúng hạn", async () => {
  const email = "customer-code@example.test";
  const code = "123456";
  const account = { ...profile(email), code };
  const codeHash = await bcrypt.hash(code, 4);
  const expiresAt = new Date(Date.now() + 60_000);
  await EmailVerificationCode.bulkCreate([
    { email, code_hash: codeHash, expires_at: expiresAt },
    { email: "expired@example.test", purpose: "internal", code_hash: codeHash, expires_at: new Date(Date.now() - 1000) },
    { email: "used@example.test", purpose: "internal", code_hash: codeHash, expires_at: expiresAt, used_at: new Date() },
  ]);
  assert.equal((await post(REGISTER_URL, account)).status, 400);
  for (const address of ["expired@example.test", "used@example.test"]) {
    assert.equal((await post(REGISTER_URL, { ...profile(address), code })).status, 400);
  }
  for (let failedCount = 0; failedCount < 6; failedCount += 1) {
    const invalid = await post("/api/register", { email, password: PASSWORD, code: "000000" });
    assert.equal(invalid.status, 400);
    assert.equal(invalid.payload.code, undefined);
  }
  const customer = await post("/api/register", { email, password: PASSWORD, code });
  assert.equal(customer.status, 201);
  assert.equal(customer.payload.data.role, "customer");
  assert.equal((await post("/api/auth/login", { email, password: PASSWORD })).status, 200);
  const invalidDuplicate = await post("/api/register", { email, password: PASSWORD, code });
  assert.equal(invalidDuplicate.status, 400);
  assert.equal(invalidDuplicate.payload.code, undefined);

  const internalEmail = "purpose-internal@example.test";
  assert.equal((await post(`${REGISTER_URL}/send-code`, { email: internalEmail })).status, 200);
  const internalCode = deliveredCodes.get(internalEmail);
  assert.equal((await post("/api/register", { email: internalEmail, password: PASSWORD, code: internalCode })).status, 400);
  assert.equal((await post(REGISTER_URL, { ...profile(internalEmail), code: internalCode })).status, 201);

  const sharedEmail = "shared@example.test";
  const otherCode = "654321";
  await EmailVerificationCode.bulkCreate([
    { email: sharedEmail, purpose: "customer", code_hash: codeHash, expires_at: expiresAt },
    { email: sharedEmail, purpose: "internal", code_hash: await bcrypt.hash(otherCode, 4), expires_at: expiresAt },
  ]);
  const concurrent = await Promise.all([
    post("/api/register", { email: sharedEmail, password: PASSWORD, code }),
    post(REGISTER_URL, { ...profile(sharedEmail), code: otherCode }),
  ]);
  assert.deepEqual(concurrent.map(({ status }) => status).sort(), [201, 409]);
});

test("trùng email không phát mã, kiểm hồ sơ hợp lệ và giới hạn gửi, thử mã", async () => {
  const duplicate = await post(`${REGISTER_URL}/send-code`, { email: "CUSTOMER.ACCOUNT+ops@GMAIL.COM" });
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.payload.message, "Tài khoản đã được sử dụng");
  assert.equal(deliveredCodes.has("customeraccount@gmail.com"), false);

  const email = "limited@example.test";
  for (let sentCount = 0; sentCount < 3; sentCount += 1) {
    assert.equal((await post(`${REGISTER_URL}/send-code`, { email })).status, 200);
  }
  assert.equal((await post(`${REGISTER_URL}/send-code`, { email: "LIMITED@example.test" })).status, 429);

  const code = deliveredCodes.get(email);
  const account = { ...profile(email), code };
  for (const invalidProfile of [{ name: " " }, { phone: "123abc" }, { address: "" }]) {
    assert.equal((await post(REGISTER_URL, { ...account, ...invalidProfile })).status, 400);
  }
  const wrongCode = code === "000000" ? "111111" : "000000";
  for (let failedCount = 0; failedCount < 5; failedCount += 1) {
    assert.equal((await post(REGISTER_URL, { ...account, code: wrongCode })).status, 400);
  }
  assert.equal((await post(REGISTER_URL, account)).status, 429);
});

test("lỗi khi ghi hồ sơ giữ OTP có thể thử lại và lỗi Resend không báo đã gửi", async () => {
  const email = "rollback@example.test";
  const account = profile(email);
  try {
    mailFailure = true;
    const failed = await post(`${REGISTER_URL}/send-code`, { email });
    assert.equal(failed.status, 500);
    assert.equal(failed.payload.success, false);
    assert.equal(deliveredCodes.has(email), false);
  } finally {
    mailFailure = false;
  }
  assert.equal((await post(`${REGISTER_URL}/send-code`, { email })).status, 200);
  const code = deliveredCodes.get(email);
  await sequelize.query("CREATE TRIGGER reject_internal_test_profile BEFORE INSERT ON users FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Synthetic insertion failure'");
  try {
    assert.equal((await post(REGISTER_URL, { ...account, code })).status, 500);
    const list = await request(PENDING_URL, { cookie: session(1) });
    assert.ok(list.payload.data.every((row) => row.email !== email));
  } finally {
    await sequelize.query("DROP TRIGGER reject_internal_test_profile");
  }
  assert.equal((await post(REGISTER_URL, { ...account, code })).status, 201);
});

test("Shipper sau phê duyệt chỉ hoàn tất đơn đã nhận", async () => {
  const email = "shipper-moi@example.test";
  const id = await submitPendingAccount(email);
  const approveUrl = `${PENDING_URL}/${id}/approve`;
  assert.equal((await post(approveUrl, { role: "shipper", can_approve_orders: true }, session(1))).status, 400);
  assert.equal((await post(approveUrl, { role: "shipper", can_approve_orders: false }, session(1))).status, 200);
  const credentials = { email, password: PASSWORD };
  const login = await post(LOGIN_URL, credentials);
  assert.equal(login.status, 200);
  assert.equal(login.payload.data.user.role, "shipper");
  const cookie = login.cookie.split(";", 1)[0];
  const order = await Order.create({ user_id: 3, order_status: "shipping", payment_method: "cod", total_amount: 1000 });
  const ordersPath = "/api/shipper/orders";
  assert.equal((await request("/api/admin/orders", { cookie })).status, 403);
  assert.equal((await request(`${ordersPath}?scope=available`, { cookie })).status, 200);
  const finish = () => request(`${ordersPath}/${order.id}/result`, {
    cookie, method: "PATCH", body: { target_status: "completed", cod_collected: true },
  });
  assert.equal((await finish()).status, 404);
  assert.equal((await request(`${ordersPath}/${order.id}/claim`, { cookie, method: "PUT" })).status, 200);
  const received = await finish();
  assert.equal(received.status, 200);
  assert.equal(received.payload.data.order_status, "completed");
  assert.equal(received.payload.data.payment_status, "paid");
});
