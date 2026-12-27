# Review độc lập · Mốc 4 HTTP client và phiên

Ngày tạo 27/12/2026 · Baseline `2b4e202a829f98d9acaba75f56651159be70eae9` · Worktree `refactor/restfull-api`

**Đạt.** Standards và Spec đều không còn phát hiện mở. Reviewer đọc yêu cầu được duyệt, plan, diff mốc 4 và các test. [Kế hoạch](../task-plans/2026-12-26-dong-bo-api-plan.md) · [Guide](../code-changes/2026-12-26-dong-bo-api-change-log.md#mốc-4--http-client-và-phiên)

## Standards

- **Medium, đã đóng.** Body login sai định dạng có thể xuất hiện sau khi trình duyệt đã nhận cookie. Hành vi cũ trong diff bắt đầu bỏ qua `/me` ở lỗi này. Đã tách `InvalidApiResponseError` và đọc lại phiên ở cả form khách và nội bộ. Lỗi này không gán status nên yêu cầu hủy đơn giữ mã thử lại như khi mất phản hồi. [login.jsx](../../FE/my-app/src/auth/login.jsx#L26) · [useInternalLogin.js](../../FE/my-app/src/hooks/admin/useInternalLogin.js#L11)

## Spec

- **Low, đã đóng.** OTP và đăng ký có thể báo thành công khi body 2xx là `{}` hoặc body rỗng. Service xác thực khách đã yêu cầu `success: true`, HTTP client vẫn chấp nhận 204/205 ở các endpoint phù hợp. Test bao HTML, `{}` và 204 ngoài hợp đồng OTP. [authService.js](../../FE/my-app/src/services/api/client/authService.js#L3) · [passwordVisibility.test.mjs](../../FE/my-app/tests/passwordVisibility.test.mjs#L140)
- Đã đối chiếu hợp đồng lỗi, cookie, FormData, hủy request và nhánh hồ sơ đã lưu nhưng tải lại phiên lỗi. BE validator và cấu hình cookie nằm ngoài mốc.

`node --check` và `git diff --check` đạt. Phiên triển khai kiểm BE 245/245, FE 72/72, lint/build và Chrome với Express/MySQL local. Reviewer không chạy DB hoặc Chrome. Chưa xác minh proxy production hoặc gửi mail thật.
