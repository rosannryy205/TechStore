const { listPendingAccounts, findPendingAccount, approvePendingAccount } = require("../../services/admin/internalAccountService");

const getPendingAccounts = async (req, res, next) => {
  try {
    const data = await listPendingAccounts();
    res.set("Cache-Control", "no-store");
    return res.json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const getPendingAccount = async (req, res, next) => {
  try {
    const data = await findPendingAccount(req.params.id);
    res.set("Cache-Control", "no-store");
    return res.json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

const approveAccount = async (req, res, next) => {
  try {
    const data = await approvePendingAccount({
      adminId: req.user.id,
      accountId: req.params.id,
      role: req.body.role,
      canApproveOrders: req.body.can_approve_orders,
      staffTaskRoles: req.body.staff_task_roles,
    });
    return res.json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

module.exports = { getPendingAccounts, getPendingAccount, approveAccount };
