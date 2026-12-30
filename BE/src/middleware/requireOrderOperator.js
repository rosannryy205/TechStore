const { loadActor, canApproveOrders, canCancelOrders } = require("../services/orderStatusService");
const { getStaffAccessMode, staffTaskForbidden } = require("../utils/internalAccount");

const requireOrderOperator = async (req, res, next) => {
  try {
    const actor = await loadActor(req.user.id, true);
    const canApprove = canApproveOrders(actor);
    const mode = getStaffAccessMode(actor);
    if (mode !== "legacy" && !canApprove) {
      return next(staffTaskForbidden());
    }
    req.user.role = actor.role;
    req.user.canApproveOrders = canApprove;
    req.user.canCancelOrders = canCancelOrders(actor);
    req.user.canPreviewDelivery = actor.role === "admin" || mode === "legacy";
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = requireOrderOperator;
