const { sequelize } = require("../config/db");
const User = require("../models/userModel");
const EmailVerificationCode = require("../models/emailVerificationCodeModel");

const migrate = async () => {
  const query = sequelize.getQueryInterface();
  const users = await query.describeTable("users");
  const codes = await query.describeTable("email_verification_codes");
  const { type, allowNull, defaultValue } = User.rawAttributes.role;
  const targetRole = `ENUM(${type.values.map((value) => `'${value}'`).join(",")})`;
  const previousRole = "ENUM('admin','staff','customer','shipper')";
  if (users.role.type !== targetRole) {
    if (users.role.type !== previousRole) throw new Error("Unexpected definition for users.role");
    await query.changeColumn("users", "role", { type, allowNull, defaultValue });
  }

  for (const field of ["internal_approved_by", "internal_approved_at"]) {
    if (!users[field]) await query.addColumn("users", field, User.rawAttributes[field]);
  }
  // Giá trị mặc định giữ OTP đã phát trước M2 thuộc mục đích đăng ký Customer.
  for (const field of ["purpose", "failed_attempts"]) {
    if (!codes[field]) await query.addColumn("email_verification_codes", field, EmailVerificationCode.rawAttributes[field]);
  }
};

if (require.main === module) {
  migrate()
    .then(() => console.log("Đã cập nhật cấu trúc phê duyệt tài khoản nội bộ."))
    .catch((error) => {
      console.error("Migration phê duyệt tài khoản không thành công.", error.original?.code || error.message);
      process.exitCode = 1;
    })
    .finally(() => sequelize.close());
}

module.exports = { migrate };
