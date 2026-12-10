# Admin và Staff chỉ xử lý Order đến Shipping

Admin/Staff được duyệt Order tuần tự đến Shipping, còn xác nhận kết quả giao hàng thuộc Shipper trên giao diện riêng. Chọn ranh giới này thay vì để Admin/Staff hoàn tất đơn nhằm tách trách nhiệm chuẩn bị/bàn giao hàng khỏi xác nhận giao và thu tiền; API phải giữ ranh giới quyền này dù giao diện Shipper chưa được triển khai.

Mốc triển khai ban đầu dừng ở Shipping. Quy tắc Completed đồng thời paid của COD được hoãn đến nâng cấp giao hàng. Trạng thái Completed có từ mốc đầu vẫn được đọc và hiển thị.

## Bổ sung quyết định cho luồng Shipper · 2026-12-04

- Admin cấp quyền duyệt đến Shipping theo từng tài khoản Staff. Vai trò Staff và quyền duyệt được quản lý riêng để Admin có thể phân công người phụ trách duyệt đơn.
- Shipper tự nhận đơn Shipping, trở thành người phụ trách và chuyển đơn sang Chờ nhận hàng. Người phụ trách xác nhận kết quả giao cuối. Thất bại cuối cùng cần lý do. Các lần còn dự kiến giao lại giữ Chờ nhận hàng với Shipper hiện tại.
- Chỉ xác nhận giao thành công đơn COD sau khi thu tiền. Ghi nhận hoàn tất đơn và đã thanh toán cùng lúc. Hoàn kho và hoàn tiền thuộc quy trình riêng. [Biên bản quyết định](../interviews/2026-12-03-giao-dien-shipper-interview.md#vòng-5--rà-luồng-giao-hàng-trước-triển-khai)
