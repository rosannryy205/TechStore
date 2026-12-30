const { body, validationResult } = require("express-validator");

/**
 * Middleware kiểm tra kết quả validation và trả lỗi nếu có
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const firstError = errors.array()[0];
    return res.status(400).json({
      success: false,
      message: firstError.msg,
    });
  }
  return next();
};

/**
 * Validation rules cho POST /api/auth/login
 */
const loginRules = () => [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format")
    .normalizeEmail(),

  body("password").notEmpty().withMessage("Password is required"),
];

const requireGoogleLoginOrigin = (req, res, next) => {
  const origin = req.get("Origin");
  const origins = (process.env.CORS_ORIGIN || "").split(",").map((value) => value.trim());
  if (!origin || origin === "null" || !origins.includes(origin)) {
    return res.status(403).json({ success: false, message: "Nguồn đăng nhập Google không hợp lệ." });
  }
  if (!req.is("application/json")) {
    return res.status(415).json({ success: false, message: "Yêu cầu đăng nhập Google phải dùng JSON." });
  }
  return next();
};

const googleLoginRules = () => [
  body("credential")
    .custom((value) => typeof value === "string" && value.length <= 8192
      && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(value))
    .withMessage("Thông tin xác thực Google không hợp lệ."),
];

/**
 * Validation rules cho POST /api/register/send-code
 */
const sendCodeRules = () => [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format")
    .normalizeEmail(),
];

/**
 * Validation rules cho POST /api/register (register with OTP)
 */
const registerRules = () => [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format")
    .normalizeEmail(),

  body("password")
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),

  body("code")
    .trim()
    .notEmpty()
    .withMessage("Verification code is required")
    .matches(/^\d{6}$/)
    .withMessage("Verification code must be 6 digits"),
];

const internalEmailRule = () =>
  body("email", "Email không hợp lệ.").isString().bail().trim().isLength({ max: 255 }).isEmail().normalizeEmail();

const internalRegisterRules = () => [
  internalEmailRule(),
  body("name", "Họ và tên phải có từ 1 đến 255 ký tự.").isString().bail().trim().isLength({ min: 1, max: 255 }),
  body("phone", "Số điện thoại phải có từ 7 đến 15 chữ số, có thể bắt đầu bằng dấu +.")
    .isString().bail().trim().matches(/^\+?\d{7,15}$/),
  body("address", "Địa chỉ liên hệ phải có từ 1 đến 1000 ký tự.").isString().bail().trim().isLength({ min: 1, max: 1000 }),
  body("password", "Mật khẩu phải có ít nhất 6 ký tự và tối đa 72 byte.").isString().bail().isLength({ min: 6 }).bail()
    .custom((value) => Buffer.byteLength(value, "utf8") <= 72),
  body("code", "Mã xác thực phải gồm 6 chữ số.").isString().bail().trim().matches(/^\d{6}$/),
];

module.exports = {
  handleValidationErrors,
  loginRules,
  requireGoogleLoginOrigin,
  googleLoginRules,
  sendCodeRules,
  registerRules,
  internalEmailRule,
  internalRegisterRules,
};
