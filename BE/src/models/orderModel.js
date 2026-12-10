const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const OrderModel = sequelize.define(
  "orders",
  {
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    shipper_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    discount_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    order_code: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    receiver_name: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    receiver_phone: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    receiver_email: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    subtotal: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
    },
    shipping_fee: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
    },
    discount_amount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
    },
    total_amount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
    },
    payment_method: {
      type: DataTypes.ENUM("cod", "vnpay", "momo"),
      allowNull: true,
    },
    payment_status: {
      type: DataTypes.ENUM("pending", "paid", "failed"),
      allowNull: true,
      defaultValue: "pending",
    },
    order_status: {
      type: DataTypes.ENUM(
        "pending",
        "confirmed",
        "processing",
        "shipping",
        "awaiting_receipt",
        "completed",
        "delivery_failed",
        "cancelled",
      ),
      allowNull: true,
      defaultValue: "pending",
    },
    note: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    cancellation_reason: { type: DataTypes.STRING(1000), allowNull: true },
    cancelled_by: { type: DataTypes.INTEGER, allowNull: true },
    cancelled_at: { type: DataTypes.DATE, allowNull: true },
  },
  {
    tableName: "orders",
    timestamps: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
    indexes: [{ name: "orders_shipper_status_idx", fields: ["shipper_id", "order_status"] }],
  },
);

module.exports = OrderModel;
