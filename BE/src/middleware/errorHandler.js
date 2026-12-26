// Middleware error handler tập trung
// Chuẩn hoá format lỗi để FE xử lý đồng nhất.

const errorHandler = (err, req, res, next) => {
  // eslint-disable-line no-unused-vars
  const statusCode = err.statusCode || err.status || 500;
  // Ẩn chi tiết lỗi máy chủ. FE nhận riêng mã CANCELLATION_FAILED để phân biệt kết quả hủy đã biết với mất phản hồi.
  const message = statusCode >= 500 ? "Hệ thống chưa xử lý được yêu cầu. Vui lòng thử lại." : err.message || "Yêu cầu không hợp lệ.";

  res.status(statusCode).json({
    success: false,
    message,
    ...(typeof err.code === "string" && (statusCode < 500 || err.code === "CANCELLATION_FAILED") ? { code: err.code } : {}),
    ...(statusCode === 409 && err.code === "SHIPPER_ACTIVE_ORDERS" ? { active_order_count: err.active_order_count } : {}),
  });
};

module.exports = errorHandler;

