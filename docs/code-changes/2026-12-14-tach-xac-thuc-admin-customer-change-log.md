# Code Review Guide — Tách xác thực Admin và Customer

Ngày tạo: 2026-12-14 | Mốc: M1 | [Plan](../task-plans/2026-12-14-tach-xac-thuc-admin-customer-plan.md) | Baseline: `751e878b732bd93c32c2b94a1b60c8bd18b94489` | Worktree: `TechStore/UI-auth_admin`, branch `UI/auth_admin`

Trạng thái: Đã triển khai M1, chờ người dùng nghiệm thu. Review độc lập trước nghiệm thu cuối chưa thực hiện.

## 1. Điều cần biết trước khi duyệt

- MySQL của workspace chưa truy cập được với cấu hình hiện có. Cổng theo cấu hình trả `ECONNREFUSED`, còn MySQL đang lắng nghe ở `3307` trả `ER_ACCESS_DENIED_ERROR` với cùng thông tin đăng nhập. Kiểm thử dùng MySQL 8 cô lập. Schema kiểm thử có `users.name`, `phone`, `address`, `role`, `status` và email duy nhất. M1 dùng các cột hiện tại. Migration tài khoản chờ và OTP nội bộ thuộc M2.
- `/admin/login` nhận Admin, Staff và Shipper. Cửa hàng chỉ nhận Customer. `/admin/register` là bản xem trước ở chế độ dev. Trình duyệt ghi nhận `/api/banners` trả 404 trên trang chủ do backend hiện thiếu route này. Luồng auth hoàn tất trên cả hai khu vực.
- M1 tách quyền theo khu vực. Quyền chi tiết theo tác vụ của Staff và menu theo quyền dùng quy trình phê duyệt các mốc sau.

## 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Đăng nhập và mở đúng khu | Một form cửa hàng nhận cả bốn vai trò. | `/admin/login` chuyển Admin/Staff đến dashboard, Shipper đến `/shipper`. Form cửa hàng chỉ nhận Customer. Sai cổng trả 403 và giữ phiên hiện tại nếu có. | AC-01 |
| Phiên và thao tác mua hàng | Giao diện cửa hàng đọc chung phiên, một số API mua hàng cho phép vai trò nội bộ. | Một phiên mỗi trình duyệt. Tài khoản nội bộ xem cửa hàng như khách. Giỏ, hồ sơ, lịch sử/tạo/hủy đơn và viết/thích review cần Customer. | AC-02 |
| Đăng ký nội bộ | Chưa có form riêng. | Dev có bản xem trước với họ tên, số điện thoại, địa chỉ, email, mật khẩu và mã OTP. Thao tác gửi mã và lưu hồ sơ được triển khai ở M2. | Mẫu form M1 |

## 3. Luồng xử lý

- Sau PR #31, form khách dùng [clientAuthService](../../FE/my-app/src/services/api/client/authService.js#L3). Lỗi 401 khi gửi form không phát sự kiện mất phiên. Cả hai cổng đọc lại `/me` khi nhận phản hồi `2xx` sai định dạng rồi ghi nhận lỗi. Form khách hiện lỗi trong modal. Ở cổng nội bộ, nếu `/me` khôi phục được phiên Admin, Staff hoặc Shipper, trang chuyển hướng theo vai trò trước khi hiện thông báo. Nếu vẫn ở form nội bộ, người dùng thấy lỗi. [Form khách](../../FE/my-app/src/auth/login.jsx#L48) · [Chuyển hướng nội bộ](../../FE/my-app/src/pages/admin/internalLogin.jsx#L10) · [Đồng bộ API · M4](2026-12-26-dong-bo-api-change-log.md#mốc-4--http-client-và-phiên)

- Form nội bộ → `useInternalLogin` → `adminAuthService.login` → `POST /api/admin/auth/login` → kiểm mật khẩu, trạng thái, vai trò → đặt cookie → `/api/auth/me` → điều hướng. Cổng Customer dùng bộ vai trò Customer tại server.
- Ví dụ thành công. Shipper hoạt động đăng nhập nội bộ, nhận một cookie HTTP-only và vào `/shipper`. Admin đăng nhập rồi mở trang chủ thì thấy nút đăng nhập của khách. Nếu đăng nhập Customer tại đó, phiên Customer thay phiên nội bộ trong trình duyệt.
- Ví dụ lỗi. Customer nhập đúng mật khẩu ở cổng nội bộ nhận 403, không có `Set-Cookie`. Phiên Admin dùng API `/api/orders` nhận 403, còn API vận hành đơn hàng quản trị vẫn theo guard hiện có.

## 4. Mở code theo thứ tự này

| Ưu tiên | File:hàm:dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | `BE/src/controllers/client/authController.js:createLoginController:13` · `BE/src/services/client/authService.js:loginService:21` | Danh sách vai trò được đặt theo cổng ở máy chủ. Kiểm trước khi ký JWT. | Cổng sai cấp phiên. | Gửi cùng tài khoản qua cả hai cổng, kiểm HTTP và cookie. |
| Cao | `BE/src/middleware/requireShoppingAccount.js:requireShoppingAccount:1` · `FE/my-app/src/contexts/authContext.jsx:useCustomerAuth:131` | Server kiểm từng thao tác, giao diện chỉ dùng thông tin người mua khi vai trò là Customer. | Phiên nội bộ mở nhầm tài nguyên hoặc giao diện của Customer. | Dùng phiên Admin mở trang chủ rồi gọi API giỏ hàng. |
| Cao | `FE/my-app/src/pages/admin/internalLogin.jsx:InternalLogin:7` · `FE/my-app/src/hooks/admin/useInternalLogin.js:useInternalLogin:5` | Điều hướng dựa vào phiên đã tải. Lỗi form đứng riêng khỏi sự kiện hết phiên. | Điều hướng nhầm vai trò, mất phiên khi đăng nhập sai. | Thử Customer tại cổng nội bộ rồi làm mới trang. |
| Vừa | `FE/my-app/src/pages/admin/internalRegisterPreview.jsx:InternalRegisterPreview:12` | Kiểm form ở dev trước luồng gửi mã và ghi DB. | Nhầm bản xem trước với đăng ký thật. | Mở `/admin/register` ở dev, kiểm nhãn và trạng thái nút. |

- Câu hỏi tự review. Cookie có đổi khi nhập đúng mật khẩu ở sai cổng không? Shipper đã đổi vai trò còn đọc được lịch sử mua hàng qua API Customer không?

## 5. Phạm vi thay đổi

- **BE thêm** `src/routes/admin/authRoutes.js`. **BE sửa** `src/app.js`, `src/controllers/client/authController.js`, `src/services/client/authService.js`, `src/middleware/requireShoppingAccount.js`, các `src/routes/client/{orderRoutes,reviewRoutes,userRoutes}.js`. `cartRoutes.js` dùng guard sẵn có nên được áp dụng giới hạn mới.
- **FE thêm** `src/components/admin/auth/internalAuthLayout.jsx`, `src/pages/admin/{internalLogin,internalRegisterPreview}.jsx`, `src/hooks/admin/useInternalLogin.js`, `src/services/api/admin/authService.js`. **FE sửa** `src/App.jsx`, `src/auth/{login,passwordInput,register}.jsx`, `src/components/{authModal,header,headerAdmin}.jsx`, `src/contexts/authContext.jsx`, `src/hooks/client/{useCart,useCheckout,useProductDetail,useUserProfile}.js`, `src/pages/client/{orderSuccess,productDetail}.jsx`, `src/services/api/httpClient.js`.
- **Kiểm thử sửa** `BE/tests/{accountStatusAuth,orderStatusApproval}.test.js` và `FE/my-app/tests/{authSession,orderManagement}.test.mjs`. Fixture Customer mang vai trò thật. Ca cấp Shipper xác minh API lịch sử mua hàng trả 403 theo M1 và API giao hàng vẫn trả 200. **Postman** cập nhật request đăng nhập nội bộ và thêm request Customer theo biến môi trường.
- **Tài liệu** cập nhật plan và thêm guide này. `GLOSSARY.md` và interview đã có thay đổi khảo sát trước M1. `package-lock.json` đã có diff trước task. Bản M1 giữ định dạng cookie và dữ liệu hiện hữu, không có migration.

## 6. Kiểm chứng và nghiệm thu

| AC | Kết quả | Bằng chứng |
| --- | --- | --- |
| AC-01 | Đạt trên môi trường kiểm thử | MySQL cô lập và Chrome kiểm ma trận vai trò, sai cổng/sai mật khẩu, tài khoản khóa, cookie, refresh, Shipper, đăng xuất. |
| AC-02 | Đạt trên môi trường kiểm thử | API giỏ/hồ sơ/đơn/review trả 403 với tài khoản nội bộ. Duyệt cửa hàng ở trạng thái khách và đổi sang phiên Customer trong Chrome. |
| Mẫu form M1 | Đạt trên môi trường kiểm thử | Chrome/Playwright tại 390×900, 834×900, 1440×900. Hai form có tiêu đề, không tràn ngang. Kiểm Tab, hiện mật khẩu, nút đăng nhập cao ít nhất 44 px và nút OTP/lưu của bản xem trước bị vô hiệu. |

- Kiểm tra đã chạy: BE `npm test` 225/225, FE `npm test` 49/49, `npm run lint`, `npm run build`, `node --check` các file BE đổi và `git diff --check`. Build có cảnh báo kích thước chunk. Chrome ghi 404 `/api/banners` đã có ở trang chủ. Không có lỗi runtime hoặc HTTP 5xx trong lượt kiểm thử.
- Dùng Playwright với Chrome cài sẵn vì không có Browser skill. Ảnh kiểm chứng lưu ngoài repository tại thư mục tạm `techstore-m1-qa`. Kiểm DB qua truy vấn mô tả cột và index trên máy chủ MySQL cô lập, chưa kiểm dữ liệu workspace.
- Điểm dừng: người dùng nghiệm thu M1. OTP, trạng thái chờ, phê duyệt và thay đổi schema tương ứng cần duyệt M2.

## 7. Sửa theo review ngày 2026-12-16

- Người dùng duyệt sửa mục 1, 2, 3, 4, 6 trong [review độc lập](../code-reviews/2026-12-16-tach-xac-thuc-admin-customer-code-review.md) và bổ sung hai ca kiểm thử cổng nội bộ. Baseline của lượt này gồm diff M1 và logo đã có trong worktree.
- `FE/my-app/src/components/admin/auth/internalAuthLayout.jsx:InternalAuthLayout:9` định kiểu chữ theo `DESIGN.md`. Nút dùng 17 px, weight 400. Nhãn ở `pages/admin/{internalLogin,internalRegisterPreview}.jsx` dùng weight 600. `hooks/admin/useInternalLogin.js:useInternalLogin:5` đưa ra thông báo dự phòng khi lỗi thiếu thông tin, kể cả khi promise trả về `null`.
- `BE/src/services/client/authService.js:loginService:21` kiểm kiểu danh sách vai trò trước khi dùng. Danh sách thiếu, sai kiểu hoặc rỗng trả 403 trước khi cấp phiên. `BE/tests/accountStatusAuth.test.js:183` kiểm sai mật khẩu trả 401. Ca tại dòng 192 kiểm Admin, Staff và Shipper bị khóa trả 403. Cả hai xác nhận không có `Set-Cookie`.
- [Guide logo](2026-12-14-logo-cua-hang-va-quan-tri-change-log.md) đã ghi đúng thư mục worktree và tên branch. Các đường dẫn triển khai và phục hồi của M1 giữ theo plan.
- Kiểm chứng AC-01 trên MySQL 8 cô lập với 227/227 test BE, gồm hai ca mới và kiểm trực tiếp cấu hình danh sách vai trò. FE đạt 49/49, lint và build đạt. Playwright/Chrome ở 390×900, 834×900 và 1440×900 xác nhận font, cỡ chữ, không tràn ngang và thông báo sai mật khẩu hoặc lỗi thiếu thông tin. Trình duyệt dùng API giả lập. `node --check`, `git diff --check` và `git diff --cached --check` đạt.
