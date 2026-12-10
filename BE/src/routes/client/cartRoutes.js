const express = require("express");
const router = express.Router();

const requireAuth = require("../../middleware/requireAuth");
const requireShoppingAccount = require("../../middleware/requireShoppingAccount");
const {
  addCartItemController,
  getCartController,
  updateCartItemController,
  removeCartItemController,
} = require("../../controllers/client/cartController");
const {
  addToCartRules,
  updateCartRules,
  removeCartRules,
  handleValidationErrors,
} = require("../../validators/cartValidators");

const requireCartAccess = [requireAuth, requireShoppingAccount];

// Auth routes for Cart
router.post(
  "/items",
  requireCartAccess,
  addToCartRules(),
  handleValidationErrors,
  addCartItemController,
);
router.put(
  "/items",
  requireCartAccess,
  updateCartRules(),
  handleValidationErrors,
  updateCartItemController,
);
router.put(
  "/items/:variantId",
  requireCartAccess,
  updateCartRules(),
  handleValidationErrors,
  updateCartItemController,
);
router.delete(
  "/items",
  requireCartAccess,
  removeCartRules(),
  handleValidationErrors,
  removeCartItemController,
);
router.delete(
  "/items/:variantId",
  requireCartAccess,
  removeCartRules(),
  handleValidationErrors,
  removeCartItemController,
);
router.get("/", requireCartAccess, getCartController);

module.exports = router;
