const User = require("../models/userModel");
const { getStaffAccessMode, hasStaffTaskRole, staffTaskForbidden } = require("../utils/internalAccount");

// Chạy sau requireAuth; luôn đọc quyền hiện tại, không tin role/status trong JWT.
const requireCatalogOperator = (...roles) => async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ["id", "role", "status", "internal_approved_at", "staff_task_roles"],
    });

    if (!user || user.status !== 1 || !["admin", "staff"].includes(user.role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Bạn không có quyền thực hiện thao tác này.",
      });
    }

    const mode = getStaffAccessMode(user);
    if (mode === "m2" || (mode === "task_roles" && !roles.some((role) => hasStaffTaskRole(user, role)))) {
      return next(staffTaskForbidden());
    }

    req.user.role = user.role;
    req.user.status = user.status;
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = requireCatalogOperator;
