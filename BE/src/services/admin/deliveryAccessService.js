const { Op, Transaction } = require("sequelize");

const { sequelize, User, Order, ShipperRevocation } = require("../../models");
const { loadActor, problem } = require("../orderStatusService");
const { PENDING_INTERNAL_ROLE, PENDING_INTERNAL_STATUS, STAFF_ACCESS_FIELDS, getStaffAccess, getStaffAccessMode } = require("../../utils/internalAccount");

const ACCESS_FIELDS = ["id", "name", "email", "role", "status", "can_approve_orders"];
const ACCOUNT_FIELDS = [...new Set([...ACCESS_FIELDS, ...STAFF_ACCESS_FIELDS, "internal_approved_by"])];
const TERMINAL_ORDER_STATUSES = ["completed", "cancelled", "delivery_failed"];

const getShipperRevokeTarget = (account) => {
  if (account.role !== "shipper" || account.status !== 1) return null;
  const { internal_approved_by: approvedBy, internal_approved_at: approvedAt } = account;
  if (approvedBy === null && approvedAt === null) return "customer";

  const hasInternalApproval = approvedBy > 0 && approvedAt instanceof Date && Number.isFinite(approvedAt.getTime());
  return hasInternalApproval ? PENDING_INTERNAL_ROLE : null;
};

const toDeliveryAccount = (account) => ({
  ...Object.fromEntries(ACCESS_FIELDS.map((field) => [field, account[field]])),
  ...getStaffAccess(account),
  shipper_revoke_target: getShipperRevokeTarget(account),
});

const getDeliveryAccount = async (email) => {
  const account = await User.findOne({ where: { email }, attributes: ACCOUNT_FIELDS });
  if (!account) throw problem("Không tìm thấy tài khoản.", 404, "NOT_FOUND");
  return toDeliveryAccount(account);
};

const getDeliveryAccessChanges = (account, { grantApproval, staffTaskRoles }) => {
  if (staffTaskRoles !== undefined) {
    if (account.role !== "staff") throw problem("Vai trò tác vụ chỉ cấp cho Staff.");
    return { staff_task_roles: staffTaskRoles, can_approve_orders: staffTaskRoles.includes("orders") };
  }

  if (grantApproval !== undefined) {
    if (account.role !== "staff") throw problem("Quyền duyệt chỉ cấp hoặc thu hồi cho Staff.");
    if (getStaffAccessMode(account) === "task_roles") {
      throw problem("Hãy cập nhật quyền duyệt đơn trong danh sách vai trò Staff.", 409, "STAFF_ROLES_REQUIRED");
    }
    return { can_approve_orders: grantApproval };
  }

  if (!["customer", "shipper"].includes(account.role)) throw problem("Hãy chọn một tài khoản dành cho Shipper.");
  if (account.status !== 1) throw problem("Tài khoản Shipper phải đang hoạt động.");
  return { role: "shipper", can_approve_orders: false };
};

const updateDeliveryAccess = async ({ adminId, accountId, grantApproval, staffTaskRoles }) => sequelize.transaction(async (transaction) => {
  const admin = await loadActor(adminId, false, transaction);
  if (admin.role !== "admin") throw problem("Chỉ Admin được cấp quyền.", 403, "FORBIDDEN");
  const account = await User.findByPk(accountId, { attributes: ACCOUNT_FIELDS, transaction, lock: transaction.LOCK.UPDATE });
  if (!account) throw problem("Không tìm thấy tài khoản.", 404, "NOT_FOUND");

  const changes = getDeliveryAccessChanges(account, { grantApproval, staffTaskRoles });
  await account.update(changes, { transaction });
  return toDeliveryAccount(account);
});

const revokeShipperAccess = async ({ adminId, accountId, reason }) =>
  sequelize.transaction({ isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED }, async (transaction) => {
    const admin = await loadActor(adminId, false, transaction);
    if (admin.role !== "admin") throw problem("Chỉ Admin được thu hồi quyền Shipper.", 403, "FORBIDDEN");

    // Nhận đơn và chốt giao cũng khóa cùng dòng Shipper trước khi đổi trạng thái đơn.
    const account = await User.findByPk(accountId, {
      attributes: [...ACCOUNT_FIELDS, "session_version"],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!account) throw problem("Không tìm thấy tài khoản.", 404, "NOT_FOUND");
    const targetRole = getShipperRevokeTarget(account);
    if (!targetRole) {
      throw problem("Tài khoản không còn đủ điều kiện thu hồi quyền Shipper. Vui lòng kiểm tra lại.", 409, "SHIPPER_REVOKE_CONFLICT");
    }

    const activeOrderCount = await Order.count({
      where: {
        shipper_id: account.id,
        [Op.or]: [{ order_status: { [Op.notIn]: TERMINAL_ORDER_STATUSES } }, { order_status: null }],
      },
      transaction,
    });
    if (activeOrderCount > 0) {
      throw Object.assign(problem("Shipper còn đơn chưa có kết quả giao. Hãy xử lý các đơn này trước khi thu hồi quyền.", 409, "SHIPPER_ACTIVE_ORDERS"), {
        active_order_count: activeOrderCount,
      });
    }

    const targetStatus = targetRole === PENDING_INTERNAL_ROLE ? PENDING_INTERNAL_STATUS : 1;
    const audit = {
      actor_id: admin.id,
      account_id: account.id,
      from_role: account.role,
      to_role: targetRole,
      from_status: account.status,
      to_status: targetStatus,
      internal_approved_by: account.internal_approved_by,
      internal_approved_at: account.internal_approved_at,
      reason,
    };
    await account.update({
      role: targetRole,
      status: targetStatus,
      can_approve_orders: false,
      staff_task_roles: null,
      session_version: account.session_version + 1,
    }, { transaction });
    await ShipperRevocation.create(audit, { transaction });
    return toDeliveryAccount(account);
  });

module.exports = { getDeliveryAccount, updateDeliveryAccess, revokeShipperAccess };
