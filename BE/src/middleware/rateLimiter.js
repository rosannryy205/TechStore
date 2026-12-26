const rateLimit = require("express-rate-limit");

/**
 * Rate limiter cho route /api/auth/login
 * - windowMs: 15 phút
 * - max: 5 lần thất bại (có thể điều chỉnh qua .env)
 * - message: lỗi rõ ràng
 */
const loginLimiter = rateLimit({
  windowMs: Number(process.env.LOGIN_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 phút
  max: Number(process.env.LOGIN_RATE_LIMIT_MAX) || 5,
  message: {
    success: false,
    message: "Quá nhiều yêu cầu đăng nhập. Vui lòng thử lại sau 15 phút.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Rate limiter chung cho toàn bộ API (tuỳ chọn)
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    success: false,
    message: "Quá nhiều yêu cầu. Vui lòng thử lại sau.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// shortcut: bộ đếm theo tiến trình, chuyển sang store chung khi triển khai nhiều tiến trình BE.
const createInternalOtpLimiter = (limit, keyGenerator) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit,
  ...(keyGenerator && { keyGenerator }),
  message: {
    success: false,
    message: "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.",
    code: "OTP_RATE_LIMITED",
  },
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

const internalOtpSendLimiter = createInternalOtpLimiter(20);
const internalOtpRecipientLimiter = createInternalOtpLimiter(3, (req) => req.body.email);
const internalOtpVerifyLimiter = createInternalOtpLimiter(40);

module.exports = {
  loginLimiter,
  apiLimiter,
  internalOtpSendLimiter,
  internalOtpRecipientLimiter,
  internalOtpVerifyLimiter,
};
