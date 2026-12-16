const { loadActor, canApproveOrders } = require("../services/orderStatusService");

module.exports = async (req, res, next) => {
  try {
    // Admin và Staff đều có thể xem đơn. Cờ duyệt dùng để hiển thị thao tác, còn advanceOrder kiểm tra lại quyền khi ghi.
    const actor = await loadActor(req.user.id, true);
    req.user.role = actor.role;
    req.user.canApproveOrders = canApproveOrders(actor);
    next();
  } catch (error) { next(error); }
};
