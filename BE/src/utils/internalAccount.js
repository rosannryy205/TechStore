const PENDING_INTERNAL_ROLE = "pending_internal";
const PENDING_INTERNAL_STATUS = 2;
const STAFF_ACCESS_FIELDS = ["can_approve_orders", "internal_approved_at", "staff_task_roles"];
const STAFF_TASK_ROLES = ["orders", "products", "categories", "brands", "variant_attributes", "inventory", "banners", "dashboard"];

const isPendingInternalAccount = (user) =>
  user.role === PENDING_INTERNAL_ROLE && user.status === PENDING_INTERNAL_STATUS;

// Dấu phê duyệt tồn tại cả khi Admin thu hồi quyền duyệt đơn.
const isScopedStaff = (user) => user.role === "staff" && user.internal_approved_at != null;

const getStaffAccessMode = (user) => {
  if (user.role !== "staff") return null;
  if (user.staff_task_roles != null) return "task_roles";
  return isScopedStaff(user) ? "m2" : "legacy";
};

const hasStaffTaskRole = (user, role) => Array.isArray(user.staff_task_roles) && user.staff_task_roles.includes(role);

const getStaffAccess = (user) => {
  const mode = getStaffAccessMode(user);
  if (!mode) return {};
  return {
    staff_access_mode: mode,
    staff_task_roles: mode === "task_roles" ? user.staff_task_roles : null,
    can_approve_orders: mode === "task_roles" ? hasStaffTaskRole(user, "orders") : Boolean(user.can_approve_orders),
  };
};

const staffTaskForbidden = () => Object.assign(new Error("Bạn chưa được giao vai trò cho tác vụ này."), {
  statusCode: 403,
  code: "STAFF_TASK_FORBIDDEN",
});

module.exports = {
  PENDING_INTERNAL_ROLE,
  PENDING_INTERNAL_STATUS,
  STAFF_ACCESS_FIELDS,
  STAFF_TASK_ROLES,
  isPendingInternalAccount,
  isScopedStaff,
  getStaffAccessMode,
  hasStaffTaskRole,
  getStaffAccess,
  staffTaskForbidden,
};
