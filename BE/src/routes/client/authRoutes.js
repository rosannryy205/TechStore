const express = require("express");
const router = express.Router();

const requireAuth = require("../../middleware/requireAuth");
const { loginLimiter } = require("../../middleware/rateLimiter");
const {
  loginController,
  googleLoginController,
  logoutController,
  meController,
} = require("../../controllers/client/authController");
const {
  loginRules,
  requireGoogleLoginOrigin,
  googleLoginRules,
  handleValidationErrors,
} = require("../../validators/authValidators");

// Auth APIs
router.post(
  "/login",
  loginLimiter,
  loginRules(),
  handleValidationErrors,
  loginController,
);
router.post(
  "/google",
  requireGoogleLoginOrigin,
  loginLimiter,
  googleLoginRules(),
  handleValidationErrors,
  googleLoginController,
);
router.post("/logout", logoutController);
router.get("/me", requireAuth, meController);

module.exports = router;
