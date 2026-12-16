# Phỏng vấn yêu cầu — Tách xác thực Admin và Customer

Ngày tạo: 2026-12-14. Trạng thái: Đã nhận yêu cầu đăng ký qua OTP và phê duyệt, chờ duyệt kế hoạch cập nhật.

## Yêu cầu đã xác nhận

- Tách giao diện đăng ký, đăng nhập khu quản trị khỏi giao diện dành cho Customer. Ưu tiên giao diện quản trị trong mốc đầu.
- Chỉ tài khoản có vai trò `customer` được đăng nhập qua khu mua hàng. Tài khoản `customer` bị từ chối khi đăng nhập vào khu quản trị.
- Ngày 2026-12-14, người dùng đồng ý cả ba đề xuất. Admin đang hoạt động cấp lời mời đăng ký quản trị. `admin` và `staff` dùng `/admin/login`, `shipper` dùng `/shipper/login`. Mỗi trình duyệt dùng một phiên. Admin có thể xem cửa hàng công khai như khách, các thao tác mua hàng cần quyền Customer ở giao diện và API.

## Hiện trạng

- Form đăng nhập trên cửa hàng gọi `/api/auth/login` cho cả bốn vai trò. Form chuyển `admin` và `staff` đến `/admin/dashboard`, `shipper` đến `/shipper`. Backend kiểm mật khẩu và trạng thái tài khoản trước khi phát phiên. [Form](../../FE/my-app/src/auth/login.jsx#L33) · [Service](../../BE/src/services/client/authService.js#L21)
- `App.jsx` đặt một `AuthProvider` trên toàn bộ route. `RequireAdmin` cho `admin` và `staff` vào khu quản trị. `/shipper` có guard riêng. [Router](../../FE/my-app/src/App.jsx#L37) · [ADR 0001](../adr/0001-frontend-architecture-and-conventions.md) · [ADR 0004](../adr/0004-order-shipping-role-boundary.md)
- Đăng ký công khai qua OTP tạo tài khoản có vai trò mặc định `customer`. Chưa thấy luồng ứng dụng cấp tài khoản `admin` hoặc `staff` mới. [Service đăng ký](../../BE/src/services/client/registerService.js#L134) · [Model](../../BE/src/models/userModel.js#L35)
- Guard của API giỏ hàng và đơn hàng phía mua hàng hiện từ chối `shipper`. Nếu yêu cầu tách áp dụng cả khi tài khoản quản trị đã có phiên, phạm vi cần bao gồm các màn và API yêu cầu quyền Customer. [Guard mua hàng](../../BE/src/middleware/requireShoppingAccount.js#L1)

## Vòng 1 — Các phương án đã thảo luận trước khi đổi yêu cầu

| Câu hỏi | Đề xuất | Hệ quả |
| --- | --- | --- |
| Q1. Ai được tạo tài khoản quản trị? | Admin đang hoạt động gửi lời mời. Người nhận dùng trang đăng ký riêng để thiết lập mật khẩu cho email và vai trò đã được cấp. | Người dùng tự hoàn tất đăng ký sau khi được cấp quyền. Phương án khác là Admin tạo tài khoản trực tiếp trong khu quản trị. |
| Q2. Staff và Shipper đi qua cổng nào? | Admin và Staff đăng nhập tại `/admin/login`, giữ quyền theo vai trò hiện tại. Shipper đăng nhập tại `/shipper/login`. | Shipper cần cổng mới khả dụng trước khi cửa hàng giới hạn đăng nhập cho Customer. Nếu chỉ cho `admin` vào `/admin/login`, cần chốt nơi Staff đăng nhập và cập nhật quyết định tại ADR 0001. |
| Q3. Tách đến đâu khi đã có phiên? | Một phiên mỗi trình duyệt ở mốc đầu. Admin có thể xem trang công khai của cửa hàng như khách. Hồ sơ, giỏ hàng, đơn mua hàng và thao tác khác cần quyền Customer được kiểm tra theo vai trò ở cả giao diện và API. | Hai vai trò đăng nhập song song trong cùng trình duyệt cần thiết kế quản lý phiên riêng và làm rõ hành vi đăng xuất. |

## Vòng 2 — Yêu cầu thay thế đã xác nhận

- Ngày 2026-12-14, người dùng thay luồng lời mời bằng tự đăng ký qua OTP và phê duyệt sau. Nhân viên nhập email bắt buộc. Email đã có trong hệ thống bị từ chối với “Tài khoản đã được sử dụng”. Email chưa dùng được gửi OTP để xác minh quyền truy cập hộp thư.
- Hoàn tất đăng ký lưu hồ sơ chờ phê duyệt. Trang phân quyền hiển thị hồ sơ cho Admin phê duyệt và gán vai trò/quyền. Đăng nhập đúng thông tin khi đang chờ báo “Tài khoản chưa được phê duyệt”. Sau khi duyệt, Shipper vào giao diện giao hàng, Staff vào khu quản trị.
- Bổ sung họ và tên, số điện thoại và địa chỉ liên hệ bắt buộc ở đăng ký nội bộ. Admin đối chiếu các trường tự khai với hồ sơ nhân sự khi duyệt. Đề xuất tiếp tục dùng email và mật khẩu khi đăng nhập.
- Menu của Staff phản ánh tác vụ đã được phân công, ví dụ duyệt đơn hoặc thêm sản phẩm. Điều chỉnh sidebar có thể triển khai ở mốc sau. Giữ một phiên mỗi trình duyệt và quyền Customer-only cho khu mua hàng.
- Đề xuất dùng một cổng đăng nhập nội bộ để điều hướng theo vai trò, chỉ duyệt Staff hoặc Shipper qua hồ sơ nhân viên, và áp dụng giới hạn quyền ở API trước khi mở cấp tài khoản.

## Ranh giới bàn giao đề xuất

- Mốc đầu ưu tiên giao diện đăng nhập và đăng ký quản trị theo `DESIGN.md`. Trước khi áp dụng điều kiện chỉ cho Customer ở cửa hàng, kiểm tra các cổng thay thế đã hoạt động cho các vai trò hiện dùng form chung.
- Cách vận hành OTP và phê duyệt, tác động đến phiên hiện có, kiểm thử hồi quy và cách phục hồi được đề xuất trong [kế hoạch triển khai](../task-plans/2026-12-14-tach-xac-thuc-admin-customer-plan.md) để người dùng duyệt theo mục 1.2 của `AGENTS.md`.
