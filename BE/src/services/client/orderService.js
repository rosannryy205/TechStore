/**
 * Order Service
 * - Xử lý logic tạo đơn hàng
 * - Transaction đảm bảo tính toàn vẹn dữ liệu
 * - Validate stock server-side, không tin tưởng FE
 */
const { Op } = require("sequelize");
const {
  sequelize,
  Order,
  OrderItem,
  ProductVariant,
  Product,
  CartItem,
  Cart,
  VariantAttributeValue,
  VariantAttribute,
  OrderStatusHistory,
} = require("../../models");
const {
  flattenAttributes,
  buildAttributeInclude,
} = require("../../utils/variantHelper");

const createInsufficientStockError = (variantId, stock, quantity) =>
  Object.assign(
    new Error(`Insufficient stock for variant ID ${variantId}. Available: ${stock}, requested: ${quantity}`),
    { statusCode: 400 },
  );

/**
 * createOrder
 * - Tạo đơn hàng từ giỏ hàng của user
 * - Giao dịch tạo đơn → trừ tồn kho → ghi chi tiết → xóa các món trong giỏ
 *
 * @param {Object} params
 * @param {number} params.userId - ID người dùng
 * @param {Object} params.shippingInfo - { receiver_name, receiver_phone, receiver_email, address }
 * @param {string} params.paymentMethod - 'cod' | 'vnpay' | 'momo'
 * @param {string} [params.note] - Ghi chú đơn hàng
 * @returns {Promise<Object>} Đơn hàng có danh sách items sau khi giao dịch đã commit.
 */
async function createOrder({
  userId,
  shippingInfo,
  paymentMethod = "cod",
  note = "",
}) {
  // shippingInfo đã được validate bởi express-validator ở router
  const { receiver_name, receiver_phone, receiver_email, address } =
    shippingInfo || {};

  return sequelize
    .transaction(async (t) => {
      // ─── Lấy cart của user ───
      const cart = await Cart.findOne({
        where: { user_id: userId },
        attributes: ["id"],
        transaction: t,
        lock: t.LOCK.UPDATE,
      });

      if (!cart) {
        const err = new Error("Cart not found");
        err.statusCode = 404;
        throw err;
      }

      // ─── Lấy cart items kèm variant & product info ───
      const cartItems = await CartItem.findAll({
        where: { cart_id: cart.id },
        attributes: ["product_variant_id", "quantity"],
        include: [
          {
            model: ProductVariant,
            as: "variant",
            attributes: ["id", "product_id", "price", "sale_price", "stock", "status"],
            include: [
              {
                model: Product,
                as: "product",
                attributes: ["id", "name", "status"],
                required: false,
              },
            ],
          },
        ],
        transaction: t,
      });

      if (!cartItems || cartItems.length === 0) {
        const err = new Error("Your cart is empty");
        err.statusCode = 400;
        throw err;
      }

      // ─── Kiểm tra stock & tính giá từng item ───
      const orderItemsData = [];
      let subtotal = 0;

      for (const item of cartItems) {
        const variant = item.variant;
        const quantity = Number(item.quantity);

        if (!variant) {
          const err = new Error(
            `Product variant (ID: ${item.product_variant_id}) no longer exists`,
          );
          err.statusCode = 400;
          throw err;
        }

        if (variant.status === 0 || (variant.product && variant.product.status === 0)) {
          const err = new Error(
            `Sản phẩm "${variant.product?.name || variant.id}" đã ngừng kinh doanh. Vui lòng xóa khỏi giỏ hàng.`,
          );
          err.statusCode = 400;
          throw err;
        }

        // Chốt đơn dùng mọi sale_price dương, còn tìm kiếm chỉ coi giá thấp hơn giá niêm yết là khuyến mãi.
        const unitPrice =
          Number(variant.sale_price) > 0
            ? Number(variant.sale_price)
            : Number(variant.price);

        if (Number(variant.stock) < quantity) {
          throw createInsufficientStockError(variant.id, variant.stock, quantity);
        }

        const total = unitPrice * quantity;
        subtotal += total;

        orderItemsData.push({
          product_variant_id: variant.id,
          price: unitPrice,
          quantity: quantity,
          total: total,
        });
      }

      // ─── Tạo Order ───
      const order = await Order.create(
        {
          user_id: userId,
          receiver_name: receiver_name.trim(),
          receiver_phone: receiver_phone.trim(),
          receiver_email: (receiver_email || "").trim() || null,
          address: address.trim(),
          subtotal: subtotal,
          shipping_fee: 0, // FREE shipping
          discount_amount: 0, // Chưa có discount system
          total_amount: subtotal, // subtotal + shipping - discount
          payment_method: paymentMethod,
          payment_status: "pending",
          order_status: "pending",
          note: note.trim() || null,
        },
        { transaction: t },
      );

      // ─── Tạo Order Items ───
      const orderItems = orderItemsData.map((item) => ({
        ...item,
        order_id: order.id,
      }));

      // Khóa SKU theo cùng thứ tự trước khi FK của dòng đơn lấy khóa trên biến thể.
      const stockItems = [...orderItemsData].sort((a, b) => a.product_variant_id - b.product_variant_id);
      for (const { product_variant_id: variantId, quantity } of stockItems) {
        // Hai giỏ có thể cùng thấy đủ hàng. Điều kiện tồn kho trong UPDATE mới quyết định lượt mua nào thành công.
        const [updated] = await ProductVariant.update(
          {
            stock: sequelize.literal(`stock - ${quantity}`),
            sold_count: sequelize.literal(`sold_count + ${quantity}`),
          },
          {
            where: { id: variantId, stock: { [Op.gte]: quantity } },
            transaction: t,
          },
        );
        // Nếu không trừ được một SKU, ném lỗi để hoàn tác cả đơn và các SKU đã trừ trước đó.
        if (updated === 0) {
          const current = await ProductVariant.findByPk(variantId, {
            attributes: ["stock"],
            transaction: t,
            lock: t.LOCK.UPDATE,
          });
          throw createInsufficientStockError(variantId, current?.stock ?? 0, quantity);
        }
      }

      await OrderItem.bulkCreate(orderItems, { transaction: t });

      // ─── Xóa toàn bộ cart_items của user ───
      await CartItem.destroy({
        where: { cart_id: cart.id },
        transaction: t,
      });

      // ─── Chỉ return order.id — fetch chi tiết sẽ thực hiện sau transaction ───
      return order.id;
    })
    .then(async (orderId) => {
      // ─── Fetch order NGOÀI transaction để nested include hoạt động ───
      // Giao dịch đã commit. Nếu đọc chi tiết lỗi, đơn vẫn tồn tại và kho đã bị trừ, cần kiểm tra lịch sử trước khi đặt lại.
      const createdOrder = await Order.findByPk(orderId, {
        attributes: [
          "id",
          "order_code",
          "user_id",
          "receiver_name",
          "receiver_phone",
          "receiver_email",
          "address",
          "subtotal",
          "shipping_fee",
          "discount_amount",
          "total_amount",
          "payment_method",
          "payment_status",
          "order_status",
          "note",
          "created_at",
        ],
        include: [
          {
            model: OrderItem,
            as: "items",
            attributes: [
              "id",
              "product_variant_id",
              "price",
              "quantity",
              "total",
            ],
            include: [
              {
                model: ProductVariant,
                as: "variant",
                attributes: ["id", "product_id"],
                include: [
                  ...buildAttributeInclude({
                    VariantAttributeValue,
                    VariantAttribute,
                  }),
                  {
                    model: Product,
                    as: "product",
                    attributes: ["id", "name", "slug"],
                  },
                ],
              },
            ],
          },
        ],
      });

      const plain = createdOrder.get({ plain: true });
      plain.order_code = plain.order_code || `TS-${plain.id}`;
      // Flatten variant attributes cho backward compatibility
      if (plain.items) {
        for (const item of plain.items) {
          if (item.variant) flattenAttributes(item.variant);
        }
      }
      return plain;
    });
}

/**
 * getOrdersByUser
 * - Lấy tất cả đơn hàng của user hiện tại
 * @param {number} userId
 * @returns {Promise<Array>} array of orders with items
 */
async function getOrdersByUser(userId) {
  const orders = await Order.findAll({
    where: { user_id: userId },
    attributes: [
      "id",
      "order_code",
      "receiver_name",
      "receiver_phone",
      "receiver_email",
      "address",
      "subtotal",
      "shipping_fee",
      "discount_amount",
      "total_amount",
      "payment_method",
      "payment_status",
      "order_status",
      "note",
      "created_at",
      "cancellation_reason",
      "cancelled_at",
    ],
    include: [
      {
        model: OrderItem,
        as: "items",
        attributes: ["id", "product_variant_id", "price", "quantity", "total"],
        include: [
          {
            model: ProductVariant,
            as: "variant",
            attributes: ["id", "product_id"],
            include: [
              ...buildAttributeInclude({
                VariantAttributeValue,
                VariantAttribute,
              }),
              {
                model: Product,
                as: "product",
                attributes: ["id", "name", "slug"],
              },
            ],
          },
        ],
      },
    ],
    order: [["created_at", "DESC"]],
  });

  const history = orders.length ? await OrderStatusHistory.findAll({ where: { order_id: orders.map((order) => order.id) }, attributes: ["order_id", "to_status", "created_at"], order: [["id", "DESC"]], raw: true }) : [];
  const plainOrders = orders.map((order) => order.get({ plain: true }));
  const currentStatuses = new Map(plainOrders.map((order) => [order.id, order.order_status]));
  const statusChangedAt = new Map();

  for (const entry of history) {
    const orderId = entry.order_id;
    if (currentStatuses.has(orderId) && currentStatuses.get(orderId) === entry.to_status && !statusChangedAt.has(orderId)) {
      statusChangedAt.set(orderId, entry.created_at || null);
    }
  }

  return plainOrders.map((plain) => {
    plain.order_code = plain.order_code || `TS-${plain.id}`;
    plain.status_changed_at = statusChangedAt.get(plain.id) ?? null;
    // Flatten variant attributes cho backward compatibility
    if (plain.items) {
      for (const item of plain.items) {
        if (item.variant) flattenAttributes(item.variant);
      }
    }
    return plain;
  });
}

/**
 * cancelOrder
 * - Hủy đơn hàng nếu đang ở trạng thái "pending"
 * - Khôi phục stock cho từng variant
 * @param {Object} params - Mã đơn, chủ đơn, trạng thái dự kiến, mã yêu cầu và lý do hủy.
 * @returns {Promise<Object>} Mã đơn và trạng thái sau khi hủy.
 */
async function cancelOrder({ orderId, userId, expectedStatus, requestId, reason }) {
  // Dùng chung quy tắc với quản trị, nhưng giới hạn khách chỉ hủy đơn của mình tại Pending.
  return require("../orderStatusService").cancelOrder({ orderId, actorId: userId, expectedStatus, requestId, reason });
}

module.exports = {
  createOrder,
  getOrdersByUser,
  cancelOrder,
};
