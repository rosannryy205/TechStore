const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { before, after, test } = require("node:test");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { Sequelize } = require("sequelize");

require("dotenv").config({ quiet: true });
const database = `techstore_shipper_revocation_test_${process.pid}`;
process.env.DB_NAME = database;
process.env.DB_DIALECT = "mysql";
process.env.JWT_SECRET = randomUUID();

const { sequelize, User, Order, ShipperRevocation } = require("../src/models");
const { migrate } = require("../src/migrations/addShipperRevocation");
const password = "Shipper-test-password";
const approvedAt = new Date("2026-01-01T00:00:00Z");
let connection;
let createdDatabase = false;
let server;
let baseUrl;
let passwordHash;
let admin;
let otherAdmin;
let customer;
let legacyShipper;

const legacySession = (id) => `auth_token=${jwt.sign({ userId: id }, process.env.JWT_SECRET)}`;
const createUser = (role, fields) => User.create({ role, email: `${randomUUID()}@example.test`, password: passwordHash, ...fields });
const request = async (url, cookie, method = "GET", body) => {
  const response = await fetch(`${baseUrl}${url}`, {
    method,
    headers: { Cookie: cookie || "", "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json(), cookie: response.headers.get("set-cookie") };
};
const revoke = (account, reason, actor = admin) =>
  request(`/api/admin/users/${account.id}/shipper/revoke`, legacySession(actor.id), "POST", { reason });
const lookup = (account) => request(`/api/admin/users/delivery-access?email=${encodeURIComponent(account.email)}`, legacySession(admin.id));
const countAudit = (account) => ShipperRevocation.count({ where: { account_id: account.id } });

before(async () => {
  assert.match(database, /^techstore_shipper_revocation_test_\d+$/);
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
  const query = sequelize.getQueryInterface();
  await query.dropTable("shipper_revocations");
  await query.removeColumn("users", "session_version");
  await sequelize.query("INSERT INTO users (email, role, created_at, updated_at) VALUES ('legacy@example.test', 'shipper', NOW(), NOW())");
  await migrate();
  await migrate();
  legacyShipper = await User.findOne({ where: { email: "legacy@example.test" } });
  assert.equal(legacyShipper.session_version, 0);

  passwordHash = await bcrypt.hash(password, 4);
  await legacyShipper.update({ password: passwordHash });
  admin = await createUser("admin");
  otherAdmin = await createUser("admin");
  customer = await createUser("customer");
  server = require("../src/app").listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server?.listening) await new Promise((resolve) => server.close(resolve));
  await sequelize.close();
  try {
    if (createdDatabase) await connection.query(`DROP DATABASE \`${database}\``);
  } finally {
    if (connection) await connection.close();
  }
});

test("thu hồi Customer-origin giữ đơn kết thúc và vô hiệu cả cookie cũ, cookie mới, riêng từng tài khoản", async () => {
  const shipper = legacyShipper;
  const credentials = { email: shipper.email, password };
  const signedIn = await request("/api/admin/auth/login", null, "POST", credentials);
  assert.equal(signedIn.status, 200);
  const originalCookie = signedIn.cookie.split(";")[0];
  const versionlessCookie = legacySession(shipper.id);
  assert.equal((await request("/api/shipper/orders?scope=mine", versionlessCookie)).status, 200);
  assert.equal((await lookup(shipper)).body.data.shipper_revoke_target, "customer");

  const terminal = [];
  for (const orderStatus of ["completed", "delivery_failed", "cancelled"]) {
    const order = await Order.create({ user_id: customer.id, shipper_id: shipper.id, order_status: orderStatus, payment_method: "cod", payment_status: "paid" });
    terminal.push((await order.reload()).toJSON());
  }
  const result = await revoke(shipper, "  Chuyển công việc  ");
  assert.deepEqual(result.body, {
    success: true,
    data: { id: shipper.id, name: null, email: shipper.email, role: "customer", status: 1, can_approve_orders: false, shipper_revoke_target: null },
  });
  assert.equal(result.status, 200);
  for (const order of terminal) assert.deepEqual((await Order.findByPk(order.id)).toJSON(), order);

  for (const cookie of [versionlessCookie, originalCookie]) {
    const stale = await request("/api/shipper/orders?scope=mine", cookie);
    assert.equal(stale.status, 401);
    assert.equal(stale.body.code, "SESSION_REVOKED");
    assert.match(stale.cookie, /^auth_token=;/);
  }
  assert.equal((await request("/api/auth/me", legacySession(customer.id))).status, 200);
  assert.equal((await request("/api/admin/auth/login", null, "POST", credentials)).body.code, "LOGIN_ROLE_FORBIDDEN");
  const signedInAsCustomer = await request("/api/auth/login", null, "POST", credentials);
  assert.equal(signedInAsCustomer.status, 200);
  assert.equal((await request("/api/auth/me", signedInAsCustomer.cookie.split(";")[0])).status, 200);
  const audit = await ShipperRevocation.findOne({ where: { account_id: shipper.id } });
  assert.deepEqual([audit.actor_id, audit.from_role, audit.to_role, audit.from_status, audit.to_status, audit.reason],
    [admin.id, "shipper", "customer", 1, 1, "Chuyển công việc"]);
  assert.ok(audit.created_at instanceof Date);
});

test("nguồn nội bộ quay lại chờ duyệt, giữ dấu duyệt và cookie thu hồi vẫn hết hiệu lực sau cấp lại", async () => {
  const shipper = await createUser("shipper", { internal_approved_by: admin.id, internal_approved_at: approvedAt });
  assert.equal((await lookup(shipper)).body.data.shipper_revoke_target, "pending_internal");
  const result = await revoke(shipper, "Tạm thu hồi");
  assert.equal(result.status, 200);
  assert.equal(result.body.data.role, "pending_internal");
  assert.equal(result.body.data.status, 2);
  await shipper.reload();
  assert.equal(shipper.internal_approved_by, admin.id);
  assert.deepEqual(shipper.internal_approved_at, approvedAt);
  const credentials = { email: shipper.email, password };
  assert.equal((await request("/api/admin/auth/login", null, "POST", credentials)).body.code, "ACCOUNT_PENDING");
  const approval = await request(`/api/admin/users/pending/${shipper.id}/approve`, legacySession(otherAdmin.id), "POST",
    { role: "shipper", can_approve_orders: false });
  assert.equal(approval.status, 200);
  const stale = await request("/api/shipper/orders/1/claim", legacySession(shipper.id), "PUT");
  assert.equal(stale.status, 401);
  assert.equal(stale.body.code, "SESSION_REVOKED");
  const fresh = await request("/api/admin/auth/login", null, "POST", credentials);
  assert.equal(fresh.status, 200);
  assert.equal((await request("/api/shipper/orders?scope=mine", fresh.cookie.split(";")[0])).status, 200);
  const audit = await ShipperRevocation.findOne({ where: { account_id: shipper.id } });
  assert.equal(audit.internal_approved_by, admin.id);
  assert.deepEqual(audit.internal_approved_at, approvedAt);
});

test("chặn thiếu quyền, đầu vào sai, không tìm thấy và dấu duyệt thiếu", async () => {
  const shipper = await createUser("shipper");
  const lockedAdmin = await createUser("admin", { status: 0 });
  const staff = await createUser("staff");
  const path = `/api/admin/users/${shipper.id}/shipper/revoke`;
  assert.equal((await request(path, null, "POST", { reason: "test" })).status, 401);
  for (const actor of [shipper, lockedAdmin, staff, customer]) {
    assert.equal((await revoke(shipper, "test", actor)).status, 403);
  }
  for (const reason of [undefined, 42, [], ["Lý do"], {}, "", "   ", "x".repeat(501)]) {
    assert.equal((await revoke(shipper, reason)).status, 400);
  }
  assert.equal((await revoke({ id: "abc" }, "Lý do")).status, 400);
  assert.equal((await revoke({ id: 999999 }, "Lý do")).status, 404);
  const ambiguous = await createUser("shipper", { internal_approved_at: approvedAt });
  assert.equal((await lookup(ambiguous)).body.data.shipper_revoke_target, null);
  for (const account of [customer, ambiguous]) {
    const result = await revoke(account, "Lý do");
    assert.equal(result.status, 409);
    assert.equal(result.body.code, "SHIPPER_REVOKE_CONFLICT");
    assert.equal(await countAudit(account), 0);
  }
  assert.equal(await countAudit(shipper), 0);
});

test("đếm đơn đang phụ trách kể cả trạng thái cũ NULL và giữ nguyên thanh toán", async () => {
  const shipper = await createUser("shipper");
  const order = await Order.create({ user_id: customer.id, shipper_id: shipper.id, order_status: "awaiting_receipt", payment_method: "cod" });
  const legacy = await Order.create({ user_id: customer.id, shipper_id: shipper.id, order_status: null });
  const result = await revoke(shipper, "Chờ xử lý đơn");
  assert.equal(result.status, 409);
  assert.equal(result.body.code, "SHIPPER_ACTIVE_ORDERS");
  assert.equal(result.body.active_order_count, 2);
  assert.equal(await countAudit(shipper), 0);
  assert.equal((await shipper.reload()).session_version, 0);
  assert.deepEqual([(await order.reload()).order_status, order.payment_status, order.shipper_id], ["awaiting_receipt", "pending", shipper.id]);
  assert.equal((await legacy.reload()).order_status, null);
});

test("hai Admin thu hồi đồng thời chỉ ghi một lần, lỗi audit rollback cả tài khoản", async () => {
  const shipper = await createUser("shipper");
  ShipperRevocation.addHook("beforeCreate", "testAuditFailure", () => { throw new Error("Synthetic audit failure"); });
  try {
    const failed = await revoke(shipper, "Kiểm tra rollback");
    assert.equal(failed.status, 500);
    assert.deepEqual(failed.body, { success: false, message: "Hệ thống chưa xử lý được yêu cầu. Vui lòng thử lại." });
  } finally {
    ShipperRevocation.removeHook("beforeCreate", "testAuditFailure");
  }
  assert.deepEqual([(await shipper.reload()).role, shipper.session_version], ["shipper", 0]);
  assert.equal(await countAudit(shipper), 0);
  const simultaneous = await Promise.all([revoke(shipper, "Admin A"), revoke(shipper, "Admin B", otherAdmin)]);
  assert.deepEqual(simultaneous.map(({ status }) => status).sort(), [200, 409]);
  assert.equal(await countAudit(shipper), 1);
  assert.equal((await shipper.reload()).session_version, 1);
});

test("thu hồi đồng thời với nhận đơn giữ nhất quán đơn và tài khoản", async () => {
  const shipper = await createUser("shipper");
  const order = await Order.create({ user_id: customer.id, order_status: "shipping", payment_method: "cod" });
  const [revoked, claimed] = await Promise.all([
    revoke(shipper, "Kiểm tra xử lý song song"),
    request(`/api/shipper/orders/${order.id}/claim`, legacySession(shipper.id), "PUT"),
  ]);
  await order.reload();
  if (claimed.status === 200) {
    assert.equal(revoked.body.code, "SHIPPER_ACTIVE_ORDERS");
    assert.equal(order.shipper_id, shipper.id);
    assert.equal((await shipper.reload()).role, "shipper");
  } else {
    assert.ok([401, 403].includes(claimed.status));
    assert.equal(revoked.status, 200);
    assert.equal(order.shipper_id, null);
    assert.equal((await shipper.reload()).role, "customer");
  }
});
