const { problem } = require("../services/orderStatusService");

const requireShipper = (req, res, next) => {
  if (req.user.role !== "shipper") {
    return next(problem("Bạn không có quyền giao hàng.", 403, "FORBIDDEN"));
  }
  return next();
};

module.exports = requireShipper;
