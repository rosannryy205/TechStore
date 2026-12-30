# Code Review Guide — Sửa xung đột đăng nhập PR #33

Ngày tạo 2026-12-30 · Mốc sửa ba lỗi · Baseline ea98d73 · Worktree login-google

## 1. Điều cần biết trước khi duyệt

Đã sửa trên máy và chạy toàn bộ test. Google SDK được mô phỏng trong test. Chưa thử tài khoản Google thật, deploy Vercel hoặc review độc lập bản sửa.

## 2. Nghiệp vụ trước và sau

| AC | Trước | Sau |
| --- | --- | --- |
| AC-01 | Import FE trùng và khai báo hàm BE dang dở | Hai module nạp được |
| AC-02 | Đăng nhập Google có thể cấp cookie thiếu phiên bản | Cookie mới mang phiên bản hiện tại trong DB |
| AC-03 | Lỗi cú pháp chặn các luồng dùng chung service | Bộ test đăng nhập, phân quyền và tài khoản khóa chạy được |

## 3. Luồng xử lý

Nút Google → service FE gửi credential → BE xác minh và tìm người dùng theo Google sub → createSession lấy session_version để ký JWT → /api/auth/me đối chiếu phiên với DB. Nếu phiên đã bị thu hồi, middleware trả 401.

## 4. Mở code theo thứ tự này

- FE/my-app/src/services/api/client/authService.js, loginWithGoogle dòng 3 dùng chung import với service mật khẩu.
- BE/src/services/client/authService.js, loginWithGoogle dòng 98 lấy phiên bản cho tài khoản hiện có. createSession dòng 67 truyền giá trị vào buildJwt dòng 13.
- BE/tests/googleSignIn.test.js, test hồi quy dòng 132 tăng phiên bản giữa hai lần đăng nhập rồi kiểm cả hai cookie. Khi bỏ trường ở dòng 98, assertion nào sẽ phát hiện lỗi?

## 5. Phạm vi thay đổi

Sửa ba file nêu trên. Cập nhật trạng thái trong docs/task-plans/2026-12-30-sua-xung-dot-dang-nhap-plan.md đã có trước mốc và thêm hướng dẫn này. Hợp đồng HTTP và schema giữ nguyên theo plan.

## 6. Kiểm chứng và nghiệm thu

- AC-01 đạt. node --check trên cả ba file JS, npm run lint và npm run build ở FE đều thành công. Vite cảnh báo chunk lớn hơn 500 kB.
- AC-02 và AC-03 đạt trong môi trường test. npm test ở BE đạt 253/253 với MySQL tạm trên loopback cổng 33377, sau khi lần đầu gặp ECONNREFUSED ở cổng 3306. npm test ở FE đạt 76/76.
- git diff --check đạt. Chờ người dùng xem diff và nghiệm thu.
