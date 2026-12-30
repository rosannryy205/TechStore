const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");
const { PENDING_INTERNAL_ROLE } = require("../utils/internalAccount");

const userModel = sequelize.define(
  "users",
  {
    name: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: true,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    password: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    google_sub: {
      type: DataTypes.STRING(255).BINARY,
      allowNull: true,
      unique: "users_google_sub_unique",
    },
    avatar: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    role: {
      type: DataTypes.ENUM("admin", "staff", "customer", "shipper", PENDING_INTERNAL_ROLE),
      allowNull: false,
      defaultValue: "customer",
    },
    can_approve_orders: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    staff_task_roles: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    status: {
      type: DataTypes.TINYINT,
      allowNull: false,
      defaultValue: 1,
    },
    internal_approved_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    internal_approved_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    session_version: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      defaultValue: 0,
    },
  },
  {
    tableName: "users",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
  },
);

module.exports = userModel;
