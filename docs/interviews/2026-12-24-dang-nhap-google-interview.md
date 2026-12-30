# Phỏng vấn — Đăng nhập Google

Ngày tạo 24/12/2026. Worktree `feat/login-google`, baseline `e0342877b147a3bbbf431ef72ea51373c4334ca5`.

## Quyết định đã xác nhận

- Q1. Đăng nhập Google dành cho khách hàng cửa hàng. Tài khoản admin, nhân viên và shipper tiếp tục dùng cổng đăng nhập nội bộ.
- Q2. Khi email Google chưa có trong TechStore, tạo tài khoản khách hàng sau khi xác minh tài khoản Google thành công.
- Q3. Khi đăng nhập bằng Google với email đã thuộc một tài khoản TechStore có trước, hiển thị “Tài khoản email đã được sử dụng” và không tạo phiên hoặc liên kết tài khoản. `users.email` đang có ràng buộc duy nhất.

- Q4. Khách quay lại bằng cùng tài khoản Google đăng nhập vào tài khoản TechStore đã tạo ở lần đầu.
- Q5. Nút Đăng nhập bằng Google nằm trong hộp thoại đăng nhập khách hàng. Khi thành công, đóng hộp thoại, cập nhật thông tin khách và về trang chủ.

Đã xác nhận Q1–Q5. Người dùng đã duyệt cả hai mốc triển khai và kiểm thử ngày 24/12/2026.
