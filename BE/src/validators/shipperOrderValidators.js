const { body, query } = require("express-validator");
const { idRule } = require("./adminOrderValidators");
const { isCoordinates } = require("./coordinateValidators");

const listRules = () => [
  query("scope").custom((value) => value === "available" || value === "mine"),
  query("page").optional().custom((value) => typeof value === "string").bail().isInt({ min: 1, max: 1000000 }),
];

const destinationRules = () => [
  idRule(),
  query("candidate").optional().isString().bail().isLength({ min: 1, max: 1024 }).not().isEmpty({ ignore_whitespace: true }),
];

const directionsRules = () => [
  idRule(),
  body("origin").custom(isCoordinates),
  body("destination").custom(isCoordinates),
];

// Chỉ yêu cầu lý do khi giao thất bại. Service đọc phương thức thanh toán của đơn để quyết định có bắt buộc xác nhận thu COD hay không.
const finishRules = () => [
  idRule(),
  body("target_status").custom((value) => value === "completed" || value === "delivery_failed"),
  body("reason").if(body("target_status").equals("delivery_failed")).isString().bail().trim().isLength({ min: 1, max: 1000 }),
  body("cod_collected").optional().custom((value) => typeof value === "boolean"),
];

module.exports = { listRules, destinationRules, directionsRules, finishRules };
