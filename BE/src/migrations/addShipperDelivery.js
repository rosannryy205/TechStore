const { DataTypes, QueryTypes } = require("sequelize");
const { sequelize, Order, User } = require("../models");

const updateEnum = async (query, table, column, attribute, previousDefinitions, laterDefinitions = []) => {
  const [definition] = await sequelize.query(
    "SELECT COLUMN_TYPE AS column_type FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?",
    { replacements: [table, column], type: QueryTypes.SELECT },
  );
  const enumType = (values) => `enum(${values.map((value) => `'${value}'`).join(",")})`;
  const values = attribute.type.values;
  // Cho phép chạy lại khi ENUM đã đúng. Chỉ nâng cấp từ danh sách cũ đã biết để tránh ghi đè giá trị riêng của DB hiện tại.
  if ([values, ...laterDefinitions].some((definitionValues) => definition?.column_type === enumType(definitionValues))) return;
  if (!previousDefinitions.some((previousValues) => definition?.column_type === enumType(previousValues))) {
    throw new Error(`Unexpected enum definition for ${table}.${column}`);
  }
  await query.changeColumn(table, column, {
    type: attribute.type, allowNull: attribute.allowNull, defaultValue: attribute.defaultValue,
  });
};

const migrate = async () => {
  const query = sequelize.getQueryInterface();
  const role = { ...User.rawAttributes.role, type: DataTypes.ENUM("admin", "staff", "customer", "shipper") };
  await updateEnum(query, "users", "role", role, [
    ["admin", "staff", "customer"],
  ], [User.rawAttributes.role.type.values]);
  await updateEnum(query, "orders", "order_status", Order.rawAttributes.order_status, [
    ["pending", "confirmed", "processing", "shipping", "completed", "cancelled"],
    ["pending", "confirmed", "processing", "shipping", "completed", "cancelled", "awaiting_receipt", "delivery_failed"],
  ]);

  const users = await query.describeTable("users");
  if (!users.can_approve_orders) {
    const { type, allowNull, defaultValue } = User.rawAttributes.can_approve_orders;
    await query.addColumn("users", "can_approve_orders", { type, allowNull, defaultValue });
  } else if (users.can_approve_orders.type !== "TINYINT(1)" || users.can_approve_orders.allowNull
    || ![0, "0", false].includes(users.can_approve_orders.defaultValue)) {
    throw new Error("Unexpected definition for users.can_approve_orders");
  }
  const orders = await query.describeTable("orders");
  if (!orders.shipper_id) {
    await query.addColumn("orders", "shipper_id", { type: Order.rawAttributes.shipper_id.type, allowNull: true });
  } else if (orders.shipper_id.type !== users.id.type || !orders.shipper_id.allowNull) {
    throw new Error("Unexpected definition for orders.shipper_id");
  }

  const indexes = await query.showIndex("orders");
  const shipperIndex = indexes.find((index) => index.name === "orders_shipper_status_idx");
  if (!shipperIndex) {
    await query.addIndex("orders", ["shipper_id", "order_status"], { name: "orders_shipper_status_idx" });
  } else if (shipperIndex.unique || shipperIndex.fields.map(({ attribute }) => attribute).join(",") !== "shipper_id,order_status") {
    throw new Error("Unexpected definition for orders_shipper_status_idx");
  }
  const references = await query.getForeignKeyReferencesForTable("orders");
  const shipperReferences = references.filter((key) => key.columnName === "shipper_id");
  if (shipperReferences.some((key) => key.referencedTableName !== "users" || key.referencedColumnName !== "id")) {
    throw new Error("Unexpected foreign key for orders.shipper_id");
  }
  if (!shipperReferences.length) {
    await query.addConstraint("orders", {
      fields: ["shipper_id"],
      type: "foreign key",
      name: "orders_shipper_fk",
      references: { table: "users", field: "id" },
      onDelete: "RESTRICT",
      onUpdate: "CASCADE",
    });
  }
};

if (require.main === module) {
  migrate()
    .then(() => console.log("Đã cập nhật cấu trúc giao hàng."))
    .catch((error) => {
      console.error("Migration giao hàng không thành công.", error.original?.code || error.message);
      process.exitCode = 1;
    })
    .finally(() => sequelize.close());
}

module.exports = { migrate };
