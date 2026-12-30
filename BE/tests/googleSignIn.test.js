const { after, before, test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { OAuth2Client } = require("google-auth-library");
const { Sequelize } = require("sequelize");
require("dotenv").config({ quiet: true });

const database = `techstore_google_sign_in_test_${process.pid}`;
const ORIGIN = "http://localhost:5173";
const CLIENT_ID = "fixture.apps.googleusercontent.com";
const CREDENTIAL = "fixture.google.credential";
process.env.DB_NAME = database;
process.env.JWT_SECRET = randomUUID();
process.env.CORS_ORIGIN = ORIGIN;
process.env.GOOGLE_CLIENT_ID = CLIENT_ID;
process.env.LOGIN_RATE_LIMIT_MAX = "40";

const User = require("../src/models/userModel");
const { sequelize } = require("../src/config/db");
const { migrate } = require("../src/migrations/addGoogleSignIn");

let connection;
let isDatabaseCreated = false;
let server;
let baseUrl;
let legacyUser;
const claims = { sub: "fixture-sub", email: " Google@example.test ", email_verified: true };

const mockGoogle = (t, payload) => t.mock.method(OAuth2Client.prototype, "verifyIdToken", async (options) => {
  assert.deepEqual(options, { idToken: CREDENTIAL, audience: CLIENT_ID });
  return { getPayload: () => payload };
});

const request = (path, { body, origin, contentType, cookie } = {}) => fetch(`${baseUrl}${path}`, {
  method: body ? "POST" : "GET",
  headers: {
    ...(body ? { "Content-Type": contentType || "application/json" } : {}),
    ...(origin ? { Origin: origin } : {}),
    ...(cookie ? { Cookie: cookie } : {}),
  },
  body: typeof body === "string" ? body : body ? JSON.stringify(body) : undefined,
});

const login = () => request("/api/auth/google", { body: { credential: CREDENTIAL }, origin: ORIGIN });

before(async () => {
  connection = new Sequelize("mysql", process.env.DB_USER || "root", process.env.DB_PASSWORD || "", {
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || 3306,
    dialect: "mysql",
    logging: false,
  });
  assert.match(database, /^techstore_google_sign_in_test_\d+$/);
  await connection.query(`CREATE DATABASE ${database} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  isDatabaseCreated = true;
  sequelize.options.logging = false;
  await User.sync();
  legacyUser = await User.create({ email: "legacy@example.test", password: "fixture-password-hash" });
  const query = sequelize.getQueryInterface();
  await query.removeIndex("users", "users_google_sub_unique");
  await query.removeColumn("users", "google_sub");
  await migrate();
  await migrate();
  server = require("../src/app").listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  try {
    if (server) await new Promise((resolve) => server.close(resolve));
  } finally {
    try {
      await sequelize.close();
    } finally {
      if (connection) {
        try {
          if (isDatabaseCreated) await connection.query(`DROP DATABASE ${database}`);
        } finally {
          await connection.close();
        }
      }
    }
  }
});

test("migration can be repeated and retains the legacy account", async () => {
  const saved = await User.findByPk(legacyUser.id);
  assert.equal(saved.password, "fixture-password-hash");
  assert.equal(saved.google_sub, null);
});

test("concurrent Google requests create one customer and a session accepted by /me", async (t) => {
  mockGoogle(t, claims);
  const responses = await Promise.all([login(), login()]);
  const users = await Promise.all(responses.map(async (response) => {
    assert.equal(response.status, 200);
    const cookie = response.headers.get("set-cookie");
    assert.match(cookie, /^auth_token=[^;]+;.*HttpOnly/);
    const { data: { user } } = await response.json();
    assert.equal(user.email, "google@example.test");
    assert.equal(user.role, "customer");
    assert.equal("google_sub" in user, false);
    assert.equal("password" in user, false);
    const me = await request("/api/auth/me", { cookie: cookie.split(";")[0] });
    assert.equal(me.status, 200);
    const { data: { user: sessionUser } } = await me.json();
    assert.equal(sessionUser.id, user.id);
    assert.equal(sessionUser.email, user.email);
    return user;
  }));
  assert.equal(users[0].id, users[1].id);
  assert.equal(await User.count({ where: { email: users[0].email } }), 1);
  assert.equal((await User.findByPk(users[0].id)).password, null);

  const passwordLogin = await request("/api/auth/login", {
    body: { email: users[0].email, password: "fixture" },
  });
  assert.equal(passwordLogin.status, 401);
  assert.equal(passwordLogin.headers.get("set-cookie"), null);
  const logout = await request("/api/auth/logout", {
    body: {},
    cookie: responses[0].headers.get("set-cookie").split(";")[0],
  });
  assert.equal(logout.status, 200);
  assert.match(logout.headers.get("set-cookie"), /^auth_token=;/);
});

test("Google sign-in renews a revoked session at the current version", async (t) => {
  const sub = "revoked-session-sub";
  mockGoogle(t, { ...claims, sub, email: "revoked-session@example.test" });
  const initial = await login();
  assert.equal(initial.status, 200);
  const oldCookie = initial.headers.get("set-cookie").split(";")[0];
  await User.increment("session_version", { where: { google_sub: sub } });

  const rejected = await request("/api/auth/me", { cookie: oldCookie });
  assert.equal(rejected.status, 401);
  assert.equal((await rejected.json()).code, "SESSION_REVOKED");

  const renewed = await login();
  assert.equal(renewed.status, 200);
  const cookie = renewed.headers.get("set-cookie").split(";")[0];
  const me = await request("/api/auth/me", { cookie });
  assert.equal(me.status, 200);
  assert.equal((await me.json()).data.user.email, "revoked-session@example.test");
});

test("Google subject keeps its storefront profile when the Google email changes", async (t) => {
  const original = await User.findOne({ where: { google_sub: claims.sub } });
  mockGoogle(t, { ...claims, email: "updated@example.test" });
  const response = await login();
  assert.equal(response.status, 200);
  const { data: { user } } = await response.json();
  assert.equal(user.id, original.id);
  assert.equal(user.email, original.email);
});

test("Google rejects duplicate email without changing the existing user or issuing a session", async (t) => {
  mockGoogle(t, { ...claims, sub: "different-fixture-sub", email: legacyUser.email });
  const response = await login();
  assert.equal(response.status, 409);
  assert.equal((await response.json()).message, "Tài khoản email đã được sử dụng");
  assert.equal(response.headers.get("set-cookie"), null);
  assert.equal((await User.findByPk(legacyUser.id)).google_sub, null);
});

test("Google requires explicit storefront origin, JSON and a single credential string", async (t) => {
  const verifier = mockGoogle(t, claims);
  for (const [status, options] of [
    [403, {}],
    [403, { origin: "http://localhost:5174" }],
    [415, { origin: ORIGIN, contentType: "application/x-www-form-urlencoded" }],
    [400, { origin: ORIGIN, body: { credential: [CREDENTIAL] } }],
  ]) {
    const response = await request("/api/auth/google", { body: { credential: CREDENTIAL }, ...options });
    assert.equal(response.status, status);
    assert.equal(response.headers.get("set-cookie"), null);
  }
  assert.equal(verifier.mock.callCount(), 0);
});

test("Google rejects unverified email, missing subject and SDK rejection", async (t) => {
  for (const payload of [{ ...claims, email_verified: false }, { ...claims, sub: undefined }, null]) {
    const verifier = mockGoogle(t, payload);
    if (!payload) verifier.mock.mockImplementation(async () => { throw new Error("Invalid ID token"); });
    const response = await login();
    assert.equal(response.status, 401);
    assert.equal(response.headers.get("set-cookie"), null);
    verifier.mock.restore();
  }
});

test("Google respects locked status and is absent from the internal portal", async (t) => {
  const locked = await User.create({ email: "locked@example.test", google_sub: "locked-fixture-sub", status: 0 });
  mockGoogle(t, { ...claims, sub: locked.google_sub, email: locked.email });
  const response = await login();
  assert.equal(response.status, 403);
  assert.equal((await response.json()).code, "ACCOUNT_LOCKED");
  assert.equal(response.headers.get("set-cookie"), null);
  const internal = await request("/api/admin/auth/google", { body: { credential: CREDENTIAL }, origin: ORIGIN });
  assert.equal(internal.status, 404);
});
