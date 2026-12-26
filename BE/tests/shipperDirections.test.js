const assert = require("node:assert/strict");
const { once } = require("node:events");
const test = require("node:test");
const jwt = require("jsonwebtoken");
const { Op } = require("sequelize");

const { Order, User } = require("../src/models");
const { AUTH_COOKIE_NAME } = require("../src/utils/authCookie");

const APP_PATH = require.resolve("../src/app");
const SHIPPER_ROUTES_PATH = require.resolve("../src/routes/client/shipperOrderRoutes");
const TEST_SECRET = "shipper-directions-test-signature";
const TEST_VIETMAP_KEY = "shipper-directions-vietmap-test-key";
const VALID_REQUEST = {
  origin: { latitude: 10.7757, longitude: 106.6995 },
  destination: { latitude: 10.7798, longitude: 106.69985 },
};
const VALID_GEOMETRY = {
  type: "LineString",
  coordinates: [[106.69916, 10.775564], [106.69985, 10.7798]],
};

const startApp = async (t) => {
  const environment = {
    NODE_ENV: "production",
    JWT_SECRET: TEST_SECRET,
    VIETMAP_API_KEY: TEST_VIETMAP_KEY,
  };
  const previousEnvironment = Object.entries(environment).map(([name, value]) => {
    const previousValue = process.env[name];
    process.env[name] = value;
    return [name, previousValue];
  });
  t.after(() => {
    for (const [name, value] of previousEnvironment) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });
  delete require.cache[SHIPPER_ROUTES_PATH];
  delete require.cache[APP_PATH];
  const server = require(APP_PATH).listen(0, "127.0.0.1");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await once(server, "listening");
  return `http://127.0.0.1:${server.address().port}`;
};

const postShipperDirections = (send, baseUrl, orderId, userId, payload = VALID_REQUEST) => {
  const headers = { "Content-Type": "application/json" };
  if (userId) {
    headers.Cookie = `${AUTH_COOKIE_NAME}=${jwt.sign({ userId }, TEST_SECRET)}`;
  }
  return send(`${baseUrl}/api/shipper/orders/${orderId}/directions`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });
};

test("POST /api/shipper/orders/:id/directions kiểm quyền, đơn hợp lệ và ánh xạ lỗi Vietmap", async (t) => {
  const send = globalThis.fetch;
  const users = {
    1: { id: 1, role: "shipper", status: 1, session_version: 0 },
    2: { id: 2, role: "customer", status: 1, session_version: 0 },
    3: { id: 3, role: "staff", status: 1, session_version: 0 },
    4: { id: 4, role: "admin", status: 1, session_version: 0 },
    5: { id: 5, role: "shipper", status: 0, session_version: 0 },
  };
  t.mock.method(User, "findByPk", (id) => users[id] || null);
  let accessibleOrder = { id: 101 };
  let remainingCount = 1;
  const findOrderMock = t.mock.method(Order, "findOne", async () => accessibleOrder);
  const countOrderMock = t.mock.method(Order, "count", async () => remainingCount);

  const baseUrl = await startApp(t);
  const upstream = t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify({
    code: "OK",
    paths: [{ distance: 1319.4, time: 162657, points: VALID_GEOMETRY }],
  })));

  assert.equal((await postShipperDirections(send, baseUrl, 101)).status, 401);
  assert.equal((await postShipperDirections(send, baseUrl, 101, 2)).status, 403);
  assert.equal((await postShipperDirections(send, baseUrl, 101, 3)).status, 403);
  assert.equal((await postShipperDirections(send, baseUrl, 101, 4)).status, 403);
  const locked = await postShipperDirections(send, baseUrl, 101, 5);
  assert.equal(locked.status, 403);
  assert.equal((await locked.json()).code, "ACCOUNT_LOCKED");

  assert.equal((await postShipperDirections(send, baseUrl, "abc", 1)).status, 400);
  assert.equal((await postShipperDirections(send, baseUrl, 0, 1)).status, 400);
  assert.equal((await postShipperDirections(send, baseUrl, 101, 1, {
    ...VALID_REQUEST,
    origin: { latitude: 10.77, longitude: 181 },
  })).status, 400);
  assert.equal((await postShipperDirections(send, baseUrl, 101, 1, {
    ...VALID_REQUEST,
    destination: [],
  })).status, 400);

  accessibleOrder = null;
  assert.equal((await postShipperDirections(send, baseUrl, 101, 1)).status, 404);
  assert.equal(upstream.mock.callCount(), 0);
  assert.deepEqual(findOrderMock.mock.calls[0].arguments[0].where, {
    id: 101,
    [Op.or]: [
      { order_status: "shipping", shipper_id: null },
      { order_status: "awaiting_receipt", shipper_id: 1 },
    ],
  });

  accessibleOrder = { id: 101 };
  const okResponse = await postShipperDirections(send, baseUrl, 101, 1);
  assert.equal(okResponse.status, 200);
  assert.equal(okResponse.headers.get("cache-control"), "no-store");
  assert.deepEqual(await okResponse.json(), {
    success: true,
    data: {
      geometry: VALID_GEOMETRY,
      distance_m: 1319.4,
      duration_s: 162.657,
      is_arrived: false,
    },
  });
  assert.equal(findOrderMock.mock.callCount(), 2);
  assert.equal(countOrderMock.mock.callCount(), 1);
  assert.deepEqual(countOrderMock.mock.calls[0].arguments[0].where, {
    id: 101,
    [Op.or]: [
      { order_status: "shipping", shipper_id: null },
      { order_status: "awaiting_receipt", shipper_id: 1 },
    ],
  });
  const [vietmapUrl] = upstream.mock.calls[0].arguments;
  assert.equal(vietmapUrl.pathname, "/api/route/v4");
  assert.equal(vietmapUrl.searchParams.get("vehicle"), "motorcycle");
  assert.equal(vietmapUrl.searchParams.get("points_encoded"), "false");

  upstream.mock.mockImplementationOnce(async () => new Response(JSON.stringify({
    code: "OK",
    paths: [{ distance: 31, time: 5000, points: VALID_GEOMETRY }],
  })));
  const notYetArrived = await postShipperDirections(send, baseUrl, 101, 1);
  assert.equal((await notYetArrived.json()).data.is_arrived, false);

  upstream.mock.mockImplementationOnce(async () => new Response(JSON.stringify({
    code: "OK",
    paths: [{ distance: 30, time: 5000, points: VALID_GEOMETRY }],
  })));
  const nearResponse = await postShipperDirections(send, baseUrl, 101, 1);
  assert.equal(nearResponse.status, 200);
  assert.equal((await nearResponse.json()).data.is_arrived, true);

  upstream.mock.mockImplementationOnce(async () => new Response(JSON.stringify({
    code: "OK",
    paths: [{
      distance: 0,
      time: 0,
      points: { type: "LineString", coordinates: [[106.6995, 10.7757]] },
    }],
  })));
  const singlePointResponse = await postShipperDirections(send, baseUrl, 101, 1);
  assert.equal(singlePointResponse.status, 200);
  assert.equal((await singlePointResponse.json()).data.is_arrived, true);

  // Đơn vừa bị Shipper khác nhận trong lúc đợi Vietmap phản hồi.
  remainingCount = 0;
  assert.equal((await postShipperDirections(send, baseUrl, 101, 1)).status, 404);
  remainingCount = 1;

  upstream.mock.mockImplementationOnce(async () => new Response(JSON.stringify({ code: "ERROR_UNKNOWN" })));
  const routeNotFound = await postShipperDirections(send, baseUrl, 101, 1);
  assert.equal(routeNotFound.status, 422);
  const routeNotFoundBody = await routeNotFound.json();
  assert.equal(routeNotFoundBody.code, "ROUTE_NOT_FOUND");
  assert.equal(JSON.stringify(routeNotFoundBody).includes(TEST_VIETMAP_KEY), false);

  upstream.mock.mockImplementationOnce(async () => new Response(null, { status: 429 }));
  const limited = await postShipperDirections(send, baseUrl, 101, 1);
  assert.equal(limited.status, 429);
  assert.equal((await limited.text()).includes(TEST_VIETMAP_KEY), false);

  upstream.mock.mockImplementationOnce(async () => { throw new DOMException("Timeout", "TimeoutError"); });
  const timedOut = await postShipperDirections(send, baseUrl, 101, 1);
  assert.equal(timedOut.status, 504);
  assert.equal((await timedOut.text()).includes(TEST_VIETMAP_KEY), false);

  upstream.mock.mockImplementationOnce(async () => new Response("not-json", { status: 200 }));
  const malformed = await postShipperDirections(send, baseUrl, 101, 1);
  assert.equal(malformed.status, 502);
  assert.equal((await malformed.text()).includes(TEST_VIETMAP_KEY), false);

  delete process.env.VIETMAP_API_KEY;
  const unconfigured = await postShipperDirections(send, baseUrl, 101, 1);
  assert.equal(unconfigured.status, 503);
  assert.equal((await unconfigured.text()).includes(TEST_VIETMAP_KEY), false);
});

test("POST /api/shipper/orders/:id/directions giới hạn 30 lượt/phút mỗi Shipper", async (t) => {
  const send = globalThis.fetch;
  t.mock.method(User, "findByPk", (id) => ({ id, role: "shipper", status: 1, session_version: 0 }));
  t.mock.method(Order, "findOne", async () => ({ id: 202 }));
  t.mock.method(Order, "count", async () => 1);

  const baseUrl = await startApp(t);
  const upstream = t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify({
    code: "OK",
    paths: [{ distance: 500, time: 60000, points: VALID_GEOMETRY }],
  })));

  for (let attempt = 0; attempt < 30; attempt += 1) {
    assert.equal((await postShipperDirections(send, baseUrl, 202, 30)).status, 200);
  }
  assert.equal((await postShipperDirections(send, baseUrl, 202, 30)).status, 429);
  assert.equal(upstream.mock.callCount(), 30);
});
