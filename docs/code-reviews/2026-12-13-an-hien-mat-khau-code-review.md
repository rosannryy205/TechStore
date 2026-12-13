# Code review độc lập — Ẩn/hiện mật khẩu

- Ngày tạo 2026-12-13. [Plan đã duyệt](../task-plans/2026-12-13-an-hien-mat-khau-plan.md) và [Code Review Guide](../code-changes/2026-12-13-an-hien-mat-khau-change-log.md).
- Baseline `ed7b6175d580ff0ac9beea629ea1c58e581c6fda`, nhánh `UI/hidden_password`. Đọc diff working tree của Login/Register và toàn bộ hai file mới `passwordInput.jsx`, `passwordVisibility.test.mjs`. `package-lock.json` đã sửa trước task.

## Findings

1. **Medium · Đã xử lý · Standards và Spec (AC-03)** — `FE/my-app/src/auth/passwordInput.jsx:PasswordInput:23`. Modal đóng chỉ ẩn bằng opacity và bỏ pointer events. Nút mới từng nhận focus khi bị ẩn. Giới hạn nút bằng `disabled={!isOpen}`. Ca kiểm thử ở `FE/my-app/tests/passwordVisibility.test.mjs:140` xác nhận nút không nhận focus khi đóng.
2. **Medium · Đã xử lý · Spec (AC-04)** — `FE/my-app/src/auth/passwordInput.jsx:PasswordInput:16`. Khi hiện mật khẩu dưới dạng `text`, cơ chế tự viết hoa, tự sửa và kiểm tra chính tả có thể tác động vào dữ liệu nhập. Đặt rõ `autoCapitalize="none"`, `autoCorrect="off"` và `spellCheck={false}`. Chromium ghi nhận cả ba thuộc tính khi trường đang hiện.

## Standards

Reviewer độc lập xác nhận diff theo quy tắc dự án, kiểm lại nút khi modal đóng và chạy `git diff --check`. `node --test tests/passwordVisibility.test.mjs` đạt 3/3. Không có finding mở.

## Spec

Reviewer độc lập đối chiếu AC-01 và AC-02 qua DOM, AC-03 qua điều kiện focus khi đóng, AC-04 qua dữ liệu submit khi đang hiện và kiểm lỗi xác nhận sai. Test tập trung đạt 3/3. Người triển khai kiểm bổ sung Tab, Enter, Space, focus, vùng chạm, cuộn và tràn ngang trên Chromium ở ba kích cỡ theo plan.

## Kết luận

**Đạt**, còn 0 finding trong phạm vi task. Hàng gửi mã xác minh đã tràn 29 px ở baseline tại 390 px, ngoài phạm vi review của nút mật khẩu. Kiểm thử API dùng phản hồi mô phỏng. Nghiệm thu thuộc người dùng.
