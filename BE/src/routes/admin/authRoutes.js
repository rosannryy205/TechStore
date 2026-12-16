const { Router } = require("express");
const { internalLoginController } = require("../../controllers/client/authController");
const { loginLimiter } = require("../../middleware/rateLimiter");
const { loginRules, handleValidationErrors } = require("../../validators/authValidators");

const router = Router();

router.post("/login", loginLimiter, loginRules(), handleValidationErrors, internalLoginController);

module.exports = router;
