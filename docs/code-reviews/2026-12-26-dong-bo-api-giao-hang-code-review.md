# Đối chiếu API đơn hàng quản trị, tài khoản nội bộ và giao hàng

Ngày 2026-12-26 · refactor/restfull-api · 2b4e202a829f98d9acaba75f56651159be70eae9 · trước triển khai, chưa nghiệm thu.

## Phát hiện

- **Medium · MISMATCH · GET /api/admin/orders**. Nhập 101 chữ cái vào FE/my-app/src/components/admin/orders/orderFilterBar.jsx:31–36 → pages/admin/orders/orderManagement.jsx:100 → hooks/admin/useAdminOrders.js:150,43 gửi nguyên chuỗi. BE/src/validators/adminOrderValidators.js:17 giới hạn 100 sau trim nên trả 400 VALIDATION_ERROR, gián đoạn lọc danh sách. Giới hạn tại ô nhập và báo rõ giới hạn, thử lại mốc 100/101.
- **Low · MISSING FE · PUT /api/admin/users/:id/order-approval**. BE/src/routes/admin/deliveryAccessRoutes.js:17 duy trì cờ duyệt cũ. FE/my-app/src/hooks/admin/useAdminDeliveryAccess.js:79 ghi danh sách vai trò thay thế. Giữ route cho client cũ, không tự thêm nút hay gọi cả hai. BE/src/services/admin/deliveryAccessService.js:39–43 có thể trả 409 STAFF_ROLES_REQUIRED.
- **Medium · NEED VERIFICATION · ba dòng bản đồ**. FE/my-app/src/App.jsx:30,146 và BE/src/app.js:68–69 dùng hai cờ độc lập. FE dev với BE không phải development sẽ không có route xem trước. Hai luồng lấy đường dùng BE/src/services/vietmapRoutingService.js:46–64 và luồng tìm điểm dùng BE/src/services/client/shipperGeocodingService.js:32–48. Kiểm thử trên môi trường có cấu hình bản đồ bằng địa chỉ thử nghiệm, gồm không có điểm, đổi gợi ý, hết hạn mức, timeout và trạng thái đơn đổi khi chờ. Chưa kết luận lỗi nhà cung cấp.

## Bảng đối chiếu

19 route BE, 18 có caller FE gồm 1 dev. 14 MATCH theo mã, 1 MISMATCH, 1 MISSING FE, 3 NEED VERIFICATION. MATCH chỉ phản ánh hợp đồng tĩnh. Mỗi nhóm ghi đường dẫn route BE → service FE tương đối từ BE/src/routes và FE/my-app/src/services/api. Cột dòng ghi BE/FE. Tiền tố ghép với đường dẫn trong bảng. Không có tham số khác cần gửi ngoài các trường nêu. Mọi :id là số nguyên dương.

Cookie auth_token qua httpClient.js:18. Mặc định 200 JSON {success:true,data}, bảng ghi nội dung data. Lỗi {success:false,message,code?}, chung 401 mất phiên, 403 thiếu quyền, 400 sai đầu vào khi có validator, 500 lỗi hệ thống. BE/src/middleware/errorHandler.js:5–14 ẩn chi tiết lỗi 5xx, giữ CANCELLATION_FAILED. Các mã bổ sung ghi theo dòng.

### /api/admin/orders · admin/orderRoutes.js → admin/orderService.js

Admin hoặc staff được requireOrderOperator.js:4–17 cho phép, gồm legacy. Duyệt cần canApproveOrders, hủy cần canCancelOrders. BE/src/services/orderStatusService.js:25–32,63–84,137–209 kiểm lại khi ghi. FE/my-app/src/hooks/admin/useAdminOrders.js:43,62,117–140 xử lý tải lại, hủy và kết quả nhóm.

| API | Dòng | Đầu vào và điều kiện | Kết quả, lỗi | Đánh giá |
|---|---|---|---|---|
| GET / danh sách | 5/8 | Query tùy chọn page 1–10⁶, limit 1–8, status, search ≤100, paymentMethod cod/vnpay/momo, paymentStatus pending/paid/failed, dateRange today/7days/30days (bộ lọc cho phép all), sortBy newest/oldest/total_desc/total_asc | Order[] có items, ngoài data có can_approve_orders,total,page,limit,totalPages,countsByStatus | MISMATCH |
| GET /:id chi tiết | 7/12 | id | Order có items, 404 | MATCH |
| PATCH /:id/status duyệt | 8/16 | expected_status hiện tại, target_status bước kế confirmed/processing/shipping | id,order_status, 404/409 kể cả PAYMENT_REQUIRED | MATCH |
| POST /bulk-status duyệt nhóm | 6/22 | orders gồm 1–8 {id,expected_status} khác id, target_status confirmed/processing | results[],updatedCount,failedCount, lỗi từng đơn trong results kể cả HTTP 200 | MATCH |
| PUT /:id/cancel hủy | 9/19 | expected_status, request_id 8–64 chữ số hoặc chữ Latin, gạch ngang, gạch dưới, reason 1–1000 | id,order_status cancelled, 404/409/500 | MATCH |

BE/src/services/admin/orderService.js:6–26,63–86 nối items → variant → product và attributeValues, chọn ảnh theo biến thể rồi sản phẩm. FE chuẩn hóa items[].image. BE/src/validators/adminOrderValidators.js:4–31 quy định trạng thái và phân trang.

### /api/admin/users · admin/deliveryAccessRoutes.js → admin/deliveryAccessService.js

Chỉ admin hoạt động. FE hooks/admin/useAdminDeliveryAccess.js:55,73–97 và usePendingInternalAccounts.js:20,75,96. BE validators/internalAccountValidators.js:4–26 và services/admin/internalAccountService.js:10–52. Vai trò tác vụ thuộc STAFF_TASK_ROLES, không lặp.

| API | Dòng | Đầu vào và điều kiện | Kết quả, lỗi | Đánh giá |
|---|---|---|---|---|
| GET /delivery-access tra tài khoản | 13/9 | query email hợp lệ, trim và viết thường | tài khoản phân quyền, 404 | MATCH |
| GET /pending danh sách chờ | 14/31 | không | [{id,name,email,created_at}] | MATCH |
| GET /pending/:id hồ sơ | 15/35 | id | hồ sơ thêm phone,address, 404 | MATCH |
| POST /pending/:id/approve duyệt | 16/39 | role staff kèm staff_task_roles không rỗng hoặc shipper kèm can_approve_orders false, BE cũng nhận staff kèm cờ true | id,name,email,role,status,can_approve_orders và quyền khi có, 404/409 | MATCH |
| PUT /:id/order-approval quyền duyệt | 17/— | staff, can_approve_orders boolean | tài khoản, 404/409 | MISSING FE |
| PUT /:id/staff-roles phân công | 18/13 | staff, staff_task_roles[] cho phép rỗng | tài khoản, 404/409 | MATCH |
| PUT /:id/shipper cấp giao hàng | 19/20 | customer hoặc shipper hoạt động, không body | tài khoản, 404/409 | MATCH |
| POST /:id/shipper/revoke thu hồi | 20/24 | reason 1–500 ký tự sau trim | tài khoản, 404/409, SHIPPER_ACTIVE_ORDERS có active_order_count | MATCH |

### /api/shipper/orders · client/shipperOrderRoutes.js → client/shipperOrderService.js

Shipper qua requireShipper. Hai route bản đồ chỉ áp dụng cho đơn shipping chưa nhận hoặc awaiting_receipt của mình. Điểm là {latitude,longitude} số hữu hạn trong ±90 và ±180. Lỗi bản đồ chung 429/502/503/504. BE services/client/shipperOrderService.js:10–69 và services/orderStatusService.js:88–134. FE hooks/client/useShipperOrders.js:19, useShipperDestination.js:22, useShipperRoute.js:137 và pages/client/shipper.jsx:87–95.

| API | Dòng | Đầu vào và điều kiện | Kết quả, lỗi | Đánh giá |
|---|---|---|---|---|
| GET / danh sách | 29/8 | query scope available/mine, page tùy chọn 1–10⁶ | orders[],page,totalPages, 20 đơn/trang, mine thêm receiver_phone,payment_method,total_amount | MATCH |
| GET /:id/destination tìm điểm | 30/13 | query candidate tùy chọn 1–1024 không toàn khoảng trắng, 20/phút | destination hoặc null,candidates[],selectedCandidate, 404/409 và lỗi bản đồ | NEED VERIFICATION |
| POST /:id/directions chỉ đường | 31/17 | origin,destination là điểm, 30/phút | geometry,distance_m,duration_s, 404/422 và lỗi bản đồ | NEED VERIFICATION |
| PUT /:id/claim nhận đơn | 32/25 | id, không body | id,order_status, 404/409 | MATCH |
| PATCH /:id/result kết quả | 33/28 | target_status delivery_failed cần reason 1–1000 hoặc completed cần cod_collected true khi COD | id,order_status,payment_status, 404/409 | MATCH |

### /api/admin/shipper-preview · admin/shipperPreviewRoutes.js → admin/shipperPreviewService.js

| API | Dòng | Đầu vào và điều kiện | Kết quả, lỗi | Đánh giá |
|---|---|---|---|---|
| POST /directions xem trước | 27/5 | development, admin hoặc legacy qua requireOrderOperator và canPreviewDelivery, origin,destination như trên, 10/phút | geometry,distance_m,duration_s, 422 và lỗi bản đồ, no-store | NEED VERIFICATION |

Đây là phụ lục khảo sát trước sửa. Chưa chạy test riêng trong phần này. Chưa review độc lập bản sửa.
