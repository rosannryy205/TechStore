const { Router } = require("express");
const { internalLoginController } = require("../../controllers/client/authController");
const { sendCode, register } = require("../../controllers/admin/internalRegistrationController");
const { loginLimiter, internalOtpSendLimiter, internalOtpRecipientLimiter, internalOtpVerifyLimiter } = require("../../middleware/rateLimiter");
const { loginRules, handleValidationErrors, internalEmailRule, internalRegisterRules } = require("../../validators/authValidators");

const router = Router();

router.post("/login", loginLimiter, loginRules(), handleValidationErrors, internalLoginController);
router.post("/register/send-code", internalOtpSendLimiter, internalEmailRule(), handleValidationErrors, internalOtpRecipientLimiter, sendCode);
router.post("/register", internalOtpVerifyLimiter, internalRegisterRules(), handleValidationErrors, register);

module.exports = router;
