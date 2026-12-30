const authService = require("../../services/client/authService");
const {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  clearAuthCookie,
} = require("../../utils/authCookie");

/**
 * POST /api/auth/login
 * Body: { email, password }
 * - Set JWT vào cookie httpOnly: auth_token
 */
const createLoginController = (login) => async (req, res, next) => {
  try {
    const { token, user } = await login(req.body || {});

    res.cookie(AUTH_COOKIE_NAME, token, {
      ...getAuthCookieOptions(),
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days (đồng bộ với JWT_EXPIRES_IN)
    });

    return res.status(200).json({ success: true, data: { user } });
  } catch (err) {
    return next(err);
  }
};

const loginController = createLoginController(({ email, password }) =>
  authService.loginService({ email, password, allowedRoles: ["customer"] }));
const internalLoginController = createLoginController(({ email, password }) =>
  authService.loginService({ email, password, allowedRoles: ["admin", "staff", "shipper"] }));
const googleLoginController = createLoginController(({ credential }) => authService.loginWithGoogle(credential));

/**
 * POST /api/auth/logout
 * - Clear auth_token cookie
 */
const logoutController = async (req, res, next) => {
  try {
    clearAuthCookie(res);

    return res.status(200).json({ success: true });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/auth/me
 * - requireAuth middleware attach req.user.id
 */
const meController = async (req, res, next) => {
  try {
    const user = await authService.meService({ userId: req.user.id });
    return res.status(200).json({ success: true, data: { user } });
  } catch (error) {
    // Trạng thái có thể thay đổi sau truy vấn của requireAuth.
    if (error.statusCode === 401 || error.code === "ACCOUNT_LOCKED") {
      clearAuthCookie(res);
    }
    return next(error);
  }
};

module.exports = {
  loginController,
  internalLoginController,
  googleLoginController,
  logoutController,
  meController,
};

