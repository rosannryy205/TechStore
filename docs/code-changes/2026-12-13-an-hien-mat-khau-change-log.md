# Code Review Guide — Ẩn/hiện mật khẩu

Ngày tạo: 2026-12-13 | Mốc: Triển khai và kiểm tra | Plan: [Ẩn/hiện mật khẩu](../task-plans/2026-12-13-an-hien-mat-khau-plan.md) | Baseline: `ed7b6175d580ff0ac9beea629ea1c58e581c6fda` | Worktree: `UI-hidden_password`, nhánh `UI/hidden_password`

Trạng thái: Đã triển khai, chờ người dùng nghiệm thu.

## 1. Điều cần biết trước khi duyệt

- Nút hình con mắt hoạt động ở ô mật khẩu đăng nhập, mật khẩu đăng ký và xác nhận mật khẩu. Mỗi ô mặc định ẩn và tự che lại khi mở form lần nữa.
- Trên Chromium ở 390 × 844, hàng gửi mã xác minh tràn ngang 29 px ở cả baseline lẫn bản sửa. Hai ô mật khẩu và các nút mới nằm trong khung. Việc chỉnh hàng gửi mã nằm ngoài phạm vi đã duyệt.
- Hai vấn đề review về focus khi modal đóng và tự sửa chữ đã được xử lý. [Review độc lập](../code-reviews/2026-12-13-an-hien-mat-khau-code-review.md)

## 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Hiện hoặc ẩn nội dung | Cả ba ô luôn che nội dung | Mỗi nút chỉ đổi kiểu hiển thị của ô tương ứng và giữ giá trị nhập | AC-01 |
| Tương tác với form | Không có nút đổi hiển thị | Dùng được bằng bàn phím và che lại khi mở modal hoặc quay lại form | AC-02, AC-03 |
| Gửi form | Handler nhận giá trị từ state của form | Handler vẫn nhận cùng giá trị ở cả hai chế độ. Lỗi xác nhận sai và gợi ý quy tắc mật khẩu vẫn hoạt động | AC-04 |

## 3. Luồng xử lý

- Sau PR #31, Login và Register gửi qua `clientAuthService`. [Suite hiện hành](../../FE/my-app/tests/passwordVisibility.test.mjs#L140) có thêm ca gửi OTP với cookie và phản hồi sai hợp đồng. [Đồng bộ API · M4](2026-12-26-dong-bo-api-change-log.md#mốc-4--http-client-và-phiên)

- Bấm nút hình con mắt → `PasswordInput` đổi `type` trên cùng ô → giá trị React trong form được giữ. Khi đóng hoặc mở modal, `key` đổi theo `isOpen` để tạo lại trạng thái ẩn. Khi chuyển form, form trước được tháo khỏi DOM.
- Ví dụ thành công. Nhập dữ liệu thử vào ô xác nhận, bấm hiện rồi bấm ẩn. Ô mật khẩu chính vẫn được che. Bấm nút hình con mắt không gửi form.
- Ví dụ lỗi. Nhập hai mật khẩu khác nhau rồi gửi Register. Form vẫn báo `Password mismatch` và giữ dữ liệu đã nhập.

## 4. Mở code theo thứ tự này

| Ưu tiên | File:hàm:dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | `FE/my-app/src/auth/passwordInput.jsx:PasswordInput:5` | Một trạng thái hiển thị mỗi ô. Nút có vùng chạm 44 px, tên truy cập và tắt khi modal đóng. Ô tắt tự sửa chữ ngay cả khi hiện | Mất giá trị, gửi form nhầm hoặc focus rơi vào nút vô hình | Tab vào nút, dùng Enter rồi Space và kiểm trạng thái ô |
| Cao | `FE/my-app/src/auth/login.jsx:Login:120` và `FE/my-app/src/auth/register.jsx:Register:232` và `:273` | Truyền giá trị, sự kiện sẵn có và `key` theo trạng thái mở | Reopen giữ trạng thái hiện hoặc mất gợi ý | Hiện mật khẩu rồi đóng và mở lại. Focus vào ô mật khẩu Register để mở gợi ý |
| Vừa | `FE/my-app/tests/passwordVisibility.test.mjs:79`, `:100`, `:160` | Kiểm ba ca qua nút thật của form và mô phỏng phản hồi HTTP | Bỏ sót khác biệt giữa đang ẩn và đang hiện khi gửi | Chạy `node --test tests/passwordVisibility.test.mjs` từ `FE/my-app` |

- Câu hỏi tự review. Nếu ô xác nhận đang hiện còn ô mật khẩu chính đang ẩn thì bấm nút của ô chính sẽ tác động đến giá trị nào? Nếu mở lại modal thì nút hình con mắt và giá trị nhập sẽ ở trạng thái nào?

## 5. Phạm vi thay đổi

- Sửa `FE/my-app/src/auth/login.jsx` và `FE/my-app/src/auth/register.jsx` để dùng ô mật khẩu có nút ẩn/hiện. Thêm `FE/my-app/src/auth/passwordInput.jsx` trong phạm vi hai form và `FE/my-app/tests/passwordVisibility.test.mjs`.
- Cập nhật plan và thêm Code Review Guide cùng review độc lập. Thay đổi unstaged một dòng trong `package-lock.json` thuộc baseline.
- API, DB và quyền nằm ngoài thay đổi. Hai chi tiết phát hiện khi review được xử lý trong phạm vi AC đã duyệt. Không có thay đổi yêu cầu sau duyệt.

## 6. Kiểm chứng và nghiệm thu

| AC | Trạng thái | Bằng chứng |
| --- | --- | --- |
| AC-01 | Đạt | Ca Login và Register kiểm bật/tắt, giá trị rỗng hoặc đã nhập và hai ô Register độc lập |
| AC-02 | Đạt | Kiểm đóng/mở modal, đổi form và quay lại. Nút ẩn/hiện không nhận focus khi modal đóng |
| AC-03 | Đạt | Chromium ở 390 × 844, 768 × 1024 và 1440 × 900. Cả ba nút 44 × 44 px, có viền focus xanh 2 px, Tab/Enter/Space hoạt động, không tràn ở hàng mật khẩu. Cuộn đến được nút Register |
| AC-04 | Đạt | Kiểm form không tự gửi khi bấm nút và gửi đúng giá trị khi đang hiện. Xác nhận sai vẫn báo lỗi. Kiểm gợi ý Register trên trình duyệt |

- `node --test tests/passwordVisibility.test.mjs` đạt 3/3. `npm test` đạt 48/48. `npm run lint`, `npm run build`, `git diff --check` và `git diff --cached --check` đạt. Vite có cảnh báo chunk trên 500 kB.
- Kiểm thử submit dùng phản hồi HTTP mô phỏng. Chưa chạy với backend hoặc email xác minh thật. Kiểm giao diện trên Chromium giả lập cả ba kích cỡ, chưa thử Safari/iOS thật.
- Điểm dừng là người dùng tự kiểm chứng và quyết định nghiệm thu mốc.
