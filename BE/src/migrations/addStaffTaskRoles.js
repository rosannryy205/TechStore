const { sequelize } = require("../config/db");
const User = require("../models/userModel");

const migrate = async () => {
  const query = sequelize.getQueryInterface();
  const users = await query.describeTable("users");
  if (!users.internal_approved_at || !users.can_approve_orders) {
    throw new Error("Run the internal account and shipper migrations first");
  }
  const roles = users.staff_task_roles;
  if (!roles) {
    await query.addColumn("users", "staff_task_roles", User.rawAttributes.staff_task_roles);
  } else if (roles.type !== "JSON" || !roles.allowNull) {
    throw new Error("Unexpected definition for users.staff_task_roles");
  }
};

if (require.main === module) {
  migrate()
    .then(() => console.log("Đã cập nhật cấu trúc vai trò tác vụ Staff."))
    .catch((error) => {
      console.error("Migration vai trò tác vụ Staff không thành công.", error.original?.code || error.message);
      process.exitCode = 1;
    })
    .finally(() => sequelize.close());
}

module.exports = { migrate };
