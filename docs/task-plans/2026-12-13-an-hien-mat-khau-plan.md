# Kế hoạch ẩn/hiện mật khẩu khi đăng nhập và đăng ký

- Ngày tạo 2026-12-13. Worktree `UI-hidden_password`, nhánh `UI/hidden_password`, baseline `ed7b6175d580ff0ac9beea629ea1c58e581c6fda`.
- Baseline có một dòng sửa unstaged trong `package-lock.json`. Không có thay đổi staged hoặc file untracked trước khảo sát.
- Trạng thái **Đã duyệt triển khai**. Người dùng trả lời “Duyệt” cho kế hoạch gồm cả ba ô, trạng thái mặc định ẩn, đặt lại khi mở form, và kiểm thử qua giao diện form.

## Hành vi

`Login` có một ô mật khẩu. `Register` có ô mật khẩu và ô xác nhận. Cả ba dùng `type="password"`. `AuthModal` giữ form đang chọn trên DOM khi đóng, nên trạng thái hiển thị cần được đặt lại khi đóng và mở lại.

Đề xuất áp dụng cho cả ba ô. Mỗi ô mặc định ẩn và có nút hình con mắt riêng. Ví dụ, nhập `Demo!123` ở ô xác nhận rồi bật hiển thị → chỉ ô xác nhận hiện chữ → bấm lần nữa để che lại. Đóng hoặc đổi form rồi quay lại → mật khẩu được che. Nếu hai giá trị đăng ký khác nhau khi gửi form → cảnh báo `Password mismatch` như hiện tại.

Phạm vi gồm giao diện đăng nhập và đăng ký của khách hàng. Các giá trị nhập, quy tắc mật khẩu, gửi mã xác minh, xử lý submit, API, phiên và quyền tiếp tục theo luồng hiện có. Luồng quên mật khẩu nằm ngoài phạm vi.

## Triển khai

- Thêm `FE/my-app/src/auth/passwordInput.jsx` dùng Heroicons có sẵn, quản lý trạng thái hiển thị riêng mỗi instance và đổi `type` trên cùng ô nhập khi bấm. Dùng nút `type="button"` với tên truy cập phân biệt ô mật khẩu và ô xác nhận. Theo `DESIGN.md`, dùng vùng chạm 44 × 44 px, viền focus xanh và khoảng đệm để chữ cách nút.
- Gắn component vào `Login` trong `FE/my-app/src/auth/login.jsx` và `Register` trong `FE/my-app/src/auth/register.jsx`. Dùng trạng thái mở từ `AuthModalContext` để đặt lại phần hiển thị của ô khi đóng/mở. Tái sử dụng state giá trị và các sự kiện hiện có của form, gồm sự kiện mở gợi ý mật khẩu ở Register.
- Rủi ro cần kiểm là nút vô tình gửi form, trạng thái lộ khi mở lại, kiểu nhập làm mất giá trị và nút chồng nội dung ở màn hình hẹp. Phục hồi bằng cách gỡ component khỏi hai form và trả lại input mật khẩu ban đầu. Thay đổi này không cần phục hồi dữ liệu.

## Kiểm chứng và mốc duyệt

| AC | Kết quả cần đạt | Kiểm chứng dự kiến |
| --- | --- | --- |
| AC-01 | Cả ba ô mặc định ẩn, mỗi nút chỉ đổi trạng thái ô tương ứng, giữ nguyên giá trị khi bật rồi tắt | Kiểm thử qua DOM của Login/Register. Kiểm cả ô rỗng và ô đã nhập |
| AC-02 | Sau khi đóng rồi mở lại modal, hoặc đổi form rồi quay lại, các ô được che | Kiểm thử qua thao tác trên `AuthModal` |
| AC-03 | Nút có tên truy cập, dùng được bằng Tab và Enter/Space, vùng chạm đủ và giao diện không tràn do nút | Trình duyệt ở 390 × 844, 768 × 1024 và 1440 × 900. Kiểm focus, cuộn và tràn ngang |
| AC-04 | Nút không submit. Submit vẫn dùng giá trị đã nhập, gợi ý mật khẩu và lỗi xác nhận sai vẫn hoạt động | Kiểm thử từ form, thay phản hồi HTTP trong ca cần submit. Chạy bộ test, lint và build FE |

Mốc duy nhất đã triển khai và kiểm tra, chờ người dùng nghiệm thu. Review làm rõ hai chi tiết trong phạm vi AC-03 và AC-04. Nút mới bị vô hiệu hóa khi modal đóng, và cả hai chế độ nhập đều tắt tự viết hoa, tự sửa từ và kiểm tra chính tả. Không phát sinh mục tiêu hay AC mới. Xem [Code Review Guide](../code-changes/2026-12-13-an-hien-mat-khau-change-log.md) và [review độc lập](../code-reviews/2026-12-13-an-hien-mat-khau-code-review.md).
