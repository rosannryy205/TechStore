const assert = require("node:assert/strict");
const { once } = require("node:events");
const test = require("node:test");
const jwt = require("jsonwebtoken");

const { User } = require("../src/models");
const { AUTH_COOKIE_NAME } = require("../src/utils/authCookie");

const APP_PATH = require.resolve("../src/app");
const PREVIEW_PATH = "/api/admin/shipper-preview/directions";
const ROUTE_REQUEST = {
  origin: { latitude: 10.7757, longitude: 106.6995 },
  destination: { latitude: 10.7798, longitude: 106.69985 },
};
const ROUTE_GEOMETRY = { type: "LineString", coordinates: [[106.6995, 10.7757], [106.69985, 10.7798]] };
const TEST_SECRET = "shipper-preview-test-signature";
const TEST_ORS_KEY = "shipper-preview-test-key";

async function startApp(t, runtime) {
  const environment = {
    NODE_ENV: runtime,
    JWT_SECRET: TEST_SECRET,
    ORS_API_KEY: TEST_ORS_KEY,
    ORS_BASE_URL: "https://api.heigit.org",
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

test("bản xem thử kiểm quyền, tọa độ và chuẩn hóa kết quả ORS", async (t) => {
  const send = globalThis.fetch;
  t.mock.method(User, "findByPk", (id) => ({ id, status: 1, role: id === 2 ? "customer" : "staff" }));
  const endpoint = await startApp(t, "development");

  const upstream = t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify({
    features: [{ geometry: ROUTE_GEOMETRY, properties: { summary: { distance: 500, duration: 90 } } }],
  })));

  assert.equal((await postDirections(send, endpoint)).status, 401);
  assert.equal((await postDirections(send, endpoint, 2)).status, 403);
  const invalidRequest = { ...ROUTE_REQUEST, destination: { latitude: 91, longitude: 106.69985 } };
  assert.equal((await postDirections(send, endpoint, 1, invalidRequest)).status, 400);
  assert.equal(upstream.mock.callCount(), 0);

  const response = await postDirections(send, endpoint, 1);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), {
    success: true,
    data: { geometry: ROUTE_GEOMETRY, distance_m: 500, duration_s: 90 },
  });
  const [orsUrl, options] = upstream.mock.calls[0].arguments;
  assert.equal(orsUrl.pathname, "/openrouteservice/v2/directions/driving-car/geojson");
  assert.equal(options.headers.Authorization, TEST_ORS_KEY);
  assert.deepEqual(JSON.parse(options.body).coordinates, ROUTE_GEOMETRY.coordinates);

  upstream.mock.mockImplementationOnce(async () => new Response(null, { status: 429 }));
  assert.equal((await postDirections(send, endpoint, 1)).status, 429);
  upstream.mock.mockImplementationOnce(async () => { throw new DOMException("Timeout", "TimeoutError"); });
  assert.equal((await postDirections(send, endpoint, 1)).status, 504);
  upstream.mock.mockImplementationOnce(async () => new Response(JSON.stringify({ features: [] })));
  assert.equal((await postDirections(send, endpoint, 1)).status, 502);

  for (let attempt = 0; attempt < 10; attempt += 1) {
    assert.equal((await postDirections(send, endpoint, 3)).status, 200);
  }
  assert.equal((await postDirections(send, endpoint, 3)).status, 429);
  assert.equal(upstream.mock.callCount(), 14);
});

test("API xem thử không được đăng ký ở production", async (t) => {
  const endpoint = await startApp(t, "production");
  assert.equal((await postDirections(fetch, endpoint)).status, 404);
});
