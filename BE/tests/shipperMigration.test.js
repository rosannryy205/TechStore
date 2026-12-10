const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Sequelize, QueryTypes } = require("sequelize");
require("dotenv").config({ quiet: true });

test("migration Shipper nâng cấp schema cũ và chạy lại an toàn", async () => {
  const database = `techstore_shipper_migration_test_${process.pid}`;
  assert.match(database, /^techstore_shipper_migration_test_\d+$/);
  process.env.DB_NAME = database;
  const { sequelize } = require("../src/models");
  const { migrate } = require("../src/migrations/addShipperDelivery");
  const connection = new Sequelize("mysql", process.env.DB_USER || "root", process.env.DB_PASSWORD || "", {
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || 3306,
    dialect: "mysql",
    logging: false,
  });
  let created = false;
  sequelize.options.logging = false;
  const statusRows = () => sequelize.query(
    "SELECT id, user_id, order_status, shipper_id FROM orders ORDER BY id",
    { type: QueryTypes.SELECT },
  );
  const assertStatusEnum = async () => {
    const { order_status: orderStatus } = await sequelize.getQueryInterface().describeTable("orders");
    assert.equal(
      orderStatus.type,
      "ENUM('pending','confirmed','processing','shipping','awaiting_receipt','completed','delivery_failed','cancelled')",
    );
  };
  try {
    await connection.query(`CREATE DATABASE \`${database}\``);
    created = true;
    await sequelize.query("CREATE TABLE users (id INT PRIMARY KEY, role ENUM('admin','staff','customer') NOT NULL DEFAULT 'customer') ENGINE=InnoDB");
    await sequelize.query("CREATE TABLE orders (id INT PRIMARY KEY, user_id INT NOT NULL, order_status ENUM('pending','confirmed','processing','shipping','completed','cancelled') DEFAULT 'pending') ENGINE=InnoDB");
    await sequelize.query("INSERT INTO users (id, role) VALUES (1, 'staff'), (2, 'customer')");
    await sequelize.query("INSERT INTO orders (id, user_id, order_status) VALUES (10, 2, 'shipping'), (11, 2, 'completed')");
    await migrate();
    await migrate();
    await assertStatusEnum();

    assert.deepEqual(await statusRows(), [
      { id: 10, user_id: 2, order_status: "shipping", shipper_id: null },
      { id: 11, user_id: 2, order_status: "completed", shipper_id: null },
    ]);
    const [staff] = await sequelize.query("SELECT role, can_approve_orders FROM users WHERE id = 1", { type: QueryTypes.SELECT });
    assert.deepEqual(staff, { role: "staff", can_approve_orders: 0 });
    await sequelize.query("INSERT INTO users (id, role) VALUES (3, 'shipper')");
    await sequelize.query("UPDATE orders SET shipper_id = 3, order_status = 'awaiting_receipt' WHERE id = 10");
    await sequelize.query("INSERT INTO orders (id, user_id, order_status, shipper_id) VALUES (12, 2, 'delivery_failed', 3), (13, 2, 'cancelled', NULL)");
    await sequelize.query("ALTER TABLE orders MODIFY order_status ENUM('pending','confirmed','processing','shipping','completed','cancelled','awaiting_receipt','delivery_failed') DEFAULT 'pending'");
    const previousOrders = await statusRows();
    await migrate();
    await migrate();
    await assertStatusEnum();
    assert.deepEqual(await statusRows(), previousOrders);
    await assert.rejects(sequelize.query("UPDATE orders SET shipper_id = 999 WHERE id = 10"), { name: "SequelizeForeignKeyConstraintError" });
    const indexes = await sequelize.getQueryInterface().showIndex("orders");
    assert.deepEqual(indexes.find(({ name }) => name === "orders_shipper_status_idx").fields.map(({ attribute }) => attribute), ["shipper_id", "order_status"]);
  } finally {
    await sequelize.close();
    try {
      if (created) await connection.query(`DROP DATABASE \`${database}\``);
    } finally {
      await connection.close();
    }
  }
});
