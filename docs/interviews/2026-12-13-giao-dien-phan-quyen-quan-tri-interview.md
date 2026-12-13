# Phỏng vấn giao diện phân quyền quản trị

Ngày tạo 2026-12-13 · Đã duyệt kế hoạch giao diện mốc 1

## Mục tiêu

Xây dựng giao diện phân quyền trong khu vực quản trị TechStore. Cần chốt các thao tác Admin sẽ thực hiện ở mốc đầu.

## Hiện trạng đã đối chiếu

| Khu vực | Kết quả khảo sát |
| --- | --- |
| Giao diện | `/admin/customers/roles` mở trang **Quyền duyệt và giao hàng** dành cho Admin. Trang tra tài khoản bằng email, cấp hoặc thu hồi quyền duyệt đơn của Staff và cấp vai trò Shipper cho Customer đang hoạt động. [Route](../../FE/my-app/src/App.jsx#L100) · [Trang](../../FE/my-app/src/pages/admin/deliveryAccess.jsx#L38) |
| Điều hướng | Mục **Phân quyền (Roles)** có trong menu chung của Admin và Staff. Route kiểm tra vai trò khi mở trang. [Menu](../../FE/my-app/src/components/headerAdmin.jsx#L53) · [Cách dựng menu](../../FE/my-app/src/components/headerAdmin.jsx#L455) |
| Vai trò và quyền | Tài khoản có một vai trò trong `admin`, `staff`, `customer`, `shipper`. Quyền duyệt đơn được cấp riêng cho từng Staff đến Shipping. Shipper phụ trách xác nhận kết quả giao hàng. [Model](../../BE/src/models/userModel.js#L35) · [ADR 0004](../adr/0004-order-shipping-role-boundary.md#bổ-sung-quyết-định-cho-luồng-shipper--2026-12-04) |
| API hiện có | API cấp quyền hiện hỗ trợ tra email, cập nhật quyền duyệt đơn và cấp Shipper. API danh sách tài khoản hiện chỉ dành cho Admin đang hoạt động và danh sách thiếu trạng thái tài khoản, quyền duyệt đơn. [API quyền giao hàng](../../BE/src/routes/admin/deliveryAccessRoutes.js#L9) · [API danh sách](../../BE/src/routes/client/userRoutes.js#L8) · [Trường phản hồi](../../BE/src/utils/userSerializer.js#L2) |
| Lộ trình | Mục `FUNC-ENH-012` đề xuất quản lý tài khoản với danh sách, đổi vai trò theo quy tắc, khóa/mở tài khoản và ghi lịch sử thay đổi. Mốc này cần bổ sung API và dữ liệu lưu lịch sử. [TechStore Master Plan](../TechStore_Master_Plan.xlsx) |

## Vòng 1 · Phạm vi của màn hình

| Câu | Phương án | Hệ quả | Trạng thái |
| --- | --- | --- | --- |
| Q1 | A. Nâng cấp trang hiện tại theo quyền đã có | Làm lại luồng tra email, xem tài khoản và xác nhận thao tác. Tận dụng API hiện có. | Được chọn cho mốc đầu |
| Q1 | B. Xây màn quản trị tài khoản theo `FUNC-ENH-012` | Làm danh sách và quản lý vai trò/trạng thái thật, có lịch sử thay đổi. Cần chốt các chuyển đổi được phép và lập kế hoạch cho Backend, Frontend và dữ liệu. | Để chốt sau mốc giao diện |
| Q1 | C. Điều chỉnh trải nghiệm theo vai trò đang đăng nhập | Rà menu, đường dẫn và nút thao tác ở khu admin để Admin/Staff thấy đúng chức năng theo quyền hiện hành. | Ngoài đề xuất mốc đầu |

Người dùng xác nhận ngày 2026-12-13 muốn nâng cấp giao diện trước rồi mới thực hiện chức năng nghiệp vụ. Phương án đề xuất cho mốc giao diện là giữ các thao tác thật đang có và tập trung vào màn Phân quyền. Bố cục, hành vi hiển thị và kiểm chứng được trình bày trong [kế hoạch mốc giao diện](../task-plans/2026-12-13-giao-dien-phan-quyen-quan-tri-plan.md).

## Vòng 2 · Chốt thiết kế và phạm vi triển khai

- **Q2 đã được duyệt ngày 2026-12-13.** Áp dụng mẫu thẻ tiện ích và ô tìm kiếm của `DESIGN.md` cho màn hiện tại. Đặt vùng tra email bên cạnh thông tin tài khoản khi vùng nội dung đủ rộng, xếp dọc khi hẹp. Giữ xác nhận tại chỗ cho thao tác cấp vai trò Shipper.
- Khi đọc kết quả, phân biệt vai trò, trạng thái tài khoản và quyền duyệt đơn. Staff đã khóa vẫn có thể được Admin cấp hoặc thu hồi quyền duyệt theo hành vi hiện tại. Customer đã khóa không có thao tác cấp vai trò Shipper. [Trang hiện tại](../../FE/my-app/src/pages/admin/deliveryAccess.jsx#L54) · [Quy tắc backend](../../BE/src/services/admin/deliveryAccessService.js#L18) · [Thuật ngữ hiện có](../../GLOSSARY.md)

## Ranh giới bàn giao

- Baseline tại worktree `thiet-ke-giao-dien-phan-quyen`, nhánh `UI/giao-dien-phan-quyen`, HEAD `ed7b6175d580ff0ac9beea629ea1c58e581c6fda`. `package-lock.json` có một thay đổi unstaged từ trước.
- Đã khảo sát source, tài liệu thiết kế và lộ trình. Người dùng duyệt triển khai mốc giao diện theo `DESIGN.md`. Phạm vi chức năng nghiệp vụ sẽ được chốt sau khi xem giao diện.
