const { body } = require("express-validator");
const { STAFF_TASK_ROLES } = require("../utils/internalAccount");

const isStaffTaskRoleList = (value) => Array.isArray(value)
  && value.length <= STAFF_TASK_ROLES.length
  && value.every((role) => STAFF_TASK_ROLES.includes(role))
  && new Set(value).size === value.length;

const staffRolesRule = () => body("staff_task_roles").custom(isStaffTaskRoleList)
  .withMessage("Chọn các vai trò tác vụ Staff hợp lệ và không trùng lặp.");

const approvalRules = () => [
  body("role").isString().bail().isIn(["staff", "shipper"])
    .withMessage("Chỉ được chọn vai trò Staff hoặc Shipper."),
  body("staff_task_roles").custom((value, { req }) => {
    const { role, can_approve_orders: canApproveOrders } = req.body;
    if (value === undefined) return canApproveOrders === (role === "staff");
    return role === "staff" && canApproveOrders === undefined && isStaffTaskRoleList(value) && value.length > 0;
  }).withMessage("Staff cần ít nhất một vai trò tác vụ hợp lệ. Shipper chỉ có quyền giao hàng."),
];

const shipperRevokeReasonRule = () => body("reason")
  .isString().withMessage("Nhập lý do thu hồi quyền Shipper.").bail()
  .trim().custom((reason) => reason.length > 0 && Array.from(reason).length <= 500)
  .withMessage("Lý do thu hồi cần có từ 1 đến 500 ký tự.");

module.exports = { approvalRules, staffRolesRule, shipperRevokeReasonRule };
