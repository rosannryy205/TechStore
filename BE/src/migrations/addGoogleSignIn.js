const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const INDEX_NAME = "users_google_sub_unique";

const migrate = async () => {
  const query = sequelize.getQueryInterface();
  const columns = await query.describeTable("users");
  if (!columns.google_sub) {
    await query.addColumn("users", "google_sub", {
      type: DataTypes.STRING(255).BINARY,
      allowNull: true,
    });
  }
  const indexes = await query.showIndex("users");
  const index = indexes.find(({ name }) => name === INDEX_NAME);
  if (!index) {
    await query.addIndex("users", ["google_sub"], { name: INDEX_NAME, unique: true });
  } else if (!index.unique || index.fields.length !== 1 || index.fields[0].attribute !== "google_sub") {
    throw new Error("Unexpected Google sign-in index definition.");
  }
};

if (require.main === module) {
  migrate()
    .then(() => console.log("Đã cập nhật cấu trúc đăng nhập Google."))
    .catch(() => {
      console.error("Migration đăng nhập Google không thành công. Kiểm tra cấu trúc và quyền DB.");
      process.exitCode = 1;
    })
    .finally(() => sequelize.close());
}

module.exports = { migrate };
