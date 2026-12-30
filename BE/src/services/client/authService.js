const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const { OAuth2Client } = require("google-auth-library");
const { UniqueConstraintError } = require("sequelize");

const User = require("../../models/userModel");
const assertActiveAccount = require("../../utils/assertActiveAccount");
const { STAFF_ACCESS_FIELDS, isPendingInternalAccount, getStaffAccess } = require("../../utils/internalAccount");
const { toPrivateUser, USER_PRIVATE_FIELDS } = require("../../utils/userSerializer");

const googleClient = new OAuth2Client();

const buildJwt = ({ userId }) => {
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

  if (!user?.password) {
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

  return createSession(user, allowedRoles);
};

const createSession = (user, allowedRoles) => {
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

const loginWithGoogle = async (credential) => {
  const audience = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!audience) {
    throw Object.assign(new Error("Đăng nhập Google chưa được cấu hình."), { statusCode: 503 });
  }

  const invalidCredential = new Error("Thông tin xác thực Google không hợp lệ.");
  invalidCredential.statusCode = 401;
  let claims;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience });
    claims = ticket.getPayload();
  } catch {
    throw invalidCredential;
  }

  const email = typeof claims?.email === "string" ? claims.email.trim().toLowerCase() : "";
  if (!claims || claims.email_verified !== true || !email || email.length > 255
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || typeof claims.sub !== "string" || !/^[\x21-\x7e]{1,255}$/.test(claims.sub)) {
    throw invalidCredential;
  }

  const attributes = [...USER_PRIVATE_FIELDS, "status"];
  const where = { google_sub: claims.sub };
  // Không ghi định danh Google hoặc email từ token vào log SQL.
  const findGoogleUser = () => User.findOne({ where, attributes, logging: false });
  let user = await findGoogleUser();
  if (!user) {
    const emailConflict = Object.assign(new Error("Tài khoản email đã được sử dụng"), {
      statusCode: 409,
      code: "GOOGLE_EMAIL_IN_USE",
    });
    if (await User.findOne({ where: { email }, attributes: ["id"], logging: false })) {
      // Một yêu cầu khác có thể vừa tạo tài khoản của cùng Google sub.
      user = await findGoogleUser();
      if (!user) throw emailConflict;
    } else {
      try {
        user = await User.create({
          ...where,
          email,
          name: typeof claims.name === "string" ? Array.from(claims.name.trim()).slice(0, 255).join("") || null : null,
          password: null,
          role: "customer",
        }, { logging: false });
      } catch (error) {
        if (!(error instanceof UniqueConstraintError)) throw error;
        user = await findGoogleUser();
        if (!user) throw emailConflict;
      }
    }
  }
  return createSession(user, ["customer"]);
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
  loginWithGoogle,
  meService,
};
