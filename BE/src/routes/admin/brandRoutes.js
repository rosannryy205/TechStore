const express = require("express");
const router = express.Router();

const uploadBrand = require("../../middleware/uploadBrand");
const { createBrandRules, handleValidationErrors } = require("../../validators/brandValidators");
const { 
  getAllBrandsController,
  createBrandController 
} = require("../../controllers/admin/brandController");
const requireAuth = require("../../middleware/requireAuth");
const requireCatalogOperator = require("../../middleware/requireCatalogOperator");

router.use(requireAuth);

// Lấy danh sách thương hiệu
router.get("/", requireCatalogOperator("brands", "categories", "products"), getAllBrandsController);

// Thêm thương hiệu
router.post(
  "/",
  requireCatalogOperator("brands"),
  uploadBrand.single("logo"),
  createBrandRules(),
  handleValidationErrors,
  createBrandController
);
module.exports = router;
