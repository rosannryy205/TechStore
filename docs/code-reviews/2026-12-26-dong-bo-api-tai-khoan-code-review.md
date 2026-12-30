# Tài khoản và phiên · 26/12/2026

Phụ lục kiểm tra trước sửa tại 2b4e202. Đường dẫn tương đối từ BE/src và FE/my-app/src. Mọi đường dẫn dưới đây có tiền tố /api, không có params hoặc query. Dấu — chỉ body trống. U gồm id, name, email, phone, address, avatar, role, created_at theo utils/userSerializer.js:2. Phiên có thêm thông tin nhiệm vụ theo services/client/authService.js:61–77. JSON thành công có success=true và trường ghi trong bảng. Lỗi dùng success=false, message, có thể có code theo middleware/errorHandler.js:4, lỗi máy chủ 500 áp dụng chung.

| Method và đường dẫn | Quyền và JSON vào | HTTP và JSON ra, lỗi | routes/ → FE | Kết quả |
|---|---|---|---|---|
| POST /auth/login | Công khai, customer, email hợp lệ chuẩn hóa + password khác rỗng | 200 data.user + cookie, 400/401/403/429 | client/authRoutes.js:17 → auth/login.jsx:33 | INCONSISTENT |
| POST /admin/auth/login | Công khai, admin/staff/shipper, cùng quy tắc login | 200 data.user + cookie, 400/401/403/429 | admin/authRoutes.js:9 → services/api/admin/authService.js:5, hooks/admin/useInternalLogin.js:16 | MATCH |
| GET /auth/me | Phiên hợp lệ, — | 200 data.user, 401/403 | client/authRoutes.js:25 → contexts/authContext.jsx:49 | MATCH |
| POST /auth/logout | Công khai, — | 200 success, xóa cookie | client/authRoutes.js:24 → contexts/authContext.jsx:67 | MATCH |
| POST /register/send-code | Công khai, email hợp lệ chuẩn hóa | 200 message, 400 | client/registerRoutes.js:14 → auth/register.jsx:40 | INCONSISTENT |
| POST /register | Công khai, email, password ≥6 ký tự, code 6 chữ số | 201 data=U, 400/409 | client/registerRoutes.js:22 → auth/register.jsx:56 | INCONSISTENT |
| POST /admin/auth/register/send-code | Công khai, email hợp lệ ≤255 | 200 data.sent, 400/409/429, 500 nếu gửi lỗi | admin/authRoutes.js:10 → hooks/admin/useInternalRegistration.js:47 | NEED VERIFICATION |
| POST /admin/auth/register | Công khai, như đăng ký khách, email ≤255, password ≤72 byte, name 1–255, phone 7–15 số có thể kèm +, address 1–1000 | 201 data.id, tài khoản chờ duyệt, 400/409/429 | admin/authRoutes.js:11 → hooks/admin/useInternalRegistration.js:69 | MATCH |
| GET /users | Admin hoạt động, — | 200 data=U[] trừ tài khoản chờ, 401/403 | client/userRoutes.js:9 → không có caller | MISSING FE |
| PUT /users/profile | Customer, name/phone/address tùy chọn | 200 data.user=U, 401/403/404 | client/userRoutes.js:12 → hooks/client/useUserProfile.js:132 | INCONSISTENT |

## Phát hiện

- Trung bình · Ba lệnh fetch trực tiếp trong auth/login.jsx:33 và auth/register.jsx:40,56 gửi đúng JSON, cookie, nhưng chuyển lỗi thành Error chỉ còn message. Dùng service khách với httpRequest và notifySessionRejection=false như đăng nhập nội bộ để giữ status/payload và tránh đóng phiên hiện hành nếu sai mật khẩu. Hai API gửi mã trả khác cấu trúc theo controllers/client/registerController.js:14 và controllers/admin/internalRegistrationController.js:6. Giữ tương thích khi FE chỉ cần xác nhận thành công.
- Trung bình · PUT hồ sơ đi thẳng vào services/client/userService.js:33–35 gọi trim trên trường có mặt. Giá trị không phải chuỗi có thể gây 500. Cần duyệt validator kiểu trước controller, giữ cập nhật từng phần, kiểm tra 400 và dữ liệu không đổi. hooks/client/useUserProfile.js:137–140 báo lưu thành công dù refreshMe có thể thất bại, nên phân biệt lưu xong và tải lại lỗi.
- Thấp · GET /users chưa có màn hình gọi. Giữ API, không tự bổ sung UI. Đối chiếu validators/authValidators.js:21–88, services/client/registerService.js:58–171 và controllers/client/authController.js:13–54.
- Cần xác minh khi triển khai · Cookie auth_token có httpOnly, path /, local lax, production secure + none theo utils/authCookie.js:3. Cookie cố định 7 ngày trong controllers/client/authController.js:19 còn JWT_EXPIRES_IN có thể đổi tại services/client/authService.js:12. Kiểm tra thời hạn triển khai và vòng đời đăng nhập trên HTTPS trước khi đổi cấu hình.
