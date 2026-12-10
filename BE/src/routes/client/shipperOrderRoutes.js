const { Router } = require("express");
const { rateLimit } = require("express-rate-limit");

const requireAuth = require("../../middleware/requireAuth");
const requireShipper = require("../../middleware/requireShipper");
const { listOrders, getDestination, claim, finish } = require("../../controllers/client/shipperOrderController");
const { idRule, validate } = require("../../validators/adminOrderValidators");
const { listRules, destinationRules, finishRules } = require("../../validators/shipperOrderValidators");

const router = Router();
const destinationLimiter = rateLimit({
  windowMs: 60_000,
  limit: 20,
  keyGenerator: (req) => String(req.user.id),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Bạn đã tra điểm giao nhiều lần. Vui lòng thử lại sau một phút." },
});

router.use(requireAuth, requireShipper);
router.get("/", listRules(), validate, listOrders);
router.get("/:id/destination", destinationRules(), validate, destinationLimiter, getDestination);
router.put("/:id/claim", idRule(), validate, claim);
router.patch("/:id/result", finishRules(), validate, finish);

module.exports = router;
