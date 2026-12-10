const { Router } = require("express");
const { body, query } = require("express-validator");
const requireAuth = require("../../middleware/requireAuth");
const requireActiveAdmin = require("../../middleware/requireActiveAdmin");
const { findAccount, setOrderApproval, grantShipper } = require("../../controllers/admin/deliveryAccessController");
const { idRule, validate } = require("../../validators/adminOrderValidators");

const router = Router();
router.use(requireAuth, requireActiveAdmin);
router.get("/delivery-access", query("email").isString().bail().trim().isEmail().toLowerCase(), validate, findAccount);
router.put("/:id/order-approval", idRule(), body("can_approve_orders").custom((value) => typeof value === "boolean"), validate, setOrderApproval);
router.put("/:id/shipper", idRule(), validate, grantShipper);

module.exports = router;
