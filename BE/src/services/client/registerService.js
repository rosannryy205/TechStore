const { randomInt } = require("node:crypto");
const bcrypt = require("bcrypt");
const { UniqueConstraintError } = require("sequelize");

const { sequelize } = require("../../config/db");
const User = require("../../models/userModel");
const EmailVerificationCode = require("../../models/emailVerificationCodeModel");
const { sendVerificationEmail } = require("./emailService");
const { PENDING_INTERNAL_ROLE, PENDING_INTERNAL_STATUS } = require("../../utils/internalAccount");
const { toPrivateUser } = require("../../utils/userSerializer");

const CUSTOMER_OTP = "customer";
const INTERNAL_OTP = "internal";
const OTP_TTL_MINUTES = Number(process.env.OTP_TTL_MINUTES || 10);
const MAX_OTP_ATTEMPTS = 5;

const rejectRegistration = (message, statusCode, code) =>
  Object.assign(new Error(message), { statusCode, code });

const randomDigits10 = () => {
  // Tạo chuỗi số random độ dài đúng 10 chữ số
  const max = 10 ** 10;
  const n = Math.floor(Math.random() * max);
  return String(n).padStart(10, "0");
};

const randomOtp6 = () => {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
};

const normalizeEmail = (email) =>
  typeof email === "string" ? email.trim().toLowerCase() : "";

const validateRegisterInput = ({ email, password }) => {
  const normalizedEmail = normalizeEmail(email);
  const normalizedPassword = typeof password === "string" ? password : "";

  if (!normalizedEmail) return { ok: false, message: "Email is required" };
  if (!normalizedPassword) return { ok: false, message: "Password is required" };
  if (normalizedPassword.length < 6)
    return { ok: false, message: "Password must be at least 6 characters" };

  return { ok: true, data: { email: normalizedEmail, password: normalizedPassword } };
};

const validateOtpInput = ({ email, code }) => {
  const normalizedEmail = normalizeEmail(email);
  const normalizedCode = typeof code === "string" ? code.trim() : "";

  if (!normalizedEmail) return { ok: false, message: "Email is required" };
  if (!normalizedCode) return { ok: false, message: "Verification code is required" };
  if (!/^\d{6}$/.test(normalizedCode))
    return { ok: false, message: "Verification code must be 6 digits" };

  return { ok: true, data: { email: normalizedEmail, code: normalizedCode } };
};

const duplicateEmail = (purpose) => rejectRegistration(
  purpose === INTERNAL_OTP ? "Tài khoản đã được sử dụng" : "Email already exists",
  409,
  purpose === INTERNAL_OTP ? "EMAIL_ALREADY_USED" : undefined,
);

const assertAvailableEmail = async (email, purpose, transaction) => {
  const existing = await User.findOne({ where: { email }, attributes: ["id"], transaction });
  if (existing) throw duplicateEmail(purpose);
};

/**
 * Send verification OTP code to email.
 */
const sendVerificationCode = async ({ email, purpose = CUSTOMER_OTP }) => {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) {
    throw rejectRegistration("Email is required", 400);
  }
  if (purpose === INTERNAL_OTP) await assertAvailableEmail(normalizedEmail, purpose);

  const otp = randomOtp6();
  const otpExpiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

  // Hash OTP để lưu DB
  const otpHash = await bcrypt.hash(otp, 10);

  // Tạo OTP mới: xóa OTP cũ chưa used để tránh nhiễu
  await EmailVerificationCode.destroy({
    where: {
      email: normalizedEmail,
      purpose,
      used_at: null,
    },
  });

  await EmailVerificationCode.create({
    email: normalizedEmail,
    purpose,
    code_hash: otpHash,
    expires_at: otpExpiresAt,
  });

  await sendVerificationEmail({ toEmail: normalizedEmail, code: otp });

  return { sent: true };
};

const completeVerification = async ({ email, code, purpose }, createAccount) => {
  const validation = validateOtpInput({ email, code });
  if (!validation.ok) throw rejectRegistration(validation.message, 400);

  const isInternal = purpose === INTERNAL_OTP;
  const invalidCode = isInternal ? "INVALID_VERIFICATION_CODE" : undefined;
  const result = await sequelize.transaction(async (transaction) => {
    const record = await EmailVerificationCode.findOne({
      where: { email: validation.data.email, purpose },
      order: [["id", "DESC"]],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (createAccount && isInternal) {
      await assertAvailableEmail(validation.data.email, purpose, transaction);
    }
    if (!record || record.used_at || record.expires_at <= new Date()) {
      throw rejectRegistration("Verification code is invalid or expired", 400, invalidCode);
    }
    if (isInternal && record.failed_attempts >= MAX_OTP_ATTEMPTS) {
      throw rejectRegistration("Bạn đã thử quá nhiều lần. Vui lòng yêu cầu mã mới.", 429, "OTP_ATTEMPTS_EXCEEDED");
    }
    if (!await bcrypt.compare(validation.data.code, record.code_hash)) {
      const error = rejectRegistration("Verification code is invalid", 400, invalidCode);
      if (!isInternal) throw error;
      await record.update({ failed_attempts: record.failed_attempts + 1 }, { transaction });
      // Commit số lần thử sai trước khi trả lỗi HTTP.
      return error;
    }
    if (createAccount && !isInternal) {
      await assertAvailableEmail(validation.data.email, purpose, transaction);
    }

    const account = createAccount ? await createAccount(transaction) : { verified: true };
    await record.update({ used_at: new Date() }, { transaction });
    return account;
  });
  if (result instanceof Error) throw result;
  return result;
};

const verifyVerificationCode = ({ email, code }) =>
  completeVerification({ email, code, purpose: CUSTOMER_OTP });

const registerUser = async ({ email, password, code }, internalProfile) => {
  const validation = validateRegisterInput({ email, password });
  if (!validation.ok) throw rejectRegistration(validation.message, 400);

  const { email: normalizedEmail, password: rawPassword } = validation.data;
  const purpose = internalProfile ? INTERNAL_OTP : CUSTOMER_OTP;
  const profile = internalProfile
    ? {
      name: internalProfile.name,
      phone: internalProfile.phone,
      address: internalProfile.address,
      role: PENDING_INTERNAL_ROLE,
      status: PENDING_INTERNAL_STATUS,
    }
    : { name: `user${randomDigits10()}` };

  try {
    const account = await completeVerification({ email: normalizedEmail, code, purpose }, async (transaction) => {
      const hashedPassword = await bcrypt.hash(rawPassword, 10);
      return User.create({ ...profile, email: normalizedEmail, password: hashedPassword }, { transaction });
    });
    return internalProfile ? { id: account.id } : toPrivateUser(account);
  } catch (error) {
    if (error instanceof UniqueConstraintError) throw duplicateEmail(purpose);
    throw error;
  }
};

module.exports = {
  registerUser,
  sendVerificationCode,
  verifyVerificationCode,
  INTERNAL_OTP,
};

