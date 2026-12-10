const requireShoppingAccount = (req, res, next) => {
  if (req.user.role === "shipper") {
    return res.status(403).json({ success: false, code: "FORBIDDEN", message: "Tài khoản này dùng để giao hàng." });
  }
  return next();
};

module.exports = requireShoppingAccount;
