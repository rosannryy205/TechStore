const { getDeliveryAccount, updateDeliveryAccess, revokeShipperAccess } = require("../../services/admin/deliveryAccessService");

const findAccount = async (req, res, next) => {
  try {
    const data = await getDeliveryAccount(req.query.email);
    res.set("Cache-Control", "no-store");
    return res.json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const setOrderApproval = async (req, res, next) => {
  try {
    const data = await updateDeliveryAccess({
      adminId: req.user.id, accountId: req.params.id, grantApproval: req.body.can_approve_orders,
    });
    return res.json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const grantShipper = async (req, res, next) => {
  try {
    const data = await updateDeliveryAccess({ adminId: req.user.id, accountId: req.params.id });
    return res.json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const setStaffRoles = async (req, res, next) => {
  try {
    const data = await updateDeliveryAccess({
      adminId: req.user.id, accountId: req.params.id, staffTaskRoles: req.body.staff_task_roles,
    });
    return res.json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const revokeShipper = async (req, res, next) => {
  try {
    const data = await revokeShipperAccess({ adminId: req.user.id, accountId: req.params.id, reason: req.body.reason });
    return res.json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

module.exports = { findAccount, setOrderApproval, grantShipper, setStaffRoles, revokeShipper };
