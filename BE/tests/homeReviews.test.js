const { test, before, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { Sequelize } = require("sequelize");
require("dotenv").config({ quiet: true });

const testDatabase = `techstore_home_reviews_test_${process.pid}`;
process.env.DB_NAME = testDatabase;
const {
  sequelize,
  Brand,
  Category,
  Product,
  ProductVariant,
  Review,
  User,
} = require("../src/models");

let adminConnection;
let hasCreatedDatabase = false;
let server;
let baseUrl;

before(async () => {
  adminConnection = new Sequelize(
    "mysql",
    process.env.DB_USER || "root",
    process.env.DB_PASSWORD || "",
    {
      host: process.env.DB_HOST || "localhost",
      port: process.env.DB_PORT || 3306,
      dialect: "mysql",
      logging: false,
    },
  );
  await adminConnection.query(
    `CREATE DATABASE \`${testDatabase}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  hasCreatedDatabase = true;
  sequelize.options.logging = false;
  await sequelize.sync();

  await Brand.create({ id: 1, name: "Brand", slug: "brand" });
  await Category.create({ id: 1, name: "Category", slug: "category" });
  await Product.create({
    id: 1,
    name: "Điện thoại A",
    slug: "dien-thoai-a",
    description: "",
    category_id: 1,
    brand_id: 1,
  });
  await ProductVariant.create({ product_id: 1, sku: "PHONE-A", price: 100, sale_price: 0 });
  await User.create({
    id: 1,
    name: "Minh",
    email: "minh@example.test",
    phone: "0123456789",
  });

  const app = express();
  app.use("/api/reviews", require("../src/routes/client/reviewRoutes"));
  app.use(require("../src/middleware/errorHandler"));
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api/reviews`;
});

beforeEach(async () => {
  await Review.destroy({ where: {} });
});

after(async () => {
  if (server?.listening) await new Promise((resolve) => server.close(resolve));
  await sequelize.close();
  try {
    if (hasCreatedDatabase) await adminConnection.query(`DROP DATABASE \`${testDatabase}\``);
  } finally {
    await adminConnection?.close();
  }
});

const createReview = (fields) => Review.create({
  product_id: 1,
  user_id: 1,
  title: "",
  content: "Pin dùng được cả ngày.",
  rating: 2,
  status: "approved",
  ...fields,
});

test("khách xem đánh giá đã duyệt với đúng các trường công khai", async () => {
  await createReview({ id: 1 });
  await createReview({ id: 2, status: "pending" });
  await createReview({ id: 3, status: "rejected" });

  const response = await fetch(`${baseUrl}/home`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    success: true,
    data: [{
      id: 1,
      product: { id: 1, name: "Điện thoại A" },
      rating: 2,
      excerpt: "Pin dùng được cả ngày.",
      authorName: "Minh",
      hasPurchased: false,
    }],
  });
});

test("API chỉ chọn Product đủ điều kiện hiển thị trong danh mục", async () => {
  await Brand.create({ id: 2, name: "Hidden Brand", slug: "hidden-brand", status: 0 });
  await Category.create({ id: 2, name: "Hidden Category", slug: "hidden-category", status: 0 });
  for (const [id, changes, variantStatus] of [
    [2, { status: 0 }, 1],
    [3, { brand_id: 2 }, 1],
    [4, { category_id: 2 }, 1],
    [5, {}, 0],
    [6, {}, null],
  ]) {
    await Product.create({
      id,
      name: `Hidden Product ${id}`,
      slug: `hidden-product-${id}`,
      description: "",
      category_id: 1,
      brand_id: 1,
      ...changes,
    });
    if (variantStatus !== null) {
      await ProductVariant.create({
        product_id: id,
        sku: `HIDDEN-${id}`,
        price: 100,
        sale_price: 0,
        status: variantStatus,
      });
    }
    await createReview({ product_id: id });
  }

  const pendingReview = await createReview({ status: "pending" });
  const emptyResponse = await fetch(`${baseUrl}/home`);
  assert.equal(emptyResponse.status, 200);
  assert.deepEqual(await emptyResponse.json(), { success: true, data: [] });

  // Product 1 có Variant hoạt động với stock mặc định = 0.
  await pendingReview.update({ status: "approved" });
  const response = await fetch(`${baseUrl}/home`);
  assert.equal(response.status, 200);
  const { data } = await response.json();
  assert.deepEqual(data.map((review) => review.id), [pendingReview.id]);
});

test("API trả tối đa sáu đánh giá và sắp nhất quán khi trùng ngày viết", async () => {
  await ProductVariant.create({ product_id: 1, sku: "PHONE-A-2", price: 100, sale_price: 0 });
  await Product.create({
    id: 7,
    name: "Điện thoại B",
    slug: "dien-thoai-b",
    description: "",
    category_id: 1,
    brand_id: 1,
  });
  await ProductVariant.create({ product_id: 7, sku: "PHONE-B", price: 100, sale_price: 0 });
  for (const id of [20, 21, 22, 23, 24, 25, 26]) {
    await createReview({ id, rating: 5, created_at: new Date("2026-11-01") });
  }
  await createReview({ id: 19, product_id: 7, created_at: new Date("2026-11-02") });
  await createReview({ id: 27, status: "pending", created_at: new Date("2026-11-03") });

  const response = await fetch(`${baseUrl}/home`);
  assert.equal(response.status, 200);
  const { data } = await response.json();
  assert.deepEqual(data.map((review) => review.id), [19, 26, 25, 24, 23, 22]);
  assert.equal(data[0].product.id, 7);
  assert.equal(data[0].rating, 2);
});

test("API giới hạn trích đoạn, giữ ký tự Unicode và cờ đã mua", async () => {
  const excerptStart = "a".repeat(178) + "😀";
  await createReview({ content: `${excerptStart}yz`, is_verified_purchase: true });

  const response = await fetch(`${baseUrl}/home`);
  assert.equal(response.status, 200);
  const { data } = await response.json();
  assert.equal(data[0].excerpt, `${excerptStart}…`);
  assert.equal(data[0].hasPurchased, true);
});

test("API xem theo Product vẫn yêu cầu productId", async () => {
  assert.equal((await fetch(baseUrl)).status, 400);
  const review = await createReview({ status: "pending" });
  const response = await fetch(`${baseUrl}?productId=1`);
  assert.equal(response.status, 200);
  const { data } = await response.json();
  assert.equal(data[0].id, review.id);
  assert.equal(data[0].isPending, true);
});
