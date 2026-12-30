# Sửa xung đột đăng nhập trong PR #33

Người dùng đã duyệt cả ba sửa đổi và chạy test, lint, build. Worktree login-google ở 7afe4fb khi khảo sát và đã fast-forward tới baseline ea98d73, commit merge với main tại 9d9daf5. Worktree sạch trước khảo sát.

## Phạm vi

- Đồng bộ worktree bằng fast-forward tới đúng commit của PR.
- FE/my-app/src/services/api/client/authService.js dùng một import chung, giữ các export cho Google và đăng nhập, đăng ký bằng mật khẩu. Giữ khả năng hủy request Google.
- BE/src/services/client/authService.js giữ một hàm buildJwt có sessionVersion. Truy vấn tài khoản Google theo sub phải lấy session_version cho createSession. Giữ kiểm tra trạng thái, vai trò và phê duyệt của main.
- Các script migration của BE/package.json và hai định nghĩa trong GLOSSARY.md đều có ý nghĩa độc lập. Tên worktree trong lockfile gốc không tác động đến phiên đăng nhập.
- Giữ schema, API, cookie và dữ liệu hiện tại. Phục hồi bằng cách hoàn tác riêng diff của mốc sửa nếu phát hiện hồi quy.

## Một mốc triển khai và kiểm chứng

- AC-01. Chạy kiểm cú pháp hai service, lint và build FE. Các caller cũ và Google phải import được.
- AC-02. Bổ sung test vào BE/tests/googleSignIn.test.js cho tài khoản Google đã tăng session_version. Cookie cũ bị từ chối và đăng nhập lại cấp cookie dùng được ở /api/auth/me.
- AC-03. Chạy test Google và hồi quy đăng nhập mật khẩu, phân quyền nội bộ, tài khoản bị khóa. Ghi riêng giới hạn DB hoặc môi trường nếu có.
- Đối chiếu diff cuối với hai nhánh cha, cập nhật Code Review Guide và dừng tại mốc bàn giao trên máy.
