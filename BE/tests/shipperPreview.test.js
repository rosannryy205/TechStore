const assert = require("node:assert/strict");
const { once } = require("node:events");
const test = require("node:test");
const jwt = require("jsonwebtoken");

const { User } = require("../src/models");
const { AUTH_COOKIE_NAME } = require("../src/utils/authCookie");

const APP_PATH = require.resolve("../src/app");
const PREVIEW_ROUTES_PATH = require.resolve("../src/routes/admin/shipperPreviewRoutes");
const PREVIEW_PATH = "/api/admin/shipper-preview/directions";
const ROUTE_REQUEST = {
  origin: { latitude: 10.7757, longitude: 106.6995 },
  destination: { latitude: 10.7798, longitude: 106.69985 },
};
const ROUTE_GEOMETRY = { type: "LineString", coordinates: [[106.6995, 10.7757], [106.69985, 10.7798]] };
const TEST_SECRET = "shipper-preview-test-signature";
const TEST_VIETMAP_KEY = "shipper-preview-vietmap-test-key";

async function startApp(t, runtime) {
  const environment = {
    NODE_ENV: runtime,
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
  delete require.cache[PREVIEW_ROUTES_PATH];
  delete require.cache[APP_PATH];
  const server = require(APP_PATH).listen(0, "127.0.0.1");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await once(server, "listening");
  return `http://127.0.0.1:${server.address().port}${PREVIEW_PATH}`;
}

function postDirections(send, endpoint, userId, request = ROUTE_REQUEST) {
  const headers = { "Content-Type": "application/json" };
  if (userId) {
    headers.Cookie = `${AUTH_COOKIE_NAME}=${jwt.sign({ userId }, TEST_SECRET)}`;
  }
  return send(endpoint, { method: "POST", headers, body: JSON.stringify(request) });
}

test("bản xem thử kiểm quyền, tọa độ và chuẩn hóa kết quả Vietmap Route v4", async (t) => {
  const send = globalThis.fetch;
  t.mock.method(User, "findByPk", (id) => ({ id, status: 1, role: id === 2 ? "customer" : "staff", session_version: 0 }));
  const endpoint = await startApp(t, "development");

  const upstream = t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify({
    code: "OK",
    paths: [{ distance: 1319.4, time: 162657, points: ROUTE_GEOMETRY }],
  })));

  assert.equal((await postDirections(send, endpoint)).status, 401);
  assert.equal((await postDirections(send, endpoint, 2)).status, 403);
  assert.equal((await postDirections(send, endpoint, 1, {
    ...ROUTE_REQUEST,
    destination: { latitude: 91, longitude: 106.69985 },
  })).status, 400);
  assert.equal((await postDirections(send, endpoint, 1, {
    ...ROUTE_REQUEST,
    origin: { latitude: "10.7757", longitude: 106.6995 },
  })).status, 400);
  assert.equal(upstream.mock.callCount(), 0);

  const response = await postDirections(send, endpoint, 1);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), {
    success: true,
    data: {
      geometry: ROUTE_GEOMETRY,
      distance_m: 1319.4,
      duration_s: 162.657,
      is_arrived: false,
    },
  });
  const [vietmapUrl] = upstream.mock.calls[0].arguments;
  assert.equal(vietmapUrl.origin, "https://maps.vietmap.vn");
  assert.equal(vietmapUrl.pathname, "/api/route/v4");
  assert.equal(vietmapUrl.searchParams.get("apikey"), TEST_VIETMAP_KEY);
  assert.equal(vietmapUrl.searchParams.get("vehicle"), "motorcycle");
  assert.equal(vietmapUrl.searchParams.get("points_encoded"), "false");
  assert.deepEqual(vietmapUrl.searchParams.getAll("point"), ["10.7757,106.6995", "10.7798,106.69985"]);

  upstream.mock.mockImplementationOnce(async () => new Response(JSON.stringify({
    code: "OK",
    paths: [{
      distance: 0,
      time: 0,
      points: { type: "LineString", coordinates: [[106.6995, 10.7757]] },
    }],
  })));
  const arrivedResponse = await postDirections(send, endpoint, 1);
  assert.equal(arrivedResponse.status, 200);
  assert.deepEqual(await arrivedResponse.json(), {
    success: true,
    data: {
      geometry: { type: "LineString", coordinates: [[106.6995, 10.7757]] },
      distance_m: 0,
      duration_s: 0,
      is_arrived: true,
    },
  });

  upstream.mock.mockImplementationOnce(async () => new Response(JSON.stringify({
    code: "ERROR_UNKNOWN",
    paths: null,
  })));
  const outOfBounds = await postDirections(send, endpoint, 1);
  assert.equal(outOfBounds.status, 422);
  assert.deepEqual(await outOfBounds.json(), {
    success: false,
    code: "ROUTE_NOT_FOUND",
    message: "Không tìm thấy tuyến đường giữa vị trí hiện tại và điểm giao.",
  });

  upstream.mock.mockImplementationOnce(async () => new Response(null, { status: 423 }));
  assert.equal((await postDirections(send, endpoint, 1)).status, 429);
  upstream.mock.mockImplementationOnce(async () => new Response(null, { status: 429 }));
  assert.equal((await postDirections(send, endpoint, 1)).status, 429);
  upstream.mock.mockImplementationOnce(async () => { throw new DOMException("Timeout", "TimeoutError"); });
  assert.equal((await postDirections(send, endpoint, 1)).status, 504);
  upstream.mock.mockImplementationOnce(async () => new Response(JSON.stringify({ code: "OK", paths: [] })));
  assert.equal((await postDirections(send, endpoint, 1)).status, 502);

  process.env.VIETMAP_API_KEY = "   ";
  assert.equal((await postDirections(send, endpoint, 1)).status, 503);
  process.env.VIETMAP_API_KEY = TEST_VIETMAP_KEY;

  for (let attempt = 0; attempt < 10; attempt += 1) {
    assert.equal((await postDirections(send, endpoint, 3)).status, 200);
  }
  assert.equal((await postDirections(send, endpoint, 3)).status, 429);
  assert.equal(upstream.mock.callCount(), 17);
});

test("API xem thử không được đăng ký ở production", async (t) => {
  const endpoint = await startApp(t, "production");
  assert.equal((await postDirections(fetch, endpoint)).status, 404);
});
