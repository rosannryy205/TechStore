const { Op } = require("sequelize");

const { Order } = require("../../models");
const { problem } = require("../orderStatusService");
const { getRoute } = require("../vietmapRoutingService");
const { getDeliveryCoordinates } = require("./shipperGeocodingService");

const PAGE_SIZE = 20;

const getShipperOrders = async ({ actorId, scope, page = 1 }) => {
  const isMine = scope === "mine";
  const where = isMine
    ? { order_status: "awaiting_receipt", shipper_id: actorId }
    : { order_status: "shipping", shipper_id: null };
  // Danh sách chờ nhận chỉ cung cấp thông tin chọn đơn. Số điện thoại và số tiền chỉ thêm khi truy vấn đơn đang do chính Shipper này giao.
  const attributes = ["id", "order_code", "order_status", "receiver_name", "address"];
  if (isMine) attributes.push("receiver_phone", "payment_method", "total_amount");
  const total = await Order.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const orders = await Order.findAll({
    where,
    attributes,
    order: isMine ? [["updated_at", "DESC"], ["id", "DESC"]] : [["id", "ASC"]],
    limit: PAGE_SIZE,
    offset: (currentPage - 1) * PAGE_SIZE,
    raw: true,
  });
  return {
    orders: orders.map((order) => ({ ...order, order_code: order.order_code || `TS-${order.id}` })),
    page: currentPage,
    totalPages,
  };
};

const buildAccessibleOrderWhere = (orderId, actorId) => ({
  id: orderId,
  [Op.or]: [
    { order_status: "shipping", shipper_id: null },
    { order_status: "awaiting_receipt", shipper_id: actorId },
  ],
});

const getShipperDestination = async ({ orderId, actorId, candidateId }) => {
  const where = buildAccessibleOrderWhere(orderId, actorId);
  const order = await Order.findOne({ where, attributes: ["address"] });
  if (!order) throw problem("Không tìm thấy đơn hàng.", 404, "NOT_FOUND");

  const result = await getDeliveryCoordinates(order.address?.trim(), candidateId);

  // Đơn có thể đã được Shipper khác nhận trong lúc đợi dịch vụ bản đồ.
  if (!(await Order.count({ where: { ...where, address: order.address } }))) {
    throw problem("Không tìm thấy đơn hàng.", 404, "NOT_FOUND");
  }
  return result;
};

const getShipperDirections = async ({ orderId, actorId, origin, destination }) => {
  const where = buildAccessibleOrderWhere(orderId, actorId);
  const order = await Order.findOne({ where, attributes: ["id"] });
  if (!order) throw problem("Không tìm thấy đơn hàng.", 404, "NOT_FOUND");

  const result = await getRoute(origin, destination);

  // Đơn có thể đã được Shipper khác nhận hoặc kết thúc trong lúc đợi dịch vụ bản đồ.
  if (!(await Order.count({ where }))) {
    throw problem("Không tìm thấy đơn hàng.", 404, "NOT_FOUND");
  }
  return result;
};

module.exports = { getShipperOrders, getShipperDestination, getShipperDirections };
