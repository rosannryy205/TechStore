const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { test } = require("node:test");
const bcrypt = require("bcrypt");
const { Sequelize, QueryTypes } = require("sequelize");

require("dotenv").config({ quiet: true });

test("migration nội bộ chạy lại được và giữ tài khoản, OTP Customer trước M2", async () => {
  const database = `techstore_internal_migration_test_${process.pid}`;
  assert.match(database, /^techstore_internal_migration_test_\d+$/);
  process.env.DB_NAME = database;
  process.env.DB_DIALECT = "mysql";
  process.env.JWT_SECRET = randomUUID();
  const { sequelize, User } = require("../src/models");
  const EmailVerificationCode = require("../src/models/emailVerificationCodeModel");
  const { migrate } = require("../src/migrations/addInternalAccountApproval");
  const { migrate: migrateShipper } = require("../src/migrations/addShipperDelivery");
  const connection = new Sequelize("mysql", process.env.DB_USER || "root", process.env.DB_PASSWORD || "", {
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || 3306,
    dialect: "mysql",
    logging: false,
  });
  let createdDatabase = false;
  let server;
  try {
    await connection.query(`CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    createdDatabase = true;
    sequelize.options.logging = false;
    await sequelize.sync();
    const query = sequelize.getQueryInterface();
    await User.create({ name: "Staff hiện hữu", email: "legacy@example.test", role: "staff", can_approve_orders: true });
    const code = "123456";
    const email = "customer-before-m2@example.test";
    await EmailVerificationCode.create({
      email,
      code_hash: await bcrypt.hash(code, 4),
      expires_at: new Date(Date.now() + 60_000),
    });
    await query.removeColumn("users", "internal_approved_at");
    await query.removeColumn("users", "internal_approved_by");
    await query.removeColumn("users", "staff_task_roles");
    await sequelize.query("ALTER TABLE users MODIFY role ENUM('admin','staff','customer','shipper') NOT NULL DEFAULT 'customer'");
    await query.removeColumn("email_verification_codes", "failed_attempts");
    await query.removeColumn("email_verification_codes", "purpose");

    await migrate();
    await migrate();
    await migrateShipper();
    const { migrate: migrateStaffTaskRoles } = require("../src/migrations/addStaffTaskRoles");
    await migrateStaffTaskRoles();
    assert.equal((await User.findOne({ where: { email: "legacy@example.test" } })).staff_task_roles, null);
    const m2 = await User.create({ email: "m2@example.test", role: "staff", can_approve_orders: true, internal_approved_at: new Date() });
    const managed = await User.create({ email: "managed@example.test", role: "staff", staff_task_roles: [] });
    await migrateStaffTaskRoles();
    assert.equal((await m2.reload()).staff_task_roles, null);
    assert.equal(m2.can_approve_orders, true);
    assert.deepEqual((await managed.reload()).staff_task_roles, []);

    const [staff] = await sequelize.query(
      "SELECT role, status, can_approve_orders, internal_approved_at, internal_approved_by FROM users WHERE email = 'legacy@example.test'",
      { type: QueryTypes.SELECT },
    );
    assert.deepEqual(staff, {
      role: "staff", status: 1, can_approve_orders: 1, internal_approved_at: null, internal_approved_by: null,
    });
    const [challenge] = await sequelize.query(
      "SELECT purpose, failed_attempts, used_at FROM email_verification_codes",
      { type: QueryTypes.SELECT },
    );
    assert.deepEqual(challenge, { purpose: "customer", failed_attempts: 0, used_at: null });

    server = require("../src/app").listen(0, "127.0.0.1");
    await new Promise((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });
    const registered = await fetch(`http://127.0.0.1:${server.address().port}/api/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: "TaiKhoan-Truoc-M2", code }),
    });
    assert.equal(registered.status, 201);
    assert.equal((await registered.json()).data.role, "customer");
  } finally {
    if (server?.listening) await new Promise((resolve) => server.close(resolve));
    await sequelize.close();
    try {
      if (createdDatabase) await connection.query(`DROP DATABASE \`${database}\``);
    } finally {
      await connection.close();
    }
  }
});
