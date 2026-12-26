const { sequelize } = require("../config/db");
const User = require("../models/userModel");
const ShipperRevocation = require("../models/shipperRevocationModel");

const migrate = async () => {
  const query = sequelize.getQueryInterface();
  const users = await query.describeTable("users");
  if (!users.internal_approved_by || !users.internal_approved_at || !users.staff_task_roles) {
    throw new Error("Run the internal account and Staff task role migrations first");
  }
  const version = users.session_version;
  if (!version) {
    await query.addColumn("users", "session_version", User.rawAttributes.session_version);
  } else if (!/^INT(?:\(\d+\))? UNSIGNED$/i.test(version.type) || version.allowNull || String(version.defaultValue) !== "0") {
    throw new Error("Unexpected definition for users.session_version");
  }
  await ShipperRevocation.sync();
};

if (require.main === module) {
  migrate()
    .then(() => console.log("Đã cập nhật cấu trúc thu hồi quyền Shipper."))
    .catch((error) => {
      console.error("Migration thu hồi quyền Shipper không thành công.", error.original?.code || error.message);
      process.exitCode = 1;
    })
    .finally(() => sequelize.close());
}

module.exports = { migrate };
