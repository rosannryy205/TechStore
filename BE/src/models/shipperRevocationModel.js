const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const ShipperRevocation = sequelize.define("shipper_revocations", {
  actor_id: { type: DataTypes.INTEGER, allowNull: false },
  account_id: { type: DataTypes.INTEGER, allowNull: false },
  from_role: { type: DataTypes.STRING(30), allowNull: false },
  to_role: { type: DataTypes.STRING(30), allowNull: false },
  from_status: { type: DataTypes.TINYINT, allowNull: false },
  to_status: { type: DataTypes.TINYINT, allowNull: false },
  internal_approved_by: { type: DataTypes.INTEGER, allowNull: true },
  internal_approved_at: { type: DataTypes.DATE, allowNull: true },
  reason: { type: DataTypes.STRING(500), allowNull: false },
}, {
  tableName: "shipper_revocations",
  engine: "InnoDB",
  createdAt: "created_at",
  updatedAt: false,
  indexes: [{ fields: ["account_id", "id"] }],
});

module.exports = ShipperRevocation;
