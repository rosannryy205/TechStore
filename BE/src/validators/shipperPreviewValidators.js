const { body, validationResult } = require("express-validator");

const isCoordinates = (coordinates) => {
  const { latitude, longitude } = coordinates ?? {};
  return Number.isFinite(latitude) && Math.abs(latitude) <= 90
    && Number.isFinite(longitude) && Math.abs(longitude) <= 180;
};

const directionsRules = [
  body("origin").custom(isCoordinates),
  body("destination").custom(isCoordinates),
];

const validateDirections = (req, res, next) => {
  if (!validationResult(req).isEmpty()) {
    return res.status(400).json({
      success: false,
      code: "VALIDATION_ERROR",
      message: "Tọa độ điểm xuất phát hoặc điểm giao không hợp lệ.",
    });
  }

  return next();
};

module.exports = { directionsRules, validateDirections };
