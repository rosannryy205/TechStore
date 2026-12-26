# Kế hoạch — Phân quyền Admin

Ngày tạo 2026-12-20. Trạng thái **M2 đã được nghiệm thu. M3 đã triển khai và kiểm chứng trên môi trường thử, chờ người dùng nghiệm thu**.

Người dùng chọn gộp nhiều mốc. Đề xuất thứ tự **M2 · Hồ sơ chờ duyệt → M3 · Quyền Staff theo tác vụ → FUNC-ENH-012 · Quản trị tài khoản hiện hữu**. M2 thiết lập cách cấp quyền ban đầu và thực thi ở API. M3 mở rộng quyền và điều hướng theo cùng quy tắc. Mốc cuối dùng quy tắc đã ổn định để thay đổi vai trò, trạng thái và ghi lịch sử. [Biên bản](../interviews/2026-12-20-phan-quyen-admin-interview.md) · [Kế hoạch xác thực nội bộ](2026-12-14-tach-xac-thuc-admin-customer-plan.md) · [Lộ trình FUNC-ENH-012](../TechStore_Master_Plan.xlsx)

## M2 · Hồ sơ chờ duyệt và cấp quyền ban đầu

**Trước → sau.** `/admin/register` là bản xem trước, còn màn Phân quyền chỉ tra tài khoản đã có. Nhân viên điền họ tên, điện thoại, địa chỉ, email và mật khẩu → nhận OTP nội bộ → tạo hồ sơ chờ. Admin đang hoạt động mở mục **Chờ phê duyệt**, đối chiếu hồ sơ và chọn Staff có quyền duyệt đơn hoặc Shipper → lưu vai trò, trạng thái hoạt động, người và thời điểm duyệt trong cùng giao dịch. Ví dụ `lan.ops@example.test` được duyệt Staff thì có thể xem và duyệt đơn đến Shipping. Khi còn chờ, đăng nhập nội bộ với mật khẩu đúng trả `403` kèm thông báo chờ và không cấp cookie. [Form hiện tại](../../FE/my-app/src/pages/admin/internalRegisterPreview.jsx) · [Ranh giới giao hàng](../adr/0004-order-shipping-role-boundary.md)

| Tầng | Đề xuất triển khai |
| --- | --- |
| FE | Mở luồng thật tại `/admin/register` khi API sẵn sàng. Tái dùng `internalAuthLayout`, `PasswordInput`, `InlineAlert`, miền `pages/admin` và `deliveryAccess.jsx`. Hook quản lý gửi mã, tạo hồ sơ và phê duyệt. API service dùng `httpClient.js`. Mục mới hiển thị danh sách chờ, mở chi tiết và xác nhận người được duyệt. |
| Route và validation | Đề xuất `POST /api/admin/auth/register/send-code`, `POST /api/admin/auth/register`, `GET /api/admin/users/pending`, `GET /api/admin/users/pending/:id` và `POST /api/admin/users/pending/:id/approve`. Dùng `authValidators.js`, `requireAuth`, `requireActiveAdmin` và error handler hiện có. Danh sách dùng trường tối thiểu, chỉ chi tiết hồ sơ trả điện thoại và địa chỉ cho Admin đang hoạt động. Loại hồ sơ chờ khỏi `GET /api/users` vì serializer tuyến này trả cả hai trường. Giữ hình dạng phản hồi cũ. |
| Service và dữ liệu | Trong `registerService.js`, phân biệt OTP nội bộ và Customer theo mục đích do server chọn. Kiểm email trước khi gửi và tại lúc tạo hồ sơ. Tiêu thụ mã và tạo hồ sơ trong cùng giao dịch, giới hạn gửi và thử mã. Tái sử dụng trường hồ sơ ở `userModel.js`, bổ sung trạng thái chờ riêng, dấu phê duyệt và mục đích OTP qua migration. Hồ sơ chờ chưa có vai trò sử dụng được. |
| Quyền Staff | Nhận diện Staff đã duyệt ở M2 bằng dữ liệu do server lưu. Dùng `requireOrderOperator`, `orderStatusService` và `requireCatalogOperator` để giới hạn Staff mới vào xem đơn và duyệt đến Shipping khi có `can_approve_orders`. Từ chối hủy đơn trước khi ghi lịch sử hay gửi mail, phản ánh điều đó trong chi tiết đơn và kiểm riêng route xem trước giao hàng ở môi trường phát triển. Staff hiện hữu tiếp tục dùng chính sách đang áp dụng. Shipper làm việc theo ADR 0004. |

**Biên lỗi.** Email trùng hoặc duyệt hồ sơ đã thay đổi trả `409`. Mã sai, hết hạn, dùng lại hoặc sai mục đích không tạo hồ sơ. Lỗi ở giữa giao dịch giữ trạng thái trước đó. Thu hồi quyền duyệt có hiệu lực ở yêu cầu kế tiếp, kể cả khi Staff vẫn đang đăng nhập.

**Phục hồi.** Kiểm migration và bản chạy trước trên MySQL cô lập. Khi phục hồi, dừng gửi mã, đăng ký và phê duyệt trước. Bản phục hồi phải giữ lọc OTP theo mục đích và ràng buộc quyền của Staff đã kích hoạt. Bản M1 nguyên trạng chưa áp dụng hai ràng buộc này nên không dùng làm bản phục hồi trực tiếp sau khi đã cấp tài khoản. Giữ hồ sơ chờ ở trạng thái từ chối cấp phiên.

## M3 · Quyền Staff theo tác vụ

**Trước → sau.** Staff hiện vào dashboard qua guard cấp vai trò và thấy menu chung. Người dùng yêu cầu **mỗi tác vụ quản trị có một vai trò**, gồm danh mục, sản phẩm, đơn hàng và những tác vụ được bổ sung sau này. Đề xuất dùng danh mục vai trò tác vụ mở rộng theo phiên bản ứng dụng. `Admin`, `Staff`, `Customer` và `Shipper` vẫn là vai trò tài khoản. Admin giao vai trò tác vụ cho Staff → phiên trả vai trò hiện hành → sidebar, URL và trang đích dùng cùng quy tắc → API kiểm quyền khi xử lý.

### Danh mục đã duyệt

| Vai trò tác vụ | Trang | Nghiệp vụ đang có |
| --- | --- | --- |
| Quản lý danh mục | `/admin/products/categories` | Xem danh mục và tạo danh mục, đọc thương hiệu để chọn dữ liệu liên quan. |
| Quản lý thương hiệu | `/admin/products/brands` | Xem danh sách và thêm thương hiệu. |
| Quản lý thuộc tính biến thể | `/admin/products/attributes` | Xem và tạo thuộc tính. API hiện có thêm cập nhật, xóa và quản lý giá trị thuộc tính. |
| Quản lý sản phẩm | `/admin/products`, `/admin/product/add-product` | Xem danh sách và thêm sản phẩm. Form đọc dữ liệu danh mục, thương hiệu và thuộc tính cần thiết. |
| Quản lý đơn hàng | `/admin/orders` | Xem, duyệt và hủy theo điều kiện nghiệp vụ hiện có. Xác nhận kết quả giao hàng tiếp tục thuộc Shipper. |
| Quản lý tồn kho | `/admin/products/inventory` | Xem và thay đổi số lượng trong dữ liệu mẫu của màn hình. |
| Quản lý banner | `/admin/banners` | Sử dụng thao tác hiện có với dữ liệu trong trình duyệt. |
| Xem Dashboard | `/admin/dashboard` | Xem màn tổng quan với dữ liệu mẫu hiện có. |

Năm nhóm dùng API nghiệp vụ, ba nhóm Dashboard, Tồn kho và Banner được cấp quyền ở giao diện theo hiện trạng. Duyệt và trả lời đánh giá dùng API Admin-only. Nhóm khách hàng, bài viết, hỗ trợ, báo cáo và cài đặt có mục điều hướng nhưng thiếu route tương ứng. Phân quyền và phê duyệt tài khoản dành cho Admin. Luồng Shipper giữ ranh giới ADR 0004.

Một Staff có thể giữ nhiều vai trò tác vụ. Khi duyệt Staff mới, Admin chọn ít nhất một vai trò. Sau khi kích hoạt, Admin có thể thu hồi cả nhóm vai trò. Trang đích ưu tiên Đơn hàng, Sản phẩm, Danh mục, Thương hiệu, Thuộc tính, Tồn kho, Banner, rồi Dashboard. Staff hết vai trò thấy **Chưa được giao tác vụ** và còn phiên để đăng xuất. Staff trước M2 giữ quyền hiện tại đến khi Admin xác nhận chuyển từng tài khoản. Staff M2 giữ quyền duyệt đang có với phạm vi M2 cho đến khi được Admin gán rõ vai trò M3; Quản lý đơn hàng M3 cấp thêm quyền hủy theo quy tắc nghiệp vụ.

Ví dụ Staff chỉ có Quản lý sản phẩm xem được danh sách, mở form và chọn thương hiệu/thuộc tính. API đọc tham chiếu cho công việc này không cấp thao tác tạo hay sửa dữ liệu của nhóm khác. Khi Admin thu hồi vai trò, yêu cầu sau bị từ chối và giao diện cập nhật từ phiên quyền.

### Kiến trúc và kiểm chứng

| Tầng | Vị trí và trách nhiệm |
| --- | --- |
| FE | Dùng `authContext.jsx`, `App.jsx`, `internalLogin.jsx`, `headerAdmin.jsx` và `footerAdmin.jsx` để dùng chung quy tắc URL, menu và điểm vào. Trang `deliveryAccess.jsx` điều phối tra cứu, phê duyệt và gán vai trò. Hook và API service giữ request và cập nhật trạng thái. |
| API và phiên | `PUT /api/admin/users/:id/staff-roles` nhận `staff_task_roles` cho Staff. Xác nhận hồ sơ Staff theo M3 cần ít nhất một vai trò qua cùng trường. Phiên Staff và tra cứu trả `staff_access_mode`, `staff_task_roles` và `can_approve_orders`. Payload phê duyệt M2 vẫn cấp quyền duyệt hẹp cho client cũ. API M2 đổi cờ duyệt phục vụ Staff dùng chính sách cũ. Với Staff đã chuyển sang M3, API cũ trả 409 để Admin sửa vai trò qua tuyến M3. |
| Guard và dữ liệu | Dùng lại các guard catalog, đơn hàng và kiểm tra trong service. Migration thêm `users.staff_task_roles` là JSON nullable. `NULL` giữ chính sách cũ dựa trên dấu phê duyệt M2. Danh sách rỗng là tài khoản đã chuyển và đang có 0 vai trò. API chỉ nhận mã có trong danh mục, cập nhật trong giao dịch. Kiểm quyền theo endpoint trước upload và kiểm hủy tại service trước tác động dữ liệu. |

Kiểm API trên MySQL cô lập với từng vai trò, một tổ hợp đa vai trò, trường hợp rỗng và thu hồi trong phiên đang mở. Kiểm Staff cũ, hồ sơ duyệt mới, phụ thuộc đọc của form sản phẩm và danh mục, hủy đơn hợp lệ và từ chối trước khi ghi. FE kiểm đăng nhập, refresh, URL trực tiếp, menu, giao diện mất quyền và AC-07. TESTER chạy độc lập sau khi FE/BE bàn giao, báo findings để Orchestrator chuyển cho agent sở hữu và kiểm lại sau sửa.

Phục hồi giữ dữ liệu quyền và phiên bản API còn thực thi giới hạn M3. Quay về bản chỉ hiểu dấu phê duyệt M2 có thể cấp lại quyền rộng cho Staff cũ đã chuyển sang quyền theo tác vụ. Migration trong mốc triển khai được kiểm trên MySQL cô lập. Môi trường đang dùng dữ liệu `pj26` cần phê duyệt riêng trước khi cập nhật schema ở đó.

## FUNC-ENH-012 · Quản trị tài khoản hiện hữu

**Trước → sau.** API cũ có danh sách Admin-only và hai thao tác quyền giao hàng. Bổ sung danh sách phân trang, chi tiết cần cho thao tác, đổi vai trò và khóa/mở theo ma trận được duyệt. Ví dụ khi khóa một Shipper có đơn đang giao, hồ sơ đơn còn nguyên, các yêu cầu xác thực tiếp theo của tài khoản bị từ chối và Admin nhận thông tin đơn cần xử lý.

- FE tái dùng màn Phân quyền và mẫu `useAdminOrders` cho tải danh sách, bộ lọc, trạng thái trống/lỗi và xác nhận. BE bổ sung API ở `/api/admin/users` với allowlist cho danh sách và validator cho cập nhật. Giữ hợp đồng `/api/users`. Ghi người thực hiện, trước/sau, thời điểm và lý do cùng giao dịch thay đổi. Đối chiếu các tuyến cấp quyền hiện có để lịch sử bao phủ các thay đổi quyền trong phạm vi đã duyệt.
- Chặn tự khóa và bảo vệ Admin đang hoạt động cuối cùng cả khi yêu cầu đồng thời. Chốt ma trận chuyển vai trò và status, yêu cầu đăng nhập lại sau mở khóa, và cách xử lý đơn đã giao cho Shipper trước khi sửa BE. Đề xuất tối thiểu báo Admin danh sách đơn bị ảnh hưởng và giữ nguyên gán đơn. Chức năng phân công lại cần quyết định riêng vì source hiện chưa có thao tác này.
- Giới hạn phạm vi ở vai trò và quyền của TechStore. Dữ liệu lịch sử lưu ở server, giao diện xem lịch sử cần yêu cầu riêng. Khi phục hồi, dừng ghi từ giao diện/API của mốc và giữ dữ liệu quyền cùng lịch sử đã ghi. Việc đảo một thay đổi nghiệp vụ đi qua thao tác Admin có lưu vết.

## Tiêu chí nghiệm thu

| AC | Tiêu chí và kiểm chứng |
| --- | --- |
| AC-01 · M2 | Email trùng, OTP sai/hết hạn/sai mục đích/dùng lại và đăng ký đồng thời. Một hồ sơ được tạo, dữ liệu bắt buộc hợp lệ, số điện thoại giữ số 0 đầu. Kiểm rollback khi tạo tài khoản lỗi trên MySQL cô lập và dùng email giả lập. |
| AC-02 · M2 | Hồ sơ chờ không thể có phiên. Admin đang hoạt động mới xem chi tiết và duyệt được. Hai lần duyệt trùng chỉ thay đổi một lần, 403/404/409 hiển thị đúng. Điện thoại và địa chỉ hồ sơ chờ chỉ xuất hiện trong chi tiết, kể cả khi kiểm lại API danh sách cũ. |
| AC-03 · M2 | Staff mới chỉ xem và duyệt đến Shipping khi có quyền. API danh mục, hủy đơn và chức năng khác ngoài phạm vi trả 403 trước khi thay đổi dữ liệu. Staff hiện hữu giữ hành vi baseline. Shipper vào đúng luồng và chỉ hoàn tất đơn mình nhận. Customer đăng ký và đăng nhập bình thường. |
| AC-04 · M3 | Mỗi vai trò tác vụ được duyệt chỉ cấp nhóm công việc tương ứng và phụ thuộc đọc cần thiết. Kiểm tài khoản có vai trò rỗng, có một vai trò và các tổ hợp được duyệt. API, URL trực tiếp, sidebar và trang đích khớp quyền sau đăng nhập, refresh và thu hồi. |
| AC-05 · FUNC-ENH-012 | Chỉ Admin đang hoạt động đọc/ghi, danh sách phân trang và trả đúng allowlist. Đổi hợp lệ ghi đủ lịch sử. Thao tác sai hoặc giao dịch lỗi không tạo thay đổi nửa chừng. |
| AC-06 · FUNC-ENH-012 | Tự khóa hay thao tác làm mất Admin hoạt động cuối cùng bị từ chối. Hai yêu cầu cạnh tranh vẫn giữ ít nhất một Admin hoạt động. Phiên khi khóa/mở và đơn Shipper khớp quy tắc đã duyệt. |
| AC-07 · Mỗi mốc UI | Kiểm Chrome ở 390 × 844, 820 × 1180 và 1440 × 900. Rà Tab, Enter, focus, vùng chạm 44 px, báo lỗi, gửi lặp, phản hồi cũ và tràn ngang theo `DESIGN.md`. |

## Phân công và điểm dừng

| Người phụ trách | Trách nhiệm | Phụ thuộc |
| --- | --- | --- |
| BE | Route/validator, service, dữ liệu và migration. Bàn giao hợp đồng, ma trận API và kiểm hồi quy BE. | Kế hoạch từng mốc được duyệt. |
| FE | Route, page, hook, API service và kiểm hồi quy FE. Có thể làm song song sau khi chốt hợp đồng BE, kiểm tích hợp khi endpoint sẵn sàng. | Phê duyệt và hợp đồng của mốc. |
| Review/QA | Chuẩn bị ca kiểm, đọc diff và bằng chứng gốc theo Standards và Spec. Kiểm tích hợp và báo findings độc lập. | Chạy nghiệm thu sau khi BE và FE bàn giao cùng mốc. |
| Orchestrator | Chốt phạm vi và hợp đồng, rà toàn bộ diff, điều phối sửa findings, đối chiếu AC, lập Code Review Guide và báo cáo tổng hợp. | Báo cáo review và bằng chứng kiểm thử trước khi trình người dùng nghiệm thu. |

Mỗi mốc đi theo **duyệt → BE/FE triển khai → QA độc lập → tổng hợp và bàn giao → người dùng nghiệm thu**. Ngày 2026-12-20, người dùng duyệt thứ tự M2 → M3 → FUNC-ENH-012 và cho phép bắt đầu M2. Quy tắc nghiệp vụ M3 và FUNC-ENH-012 còn mở được trình duyệt trước mốc tương ứng.

FE và BE kiểm chứng ở hai điểm công khai của mốc M2. FE kiểm từ form đăng ký và trang Phân quyền qua HTTP. BE kiểm API đăng ký, đăng nhập và phê duyệt trên MySQL cô lập với thư giả lập. Giữ nguyên quyền truy cập của Staff hiện hữu trong các ca hồi quy.

M2 đã kiểm đủ AC-01, AC-02, AC-03 và AC-07 trong môi trường thử. Review độc lập ghi nhận hai vấn đề thông báo OTP đã được sửa và kiểm lại. Ngày 2026-12-21, người dùng duyệt áp dụng migration M2 lên `pj26` trên MySQL local. Đã chạy migration và xác minh schema. Lượt kiểm tiếp theo xác nhận OTP gửi qua SMTP Gmail, đăng ký, chặn đăng nhập khi chờ, Admin phê duyệt Staff và kiểm quyền API trên `pj26`. [Code Review Guide](../code-changes/2026-12-20-phan-quyen-admin-change-log.md) · [Review độc lập](../code-reviews/2026-12-21-phan-quyen-admin-code-review.md)

Người dùng đã nghiệm thu M2 và giao triển khai M3 theo mô hình FE, BE, TESTER. FE dùng `gpt-6.2-sol` mức `low`, BE dùng `gpt-6.2-sol` mức `medium`, TESTER dùng `gpt-6.1-terra` mức `low`. Người dùng mở rộng đề xuất hai quyền thành một vai trò cho mỗi tác vụ quản trị. Sau khi ba agent kiểm kê, người dùng xác nhận Staff có thể giữ nhiều vai trò, M3 gồm cả Dashboard, Tồn kho và Banner theo hiện trạng, và Hủy đơn thuộc vai trò Quản lý đơn hàng.

M3 đã được kiểm lại sau khi Orca khởi động lại. Tester phát hiện race cập nhật menu sau thu hồi vai trò, FE đã sửa và Tester kiểm hồi quy đạt. BE 237/237, FE 62/62, Chrome kiểm đủ tám trang đích và luồng cấp/thu hồi vai trò ở ba kích thước. [Code Review Guide M3](../code-changes/2026-12-20-phan-quyen-admin-change-log.md#m3--vai-trò-tác-vụ-của-staff) · [Review M3](../code-reviews/2026-12-21-phan-quyen-admin-code-review.md#m3)

## Baseline và bằng chứng khảo sát

- Worktree `feat-phan-quyen-admin`, nhánh `feat/phan-quyen-admin`, HEAD `1a4dd91f3982ab3387b42896083b2ccad81ddae7`. Tại đầu mốc, `package-lock.json` có thay đổi unstaged và index trống.
- `ask-matt` định tuyến qua `grill-with-docs`, `grilling` và `domain-modeling`. Cấu hình trong `docs/agents/` đã có. Ba subagent FE, BE và Review/QA khảo sát song song. Hồ sơ yêu cầu và kế hoạch dùng tài liệu trong repo.
- QA chạy 11/11 test Node thuần trong lượt khảo sát. Trước khi triển khai đã cài dependency theo lockfile và dựng MySQL 8.0.46 riêng, backend baseline đạt 227/227. Sau M2, BE đạt 234/234, FE đạt 59/59, đã kiểm Chrome ở ba kích thước và chạy migration trên cơ sở dữ liệu cô lập.
- Đầu lượt M3, HEAD vẫn là `1a4dd91f3982ab3387b42896083b2ccad81ddae7`, index trống và có 42 đường dẫn sửa hoặc thêm từ trước. Đã chụp nội dung thay đổi ngoài repo để đối chiếu diff M3, vì HEAD chưa chứa kết quả M2 mà người dùng đã nghiệm thu.
