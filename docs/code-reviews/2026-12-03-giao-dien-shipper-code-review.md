# Code review — Giao diện Shipper

Ngày tạo 2026-12-03 · Mốc 1A và 1B · Baseline `a1960e2fe680ac94deeaa2f428545bf770a4bab9`

[Kế hoạch](../task-plans/2026-12-03-giao-dien-shipper-plan.md) · [Code Review Guide](../code-changes/2026-12-03-giao-dien-shipper-change-log.md)

## Findings đã xử lý và kiểm tra lại

| Hướng | Mức | Điểm mở | Thực tế trước sửa → kết quả kiểm lại |
| --- | --- | --- | --- |
| Standards | Medium | [`shipperMap.jsx` · `ShipperMap`](../../FE/my-app/src/components/admin/shipper/shipperMap.jsx#L14) | Một tile thành công có thể che cảnh báo của tile lỗi → chỉ cần một tile trong lượt tải lỗi thì có tùy chọn tải lại. |
| Standards | Medium | [`shipperPreview.test.js` · `startApp`](../../BE/tests/shipperPreview.test.js#L19) | Test phụ thuộc `mock.property` của Node mới → lưu và phục hồi môi trường bằng thao tác thông thường, dùng `Response` constructor. |
| Standards | Low | [`shipperPreview.jsx` · focus tìm kiếm](../../FE/my-app/src/pages/admin/shipperPreview.jsx#L105) | Focus bàn phím vẽ hai viền trên ô tìm kiếm → giữ một viền rõ tại khung. |
| Standards | Low | [`shipperMap.jsx` · theo dõi kích thước](../../FE/my-app/src/components/admin/shipper/shipperMap.jsx#L50) | Tile có thể tải khi bản đồ đang ẩn trên mobile → chỉ gắn lớp tile khi vùng hiển thị có kích thước. |
| Spec | Low | [`shipperOrderDetail.jsx` · trạng thái chỉ đường](../../FE/my-app/src/components/admin/shipper/shipperOrderDetail.jsx#L61) | Nhãn đang tải chỉ đổi trên nút → thông báo tiến trình/kết quả qua `role="status"`, lỗi qua `role="alert"`. |

## Phạm vi và kết luận

- Hai reviewer độc lập đọc yêu cầu, kế hoạch, `DESIGN.md`, `AGENTS.md`, source, toàn bộ diff task và test. `DESIGN.md` do người dùng thêm và thay đổi sẵn ở lockfile root nằm trong baseline worktree.
- Standards đối chiếu phân tầng và quyền phía server, cách dùng token, focus, vòng đời bản đồ và tương thích test. Sau khi kiểm tra lại bản sửa, không còn finding mở.
- Spec đối chiếu AC-01 đến AC-05, phạm vi dữ liệu mẫu, xử lý lỗi, đổi đơn khi đang tải và giới hạn route production. Sau khi kiểm tra lại bản sửa, không còn finding mở.
- Reviewer chạy `node --test tests/shipperPreview.test.js`, đạt 2/2. Bằng chứng trình duyệt, API thật và hồi quy được ghi trong Guide. Chưa kiểm bằng thiết bị thật hoặc trình đọc màn hình.

## Review độc lập mốc 2A–2C · 2026-12-04

Baseline `a1960e2fe680ac94deeaa2f428545bf770a4bab9`, đối chiếu bổ sung với thay đổi đã tồn tại ở đầu lượt. Hai reviewer đọc source và test riêng theo [kế hoạch được duyệt](../task-plans/2026-12-03-giao-dien-shipper-plan.md#mốc-2--shipper-tự-nhận-đơn-thật). Phạm vi gồm migration, quyền theo tài khoản, API và giao diện Shipper, ghi kết quả giao và thu COD.

### Standards

| Mức | Finding | Kết quả kiểm lại |
| --- | --- | --- |
| High | [orderStatusService.js · finishDelivery](../../BE/src/services/orderStatusService.js#L93) có thể ghi đã thu tiền cho đơn COD thiếu số tiền. | Chặn trước khi ghi nếu số tiền thiếu, không hữu hạn hoặc âm. Test xác nhận trạng thái và thanh toán giữ nguyên trong trường hợp thiếu số tiền. |
| Medium | [deliveryAccessService.js · updateDeliveryAccess](../../BE/src/services/admin/deliveryAccessService.js#L12) có thể chuyển một tài khoản Customer đã mua hàng sang Shipper. Luồng chặn API mua hàng ban đầu làm mất quyền đọc đơn cũ. | Giữ API đọc và hủy đơn của chính tài khoản theo quyền cũ. Chặn giỏ hàng và đặt đơn mới. |
| Medium | [orderDetailDrawer.jsx](../../FE/my-app/src/components/admin/orders/orderDetailDrawer.jsx) vẽ tiến trình thông thường của đơn giao thất bại. | Hiển thị nhánh thất bại kết thúc cùng lý do ghi nhận. |
| Low | [addShipperDelivery.js · migrate](../../BE/src/migrations/addShipperDelivery.js#L21) ban đầu chỉ kiểm tên cột và index khi chạy lại. | Kiểm kiểu, nullability, mặc định, cột trong index và đích FK. Nếu một DB bên ngoài đã có FK cùng đích nhưng điều kiện cập nhật/xóa khác, cần đối chiếu trước khi chạy. FK trên baseline khảo sát do migration mới tạo theo `RESTRICT/CASCADE`. |

### Spec

| Mức | Finding | Kết quả kiểm lại |
| --- | --- | --- |
| Medium | AC-2-01. Fixture ban đầu gọi model sync trước nên chỉ thử chạy lại trên schema mới. | [shipperMigration.test.js](../../BE/tests/shipperMigration.test.js#L6) bắt đầu từ enum cũ và có dữ liệu Shipping/Completed, rồi chạy migration hai lần và kiểm dữ liệu, FK, index. |
| Medium | AC-2-05. Tiến trình Admin cho đơn thất bại dùng chỉ số `-1` trong luồng giao thành công. | Nhánh kết thúc hiển thị đúng trạng thái và lý do, đã kiểm trên Chrome. |
| Low | AC-2-04. Nút vừa bấm bị gỡ khi mở form xác nhận và không chuyển focus. | Form chuyển focus vào điều khiển đầu tiên. Khi quay lại, focus trở về nút mở form. |

### Kiểm tra và kết luận

- Standards kiểm lại bốn finding, đạt trong phạm vi baseline đã khảo sát. Spec kiểm lại ba finding và xác nhận test bao phủ Customer, Admin/Staff, sai Shipper và Shipper bị khóa. Hai reviewer kiểm source ở lượt cuối.
- Coding Agent đã chạy 199 test Backend, 32 test Frontend, lint và build, kiểm syntax và whitespace. Bằng chứng Chrome và giới hạn môi trường trong [Code Review Guide mốc 2](../code-changes/2026-12-03-giao-dien-shipper-change-log.md#code-review-guide--mốc-2a2c).
- Kết luận **Đạt trong môi trường kiểm chứng**. Môi trường triển khai dùng chung MySQL cần phối hợp migration và phiên bản ứng dụng trước khi bật nhận đơn thật.
- Kết luận review kỹ thuật **Đạt**. Nghiệm thu mốc 1A và 1B thuộc người dùng.
