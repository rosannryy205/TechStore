const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");

const User = require("../../models/userModel");
const assertActiveAccount = require("../../utils/assertActiveAccount");
const { STAFF_ACCESS_FIELDS, isPendingInternalAccount, getStaffAccess } = require("../../utils/internalAccount");
const { toPrivateUser, USER_PRIVATE_FIELDS } = require("../../utils/userSerializer");

const buildJwt = ({ userId, sessionVersion }) => {
  // JWT đặt trong cookie httpOnly nên client không đọc được token.
  const secret = process.env.JWT_SECRET;
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";

  return jwt.sign({ userId, sessionVersion }, secret, { expiresIn });
};

/**
 * loginService
 * - Validate email/password
 * - Sign JWT
 */
const loginService = async ({ email, password, allowedRoles }) => {
  // Email/password đã được validate bởi express-validator ở router
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({
    where: { email: normalizedEmail },
    attributes: [...USER_PRIVATE_FIELDS, ...STAFF_ACCESS_FIELDS, "password", "status", "session_version"],
  });

  if (!user) {
    const err = new Error("Invalid credentials");
    err.statusCode = 401;
    throw err;
  }

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) {
    const err = new Error("Invalid credentials");
    err.statusCode = 401;
    throw err;
  }

  if (Array.isArray(allowedRoles) && allowedRoles.includes("staff") && isPendingInternalAccount(user)) {
    throw Object.assign(new Error("Tài khoản chưa được phê duyệt."), {
      statusCode: 403,
      code: "ACCOUNT_PENDING",
    });
  }
  assertActiveAccount(user);
  // Controller chọn nhóm vai trò theo cổng đăng nhập. Chỉ báo sai cổng sau khi đã xác thực mật khẩu và trạng thái tài khoản.
  if (!Array.isArray(allowedRoles) || !allowedRoles.includes(user.role)) {
    throw Object.assign(new Error("Tài khoản không có quyền đăng nhập tại đây."), {
      statusCode: 403,
      code: "LOGIN_ROLE_FORBIDDEN",
    });
  }

  const token = buildJwt({ userId: user.id, sessionVersion: user.session_version });

  return {
    token,
    user: { ...toPrivateUser(user), ...getStaffAccess(user) },
  };
};

/**
 * meService
 * - Lấy user theo id từ req.user
 */
const meService = async ({ userId }) => {
  const user = await User.findByPk(userId, {
    attributes: [...USER_PRIVATE_FIELDS, ...STAFF_ACCESS_FIELDS, "status"],
  });

  assertActiveAccount(user);
  return { ...toPrivateUser(user), ...getStaffAccess(user) };
};

module.exports = {
  loginService,
  meService,
};
