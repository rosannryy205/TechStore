# Code Review Guide — Phân quyền Admin

Ngày tạo 2026-12-20 · Mốc M2 · Baseline `1a4dd91f3982ab3387b42896083b2ccad81ddae7` · Worktree `feat-phan-quyen-admin`.

M2 đã triển khai, kiểm chứng và được người dùng nghiệm thu. [Kế hoạch đã duyệt](../task-plans/2026-12-20-phan-quyen-admin-plan.md) · [Review độc lập](../code-reviews/2026-12-21-phan-quyen-admin-code-review.md)

## 1. Điều cần biết trước khi duyệt

- Sau PR #31, [suite OTP giả lập request Resend](../../BE/tests/internalAccountApproval.test.js#L66), gồm nhánh nhà cung cấp trả 503. Kết quả SMTP Gmail bên dưới thuộc lần nghiệm thu cũ. [Đồng bộ API · M1](2026-12-26-dong-bo-api-change-log.md#mốc-1--bộ-test-otp)
- [canAccessAdminPath](../../FE/my-app/src/utils/adminTaskAccess.js#L16) dành màn hình `/admin/comments` cho Admin. Staff legacy cũng bị chặn ở đường dẫn này. [Đồng bộ API · M5](2026-12-26-dong-bo-api-change-log.md#mốc-5--màn-hình-đánh-giá-trong-khu-quản-trị)

- Nhân viên đăng ký nội bộ qua OTP và chờ Admin phê duyệt. Admin mở chi tiết để đối chiếu, sau đó cấp Staff có quyền duyệt đơn hoặc Shipper. Hồ sơ chờ chưa thể đăng nhập.
- Máy chủ kiểm quyền của Staff được cấp từ M2 khi đọc và duyệt đơn. Việc thu hồi quyền có hiệu lực ở yêu cầu tiếp theo. Staff hiện hữu vẫn dùng quyền đã có theo chính sách trước M2.
- Migration M2 đã chạy trên `localhost:3306/pj26` theo phê duyệt ngày 2026-12-21. Với CSDL khác, chạy `npm --prefix BE run migrate:internal-accounts` trước khi khởi động bản M2, sau migration Shipper nếu cần. Đã kiểm migration chạy lại trên MySQL 8.0.46 cô lập. Khi cần phục hồi sau khi đã cấp tài khoản, bản API phục hồi phải giữ giới hạn quyền Staff mới và phân biệt mục đích OTP. Đã kiểm gửi OTP qua cấu hình SMTP Gmail của workspace.

## 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Đăng ký nội bộ | Form xem trước ở chế độ phát triển | Gửi OTP nội bộ, tạo hồ sơ chờ, hiển thị lý do chờ khi đăng nhập đúng mật khẩu | AC-01, AC-02 |
| Cấp vai trò ban đầu | Tra cứu tài khoản đã có và cấp quyền giao hàng | Admin đang hoạt động xem hồ sơ chờ, cấp Staff hoặc Shipper và lưu người duyệt, thời điểm duyệt | AC-02 |
| Quyền Staff mới | Dùng quyền chung của Staff | Quyền duyệt áp dụng cho danh sách, chi tiết và chuyển trạng thái đơn. API từ chối hủy đơn, quản trị danh mục và xem trước giao hàng. | AC-03 |

## 3. Luồng xử lý

- `/admin/register` → API gửi mã và xác minh theo mục đích nội bộ → tạo hồ sơ và dùng OTP trong cùng giao dịch → hồ sơ xuất hiện ở Phân quyền → Admin đối chiếu và phê duyệt.
- Thành công. Hồ sơ có tên tiếng Việt và số điện thoại `0900123456` được duyệt Staff → đăng nhập nội bộ → xem và duyệt đơn đến Shipping theo luồng hiện có.
- Thất bại. Mã sai, hết hạn hoặc sai mục đích giữ tài khoản ở trạng thái trước yêu cầu. Hai Admin duyệt cùng hồ sơ chỉ ghi nhận một lần. Giao diện thông báo và bỏ hồ sơ đã được xử lý ở phiên khác khỏi danh sách chờ.

## 4. Mở code theo thứ tự này

| Ưu tiên | File, hàm và dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | [registerService.js · completeVerification · 106](../../BE/src/services/client/registerService.js#L106) | Dùng đúng OTP theo mục đích, khóa khi xác minh, ghi trạng thái dùng mã cùng hồ sơ. | Sai mục đích hoặc ghi hồ sơ nửa chừng. | Thử mã của cổng Customer tại cổng nội bộ và hai yêu cầu đăng ký cùng lúc. |
| Cao | [internalAccountService.js · approvePendingAccount · 24](../../BE/src/services/admin/internalAccountService.js#L24) | Kiểm Admin và hồ sơ chờ, ghi vai trò và dấu phê duyệt trong giao dịch. | Hai người cùng duyệt hoặc tài khoản được gán nhầm quyền. | Hai phiên Admin xác nhận cùng hồ sơ, một yêu cầu nhận 409. |
| Cao | [internalAccount.js · isScopedStaff · 8](../../BE/src/utils/internalAccount.js#L8) · [orderStatusService.js · cancelOrder · 129](../../BE/src/services/orderStatusService.js#L129) | Dấu phê duyệt phân biệt Staff M2 và Staff hiện hữu. Quyền hủy được kiểm trước tác động dữ liệu. | Staff được cấp quyền ngoài nhiệm vụ hoặc Staff hiện hữu mất quyền. | Đăng nhập Staff M2 và Staff hiện hữu, so sánh danh mục, duyệt và hủy đơn. |
| Cao | [addInternalAccountApproval.js · migrate · 5](../../BE/src/migrations/addInternalAccountApproval.js#L5) | Mở rộng enum và thêm cột, OTP Customer hiện hữu nhận mục đích mặc định. | OTP cũ hoặc vai trò hiện hữu hỏng sau nâng cấp. | Chạy test migration trên schema trước M2, chạy lại migration và dùng OTP đã tạo trước di trú. |
| Trung bình | [InternalRegister · 15](../../FE/my-app/src/pages/admin/internalRegisterPreview.jsx#L15) · [PendingInternalAccounts · 10](../../FE/my-app/src/components/admin/access/pendingInternalAccounts.jsx#L10) | Form và danh sách dùng hook cho request, trạng thái, chống gửi lặp và phản hồi đến muộn. | Duyệt sai hồ sơ, mất focus hoặc bỏ sót phản hồi. | Đổi hồ sơ khi đang tải, dùng Tab và Enter để xác nhận, kiểm lỗi 409. |

Câu hỏi tự review

- Thu hồi quyền khi Staff vẫn đang đăng nhập sẽ ảnh hưởng lệnh đọc và duyệt tiếp theo thế nào?
- Hai Admin duyệt cùng lúc thì điều kiện nào quyết định yêu cầu được ghi?

## 5. Phạm vi thay đổi

- Thêm BE `src/controllers/admin/internalAccountController.js`, `internalRegistrationController.js`, `src/services/admin/internalAccountService.js`, `src/validators/internalAccountValidators.js`, `src/utils/internalAccount.js`, `src/migrations/addInternalAccountApproval.js`, `tests/internalAccountApproval.test.js`, `tests/internalAccountsMigration.test.js`.
- Sửa BE `package.json`, `src/migrations/addShipperDelivery.js`, `src/models/emailVerificationCodeModel.js` và `userModel.js`, `src/routes/admin/authRoutes.js`, `deliveryAccessRoutes.js` và `shipperPreviewRoutes.js`, `src/validators/authValidators.js`, `src/middleware/rateLimiter.js`, `requireCatalogOperator.js` và `requireOrderOperator.js`, `src/controllers/admin/orderController.js`, `src/services/admin/orderService.js`, `src/services/orderStatusService.js`, `src/services/client/authService.js`, `registerService.js` và `userService.js`. Hồi quy cần bao phủ luồng Customer, quyền Staff hiện hữu, đơn hàng và migration Shipper.
- Thêm FE `src/components/admin/access/pendingInternalAccounts.jsx`, `src/hooks/admin/useInternalRegistration.js`, `usePendingInternalAccounts.js` và `tests/internalAccess.test.mjs`. Sửa `src/App.jsx`, `src/pages/admin/deliveryAccess.jsx`, `internalLogin.jsx`, `internalRegisterPreview.jsx`, `src/services/api/admin/authService.js`, `deliveryAccessService.js` và `tests/deliveryAccess.test.mjs` trong `FE/my-app/`.
- Tài liệu thuộc task gồm biên bản và kế hoạch Phân quyền Admin, Guide này, báo cáo review độc lập và liên kết từ kế hoạch xác thực ngày 2026-12-14. `package-lock.json` ở root đã có thay đổi từ lúc bắt đầu.
- Gửi OTP nội bộ dùng giới hạn theo IP và theo email tại tiến trình ứng dụng như limiter hiện có. Số lần thử sai được lưu trên mã OTP trong MySQL. Quyền duyệt hàng loạt dùng các trạng thái mà API hiện có hỗ trợ. Một đơn được duyệt đến Shipping qua thao tác riêng.

## 6. Kiểm chứng và nghiệm thu

| AC | Kết quả | Bằng chứng |
| --- | --- | --- |
| AC-01 | Đạt trong môi trường thử | Kiểm OTP sai, hết hạn, đã dùng, sai mục đích, đăng ký cạnh tranh, thiếu/sai dữ liệu, giới hạn gửi và thử mã, lỗi nhà cung cấp email giả lập, rollback khi ghi hồ sơ lỗi. Chrome kiểm gửi mã và chuyển sang chờ sau khi đăng ký. [Test OTP](../../BE/tests/internalAccountApproval.test.js#L313) · [Test FE](../../FE/my-app/tests/internalAccess.test.mjs#L40) |
| AC-02 | Đạt trong môi trường thử | HTTP kiểm Admin đang hoạt động, từ chối các vai trò khác, danh sách và chi tiết đúng trường, 403 đăng nhập chờ, duyệt đồng thời nhận 200 và 409. Chrome kiểm mở chi tiết, chuyển focus và xác nhận Staff/Shipper. [Test đọc hồ sơ](../../BE/tests/internalAccountApproval.test.js#L125) · [Test duyệt đồng thời](../../BE/tests/internalAccountApproval.test.js#L168) |
| AC-03 | Đạt trong môi trường thử | HTTP kiểm quyền duyệt đơn, phản hồi `can_cancel`, 403 ngoài quyền, thu hồi cùng phiên, quyền Staff cũ và Shipper chỉ hoàn tất đơn đã nhận. Chrome xác nhận trang đích Staff/Shipper, cấm danh mục, và thu hồi quyền duyệt ngay trong phiên đang mở. [Test Staff](../../BE/tests/internalAccountApproval.test.js#L168) · [Test Shipper](../../BE/tests/internalAccountApproval.test.js#L409) |
| AC-07 | Đạt trên Chrome | Form đăng ký và trang phê duyệt ở 390 × 844, 820 × 1180, 1440 × 900. Kiểm Tab, Enter, focus, vùng chạm từ 44 px và độ rộng tài liệu. Test FE kiểm gửi lặp, phản hồi đến muộn và xung đột duyệt. [Test FE](../../FE/my-app/tests/internalAccess.test.mjs#L112) |

- `npm test` đạt 234/234 ở BE trên MySQL cô lập và 59/59 ở FE. `node --check` đạt cho 24 tệp JavaScript BE thay đổi. `git diff --check`, `git diff --cached --check`, FE lint và build đều đạt. Build báo chunk chính trên 500 kB.
- Kiểm thủ công. Từ cổng nội bộ, đăng ký với email thử. Đăng nhập khi còn chờ để kiểm thông báo, sau đó dùng phiên Admin mở Phân quyền và chọn hồ sơ. Xác nhận vai trò, đăng nhập lại bằng tài khoản vừa duyệt và kiểm khu vực đúng vai trò.
- Ngày 2026-12-21, Sequelize kết nối được tới `localhost:3306/pj26` trên MySQL 8.4.3. Schema ứng dụng có `shipper` và `can_approve_orders`, còn thiếu `pending_internal`, `users.internal_approved_by`, `users.internal_approved_at`, `email_verification_codes.purpose` và `email_verification_codes.failed_attempts`. Lượt này chỉ đọc metadata. Test FE tập trung cho M2 đạt 5/5.
- Sau khi người dùng duyệt, xác minh đúng `pj26` và cổng `3306` rồi chạy migration M2. Đã đọc lại đủ vai trò và bốn cột, xác nhận giá trị mặc định OTP `customer` và `0`, chạy thành công truy vấn hồ sơ chờ và truy vấn trường OTP. Số bản ghi `users` và `email_verification_codes` bằng nhau trước và sau migration.
- Kiểm đầu cuối trên `pj26` với OTP do người dùng nhận qua SMTP Gmail. Gửi OTP trả 200, đăng ký hồ sơ thử trả 201, đăng nhập khi chờ trả 403 `ACCOUNT_PENDING`. Admin đọc hồ sơ và duyệt Staff có quyền duyệt đơn, đều trả 200. Hồ sơ rời danh sách chờ, dấu người và thời điểm duyệt có trong CSDL.
- Staff vừa duyệt đăng nhập thành công, đọc danh sách đơn trả 200 và API danh mục sản phẩm trả 403. Tài khoản thử ID `8` đang hoạt động với mật khẩu ngẫu nhiên. Chỉ kiểm quyền đọc trên đơn hiện hữu. Điểm bàn giao là nghiệm thu M2 trước khi chốt nghiệp vụ M3.

## M3 · Vai trò tác vụ của Staff

Ngày kiểm chứng 2026-12-21 · Worktree `feat-phan-quyen-admin` · HEAD `1a4dd91f3982ab3387b42896083b2ccad81ddae7` cùng bản chụp 42 file đã sửa hoặc thêm trước M3. Đã triển khai và kiểm chứng, chờ người dùng nghiệm thu. [Kế hoạch M3](../task-plans/2026-12-20-phan-quyen-admin-plan.md#m3--quyền-staff-theo-tác-vụ) · [Review M3](../code-reviews/2026-12-21-phan-quyen-admin-code-review.md#m3)

### 1. Điều cần biết trước khi duyệt

- Admin cấp nhiều vai trò cho Staff, gồm Đơn hàng, Sản phẩm, Danh mục, Thương hiệu, Thuộc tính biến thể, Tồn kho, Banner và Dashboard. Cấp vai trò hoặc thu hồi cập nhật quyền API, URL, trang đích và menu theo cùng quy tắc. Quản lý đơn hàng bao gồm hủy đơn theo điều kiện hiện có.
- Dashboard và Tồn kho dùng dữ liệu mẫu. Banner lưu qua cơ chế cục bộ hiện tại. Phân quyền và phê duyệt tài khoản do Admin thực hiện. Staff cũ và Staff M2 dùng chính sách hiện có đến khi Admin xác nhận chuyển từng tài khoản. Gọi API duyệt với payload M2 vẫn cấp quyền duyệt hẹp cho client cũ. API đổi cờ duyệt M2 trả `409` với Staff đã chuyển sang vai trò để tránh thay đổi ngoài ý định gọi tuyến cũ.
- Migration M3 đã kiểm trên MySQL 8.0.46 cô lập. `pj26` cần migration `npm --prefix BE run migrate:staff-task-roles` trước khi dùng backend M3. Phục hồi cần giữ cơ chế kiểm vai trò M3 để Staff đã chuyển không nhận lại quyền cũ ngoài ý muốn.

### 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Cấp quyền | Admin có thể bật hoặc tắt Duyệt đơn trên Staff | Admin chọn một hoặc nhiều vai trò lúc duyệt Staff mới. Có thể thu hồi hết với Staff đã hoạt động. | AC-04 |
| Điều hướng Staff | Menu chung của khu nội bộ | Vai trò chọn trang đích, giới hạn URL và lọc menu desktop/drawer. Khi thu hồi hết, Staff vẫn đăng nhập và thấy màn chưa có vai trò. | AC-04, AC-07 |
| Quyền máy chủ | Staff M2 chỉ duyệt đơn, Staff cũ theo guard chung | Từng API dùng vai trò tương ứng. Vai trò Đơn hàng M3 cho phép hủy theo quy tắc hiện có. Quyền M2 hẹp được giữ đến khi chuyển rõ ràng. | AC-04 |

### 3. Luồng xử lý

- Admin mở **Phân quyền** → duyệt hồ sơ hoặc tìm Staff đang có → chọn vai trò → server kiểm Admin, dữ liệu và trạng thái → lưu trong giao dịch → Staff tải quyền từ `/api/auth/me`.
- Ví dụ gán Đơn hàng và Sản phẩm. Staff đăng nhập vào Đơn hàng, có thể mở danh sách và form thêm sản phẩm. API tham chiếu cho form cho đọc thương hiệu và thuộc tính, thao tác quản trị hai nhóm đó cần vai trò tương ứng.
- Khi Admin thu hồi quyền, API ở yêu cầu kế tiếp trả `403 STAFF_TASK_FORBIDDEN`. FE nhận tín hiệu, thay lượt đọc quyền nền cũ nếu đang chờ và cập nhật route. Ví dụ thu hồi hết và tải lại trong cùng phiên sẽ tới **Chưa có vai trò tác vụ**.

### 4. Điểm mở code

| Ưu tiên | File, hàm và dòng | Lý do và cách kiểm |
| --- | --- | --- |
| Cao | [addStaffTaskRoles.js · migrate · 4](../../BE/src/migrations/addStaffTaskRoles.js#L4) · [internalAccount.js · getStaffAccessMode · 12](../../BE/src/utils/internalAccount.js#L12) | JSON nullable phân biệt quyền cũ với danh sách rỗng. Kiểm migration hai lần và tài khoản giữ nguyên quyền. |
| Cao | [deliveryAccessService.js · updateDeliveryAccess · 18](../../BE/src/services/admin/deliveryAccessService.js#L18) · [internalAccountService.js · approvePendingAccount · 24](../../BE/src/services/admin/internalAccountService.js#L24) | Kiểm và lưu nhiều vai trò cùng giao dịch. Thử mã sai, vai trò trùng, Staff tự cấp và duyệt với danh sách rỗng. |
| Cao | [requireCatalogOperator.js · requireCatalogOperator · 5](../../BE/src/middleware/requireCatalogOperator.js#L5) · [orderStatusService.js · cancelOrder · 138](../../BE/src/services/orderStatusService.js#L138) | Kiểm đúng phạm vi trước upload và tác động đơn, tồn kho hoặc lịch sử. Thử quyền đọc phụ thuộc và hủy đơn hợp lệ trên fixture. |
| Cao | [authContext.jsx · refreshMe · 39](../../FE/my-app/src/contexts/authContext.jsx#L39) · [Test phản hồi cũ · 245](../../FE/my-app/tests/internalAccess.test.mjs#L245) | Tester tìm thấy race khi lượt đọc quyền nền cũ đến sau 403. FE sửa để thay request nền và đã kiểm lại độc lập. |
| Trung bình | [staffTaskRoleForm.jsx · StaffTaskRoleForm · 4](../../FE/my-app/src/components/admin/access/staffTaskRoleForm.jsx#L4) · [adminTaskAccess.js · getAdminLanding · 32](../../FE/my-app/src/utils/adminTaskAccess.js#L32) | Xác nhận chuyển Staff cũ, điều hướng khi có nhiều vai trò hoặc rỗng. Kiểm menu, URL trực tiếp và bàn phím. |

### 5. Phạm vi diff M3

- BE thêm `src/migrations/addStaffTaskRoles.js`. Sửa `package.json`, các controller `deliveryAccessController.js`, `internalAccountController.js`, `orderController.js`, middleware `requireCatalogOperator.js`, `requireOrderOperator.js`, `userModel.js`, các route admin `brandRoutes.js`, `categoryRoutes.js`, `deliveryAccessRoutes.js`, `productRoutes.js`, `shipperPreviewRoutes.js`, `variantAttributeRoutes.js`. Logic quyền nằm ở `deliveryAccessService.js`, `internalAccountService.js`, `authService.js`, `orderStatusService.js`, `internalAccount.js` và `internalAccountValidators.js`. Test sửa `catalogAuthGuard.test.js`, `internalAccountApproval.test.js`, `internalAccountsMigration.test.js`, `orderStatusApproval.test.js`.
- FE thêm `staffTaskChoices.jsx`, `staffTaskRoleForm.jsx` và `adminTaskAccess.js`. Sửa `App.jsx`, `pendingInternalAccounts.jsx`, `headerAdmin.jsx`, `footerAdmin.jsx`, `authContext.jsx`, `useAdminAttributes.js`, `useAdminDeliveryAccess.js`, `usePendingInternalAccounts.js`, các trang `AdminDashboard.jsx`, `attributeManagement.jsx`, `bannerManagement.jsx`, `deliveryAccess.jsx`, `internalLogin.jsx`, `inventoryManagement.jsx`, các service `attributeService.js`, `deliveryAccessService.js`, `httpClient.js` và `internalAccess.test.mjs`.
- Tài liệu sửa `GLOSSARY.md`, biên bản, kế hoạch, Guide và báo cáo độc lập của task. Đã so sánh với bản chụp trước M3, trong đó có source và test M2 chưa commit. Nội dung `package-lock.json` trùng bản chụp.

### 6. Kiểm chứng và nghiệm thu

| AC | Kết quả | Bằng chứng |
| --- | --- | --- |
| AC-04 | Đạt trong môi trường thử | Chrome đăng nhập từng vai trò vào đúng trang và menu, duyệt hai vai trò, chặn URL Banner ngoài quyền, thu hồi hết rồi tải lại trong cùng phiên. BE kiểm ma trận API và phụ thuộc đọc, revocation cùng cookie, hủy có điều kiện, cùng migration chạy lại. Tester chạy lại 8 ca FE liên quan sau sửa race, đạt 8/8. |
| AC-07 | Đạt trên Chrome | Màn phê duyệt ở 390 × 844, 820 × 1180 và 1440 × 900 có tám điều khiển, vùng chạm từ 44 px, không tràn ngang. Focus đến tiêu đề hồ sơ lúc mở và trở về mục chờ lúc duyệt xong. Space/Tab thao tác được checkbox, drawer lọc đúng ở mobile/tablet. |

- Sau Orca restart, chạy mới toàn bộ BE **237/237**, FE sau bản sửa **62/62**, FE lint và build đạt, `node --check` đạt cho 33 file BE thay đổi hoặc mới so HEAD, `git diff --check` và `git diff --cached --check` đạt. Vite cảnh báo chunk chính khoảng 662 kB.
- Lỗi Chrome DevTools đã xem lại. TESTER gặp khóa thư mục profile khi mở phiên Chrome khác. Root dùng một phiên MCP và tách cookie bằng isolated context. Các lỗi `pageId` thiếu/hết hiệu lực được xử lý bằng cách lấy danh sách tab mới và truyền ID hiện hành. Lượt cũ timeout khi đổi chế độ thiết bị và chờ nút trước khi giao diện sẵn sàng. Lượt mới quan sát lớp loading của layout chặn nút lúc đầu, chờ lớp này hết và dùng các kích thước viewport ổn định. Không tái hiện lỗi giao diện sau đó.
- Lượt này kiểm trên dữ liệu thử cô lập. Chưa chạy migration M3 trên `pj26` hay retest SMTP thật. Người dùng nghiệm thu M3 trước khi tiếp tục `FUNC-ENH-012`.
