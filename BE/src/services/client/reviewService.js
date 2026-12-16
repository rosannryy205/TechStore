const path = require("path");
const { Op, literal } = require("sequelize");
const {
  sequelize,
  Review,
  ReviewMedia,
  ReviewReplies,
  User,
  Product,
  Brand,
  ProductVariant,
  Order,
  OrderItem,
} = require("../../models");

const HOME_REVIEW_LIMIT = 6;
const HOME_REVIEW_EXCERPT_LENGTH = 180;

// Lấy URL tĩnh cho media (đồng bộ với thư mục uploads).
const mediaUrl = (filename) => `/uploads/reviews/${path.basename(filename)}`;

const formatHomeReviewExcerpt = (content) => {
  const text = content.trim();
  const characters = Array.from(text);
  if (characters.length <= HOME_REVIEW_EXCERPT_LENGTH) return text;

  return `${characters.slice(0, HOME_REVIEW_EXCERPT_LENGTH - 1).join("").trimEnd()}…`;
};

const getHomeReviews = async () => {
  const reviews = await Review.findAll({
    where: {
      status: "approved",
      [Op.and]: [
        literal(`EXISTS (
          SELECT 1 FROM categories AS category
          WHERE category.id = product.category_id AND category.status = 1
        )`),
        // EXISTS giữ đúng một dòng cho mỗi đánh giá dù Product có nhiều Variant.
        literal(`EXISTS (
          SELECT 1 FROM product_variants AS variant
          WHERE variant.product_id = reviews.product_id AND variant.status = 1
        )`),
      ],
    },
    attributes: ["id", "rating", "content", "is_verified_purchase"],
    include: [
      {
        model: Product,
        as: "product",
        attributes: ["id", "name"],
        where: { status: 1 },
        include: [
          { model: Brand, as: "brand", attributes: [], where: { status: 1 } },
        ],
      },
      { model: User, as: "user", attributes: ["name"] },
    ],
    order: [["created_at", "DESC"], ["id", "DESC"]],
    limit: HOME_REVIEW_LIMIT,
  });

  return reviews.map((review) => ({
    id: review.id,
    product: { id: review.product.id, name: review.product.name },
    rating: review.rating,
    excerpt: formatHomeReviewExcerpt(review.content),
    authorName: review.user?.name?.trim() || "Khách hàng",
    hasPurchased: Boolean(review.is_verified_purchase),
  }));
};

/**
 * Lấy danh sách review của 1 sản phẩm.
 * - Trả về cả review "approved" và "pending".
 * - Review "pending" có cờ isPending=true để FE hiển thị mờ.
 * - Chỉ lấy cột cần thiết để tối ưu truy vấn.
 */
async function getReviewsByProduct({ productId }) {
  const reviews = await Review.findAll({
    where: { product_id: productId },
    attributes: [
      "id",
      "product_id",
      "product_variant_id",
      "user_id",
      "order_id",
      "rating",
      "title",
      "content",
      "is_verified_purchase",
      "status",
      "like_count",
      "created_at",
    ],
    include: [
      {
        model: User,
        as: "user",
        attributes: ["id", "name", "avatar"],
      },
      {
        model: ReviewMedia,
        as: "media",
        attributes: ["id", "media_type", "url", "sort_order"],
      },
      {
        model: ReviewReplies,
        as: "replies",
        attributes: ["id", "replier_id", "content", "created_at"],
        include: [
          {
            model: User,
            as: "replier",
            attributes: ["id", "name", "avatar"],
          },
        ],
      },
    ],
    order: [["created_at", "DESC"]],
  });

  // Map sang dạng FE cần, thêm cờ isPending và chuẩn hóa media/replies.
  return reviews.map((r) => {
    const plain = r.get({ plain: true });
    return {
      id: plain.id,
      productId: plain.product_id,
      productVariantId: plain.product_variant_id,
      user: plain.user,
      rating: plain.rating,
      title: plain.title || "",
      content: plain.content,
      hasPurchased: !!plain.is_verified_purchase,
      status: plain.status,
      isPending: plain.status === "pending",
      likeCount: plain.like_count,
      createdAt: plain.created_at,
      media: (plain.media || []).map((m) => ({
        id: m.id,
        type: m.media_type,
        url: m.url,
      })),
      replies: (plain.replies || []).map((rep) => ({
        id: rep.id,
        user: rep.replier,
        content: rep.content,
        createdAt: rep.created_at,
      })),
    };
  });
}

/**
 * Tạo review mới + media đính kèm.
 * - Mặc định status = "pending" chờ admin duyệt.
 * - Dùng transaction để đảm bảo tạo review + media thành công/rollback chung.
 */
async function createReview({
  userId,
  productId,
  productVariantId,
  rating,
  title,
  content,
  media = [],
}) {
  return sequelize.transaction(async (t) => {
    // Kiểm tra sản phẩm tồn tại.
    const product = await Product.findByPk(productId, {
      attributes: ["id"],
      transaction: t,
    });
    if (!product) {
      const err = new Error("Sản phẩm không tồn tại");
      err.statusCode = 404;
      throw err;
    }

    if (productVariantId != null) {
      const variant = await ProductVariant.findOne({
        where: { id: productVariantId, product_id: productId },
        attributes: ["id"],
        transaction: t,
      });
      if (!variant) {
        throw Object.assign(new Error("Biến thể không thuộc sản phẩm này"), {
          statusCode: 400,
          code: "INVALID_REVIEW_VARIANT",
        });
      }
    }

    // Kiểm tra user đã mua sản phẩm (bất kỳ variant nào).
    const purchased = await hasPurchasedProduct(userId, productId, t);

    // Đơn đã hoàn tất với bất kỳ biến thể nào của sản phẩm chỉ xác nhận việc mua. Đánh giá vẫn chờ duyệt kể cả khi đã mua.
    const review = await Review.create(
      {
        product_id: productId,
        product_variant_id: productVariantId || null,
        user_id: userId,
        order_id: null,
        rating,
        title: title || "",
        content,
        is_verified_purchase: purchased,
        status: "pending",
        like_count: 0,
      },
      { transaction: t },
    );

    // Tạo media nếu có.
    if (media.length > 0) {
      const mediaRows = media.map((item, idx) => ({
        review_id: review.id,
        media_type: item.mimetype.startsWith("video") ? "video" : "image",
        url: mediaUrl(item.filename),
        sort_order: idx,
      }));
      await ReviewMedia.bulkCreate(mediaRows, { transaction: t });
    }

    return review.get({ plain: true });
  });
}

const hasPurchasedProduct = async (userId, productId, transaction) => {
  const item = await OrderItem.findOne({
    attributes: ["id"],
    include: [
      {
        model: Order,
        as: "order",
        attributes: [],
        where: { user_id: userId, order_status: "completed" },
        required: true,
      },
      {
        model: ProductVariant,
        as: "variant",
        attributes: [],
        where: { product_id: productId },
        required: true,
      },
    ],
    transaction,
  });

  return Boolean(item);
};

/**
 * Admin trả lời review.
 */
async function addReply({ reviewId, replierId, content }) {
  const review = await Review.findByPk(reviewId, { attributes: ["id"] });
  if (!review) {
    const err = new Error("Review không tồn tại");
    err.statusCode = 404;
    throw err;
  }

  const reply = await ReviewReplies.create({
    review_id: reviewId,
    replier_id: replierId,
    content,
  });

  return reply.get({ plain: true });
}

/**
 * Admin duyệt / từ chối review.
 */
async function updateReviewStatus({ reviewId, status }) {
  const review = await Review.findByPk(reviewId, { attributes: ["id"] });
  if (!review) {
    const err = new Error("Review không tồn tại");
    err.statusCode = 404;
    throw err;
  }

  review.status = status;
  await review.save({ fields: ["status"] });

  return review.get({ plain: true });
}

/**
 * Mỗi lần gọi tăng một lượt thích. Không lưu người thích nên gọi lại vẫn tăng số đếm.
 */
async function toggleLike({ reviewId }) {
  return sequelize.transaction(async (transaction) => {
    const review = await Review.findByPk(reviewId, {
      attributes: ["id", "like_count"],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!review) {
      const err = new Error("Review không tồn tại");
      err.statusCode = 404;
      throw err;
    }

    // Khóa dòng đến khi lưu để hai lượt thích đồng thời không đọc cùng một số đếm rồi ghi đè nhau.
    review.like_count = (review.like_count || 0) + 1;
    await review.save({ fields: ["like_count"], transaction });

    return { id: review.id, likeCount: review.like_count };
  });
}

module.exports = {
  getHomeReviews,
  getReviewsByProduct,
  createReview,
  addReply,
  updateReviewStatus,
  toggleLike,
};
