const { Router } = require("express");
const { rateLimit } = require("express-rate-limit");

const requireAuth = require("../../middleware/requireAuth");
const requireOrderOperator = require("../../middleware/requireOrderOperator");
const { getDirections } = require("../../controllers/admin/shipperPreviewController");
const { directionsRules, validateDirections } = require("../../validators/shipperPreviewValidators");
const { staffTaskForbidden } = require("../../utils/internalAccount");

const router = Router();
const directionsLimiter = rateLimit({
  windowMs: 60_000,
  limit: 10,
  keyGenerator: (req) => String(req.user.id),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Bạn đã yêu cầu chỉ đường quá nhiều lần. Hãy thử lại sau một phút." },
});

const requireShipperPreviewAccess = (req, res, next) => {
  if (!req.user.canPreviewDelivery) {
    return next(staffTaskForbidden());
  }
  return next();
};

router.post(
  "/directions",
  requireAuth,
  requireOrderOperator,
  requireShipperPreviewAccess,
  directionsLimiter,
  directionsRules,
  validateDirections,
  getDirections,
);

module.exports = router;
