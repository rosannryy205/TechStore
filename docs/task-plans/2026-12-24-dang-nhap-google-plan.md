# Kế hoạch — Đăng nhập Google

Ngày tạo 24/12/2026. Worktree `feat/login-google`, baseline `e0342877b147a3bbbf431ef72ea51373c4334ca5`. Thay đổi có trước là `package-lock.json` ở root.

**Trạng thái** — Người dùng duyệt cả hai mốc WORKER và TESTER ngày 24/12/2026 sau khi chốt Q1–Q5 trong [tài liệu phỏng vấn](../interviews/2026-12-24-dang-nhap-google-interview.md). Đã triển khai, kiểm thử độc lập cục bộ và xác nhận đăng nhập lần đầu với Google thật ngày 26/12/2026. Xem [báo cáo tổng hợp](../code-changes/2026-12-24-dang-nhap-google-change-log.md).

## Nghiệp vụ và phạm vi

Hiện khách đăng nhập bằng mật khẩu qua `FE/my-app/src/auth/login.jsx` và `BE/src/routes/client/authRoutes.js`. Backend dùng `authService.js` để kiểm trạng thái, giới hạn vai trò và tạo phiên qua cookie `auth_token`. `users.email` là duy nhất, `users.password` cho phép `NULL`. Nhóm nội bộ có route đăng nhập riêng.

- Email mới từ Google đã xác minh → tạo một tài khoản khách hàng và mở phiên TechStore.
- Cùng tài khoản Google quay lại → mở phiên của tài khoản TechStore đã tạo. Nếu địa chỉ Google thay đổi, đề xuất giữ email lưu trong TechStore và tiếp tục nhận diện khách bằng định danh Google.
- Email đã thuộc một tài khoản khác → báo **Tài khoản email đã được sử dụng**. Giữ nguyên tài khoản hiện có và không phát phiên mới.
- Nút Google nằm trong hộp thoại đăng nhập khách hàng. Thành công → cập nhật thông tin khách, đóng hộp thoại và về trang chủ. Lỗi → mở hộp thoại để khách có thể thử lại hoặc dùng mật khẩu.
- Phạm vi tích hợp là Sign in with Google cho khách hàng. Liên kết tài khoản, đổi email hồ sơ, One Tap và đăng nhập Google cho khu nội bộ nằm ngoài phạm vi.

## Kiến trúc và file dự kiến

1. **Giao diện** — `FE/my-app/src/auth/login.jsx` tích hợp nút chính thức Google Identity Services. Hook khách hàng quản lý tải script, callback, trạng thái gửi và dọn dẹp khi đóng hộp thoại. API service khách hàng gửi credential qua `src/services/api/httpClient.js` với cookie. Dùng `InlineAlert`, `useAuthModal` và `refreshMe()` hiện có. Khi môi trường thiếu cấu hình Google, giữ form mật khẩu sử dụng được. [Tài liệu nút Google](https://developers.google.com/identity/gsi/web/guides/display-button)
2. **HTTP và phiên** — `BE/src/routes/client/authRoutes.js` khai báo `POST /api/auth/google`, dùng giới hạn tần suất, validator và controller tương ứng. Với callback JavaScript gửi JSON, backend chỉ chấp nhận JSON từ `Origin` được cấu hình cho cửa hàng, từ chối yêu cầu thiếu hoặc sai nguồn. Dùng helper cookie, serializer và error handler hiện có. Trả `200` với `data.user` khi thành công, `409` khi email trùng và mã lỗi 4xx phù hợp cho dữ liệu hoặc thông tin xác thực không hợp lệ. [Tài liệu xác minh token và CSRF](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token)
3. **Dịch vụ** — `BE/src/services/client/authService.js` dùng `google-auth-library` xác minh chữ ký, issuer, audience và hạn ID token. Yêu cầu `sub` hợp lệ và email đã xác minh. Tra theo `sub` trước, kiểm vai trò và trạng thái. Nếu chưa có `sub`, kiểm email chuẩn hóa rồi tạo khách hàng với `password = NULL`. Xử lý xung đột từ DB khi yêu cầu đồng thời. Rà soát luồng mật khẩu để tài khoản chưa có mật khẩu nhận lỗi xác thực dự kiến. Credential Google và định danh nội bộ không xuất hiện trong log hoặc response. [Tài liệu xác minh cho Node.js](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token)
4. **Dữ liệu và cấu hình** — `BE/src/models/userModel.js` thêm `google_sub` nullable, có chỉ mục duy nhất. Migration bổ sung theo mẫu `BE/src/migrations/addShipperDelivery.js` và `addOrderStatusApproval.js`, chạy lại được và giữ hàng cũ. Phạm vi gồm `BE/package.json` và `BE/package-lock.json`. Ghi cách cấu hình Client ID công khai cho FE và audience tương ứng ở BE trong hướng dẫn hiện có. Giữ nguyên thay đổi sẵn có ở lockfile root.

## Tiêu chí nghiệm thu và kiểm thử

| AC | Điều kiện kiểm chứng |
| --- | --- |
| AC-01 | Google hợp lệ, email mới → một tài khoản `customer`, cookie của TechStore và `/api/auth/me` trả đúng khách. |
| AC-02 | Cùng `sub` đăng nhập lại → cùng ID TechStore. Hai yêu cầu hợp lệ đồng thời → một bản ghi. Email Google thay đổi → email hồ sơ TechStore giữ nguyên. |
| AC-03 | Email trùng tài khoản khác → `409`, hiển thị đúng thông báo, DB giữ nguyên và không phát cookie phiên mới. |
| AC-04 | Token sai, hết hạn, sai audience, thiếu định danh, email chưa xác minh, yêu cầu sai nguồn hoặc account Google đã tạo bị khóa → từ chối và không mở phiên. Route nội bộ chỉ dùng luồng hiện tại. |
| AC-05 | Hộp thoại trên mobile, tablet và desktop thực hiện đúng luồng thành công, lỗi, hủy chọn Google, mở lại, focus, vùng chạm và không tràn ngang. Kiểm với một tài khoản Google thử nghiệm được phép. |
| AC-06 | Migration bảo toàn tài khoản cũ và chạy lại được trên DB kiểm thử. Đăng nhập mật khẩu, đăng xuất, `/me` và cổng nội bộ qua kiểm thử hồi quy. |

Kiểm tự động nghiệp vụ và API trên dữ liệu cô lập, mô phỏng phản hồi xác minh ở ranh giới SDK. Chạy `node --check`, backend test, frontend lint/build và `git diff --check`. Kiểm tích hợp thật cần Google Web Client ID với origin của môi trường thử. Nếu thiếu cấu hình hoặc tài khoản thử, ghi AC-05 chưa kiểm chứng phần Google thật.

## Mốc, bàn giao và phục hồi

1. **WORKER — `gpt-6.2-sol`, mức low.** Sau khi duyệt, triển khai luồng hoàn chỉnh, chạy kiểm tra và viết Code Review Guide. Dùng chung worktree theo thứ tự, ghi rõ baseline và toàn bộ phần phát sinh.
2. **TESTER — `gpt-6.1-terra`, mức low.** Đọc yêu cầu, plan, source, test và diff gốc. Review riêng Standards và Spec. Gửi finding có mức độ và bằng chứng cho WORKER, rồi kiểm lại bản sửa đến khi các finding thuộc phạm vi được xử lý. Lưu báo cáo độc lập trong `docs/code-reviews/`.
3. **ORCHESTRATOR.** Xác minh bằng chứng của từng AC, tổng hợp findings và giới hạn còn lại để người dùng nghiệm thu. Nếu duyệt cả hai mốc, chuyển thẳng từ WORKER sang TESTER. Phát sinh thay đổi ngoài phạm vi đã duyệt thì dừng phần đó và xin duyệt bổ sung.

Phục hồi bằng cách tắt cấu hình đăng nhập Google rồi giữ cột bổ sung khi lùi ứng dụng. Trước khi bật lại, xác minh migration và phiên bản ứng dụng tương thích. Khách chỉ có phương thức Google sẽ tạm thời mất đường đăng nhập khi tính năng tắt. Không dùng xóa cột hay xóa tài khoản để phục hồi ứng dụng.
