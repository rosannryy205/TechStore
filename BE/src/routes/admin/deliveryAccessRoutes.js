const { Router } = require("express");
const { body, query } = require("express-validator");
const requireAuth = require("../../middleware/requireAuth");
const requireActiveAdmin = require("../../middleware/requireActiveAdmin");
const { findAccount, setOrderApproval, grantShipper, setStaffRoles, revokeShipper } = require("../../controllers/admin/deliveryAccessController");
const { getPendingAccounts, getPendingAccount, approveAccount } = require("../../controllers/admin/internalAccountController");
const { idRule, validate } = require("../../validators/adminOrderValidators");
const { handleValidationErrors } = require("../../validators/authValidators");
const { approvalRules, staffRolesRule, shipperRevokeReasonRule } = require("../../validators/internalAccountValidators");

const router = Router();
router.use(requireAuth, requireActiveAdmin);
router.get("/delivery-access", query("email").isString().bail().trim().isEmail().toLowerCase(), validate, findAccount);
router.get("/pending", getPendingAccounts);
router.get("/pending/:id", idRule(), handleValidationErrors, getPendingAccount);
router.post("/pending/:id/approve", idRule(), approvalRules(), handleValidationErrors, approveAccount);
router.put("/:id/order-approval", idRule(), body("can_approve_orders").custom((value) => typeof value === "boolean"), validate, setOrderApproval);
router.put("/:id/staff-roles", idRule(), staffRolesRule(), handleValidationErrors, setStaffRoles);
router.put("/:id/shipper", idRule(), validate, grantShipper);
router.post("/:id/shipper/revoke", idRule(), shipperRevokeReasonRule(), handleValidationErrors, revokeShipper);

module.exports = router;
