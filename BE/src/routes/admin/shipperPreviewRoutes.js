const { Router } = require("express");
const { rateLimit } = require("express-rate-limit");

const requireAuth = require("../../middleware/requireAuth");
const requireOrderOperator = require("../../middleware/requireOrderOperator");
const { getDirections } = require("../../controllers/admin/shipperPreviewController");
const { directionsRules, validateDirections } = require("../../validators/shipperPreviewValidators");

const router = Router();
const directionsLimiter = rateLimit({
  windowMs: 60_000,
  limit: 10,
  keyGenerator: (req) => String(req.user.id),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Bạn đã yêu cầu chỉ đường quá nhiều lần. Hãy thử lại sau một phút." },
});

router.post(
  "/directions",
  requireAuth,
  requireOrderOperator,
  directionsLimiter,
  directionsRules,
  validateDirections,
  getDirections,
);

module.exports = router;
