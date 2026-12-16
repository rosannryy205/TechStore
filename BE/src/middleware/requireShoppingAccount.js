const requireShoppingAccount = (req, res, next) => {
  if (req.user.role !== "customer") {
    return res.status(403).json({
      success: false,
      code: "FORBIDDEN",
      message: "Chức năng này dành cho tài khoản khách hàng.",
    });
  }
  return next();
};

module.exports = requireShoppingAccount;
