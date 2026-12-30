const { after, before, mock, test } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { setTimeout: delay } = require("node:timers/promises");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { Sequelize } = require("sequelize");
require("dotenv").config({ quiet: true });

const database = `techstore_optimization_test_${process.pid}`;
process.env.DB_NAME = database;
process.env.JWT_SECRET = crypto.randomUUID();

const {
  sequelize, User, Category, Brand, Product, ProductVariant, ProductImage,
  VariantAttribute, VariantAttributeValue, Cart, CartItem, Order, OrderItem,
  OrderStatusHistory, Review, ReviewMedia,
} = require("../src/models");
const EmailVerificationCode = require("../src/models/emailVerificationCodeModel");
const { createReview } = require("../src/services/client/reviewService");
const { getOrdersByUser } = require("../src/services/client/orderService");
const emailService = require("../src/services/client/emailService");

const shippingInfo = {
  receiver_name: "Test Customer",
  receiver_phone: "0901234567",
  address: "Test Address",
};
const sentCodes = [];
let nextCode = 0;
let connection, server, baseUrl;
let hasCreatedDatabase = false;

const api = async (path, { user, method = "GET", body } = {}) => {
  const isMultipart = body instanceof FormData;
  const headers = isMultipart ? {} : { "Content-Type": "application/json" };
  if (user) headers.Cookie = `auth_token=${jwt.sign({ userId: user }, process.env.JWT_SECRET)}`;
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    signal: AbortSignal.timeout(8_000),
    body: isMultipart ? body : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
};

const addCartItem = (user, productId, variantId, quantity = 1) =>
  api("/api/cart/items", { user, method: "POST", body: { productId, variantId, quantity } });
const checkout = (user, paymentMethod = "cod") =>
  api("/api/orders", { user, method: "POST", body: { ...shippingInfo, payment_method: paymentMethod } });

const createGate = () => {
  let release;
  const promise = new Promise((resolve) => { release = resolve; });
  return { promise, release };
};

before(async () => {
  assert.match(database, /^techstore_optimization_test_\d+$/);
  connection = new Sequelize("mysql", process.env.DB_USER || "root", process.env.DB_PASSWORD || "", {
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || 3306,
    dialect: "mysql",
    logging: false,
  });
  await connection.query(`CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  hasCreatedDatabase = true;
  sequelize.options.logging = false;
  await sequelize.sync();
  await User.bulkCreate(Array.from({ length: 13 }, (_, index) => ({
    id: index + 1,
    name: `Customer ${index + 1}`,
    email: `customer${index + 1}@example.test`,
    role: "customer",
    status: 1,
  })));
  await Category.create({ id: 1, name: "Test", slug: "test", status: 1 });
  await Brand.create({ id: 1, name: "Test", slug: "test", status: 1 });
  await Product.bulkCreate([
    { id: 1, category_id: 1, brand_id: 1, name: "First", slug: "first", description: "", sold_count: 9, created_at: new Date("2026-01-01") },
    { id: 2, category_id: 1, brand_id: 1, name: "Second", slug: "second", description: "", created_at: new Date("2026-01-02") },
  ]);
  await ProductVariant.bulkCreate([
    { id: 1, product_id: 1, sku: "FIRST", price: 100, sale_price: 80, stock: 10, sold_count: 9 },
    { id: 2, product_id: 1, sku: "LAST", price: 100, sale_price: 0, stock: 1 },
    { id: 3, product_id: 2, sku: "SECOND", price: 100, sale_price: 0, stock: 10 },
  ]);
  await VariantAttribute.create({ id: 1, name: "color", display_name: "Color" });
  await VariantAttributeValue.create({ variant_id: 1, attribute_id: 1, value: "blue" });
  await ProductImage.create({ product_id: 1, variant_id: 1, img_url: "/uploads/test.png", sort_order: 0 });

  const randomInt = crypto.randomInt;
  mock.method(crypto, "randomInt", (min, max) => {
    if (max === undefined) return randomInt(min);
    assert.deepEqual([min, max], [0, 1_000_000]);
    return nextCode;
  });
  mock.method(emailService, "sendVerificationEmail", async (message) => sentCodes.push(message));
  server = require("../src/app").listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  mock.restoreAll();
  await sequelize.close();
  try {
    if (hasCreatedDatabase) await connection.query(`DROP DATABASE \`${database}\``);
  } finally {
    await connection?.close();
  }
});

test("feed giữ thứ tự, phân trang, dữ liệu biến thể và lỗi truy vấn", async (t) => {
  for (const name of ["features", "popular", "newarrival"]) {
    const path = `/api/products/${name}`;
    const expected = name === "popular" ? [1, 2] : [2, 1];
    const first = await api(path);
    assert.equal(first.status, 200);
    assert.deepEqual(Object.keys(first.body).sort(), ["data", "limit", "page", "success", "total"]);
    assert.deepEqual(first.body.data.map(({ id }) => id), expected);
    assert.equal(first.body.data.find(({ id }) => id === 1).variants.find(({ id }) => id === 1).color, "blue");
    assert.equal(first.body.limit, 10);
    const second = await api(`${path}?page=2&limit=1`);
    assert.deepEqual([second.body.total, second.body.page, second.body.limit], [2, 2, 1]);
    assert.deepEqual(second.body.data.map(({ id }) => id), expected.slice(1));
    assert.deepEqual((await api(`${path}?page=3&limit=1`)).body.data, []);
  }
  const search = t.mock.method(Product, "findAndCountAll", async () => {
    throw Object.assign(new Error("Test feed failure"), { statusCode: 503 });
  });
  for (const name of ["features", "popular", "newarrival"]) {
    assert.equal((await api(`/api/products/${name}`)).status, 503);
  }
  search.mock.restore();
});

test("giỏ GET và POST giữ dữ liệu, trạng thái khả dụng và rollback", async (t) => {
  const readCart = () => api("/api/cart", { user: 1 });
  assert.deepEqual((await readCart()).body.data, { cart: null, items: [] });
  const added = await addCartItem(1, 1, 1, 2);
  assert.equal(added.status, 200);
  const [item] = added.body.data.cart.items;
  assert.deepEqual([item.variant_id, item.quantity, item.variant.color, item.isAvailable], [1, 2, "blue", true]);
  assert.equal(item.product.images[0].img_url, "/uploads/test.png");
  assert.deepEqual((await readCart()).body.data.items, [item]);
  const cartId = added.body.data.cart.id;
  await CartItem.update({ created_at: new Date("2026-01-01") }, { where: { cart_id: cartId } });
  assert.equal((await addCartItem(1, 2, 3)).status, 200);
  assert.deepEqual((await readCart()).body.data.items.map(({ variant_id }) => variant_id), [3, 1]);
  assert.equal((await addCartItem(1, 1, 1, 9)).status, 400);
  await Product.update({ status: 0 }, { where: { id: 1 } });
  try {
    const stale = (await readCart()).body.data.items.find(({ variant_id }) => variant_id === 1);
    assert.deepEqual([stale.quantity, stale.isAvailable], [2, false]);
    assert.equal((await addCartItem(1, 1, 1)).status, 400);
  } finally {
    await Product.update({ status: 1 }, { where: { id: 1 } });
  }
  await ProductVariant.update({ stock: 0 }, { where: { id: 3 } });
  try {
    assert.equal((await readCart()).body.data.items[0].isAvailable, false);
    assert.equal((await addCartItem(1, 2, 3)).status, 400);
  } finally {
    await ProductVariant.update({ stock: 10 }, { where: { id: 3 } });
  }

  const readError = t.mock.method(CartItem, "findAll", async ({ transaction }) => {
    assert.ok(transaction);
    throw Object.assign(new Error("Test cart read failure"), { statusCode: 503 });
  });
  assert.equal((await addCartItem(1, 1, 1)).status, 503);
  readError.mock.restore();
  assert.equal((await readCart()).body.data.items.find(({ variant_id }) => variant_id === 1).quantity, 2);

  const legacyRow = { product_variant_id: 1, quantity: 2, variant: { id: 1, status: 1, stock: 10, product: null } };
  const readLegacy = t.mock.method(CartItem, "findAll", async () => [
    { product_variant_id: 1, get: () => structuredClone(legacyRow) },
  ]);
  const [legacyItem] = (await readCart()).body.data.items;
  readLegacy.mock.restore();
  assert.deepEqual(legacyItem, { ...legacyRow, variant_id: 1, product: {}, isAvailable: true });
});

test("hai giỏ mua chiếc cuối, chỉ một đơn được ghi", { timeout: 10_000 }, async () => {
  await ProductVariant.update({ stock: 10 }, { where: { id: 2 } });
  await ProductVariant.update({ stock: 1 }, { where: { id: 3 } });
  assert.equal((await addCartItem(2, 1, 2)).status, 200);
  assert.equal((await addCartItem(2, 2, 3)).status, 200);
  assert.equal((await addCartItem(3, 2, 3)).status, 200);
  assert.equal((await addCartItem(3, 1, 2)).status, 200);
  const results = await Promise.all([checkout(2), checkout(3)]);
  assert.deepEqual(results.map(({ status }) => status).sort(), [201, 400]);
  const losingIndex = results.findIndex(({ status }) => status === 400);
  assert.match(results[losingIndex].body.message, /Insufficient stock.*Available: 0, requested: 1/);
  assert.equal(await Order.count({ where: { user_id: [2, 3] } }), 1);
  const last = await ProductVariant.findByPk(3);
  assert.deepEqual([last.stock, last.sold_count], [0, 1]);
  const other = await ProductVariant.findByPk(2);
  assert.deepEqual([other.stock, other.sold_count], [9, 1]);
  const { items } = (await api("/api/cart", { user: losingIndex + 2 })).body.data;
  assert.deepEqual(items.map(({ variant_id }) => variant_id).sort(), [2, 3]);
  assert.ok(items.every(({ quantity }) => quantity === 1));
});

test("hai checkout cùng giỏ chỉ tạo một đơn", { timeout: 10_000 }, async () => {
  assert.equal((await addCartItem(4, 1, 1, 2)).status, 200);
  const results = await Promise.all([checkout(4), checkout(4)]);
  assert.deepEqual(results.map(({ status }) => status).sort(), [201, 400]);
  assert.equal(results.find(({ status }) => status === 400).body.message, "Your cart is empty");
  const orders = await Order.findAll({ where: { user_id: 4 } });
  assert.equal(orders.length, 1);
  assert.equal(Number(orders[0].total_amount), 160);
  assert.equal(await OrderItem.count({ where: { order_id: orders[0].id } }), 1);
  assert.equal((await ProductVariant.findByPk(1)).stock, 8);
});

test("lỗi giữa checkout khôi phục kho, số đã bán và giỏ", async (t) => {
  assert.equal((await addCartItem(5, 1, 1)).status, 200);
  assert.equal((await addCartItem(5, 1, 2)).status, 200);
  const before = await ProductVariant.findAll({ where: { id: [1, 2] }, raw: true });
  const write = t.mock.method(OrderItem, "bulkCreate", async () => {
    throw Object.assign(new Error("Test order item failure"), { statusCode: 503 });
  });
  assert.equal((await checkout(5)).status, 503);
  write.mock.restore();
  assert.equal(await Order.count({ where: { user_id: 5 } }), 0);
  assert.deepEqual(await ProductVariant.findAll({ where: { id: [1, 2] }, raw: true }), before);
  assert.equal((await api("/api/cart", { user: 5 })).body.data.items.length, 2);
});

test("lịch sử chọn sự kiện mới nhất khớp trạng thái hiện tại", async () => {
  const order = await Order.create({ user_id: 6, order_status: "completed" });
  const older = new Date("2026-01-01");
  const latestMatch = new Date("2026-01-02");
  await OrderStatusHistory.bulkCreate([
    { order_id: order.id, actor_id: 6, from_status: "shipping", to_status: "completed", created_at: older },
    { order_id: order.id, actor_id: 6, from_status: "shipping", to_status: "completed", created_at: latestMatch },
    { order_id: order.id, actor_id: 6, from_status: "pending", to_status: "confirmed", created_at: new Date("2026-01-03") },
  ]);
  const legacy = await Order.create({ user_id: 6 });
  const orders = await getOrdersByUser(6);
  const actual = orders.find(({ id }) => id === order.id);
  assert.equal(actual.status_changed_at.getTime(), latestMatch.getTime());
  assert.equal(actual.order_code, `TS-${order.id}`);
  assert.equal(orders.find(({ id }) => id === legacy.id).status_changed_at, null);
  assert.deepEqual(await getOrdersByUser(8), []);
});

test("cờ đã mua phân biệt sản phẩm, khách và trạng thái đơn", async (t) => {
  const orders = await Order.bulkCreate([
    { user_id: 7, order_status: "completed" },
    { user_id: 7, order_status: "completed" },
    { user_id: 8, order_status: "pending" },
  ]);
  await OrderItem.bulkCreate(orders.map((order, index) => ({
    order_id: order.id, product_variant_id: [1, 2, 1][index], quantity: 1, price: 100, total: 100,
  })));
  const queries = [];
  const previousLogging = sequelize.options.logging;
  sequelize.options.logging = (sql) => queries.push(sql);
  const reviewInput = { userId: 7, productId: 1, productVariantId: 2, rating: 5, content: "Test" };
  try {
    const review = await createReview({ ...reviewInput, media: [{ mimetype: "image/png", filename: "test.png" }] });
    assert.equal(review.is_verified_purchase, true);
    assert.equal(review.status, "pending");
    assert.equal(await ReviewMedia.count({ where: { review_id: review.id } }), 1);
  } finally {
    sequelize.options.logging = previousLogging;
  }
  const purchaseQueries = queries.filter((sql) => /SELECT .*FROM `(?:order_items|orders)`/.test(sql));
  assert.equal(purchaseQueries.length, 1);
  assert.match(purchaseQueries[0], /INNER JOIN `orders`/);
  assert.equal((await createReview({ ...reviewInput, productId: 2, productVariantId: 3 })).is_verified_purchase, false);
  assert.equal((await createReview({ ...reviewInput, userId: 8 })).is_verified_purchase, false);
  assert.equal((await createReview({ ...reviewInput, userId: 1 })).is_verified_purchase, false);
  const count = await Review.count();
  const write = t.mock.method(ReviewMedia, "bulkCreate", async () => { throw new Error("Test media failure"); });
  await assert.rejects(createReview({ ...reviewInput, media: [{ mimetype: "video/mp4", filename: "test.mp4" }] }), /Test media failure/);
  write.mock.restore();
  assert.equal(await Review.count(), count);
});

test("hai lượt thích đồng thời trả hai giá trị liên tiếp", { timeout: 10_000 }, async () => {
  const review = await Review.create({ product_id: 1, user_id: 7, rating: 5, title: "", content: "Test like" });
  const path = `/api/reviews/${review.id}/like`;
  const like = () => api(path, { user: 7, method: "POST" });
  const results = await Promise.all([like(), like()]);
  assert.deepEqual(results.map(({ status }) => status), [200, 200]);
  assert.deepEqual(results.map(({ body }) => body.data.likeCount).sort(), [1, 2]);
  assert.equal((await like()).body.data.likeCount, 3);
  assert.equal((await review.reload()).like_count, 3);
  assert.equal((await api("/api/reviews/999999/like", { user: 7, method: "POST" })).status, 404);
  assert.equal((await api(path, { method: "POST" })).status, 401);
});

test("OTP giữ sáu chữ số ở hai biên, hash xác minh được và chỉ dùng một lần", async () => {
  for (const [value, code] of [[0, "000000"], [999999, "999999"]]) {
    nextCode = value;
    const email = `otp${value}@example.test`;
    const sentAfter = Date.now();
    assert.equal((await api("/api/register/send-code", { method: "POST", body: { email } })).status, 200);
    const sentBefore = Date.now();
    assert.deepEqual(sentCodes.at(-1), { toEmail: email, code });
    const stored = await EmailVerificationCode.findOne({ where: { email } });
    assert.equal(await bcrypt.compare(code, stored.code_hash), true);
    const ttlMs = Number(process.env.OTP_TTL_MINUTES || 10) * 60_000;
    assert.ok(stored.expires_at.getTime() >= sentAfter + ttlMs - 1000);
    assert.ok(stored.expires_at.getTime() <= sentBefore + ttlMs);
    const body = { email, password: "test-password", code };
    assert.equal((await api("/api/register", { method: "POST", body })).status, 201);
    assert.ok((await stored.reload()).used_at);
    const duplicate = await api("/api/register", { method: "POST", body });
    assert.equal(duplicate.status, 400);
    assert.equal(duplicate.body.message, "Verification code is invalid or expired");
  }
});

test("ghi giỏ chờ checkout và xử lý mục theo trạng thái đã commit", async (t) => {
  for (const [user, method, status] of [[9, "PUT", 404], [10, "DELETE", 404], [11, "POST", 200]]) {
    await t.test(method, async (caseContext) => {
      assert.equal((await addCartItem(user, 1, 1)).status, 200);
      const checkoutReadCart = createGate();
      const resumeCheckout = createGate();
      const writeStarted = createGate();
      const createOrder = Order.create.bind(Order);
      caseContext.mock.method(Order, "create", async (...args) => {
        checkoutReadCart.release();
        await resumeCheckout.promise;
        return createOrder(...args);
      });

      const buying = checkout(user);
      let writing;
      try {
        await Promise.race([checkoutReadCart.promise, buying]);
        const findCart = Cart.findOne.bind(Cart);
        caseContext.mock.method(Cart, "findOne", (...args) => {
          writeStarted.release();
          return findCart(...args);
        });
        writing = method === "POST"
          ? addCartItem(user, 1, 1, 3)
          : api("/api/cart/items/1", { user, method, body: method === "PUT" ? { quantity: 3 } : undefined });
        await Promise.race([writeStarted.promise, writing]);
        await Promise.race([writing, delay(150)]);
      } finally {
        resumeCheckout.release();
      }

      const [order, edit] = await Promise.all([buying, writing]);
      assert.equal(order.status, 201);
      assert.equal(order.body.data.items[0].quantity, 1);
      assert.equal(edit.status, status);
      const cart = await api("/api/cart", { user });
      assert.deepEqual(cart.body.data.items.map(({ quantity }) => quantity), method === "POST" ? [3] : []);
    });
  }
});

test("năm lần thêm đầu tiên cùng lúc cộng đủ vào một giỏ", async () => {
  const responses = await Promise.all(Array.from({ length: 5 }, () => addCartItem(12, 1, 1)));
  assert.deepEqual(responses.map(({ status }) => status), [200, 200, 200, 200, 200]);
  assert.equal(await Cart.count({ where: { user_id: 12 } }), 1);
  const cart = await api("/api/cart", { user: 12 });
  assert.deepEqual(cart.body.data.items.map(({ quantity }) => quantity), [5]);
});

test("checkout đọc số lượng mới khi lượt sửa giỏ lấy khóa trước", async (t) => {
  const user = 13;
  assert.equal((await addCartItem(user, 1, 1)).status, 200);
  const cartWriteReady = createGate();
  const resumeCartWrite = createGate();
  const checkoutStarted = createGate();
  const save = CartItem.prototype.save;
  t.mock.method(CartItem.prototype, "save", async function (...args) {
    cartWriteReady.release();
    await resumeCartWrite.promise;
    return save.apply(this, args);
  });

  const writing = api("/api/cart/items/1", { user, method: "PUT", body: { quantity: 2 } });
  let buying;
  try {
    await Promise.race([cartWriteReady.promise, writing]);
    const findCart = Cart.findOne.bind(Cart);
    t.mock.method(Cart, "findOne", (...args) => {
      checkoutStarted.release();
      return findCart(...args);
    });
    buying = checkout(user);
    await Promise.race([checkoutStarted.promise, buying]);
    await Promise.race([buying, delay(150)]);
  } finally {
    resumeCartWrite.release();
  }

  const [edit, order] = await Promise.all([writing, buying]);
  assert.equal(edit.status, 200);
  assert.equal(order.status, 201);
  assert.equal(order.body.data.items[0].quantity, 2);
});

test("review chỉ nhận biến thể thuộc đúng sản phẩm", async () => {
  const submit = (productVariantId) => api("/api/reviews", {
    user: 7,
    method: "POST",
    body: { productId: 1, productVariantId, rating: 5, content: "Test variant ownership" },
  });
  const count = await Review.count();
  assert.equal((await submit(3)).status, 400);
  assert.equal((await submit(999999)).status, 400);
  assert.equal(await Review.count(), count);
  const valid = await submit(1);
  assert.equal(valid.status, 201);
  assert.equal(valid.body.data.product_variant_id, 1);
  const withoutVariant = await submit();
  assert.equal(withoutVariant.status, 201);
  assert.equal(withoutVariant.body.data.product_variant_id, null);
});

test("review sai biến thể dọn media đã upload", async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "techstore-review-"));
  t.after(async () => {
    for (const filename of await fs.readdir(directory)) {
      await fs.rm(path.join(directory, filename), { force: true });
    }
    await fs.rmdir(directory);
  });
  const { storage } = require("../src/middleware/upload");
  t.mock.method(storage, "getDestination", (_req, _file, callback) => callback(null, directory));

  const form = new FormData();
  form.set("productId", "1");
  form.set("productVariantId", "3");
  form.set("rating", "5");
  form.set("content", "Test variant with media");
  form.set("media", new Blob(["fixture"], { type: "image/png" }), "fixture.png");
  const count = await ReviewMedia.count();
  const response = await api("/api/reviews", { user: 7, method: "POST", body: form });
  assert.equal(response.status, 400);
  assert.equal(response.body.code, "INVALID_REVIEW_VARIANT");
  assert.deepEqual(await fs.readdir(directory), []);
  assert.equal(await ReviewMedia.count(), count);
});

test("checkout từ chối bank và giữ các phương thức thanh toán hiện có", async () => {
  const customer = await User.create({
    name: "Checkout Customer",
    email: "checkout@example.test",
    role: "customer",
    status: 1,
  });
  const user = customer.id;
  const variant = await ProductVariant.create({
    product_id: 2,
    sku: "CHECKOUT-PAYMENT",
    price: 100,
    sale_price: 0,
    stock: 4,
  });
  assert.equal((await addCartItem(user, 2, variant.id)).status, 200);
  const before = await api("/api/cart", { user });

  const rejected = await checkout(user, "bank");
  assert.equal(rejected.status, 400);
  assert.deepEqual(rejected.body, {
    success: false,
    message: "Payment method must be one of: cod, vnpay, momo",
  });
  assert.deepEqual(await api("/api/cart", { user }), before);
  assert.equal(await Order.count({ where: { user_id: user } }), 0);
  assert.equal((await variant.reload()).stock, 4);

  const defaultOrder = await api("/api/orders", { user, method: "POST", body: shippingInfo });
  assert.equal(defaultOrder.status, 201);
  assert.equal(defaultOrder.body.data.payment_method, "cod");
  for (const method of ["cod", "vnpay", "momo"]) {
    assert.equal((await addCartItem(user, 2, variant.id)).status, 200);
    const order = await checkout(user, method);
    assert.equal(order.status, 201);
    assert.equal(order.body.data.payment_method, method);
  }
});
