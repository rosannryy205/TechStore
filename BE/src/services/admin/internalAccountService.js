const { sequelize, User } = require("../../models");
const { loadActor, problem } = require("../orderStatusService");
const { PENDING_INTERNAL_ROLE, PENDING_INTERNAL_STATUS, STAFF_ACCESS_FIELDS, isPendingInternalAccount, getStaffAccess } = require("../../utils/internalAccount");

const PENDING_FIELDS = ["id", "name", "email", "created_at"];
const PENDING_ACCOUNT = { role: PENDING_INTERNAL_ROLE, status: PENDING_INTERNAL_STATUS };
const PENDING_NOT_FOUND_MESSAGE = "Không tìm thấy hồ sơ chờ phê duyệt.";
const APPROVAL_FIELDS = ["id", "name", "email", "role", "status", "can_approve_orders"];

const listPendingAccounts = () => User.findAll({
  attributes: PENDING_FIELDS,
  where: PENDING_ACCOUNT,
  order: [["id", "DESC"]],
});

const findPendingAccount = async (id) => {
  const account = await User.findOne({
    attributes: [...PENDING_FIELDS, "phone", "address"],
    where: { ...PENDING_ACCOUNT, id },
  });
  if (!account) throw problem(PENDING_NOT_FOUND_MESSAGE, 404, "NOT_FOUND");
  return account;
};

const approvePendingAccount = async ({ adminId, accountId, role, canApproveOrders, staffTaskRoles }) =>
  sequelize.transaction(async (transaction) => {
    const admin = await loadActor(adminId, false, transaction);
    if (admin.role !== "admin") throw problem("Chỉ Admin được phê duyệt tài khoản.", 403, "FORBIDDEN");
    const account = await User.findByPk(accountId, {
      attributes: [...new Set([...APPROVAL_FIELDS, ...STAFF_ACCESS_FIELDS])],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!account) throw problem(PENDING_NOT_FOUND_MESSAGE, 404, "NOT_FOUND");
    if (!isPendingInternalAccount(account)) {
      if (account.internal_approved_at == null) throw problem(PENDING_NOT_FOUND_MESSAGE, 404, "NOT_FOUND");
      throw problem("Hồ sơ đã được phê duyệt. Vui lòng tải lại.", 409, "ACCOUNT_ALREADY_APPROVED");
    }

    await account.update({
      role,
      status: 1,
      can_approve_orders: staffTaskRoles ? staffTaskRoles.includes("orders") : canApproveOrders,
      ...(staffTaskRoles && { staff_task_roles: staffTaskRoles }),
      internal_approved_by: admin.id,
      internal_approved_at: new Date(),
    }, { transaction });
    return {
      ...Object.fromEntries(APPROVAL_FIELDS.map((field) => [field, account[field]])),
      ...(staffTaskRoles && getStaffAccess(account)),
    };
  });

module.exports = { listPendingAccounts, findPendingAccount, approvePendingAccount };
