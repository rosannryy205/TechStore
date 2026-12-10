# Sửa luồng duyệt đơn đến Đang giao

Ngày tạo 2026-12-06 · Worktree `UI_Shipper` · Nhánh `UI/Shipper_UI` · HEAD `a1960e2fe680ac94deeaa2f428545bf770a4bab9`.

Trạng thái: Người dùng duyệt kế hoạch sửa, kiểm thử trên MySQL cô lập và chạy migration trên `pj26` ngày 2026-12-06. `orderModel.js`, các test đơn hàng và migration Shipper có thay đổi trong baseline worktree. Không có thay đổi staged tại thời điểm khảo sát.

## Nghiệp vụ và bằng chứng

- Admin và Staff đã được cấp quyền duyệt tuần tự `pending → confirmed → processing → shipping`. Từ `shipping`, Shipper tự nhận và ghi kết quả giao. Giữ quy tắc thanh toán hiện hành: COD được gửi ở trạng thái chờ thanh toán, đơn online cần đã thanh toán trước khi chuyển giao. [ADR 0004](../adr/0004-order-shipping-role-boundary.md)
- Đơn COD đang `processing` trên `pj26` trả `next_status: shipping` qua service chi tiết cho Admin. API duyệt đến `shipping` đạt test trên MySQL cô lập. [Backend duyệt đơn](../../BE/src/services/orderStatusService.js#L52)
- Hàng trong danh sách chỉ hiện nút khi đích là `confirmed`. Ngăn chi tiết dùng `next_status` để hiện nút chuyển tiếp. Đề xuất dùng cùng dữ liệu từ server để hiện nút chuyển cho đơn đủ điều kiện ngay trên danh sách. [Hàng đơn](../../FE/my-app/src/components/admin/orders/orderTableRow.jsx#L159) · [Chi tiết đơn](../../FE/my-app/src/components/admin/orders/orderDetailDrawer.jsx#L238)
- Model đang gõ thiếu chữ `d` ở `delivery_faile`. ENUM trên `pj26` có đủ giá trị nhưng theo thứ tự cũ. Test migration schema cũ và test Shipper ghi thất bại đang lỗi. [Model Order](../../BE/src/models/orderModel.js#L64) · [Migration Shipper](../../BE/src/migrations/addShipperDelivery.js#L4)

## Triển khai và phục hồi

1. Sửa `orderModel.js` theo thứ tự `pending, confirmed, processing, shipping, awaiting_receipt, completed, delivery_failed, cancelled`. Cập nhật `addShipperDelivery.js` để nhận cả ENUM trước khi có Shipper và ENUM đã migrate theo thứ tự đang có trên `pj26`. Nếu schema đã đúng, migration bỏ qua thay đổi ENUM. Nếu gặp định nghĩa ngoài các dạng đã kiểm chứng, dừng với lỗi rõ ràng.
2. Dùng callback duyệt có sẵn cho nút chuyển trên hàng danh sách, lấy đích từ `next_status` và nhãn từ cấu hình trạng thái. Ví dụ đơn COD ở `processing` có nút chuyển sang Đang giao. Đơn online chưa thanh toán hoặc Staff thiếu quyền nhận `next_status: null` và không có nút chuyển.
3. Chạy test hồi quy trên MySQL cô lập, sau đó kiểm tra định nghĩa và thống kê trạng thái trên `pj26` trước khi chạy `npm run migrate:shipper`. So sánh số đơn và giá trị trạng thái trước/sau. Phạm vi thao tác trên `pj26` là schema, giữ trạng thái hiện tại của đơn.
4. Nếu cần phục hồi, dừng thao tác duyệt trong lúc xử lý. Khôi phục riêng phần source của task. Nếu cần đảo thứ tự ENUM, dùng DDL khôi phục định nghĩa trước migration với đủ tám giá trị sau khi đối chiếu dữ liệu và được duyệt. Giữ dữ liệu và quan hệ Shipper.

## Tiêu chí nghiệm thu

| AC | Kiểm chứng |
| --- | --- |
| AC-01 | Admin và Staff được cấp quyền chuyển COD và đơn online đã thanh toán từ `processing` sang `shipping`. Staff thiếu quyền, đơn online chưa thanh toán và việc Admin duyệt qua `shipping` bị chặn. Kiểm nút chuyển và nhãn trên danh sách, chi tiết. |
| AC-02 | MySQL cô lập nâng cấp được cả hai thứ tự ENUM cũ. Xác nhận exact order, chạy lặp, giữ các trạng thái đã lưu, FK và index. Shipper ghi `delivery_failed` thành công. |
| AC-03 | `pj26` có ENUM đúng thứ tự đã duyệt, số đơn và các trạng thái hiện hữu được giữ. |
