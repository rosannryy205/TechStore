const { sequelize, User } = require("../../models");
const { loadActor, problem } = require("../orderStatusService");

const ACCESS_FIELDS = ["id", "name", "email", "role", "status", "can_approve_orders"];

const getDeliveryAccount = async (email) => {
  const account = await User.findOne({ where: { email }, attributes: ACCESS_FIELDS });
  if (!account) throw problem("Không tìm thấy tài khoản.", 404, "NOT_FOUND");
  return account;
};

const updateDeliveryAccess = async ({ adminId, accountId, grantApproval }) => sequelize.transaction(async (transaction) => {
  const admin = await loadActor(adminId, false, transaction);
  if (admin.role !== "admin") throw problem("Chỉ Admin được cấp quyền.", 403, "FORBIDDEN");
  const account = await User.findByPk(accountId, { attributes: ACCESS_FIELDS, transaction, lock: transaction.LOCK.UPDATE });
  if (!account) throw problem("Không tìm thấy tài khoản.", 404, "NOT_FOUND");

  // Giá trị false là thu hồi quyền duyệt của Staff. Chỉ khi thiếu trường này mới đi vào nhánh gán vai trò Shipper.
  if (grantApproval !== undefined) {
    if (account.role !== "staff") throw problem("Quyền duyệt chỉ cấp hoặc thu hồi cho Staff.");
    await account.update({ can_approve_orders: grantApproval }, { transaction });
  } else {
    if (!["customer", "shipper"].includes(account.role)) {
      throw problem("Hãy chọn một tài khoản dành cho Shipper.");
    }
    if (account.status !== 1) throw problem("Tài khoản Shipper phải đang hoạt động.");
    await account.update({ role: "shipper", can_approve_orders: false }, { transaction });
  }
  return account;
});

module.exports = { getDeliveryAccount, updateDeliveryAccess };
