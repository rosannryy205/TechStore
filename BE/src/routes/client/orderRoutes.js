const express = require("express");
const router = express.Router();

const requireAuth = require("../../middleware/requireAuth");
const requireShoppingAccount = require("../../middleware/requireShoppingAccount");
const { cancelRules, validate } = require("../../validators/adminOrderValidators");
const {
  createOrderController,
  getMyOrdersController,
  cancelOrderController,
} = require("../../controllers/client/orderController");
const {
  createOrderRules,
  handleValidationErrors,
} = require("../../validators/orderValidators");

const requireOrderAccess = [requireAuth, requireShoppingAccount];

// POST /api/orders — Tạo đơn hàng (yêu cầu đăng nhập)
router.post(
  "/",
  requireOrderAccess,
  createOrderRules(),
  handleValidationErrors,
  createOrderController,
);

// GET /api/orders hoặc /api/orders/my-orders — Lấy danh sách đơn hàng của user (yêu cầu đăng nhập)
router.get("/my-orders", requireOrderAccess, getMyOrdersController);
router.get("/", requireOrderAccess, getMyOrdersController);

// PUT /api/orders/:id/cancel — Hủy đơn hàng (chỉ khi pending) (yêu cầu đăng nhập)
router.put("/:id/cancel", requireOrderAccess, cancelRules(), validate, cancelOrderController);

module.exports = router;
