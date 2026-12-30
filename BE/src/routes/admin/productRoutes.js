const express = require("express");
const router = express.Router();
const productController = require("../../controllers/admin/productController");
const productValidator = require("../../validators/productValidators");
const uploadProduct = require("../../middleware/uploadProduct");
const requireAuth = require("../../middleware/requireAuth");
const requireCatalogOperator = require("../../middleware/requireCatalogOperator");

// Kiểm quyền trước khi Multer ghi ảnh xuống đĩa. Validator cần chạy sau Multer để đọc các trường multipart.
router.use(requireAuth, requireCatalogOperator("products"));

router.post(
  "/",
  uploadProduct.array("images", 10),
  productValidator.createProductRules(),
  productValidator.handleValidationErrors,
  productController.createProduct
);

router.get("/", productController.getAllProductsAdmin);

module.exports = router;
