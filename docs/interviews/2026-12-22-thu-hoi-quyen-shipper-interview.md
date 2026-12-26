# Chốt nghiệp vụ thu hồi quyền Shipper

Ngày tạo 2026-12-22. Người dùng đã duyệt các quy tắc dưới đây và giao triển khai ngày 2026-12-22. Agent chính điều phối BE, FE và TESTER, rồi tổng hợp báo cáo để người dùng nghiệm thu.

| Quyết định | Đề xuất | Hệ quả nếu chọn cách khác |
| --- | --- | --- |
| Tài khoản sau thu hồi | Shipper do Admin duyệt từ hồ sơ nội bộ trở về **Chờ phê duyệt**. Shipper được chuyển từ Khách hàng trở về **Khách hàng**. | Khóa tài khoản giữ vai trò Shipper và chặn toàn bộ truy cập. Chuyển tất cả về Khách hàng cấp quyền mua hàng cho cả hồ sơ nội bộ. |
| Còn đơn chưa có kết quả | Chặn thu hồi, báo số đơn cần xử lý. Admin thử lại khi các đơn đã có kết quả. | Thu hồi ngay cần quy trình bàn giao hàng và COD, cùng quyết định người xử lý đơn tiếp theo. |
| Phiên và lịch sử | Chặn quyền giao hàng từ yêu cầu tiếp theo. Phiên đã có trước thu hồi cần đăng nhập lại, kể cả sau khi được cấp lại quyền. Bắt buộc nhập lý do và lưu dấu vết server. | Cho phiên cũ tiếp tục dùng sau khi cấp lại sẽ giảm thao tác đăng nhập nhưng giữ hiệu lực cookie đã phát trước khi thu hồi. |

Mốc này đề xuất chỉ xử lý từng Shipper, dùng tài khoản và đơn mẫu trên môi trường kiểm thử. Luồng phân công lại đơn, xử lý sự cố khẩn cấp và màn xem lịch sử thuộc phạm vi cần duyệt riêng.

[Kế hoạch thu hồi quyền Shipper](../task-plans/2026-12-22-thu-hoi-quyen-shipper-plan.md)
