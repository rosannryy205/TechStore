const { Transaction } = require("sequelize");
const {
  sequelize,
  Cart,
  CartItem,
  ProductVariant,
  Product,
  ProductImage,
  VariantAttributeValue,
  VariantAttribute,
} = require("../../models");
const {
  flattenAttributes,
  buildAttributeInclude,
} = require("../../utils/variantHelper");

// Các thao tác ghi và đặt hàng cùng khóa dòng giỏ trước khi đọc các món, tránh sửa giỏ giữa lúc chốt đơn và xóa món.
const findCartForUpdate = (userId, transaction) =>
  Cart.findOne({
    where: { user_id: userId },
    attributes: ["id", "user_id"],
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

const getOrCreateCartForUpdate = async (userId, transaction) => {
  const cart = await findCartForUpdate(userId, transaction);
  if (cart) return cart;

  // Khi hai lượt thêm cùng tạo giỏ, dùng cập nhật không đổi dữ liệu để lấy khóa ghi.
  await Cart.bulkCreate([{ user_id: userId }], {
    updateOnDuplicate: ["user_id"],
    transaction,
  });
  return findCartForUpdate(userId, transaction);
};

const getCartItems = async (cartId, transaction) => {
  const cartItems = await CartItem.findAll({
    where: { cart_id: cartId },
    attributes: ["product_variant_id", "quantity"],
    include: [
      // NOTE: CartItem chỉ có product_variant_id trong schema.
      // Vì vậy KHÔNG include Product trực tiếp với alias "product" (chưa có association CartItem->Product).
      // Lấy thông tin sản phẩm thông qua ProductVariant.
      {
        model: ProductVariant,
        as: "variant",
        attributes: [
          "id",
          "product_id",
          "price",
          "sale_price",
          "stock",
          "status",
        ],
        include: [
          ...buildAttributeInclude({
            VariantAttributeValue,
            VariantAttribute,
          }),
          {
            model: Product,
            as: "product",
            attributes: ["name", "id", "status"],
            required: false,
            include: [
              {
                model: ProductImage,
                as: "images",
                attributes: ["img_url", "variant_id"],
                required: false,
              }
            ]
          },
        ],
      },
    ],
    order: [["created_at", "DESC"]],
    transaction,
  });

  // Đồng bộ contract cho FE: FE đang map `it.variant_id`
  return cartItems.map((it) => {
    const plain = it.get({ plain: true });
    // Flatten dynamic attributes cho backward compatibility (variant.color, etc.)
    if (plain.variant) flattenAttributes(plain.variant);

    const variant = plain.variant;
    const product = variant?.product;
    const isAvailable = Boolean(
      variant &&
      variant.status === 1 &&
      (!product || product.status === 1) &&
      variant.stock > 0
    );

    return {
      ...plain,
      variant_id: it.product_variant_id,
      product: product || {},
      isAvailable,
    };
  });
};

/**
 * addToCart
 * - Bắt buộc có auth (req.user.id)
 * - Nếu cart chưa tồn tại => tạo cart
 * - Nếu item đã tồn tại => tăng quantity
 * - Tối ưu query: chỉ select cột cần thiết
 */
async function addToCart({ userId, productId, variantId, quantity = 1 }) {
  // quantity đã được validate bởi express-validator ở router
  const qty = Number(quantity);

  // Cho phép hai lượt thêm đầu tiên tranh khóa duy nhất mà không khóa khoảng trống.
  return sequelize.transaction({ isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED }, async (t) => {
    const cart = await getOrCreateCartForUpdate(userId, t);

    // validate variant tồn tại + trạng thái + tồn kho
    const variant = await ProductVariant.findOne({
      where: { id: variantId, product_id: productId },
      attributes: ["id", "price", "sale_price", "stock", "status"],
      include: [
        {
          model: Product,
          as: "product",
          attributes: ["id", "name", "status"],
          required: false,
        },
      ],
      transaction: t,
    });

    if (!variant) {
      const err = new Error("Variant not found");
      err.statusCode = 404;
      throw err;
    }

    if (variant.status === 0 || (variant.product && variant.product.status === 0)) {
      const err = new Error("Sản phẩm hoặc biến thể này đã ngừng kinh doanh");
      err.statusCode = 400;
      throw err;
    }

    if (variant.stock <= 0) {
      const err = new Error("Sản phẩm này hiện đã hết hàng");
      err.statusCode = 400;
      throw err;
    }

    if (qty > variant.stock) {
      const err = new Error(
        `Số lượng yêu cầu (${qty}) vượt quá tồn kho hiện có (${variant.stock})`
      );
      err.statusCode = 400;
      throw err;
    }

    // cộng dồn nếu item đã có
    // Giỏ chưa giữ hàng. Khi thêm cùng SKU, kiểm tra tổng số lượng cũ và mới rồi kiểm lại tồn kho lúc đặt đơn.
    const [item, created] = await CartItem.findOrCreate({
      where: { cart_id: cart.id, product_variant_id: variantId },
      defaults: {
        cart_id: cart.id,
        // CartItem model hiện không có product_id field trong schema,
        // nên không set product_id tại đây.
        product_variant_id: variantId,
        quantity: qty,
      },
      transaction: t,
    });

    // findOrCreate trả item hiện tại nếu đã tồn tại
    // Khi đó cần cộng thêm quantity
    if (!created) {
      const newTotalQty = item.quantity + qty;
      if (newTotalQty > variant.stock) {
        const err = new Error(
          `Tổng số lượng trong giỏ (${newTotalQty}) vượt quá tồn kho hiện có (${variant.stock})`
        );
        err.statusCode = 400;
        throw err;
      }
      item.quantity = newTotalQty;
      await item.save({ transaction: t, fields: ["quantity"] });
    }

    const mappedItems = await getCartItems(cart.id, t);

    return {
      cart: {
        id: cart.id,
        user_id: cart.user_id,
        items: mappedItems,
      },
    };
  });
}

/**
 * getCart
 * - Lấy cart của user hiện tại
 * - Chỉ lấy dữ liệu cần hiển thị ở FE
 */
async function getCartByUser(userId) {
  const cart = await Cart.findOne({
    where: { user_id: userId },
    attributes: ["id", "user_id"],
  });

  if (!cart) {
    return { cart: null, items: [] };
  }

  const mappedItems = await getCartItems(cart.id);

  return {
    cart: {
      id: cart.id,
      user_id: cart.user_id,
    },
    items: mappedItems,
  };
}

/**
 * updateCartItemQuantity
 * - SET quantity chính xác (không cộng dồn)
 * - Dùng cho nút tăng/giảm ở FE
 */
async function updateCartItemQuantity({ userId, variantId, quantity }) {
  // quantity đã được validate bởi express-validator ở router
  const qty = Number(quantity);

  return sequelize.transaction(async (t) => {
    const cart = await findCartForUpdate(userId, t);

    if (!cart) {
      const err = new Error("Cart not found");
      err.statusCode = 404;
      throw err;
    }

    const item = await CartItem.findOne({
      where: { cart_id: cart.id, product_variant_id: variantId },
      transaction: t,
    });

    if (!item) {
      const err = new Error("Cart item not found");
      err.statusCode = 404;
      throw err;
    }

    // Kiểm tra biến thể tồn tại và còn hàng
    const variant = await ProductVariant.findByPk(variantId, {
      attributes: ["id", "stock", "status"],
      include: [
        {
          model: Product,
          as: "product",
          attributes: ["id", "status"],
          required: false,
        },
      ],
      transaction: t,
    });

    if (!variant) {
      const err = new Error("Variant no longer exists");
      err.statusCode = 404;
      throw err;
    }

    if (variant.status === 0 || (variant.product && variant.product.status === 0)) {
      const err = new Error("Sản phẩm hoặc biến thể này đã ngừng kinh doanh");
      err.statusCode = 400;
      throw err;
    }

    if (qty > variant.stock) {
      const err = new Error(
        `Số lượng yêu cầu (${qty}) vượt quá tồn kho hiện có (${variant.stock})`
      );
      err.statusCode = 400;
      throw err;
    }

    item.quantity = qty;
    await item.save({ transaction: t, fields: ["quantity"] });

    return { success: true, variantId, quantity: qty };
  });
}

/**
 * removeCartItem
 * - Xóa 1 item khỏi cart
 */
async function removeCartItem({ userId, variantId }) {
  return sequelize.transaction(async (t) => {
    const cart = await findCartForUpdate(userId, t);

    if (!cart) {
      const err = new Error("Cart not found");
      err.statusCode = 404;
      throw err;
    }

    const deleted = await CartItem.destroy({
      where: { cart_id: cart.id, product_variant_id: variantId },
      transaction: t,
    });

    if (deleted === 0) {
      const err = new Error("Cart item not found");
      err.statusCode = 404;
      throw err;
    }

    return { success: true, variantId };
  });
}

module.exports = {
  addToCart,
  getCartByUser,
  updateCartItemQuantity,
  removeCartItem,
};
