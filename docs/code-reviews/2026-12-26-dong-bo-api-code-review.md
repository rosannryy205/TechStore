# TechStore · Đối chiếu REST API trước triển khai

26/12/2026 · refactor/restfull-api · 2b4e202a829f98d9acaba75f56651159be70eae9 · Kết luận **Cần sửa**. Chưa có diff triển khai để review độc lập.

## A. Tổng quan

Đếm method + đường dẫn theo 17 router gắn tại BE/src/app.js:45–85, gồm một route preview chỉ development. GET / trả văn bản kiểm tra dịch vụ, /uploads phục vụ file, OPTIONS thuộc CORS, không tính trong REST. Không thấy cặp method và đường dẫn trùng nguyên văn. FE đếm caller trong mã, kể cả reply bị ẩn và nhánh dự phòng banner. Mỗi dòng một nhãn chính. MATCH chỉ nói hợp đồng đọc được từ mã, chưa chứng nhận chạy end-to-end.

| Nhóm và bảng chi tiết | BE | FE | MATCH | MISMATCH | INCONSISTENT | MISSING FE | MISSING BE | NEED VERIFICATION |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [Tài khoản](2026-12-26-dong-bo-api-tai-khoan-code-review.md) |10|9|4|0|4|1|0|1|
| [Khách hàng](2026-12-26-dong-bo-api-khach-hang-code-review.md) |23|19|17|2|0|4|0|0|
| [Danh mục, banner](2026-12-26-dong-bo-api-danh-muc-code-review.md) |12|13|0|4|3|5|6|0|
| [Giao hàng, quyền, đơn](2026-12-26-dong-bo-api-giao-hang-code-review.md) |19|18|14|1|0|1|0|3|
| Tổng |64|59|35|7|7|11|6|4|

53 cặp có cả hai phía, 70 dòng hợp. Loại preview còn 63 BE và 58 FE. SECURITY ISSUE chưa định lượng, chỉ đối chiếu cơ chế phiên, guard và test chức năng sẵn có. Không kiểm thử tấn công.

## B. Điểm cần xử lý trước

Các bảng trên ghi vị trí, quyền, dữ liệu, lỗi, ảnh hưởng và cách thử theo nhóm. Ưu tiên cao gồm bank không ghi được vào enum đơn, thuộc tính thiếu display_name và banner báo thành công cục bộ. Ba alias không có caller và route lưu quyền cũ cần giữ tương thích.

- **High · OTP nội bộ**. POST /api/admin/auth/register/send-code → BE/src/services/client/registerService.js:101 → emailService.js:89–106 dùng fetch Resend. BE/tests/internalAccountApproval.test.js:64–74 giả lập Nodemailer nên không kiểm soát request thực. 7 ca lỗi kéo theo phê duyệt, vai trò, shipper. Cô lập đúng lời gọi Resend trong test, giữ kiểm tra mã, lỗi gửi và rollback. Không suy ra production lỗi từ test này.
- **Medium · lỗi HTTP chung**. FE/my-app/src/services/api/httpClient.js:18–44 gửi credentials include, JSON trừ FormData. Parse lỗi thành {} kể cả 2xx HTML có thể khiến caller tin đã lưu. Kiểm tra hợp đồng JSON trước báo thành công, giữ status/payload khi lỗi, phân biệt body rỗng hợp lệ và hủy request. BE/src/middleware/errorHandler.js:4–14 không xử lý route vắng, nên 404 mặc định có thể là HTML. Kiểm mọi caller trước thay đổi.
- **Môi trường**. FE/my-app/src/constants/api.js:1–4 dùng VITE_API_URL hoặc localhost:3000 khi dev, production mặc định cùng origin. BE/src/app.js:19–36 lấy CORS_ORIGIN hoặc localhost 5173–5176. Kiểm proxy /api và /uploads, origin khớp chính xác, HTTPS và cookie trên trình duyệt đích. contexts/authContext.jsx:39–104 hủy lần đọc cũ, 401 hoặc ACCOUNT_LOCKED xóa phiên, STAFF_TASK_FORBIDDEN tải lại quyền. Chưa xác minh proxy, cookie cross-site và bản đồ thực.

## C. Phạm vi

Chỉ thêm báo cáo này, bốn phụ lục, [phỏng vấn](../interviews/2026-12-26-dong-bo-api-interview.md) và [plan](../task-plans/2026-12-26-dong-bo-api-plan.md). Không sửa source, test, dependency khai báo, cấu hình hay DB cửa hàng. package-lock.json root đã có một dòng thay đổi trước task. Khôi phục node_modules từ lockfile bằng npm ci --ignore-scripts tại BE và FE/my-app.

## D. Kiểm chứng trước sửa

- Node 24.20.0. FE/my-app npm test 63/63, npm run lint và npm run build exit 0. Cảnh báo chunk chính 662,47 kB.
- BE npm test không kết nối được 3306, 3307 từ chối cấu hình dự án. Chạy MySQL 8 riêng trên loopback và schema test riêng. npm test có 7 lỗi OTP. Lặp bằng node --test tests/*.test.js với --import đặt RESEND_FROM rỗng trong tiến trình, 236/243 đạt, 7 thất bại, không bỏ qua. Ghi nhận 500 thay 200 tại bước gửi mã. Lần đầu không cô lập Resend, chưa xác nhận trạng thái giao thư. Đã dừng máy chủ tạm, còn thư mục dữ liệu tạm trong %TEMP%.
- HTTP thật trên Express loopback với Origin http://localhost:5173 trả đúng origin và credentials=true. OPTIONS /api/auth/login 204, GET /api/auth/me không cookie 401 JSON, POST /api/register {} 400 Email is required, POST /api/auth/logout 200 success=true, GET /api/banners 404 HTML.
- ask-matt chia nhóm, ecc:api-design đối chiếu method/status, frontend-api-integration-patterns rà wrapper và caller. Context7 tra Express 5.2.1, Sequelize v6 về alias và React về cleanup, tài liệu sau không đảm bảo đúng bản vá. Mã nguồn là căn cứ chính.

## E–F. Tồn đọng và đánh giá

Chưa đồng bộ toàn dự án. Chưa kiểm từng route bằng trình duyệt, production, mọi tình huống tải file, email và dịch vụ bản đồ. Kết quả trên là baseline. Cần duyệt từng mốc, chạy lại test và review độc lập trước nghiệm thu.
