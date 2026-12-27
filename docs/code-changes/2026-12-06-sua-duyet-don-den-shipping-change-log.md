# Code Review Guide — Sửa luồng duyệt đơn đến Đang giao

Ngày tạo 2026-12-06 · Mốc nút duyệt và thứ tự ENUM · [Kế hoạch](../task-plans/2026-12-06-sua-duyet-don-den-shipping-plan.md) · Baseline `a1960e2fe680ac94deeaa2f428545bf770a4bab9` · Worktree `UI_Shipper`.

Trạng thái **Đã triển khai và migrate trên pj26** · Chờ review độc lập và người dùng nghiệm thu.

## 1. Điều cần biết trước khi duyệt

- Danh sách Admin dùng `next_status` để hiện nút chuyển đơn. Sau khi chuyển từ Đang chuẩn bị sang Đang giao, Shipper tiếp tục nhận đơn.
- Migration trên `pj26` đã thành công. Đơn hiện có vẫn ở `processing`. Thử thao tác chuyển trạng thái dùng đơn giả lập trên MySQL cô lập.
- Vite vẫn cảnh báo một bundle vượt 500 kB. Đã tự review diff, chưa có review độc lập.

## 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Duyệt từ danh sách | Chỉ có nút chuyển nhanh tới Đã xác nhận | Hiện nút theo đích API cấp, gồm Đang chuẩn bị và Đang giao | AC-01 |
| ENUM đơn hàng | DB đã migrate dùng thứ tự cũ. Model gõ nhầm `delivery_faile` | DB và model dùng đúng tám giá trị theo thứ tự đã duyệt | AC-02, AC-03 |

## 3. Luồng xử lý

- [Bộ lọc đơn](../../FE/my-app/src/hooks/admin/useAdminOrders.js#L153) giới hạn 100 ký tự sau khi trim theo cách đếm của BE. Nhập quá giới hạn giữ truy vấn và kết quả cũ, đồng thời hiện thông báo. [Đồng bộ API · M3](2026-12-26-dong-bo-api-change-log.md#mốc-3--danh-mục-và-bộ-lọc)

- Admin mở đơn COD Đang chuẩn bị → API cung cấp `next_status: shipping` → bấm Đang giao hàng tại danh sách → gửi trạng thái hiện tại và đích → đơn rời bộ lọc Đang chuẩn bị, thanh toán COD vẫn chờ.
- Đơn VNPAY chưa thanh toán → API trả `next_status: null` → hàng đơn chỉ có thao tác xem chi tiết. Nếu gửi yêu cầu chuyển qua API, backend từ chối.
- Migration đọc định nghĩa cột → nhận một trong hai phiên bản ENUM cũ đã biết → cập nhật thứ tự. Khi định nghĩa đã đúng, bỏ qua lệnh đổi cột.

## 4. Mở code theo thứ tự này

| Ưu tiên | File, hàm và dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | [BE/src/models/orderModel.js · order_status:64](../../BE/src/models/orderModel.js#L64) · [BE/src/migrations/addShipperDelivery.js · updateEnum:4](../../BE/src/migrations/addShipperDelivery.js#L4) | Đồng bộ tập giá trị và thứ tự trong model với MySQL. Chấp nhận hai phiên bản schema cũ và chạy lặp an toàn. | Ghi kết quả thất bại lỗi hoặc database đã migrate không nâng cấp được. | Chạy `shipperMigration.test.js` và đối chiếu định nghĩa cột. |
| Cao | [FE/my-app/src/components/admin/orders/orderTableRow.jsx · OrderTableRow:159](../../FE/my-app/src/components/admin/orders/orderTableRow.jsx#L159) · [FE/my-app/src/hooks/admin/useAdminOrders.js · handleQuickAdvance:121](../../FE/my-app/src/hooks/admin/useAdminOrders.js#L121) | Dùng đích API để hiện nút và callback duyệt hiện có. | Hiện nhầm thao tác hoặc gửi sai đích trạng thái. | Mở một đơn COD và một đơn online chưa thanh toán ở cùng trạng thái. |
| Vừa | [FE/my-app/src/pages/admin/orders/orderManagement.jsx · OrderManagement:74](../../FE/my-app/src/pages/admin/orders/orderManagement.jsx#L74) | Giới hạn chiều rộng vùng quản lý đơn để bảng cuộn bên trong trên màn hẹp. | Toàn trang tràn ngang và nút khó tiếp cận. | Kiểm tra trên khung 390 px và dùng bàn phím đưa focus đến nút. |

- Câu hỏi tự review — Đơn bị từ chối thanh toán vẫn có thể xuất hiện trong bộ lọc Đang chuẩn bị. Điều gì quyết định nút chuyển có hiện hay không?

## 5. Phạm vi thay đổi

- **Sửa Backend** — `BE/src/models/orderModel.js`, `BE/src/migrations/addShipperDelivery.js`, `BE/tests/shipperMigration.test.js`.
- **Sửa Frontend** — `FE/my-app/src/components/admin/orders/orderTableRow.jsx`, `FE/my-app/src/hooks/admin/useAdminOrders.js`, `FE/my-app/src/pages/admin/orders/orderManagement.jsx`, `FE/my-app/tests/orderManagement.test.mjs`.
- **Tài liệu** — Cập nhật kế hoạch và thêm Guide này. Worktree có nhiều thay đổi sẵn. Model, migration, test và các màn hình trên được đối chiếu với nội dung đầu lượt để tách diff của mốc.
- Quyền và điều kiện thanh toán dùng logic API hiện có. Thêm chỉnh chiều rộng cục bộ để xử lý tràn ngang phát hiện khi kiểm tra màn hẹp theo kế hoạch.

## 6. Kiểm chứng và nghiệm thu

| AC | Kết quả | Bằng chứng |
| --- | --- | --- |
| AC-01 | Đạt | Backend 17/17, Frontend 33/33. Chrome chạy đơn COD giả lập sang `shipping` bằng Enter. Đơn rời bộ lọc, COD vẫn `pending`, chi tiết đơn khác vẫn có nút và đơn VNPAY chưa trả tiền không có nút. |
| AC-02 | Đạt | Migration test nâng cấp cả hai ENUM cũ, so sánh thứ tự chính xác, giữ giá trị đã ghi, người phụ trách, FK và index. Test xác nhận Shipper ghi `delivery_failed` thành công. |
| AC-03 | Đạt | Đã chạy script migration Shipper trên `pj26`. ENUM đúng thứ tự, một đơn hiện hữu vẫn ở `processing`, ba index và hai khóa ngoại của bảng đơn giữ nguyên. |

- Chrome giả lập 390×844, 768×1024 và 1440×900. Trang không tràn ngang, bảng cuộn trong khung ở hai kích thước nhỏ, focus nhìn thấy và nút cao 44 px. Database dành cho Chrome đã được dọn.
- `node --check`, `git diff --check`, `git diff --cached --check`, FE lint và build đều đạt. Chưa kiểm bằng điện thoại vật lý hoặc chuyển đơn thật trên `pj26`.
