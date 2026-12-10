const { loadActor, canApproveOrders } = require("../services/orderStatusService");

module.exports = async (req, res, next) => {
  try {
    const actor = await loadActor(req.user.id, true);
    req.user.role = actor.role;
    req.user.canApproveOrders = canApproveOrders(actor);
    next();
  } catch (error) { next(error); }
};
