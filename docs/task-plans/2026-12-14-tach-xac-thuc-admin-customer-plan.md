# Kế hoạch — Tách xác thực Admin và Customer

Ngày tạo **2026-12-14**. M1 đã triển khai. Phê duyệt và kết quả từ M2 được theo dõi trong [kế hoạch Phân quyền Admin](2026-12-20-phan-quyen-admin-plan.md). [Biên bản yêu cầu](../interviews/2026-12-14-tach-xac-thuc-admin-customer-interview.md) · [Code Review Guide M1](../code-changes/2026-12-14-tach-xac-thuc-admin-customer-change-log.md)

## 1. Hành vi trước và sau

| Hành vi | Hiện tại | Sau triển khai |
| --- | --- | --- |
| Đăng nhập | Form cửa hàng nhận cả bốn vai trò và chuyển trang theo vai trò. [Form](../../FE/my-app/src/auth/login.jsx#L33) | Cửa hàng chỉ nhận Customer. Cổng nội bộ đề xuất tại /admin/login, chuyển Admin và Staff vào khu quản trị và Shipper đến /shipper. Một phiên mỗi trình duyệt. |
| Đăng ký | OTP công khai tạo tài khoản Customer đang hoạt động. [Service](../../BE/src/services/client/registerService.js#L134) | Customer tiếp tục dùng luồng hiện tại. Nhân viên đăng ký ở /admin/register, xác thực email bằng OTP và được lưu ở trạng thái chờ duyệt. |
| Phân quyền | Trang phân quyền tra email, cấp quyền duyệt đơn cho Staff và chuyển tài khoản phù hợp thành Shipper. [Trang](../../FE/my-app/src/pages/admin/deliveryAccess.jsx) · [Service](../../BE/src/services/admin/deliveryAccessService.js) | Admin đang hoạt động thấy hồ sơ chờ, đối chiếu nhân sự, cấp vai trò và quyền rồi kích hoạt. Quản lý quyền của tài khoản hiện hữu tiếp tục theo quy tắc hiện hành. |
| Phạm vi Staff | Backend đã có can_approve_orders, một số API danh mục và đơn hàng hiện kiểm vai trò Staff theo nhóm rộng hơn. [Đơn hàng](../../BE/src/services/orderStatusService.js#L24) · [Danh mục](../../BE/src/middleware/requireCatalogOperator.js) | Staff theo phạm vi tác vụ được phân công. Quyền được thực thi ở API ngay khi cấp tài khoản. Menu theo quyền được làm ở mốc sau. |

## 2. Nghiệp vụ đăng ký và phê duyệt

1. Nhân viên nhập họ và tên, số điện thoại, địa chỉ liên hệ, email và mật khẩu tại /admin/register. Các trường này bắt buộc khi hoàn tất đăng ký nội bộ. Bước gửi mã chuẩn hóa email, kiểm tra trên toàn bảng users. Email đã có, kể cả email Customer, tài khoản chờ hoặc bị khóa, trả “Tài khoản đã được sử dụng” và dừng gửi mã.
2. Email chưa có được gửi OTP. Chỉ tạo tài khoản khi OTP hợp lệ cho đúng email và mục đích đăng ký nội bộ. Mã có hạn dùng, giới hạn số lần gửi/thử, lưu dạng băm và chỉ dùng một lần. Việc dùng mã và tạo tài khoản diễn ra trong cùng transaction. Kiểm lại email khi ghi, xử lý vi phạm ràng buộc duy nhất nếu Customer và nhân viên đăng ký đồng thời. [OWASP về mã xác thực gửi qua email](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html#general-security-practices)
3. Hồ sơ xuất hiện trong mục **Chờ phê duyệt** tại /admin/customers/roles. Chỉ Admin đang hoạt động được mở chi tiết họ tên, số điện thoại, địa chỉ và email để đối chiếu với hồ sơ nhân sự trước khi duyệt. OTP xác minh quyền truy cập hộp thư. Form đăng ký không nhận vai trò hoặc quyền từ người đăng ký. [NIST về đối chiếu thông tin tự khai với nguồn đáng tin cậy](https://pages.nist.gov/800-63-4/sp800-63a.html)
4. Đề xuất Admin chỉ chọn Staff hoặc Shipper ở luồng này. Staff cần một quyền công việc được hỗ trợ tại mốc đang triển khai. Shipper nhận quyền giao hàng theo luồng hiện tại. Khi xác nhận, máy chủ kiểm người duyệt, trạng thái chờ và tính hợp lệ của tổ hợp vai trò/quyền. Lưu người duyệt, thời điểm, vai trò và quyền rồi chuyển sang hoạt động trong cùng transaction.
5. Cổng đăng nhập nội bộ dùng email và mật khẩu. Đăng nhập đúng mật khẩu khi đang chờ trả 403, mã lỗi riêng và thông báo “Tài khoản chưa được phê duyệt”. Chỉ báo trạng thái sau khi kiểm mật khẩu và không phát cookie. Tài khoản hoạt động vào khu vực theo vai trò; đăng nhập hoặc thao tác sai khu vực bị từ chối ở máy chủ.

**Ví dụ.** Lan nhập lan.ops@example.test, nhận OTP và tạo tài khoản chờ. Admin xác nhận Lan phụ trách duyệt đơn, chọn Staff và bật quyền duyệt đơn. Sau khi đăng nhập, Lan thao tác được các chức năng cần cho tác vụ duyệt đơn. API thêm sản phẩm từ chối. Nếu Admin chọn Shipper, cổng nội bộ chuyển Lan đến /shipper. [OWASP về kiểm tra quyền trên từng yêu cầu](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html#validate-the-permissions-on-every-request)

Kết quả email đã được sử dụng là phản hồi tường minh theo yêu cầu. Endpoint công khai sẽ cho biết email đã có tài khoản; giới hạn tần suất và trả cùng thông báo cho mọi vai trò/trạng thái để tránh lộ thêm dữ liệu. Quy trình từ chối hoặc đóng hồ sơ sai và MFA nội bộ là các đề xuất cần chốt riêng nếu đưa vào đợt này.

## 3. Kiến trúc và file dự kiến

| Tầng | Vị trí và trách nhiệm |
| --- | --- |
| Trang | FE/my-app/src/App.jsx, trang đăng nhập/đăng ký nội bộ dưới pages/admin/, trang deliveryAccess.jsx. Trang auth ngoài layout được bảo vệ. Dùng InlineAlert và trường mật khẩu theo pattern hiện có, token của DESIGN.md, trạng thái gửi mã/lỗi/chờ, hỗ trợ bàn phím. |
| Hook và HTTP | Hook quản lý form/async, service dùng httpClient.js. authContext.jsx tiếp tục quản lý một phiên. Các màn cửa hàng chỉ dùng phiên Customer. Lỗi form không xóa phiên hợp lệ đang có. |
| Route và xác thực | Giữ POST /api/auth/login cho Customer, thêm POST /api/admin/auth/login cho cổng nội bộ. Route đăng ký nội bộ có gửi mã và hoàn tất; route danh sách chờ/phê duyệt dùng requireAuth và requireActiveAdmin. Tái sử dụng authValidators.js, authCookie.js, requireAuth.js và kiểm tra trạng thái. |
| Quyền tác vụ | Tái sử dụng can_approve_orders tại orderStatusService.js. Mốc phê duyệt kiểm API đọc/thao tác đơn cần thiết cho Staff mới, chặn hủy đơn, quản lý sản phẩm và tác vụ khác nếu thiếu quyền tương ứng. Dùng cùng quyền cho route, điểm vào và menu ở mốc sau. Kiểm riêng endpoint với quyền thêm sản phẩm và các API chỉ đọc cần cho form. Kiểm kê quyền Staff hiện hữu, giữ hành vi hợp lệ của nhóm này cho đến khi quy tắc chuyển quyền được duyệt. |
| Dữ liệu và OTP | Tái sử dụng users.name, users.phone và users.address. Backend kiểm các trường bắt buộc khi hoàn tất đăng ký nội bộ, từ chối dữ liệu trắng hoặc sai định dạng, chấp nhận tên có dấu và giữ số 0 đầu số điện thoại. Kiểm độ dài theo cột và giới hạn địa chỉ. Giữ các trường này nullable với tài khoản hiện hữu. Chỉ trả số điện thoại và địa chỉ trong chi tiết hồ sơ chờ cho Admin có quyền, giữ ngoài log và phản hồi công khai. Dùng users.email duy nhất. Đề xuất bổ sung trạng thái chờ riêng và giá trị vai trò chưa cấp quyền, phân biệt với status khóa hiện tại. Lưu dấu phê duyệt. Model emailVerificationCodeModel.js có mục đích OTP, truy vấn tạo, gửi lại và xác minh phân biệt Customer và nội bộ. Migration theo mẫu BE/src/migrations/, tái sử dụng SMTP từ emailService.js. |
| Ranh giới cửa hàng | Dùng guard Customer cho tất cả thao tác giỏ hàng, đơn mua hàng, cập nhật hồ sơ và viết/thích đánh giá. Giữ quyền đọc công khai và guard riêng cho thao tác vận hành. |

Luồng chính **Đăng ký nội bộ → email và OTP → tài khoản chờ → Admin duyệt và cấp quyền → đăng nhập nội bộ → giao diện theo vai trò**. Quyền được lấy từ hồ sơ đã duyệt khi xử lý yêu cầu. Việc ẩn menu chỉ điều chỉnh giao diện.

## 4. Mốc và tiêu chí nghiệm thu

| Mốc | Bàn giao | Kiểm chứng dự kiến |
| --- | --- | --- |
| **M1 · Giao diện và cổng đăng nhập** | Ưu tiên form đăng nhập và đăng ký nội bộ. Kiểm form đăng ký nội bộ trong môi trường kiểm thử trước khi bật luồng thật. Cổng nội bộ hoạt động cho Admin, Staff, Shipper, sau đó giới hạn cửa hàng cho Customer. | **AC-01** Ma trận bốn vai trò, sai mật khẩu, tài khoản khóa, cookie, refresh, đăng xuất và điều hướng Shipper. **AC-02** Phiên nội bộ có thể xem trang công khai, API mua hàng chỉ nhận Customer. Form được kiểm trên mobile/tablet/desktop. |
| **M2 · OTP, chờ duyệt và cấp quyền ban đầu** | Mở đăng ký thực, mục chờ duyệt trong trang phân quyền, duyệt thành Shipper hoặc Staff với quyền duyệt đơn. Áp dụng giới hạn API trước khi mở duyệt Staff mới. | **AC-03** Email trùng không gửi mã; mã sai/hết hạn/dùng lại hoặc mã Customer không tạo được tài khoản nội bộ; hai yêu cầu đồng thời chỉ tạo một tài khoản. **AC-04** Tài khoản chờ không có phiên; chỉ Admin đang hoạt động duyệt được; duyệt đồng thời chỉ thành công một lần. **AC-05** Staff mới có quyền duyệt đơn sử dụng được tác vụ được cấp, không gọi được API ngoài quyền. Shipper vào đúng khu giao hàng. |
| **M3 · Quyền Staff theo tác vụ và sidebar** | Gán các quyền bổ sung đã chốt, bắt đầu từ ví dụ thêm sản phẩm khi được duyệt. Sidebar, điểm vào đầu tiên và route phản ánh quyền, có thể mở nhiều mục theo phân công. | **AC-06** Staff chỉ duyệt đơn thấy mục duyệt đơn. Staff chỉ thêm sản phẩm thấy đúng chức năng thêm sản phẩm. Thử URL trực tiếp, API ngoài quyền, thu hồi quyền và đăng nhập lại. |

Với AC-03 và AC-04, kiểm bỏ trống từng trường hồ sơ, số điện thoại sai định dạng, số có số 0 đầu, họ tên tiếng Việt có dấu và yêu cầu xem chi tiết từ vai trò khác Admin. Kiểm giới hạn gửi/thử OTP, email gửi lỗi, quyền sau khi đổi vai trò, quyền tài khoản hiện có và quy trình Customer hiện hành. Kiểm UI dự kiến ở 390, 834 và 1440 px với focus, Enter, vùng chạm, tràn ngang và gửi lặp. Chạy lint, build, test FE/BE, node --check khi sửa JS backend và git diff --check. Cập nhật Code Review Guide từng mốc và review độc lập trước nghiệm thu cuối.

## 5. Triển khai, phục hồi và phê duyệt

- M1 phát hành frontend/backend đồng bộ sau smoke test. Nếu điều hướng hoặc phân quyền lỗi, khôi phục cặp bản trước. Giữ định dạng cookie và dữ liệu người dùng hiện hữu.
- M2 chạy migration trên DB thử nghiệm trước. Khi phải phục hồi, dừng phát mã, tạo hồ sơ mới và phê duyệt. Giữ dữ liệu đã tạo và kiểm xác nhận bản ứng dụng phục hồi vẫn từ chối cấp phiên cho tài khoản chờ. Không xóa hồ sơ hoặc đổi tài khoản chờ sang hoạt động trong bước phục hồi.
- Baseline 751e878b732bd93c32c2b94a1b60c8bd18b94489, branch UI/auth_admin. package-lock.json đã có thay đổi unstaged trước task.
- Lịch sử ngày 2026-12-14. Phương án trước dùng lời mời của Admin để khởi tạo tài khoản và đề xuất cổng riêng cho Shipper. Người dùng thay lời mời bằng tự đăng ký, gửi OTP, lưu chờ và duyệt ở trang phân quyền. Kế hoạch cập nhật đề xuất cổng nội bộ chung và dời menu theo quyền đến M3.
- Bổ sung ngày 2026-12-14 theo yêu cầu người dùng. Thu họ tên, số điện thoại và địa chỉ liên hệ để đối chiếu khi phê duyệt. Form nằm ở M1. Lưu, kiểm dữ liệu và phân quyền xem chi tiết hồ sơ nằm ở M2.
- Người dùng duyệt triển khai M1 và yêu cầu kiểm tra, chỉnh cơ sở dữ liệu nếu cần. Schema dựng từ các model hiện có trên MySQL 8 cô lập đáp ứng M1. Cơ sở dữ liệu workspace chưa xác thực được bằng cấu hình hiện có. Không phát sinh migration hoặc cập nhật dữ liệu cho M1. Dừng tại điểm nghiệm thu M1.
