# Đồng bộ API · 26/12/2026

Yêu cầu đã xác nhận trong chat gồm đối chiếu cả hai phía, giữ nghiệp vụ và tương thích, không tự tạo API, không thay schema khi chưa cần. [Báo cáo](../code-reviews/2026-12-26-dong-bo-api-code-review.md) ghi hiện trạng. Hai quyết định nghiệp vụ của mốc 5 đã chốt ngày 27/12/2026.

| Câu hỏi còn mở | Đề xuất và tác động |
|---|---|
| Bắt đầu bằng phần nào? | Cô lập Resend trong test để khôi phục kiểm tra OTP, không đổi mail thực. Sau đó xử lý COD theo plan cũ. |
| Checkout còn nhận bank? | Plan 05/12 ghi chỉ COD trên UI, đề nghị 400 cho bank, giữ vnpay/momo ở API. Mọi thay đổi API cần duyệt. |
| Thuộc tính lấy mã từ đâu? | Người dùng duyệt nhập mã `name` và nhãn `display_name` riêng. API tạo thuộc tính hoạt động, form không gửi trạng thái. |
| Xử lý banner khi chưa có API? | Người dùng yêu cầu bỏ qua và bổ sung quy tắc RESTful API vào `AGENTS.md`. Giữ nguyên banner hiện tại. |
| Admin trả lời review ở đâu? | Người dùng chọn màn hình trong khu quản trị và yêu cầu tiếp tục M5. Màn hình tìm theo sản phẩm và tái sử dụng API hiện có. [Thiết kế](../task-plans/2026-12-26-dong-bo-api-plan.md#thiết-kế-màn-hình-đánh-giá) |

Không cần quyết định các mục sau để duyệt mốc test đầu tiên.
