# Phỏng vấn — Phân quyền Admin

Ngày tạo 2026-12-20. Người dùng duyệt thứ tự ba mốc và cho phép triển khai M2.

## Hiện trạng

- Người dùng giao Orchestrator lập kế hoạch, điều phối FE, BE và Review/QA, kiểm tiêu chí nghiệm thu và tổng hợp báo cáo. Người dùng quyết định phê duyệt triển khai và nghiệm thu theo `AGENTS.md`.
- Màn **Phân quyền** đã tra email, cấp/thu hồi quyền duyệt đơn cho Staff và cấp vai trò Shipper cho Customer đủ điều kiện. API viết quyền đã giới hạn cho Admin đang hoạt động. Staff vẫn thấy mục Phân quyền trong sidebar dù route chỉ cho Admin. [Màn Phân quyền](../../FE/my-app/src/pages/admin/deliveryAccess.jsx) · [Route FE](../../FE/my-app/src/App.jsx#L110) · [API](../../BE/src/routes/admin/deliveryAccessRoutes.js#L9)
- Cổng đăng nhập nội bộ đã hoạt động. Trang `/admin/register` vẫn là bản xem trước ở môi trường phát triển, còn OTP, trạng thái chờ và thao tác phê duyệt chưa có. [Route FE](../../FE/my-app/src/App.jsx#L82) · [Form](../../FE/my-app/src/pages/admin/internalRegisterPreview.jsx#L31) · [API đăng nhập](../../BE/src/routes/admin/authRoutes.js#L8)

## Vòng 1 · Mục tiêu triển khai

| Phương án | Giá trị và quyết định tiếp theo |
| --- | --- |
| **M2 · Hồ sơ chờ phê duyệt** | Nhân viên tự đăng ký bằng OTP, Admin đối chiếu hồ sơ rồi cấp Staff với quyền duyệt đơn hoặc Shipper. Đề xuất ưu tiên vì đã có cổng đăng nhập và quy trình nghiệp vụ được ghi nhận. Cần xác nhận quyền Staff mới và cách giữ quyền Staff hiện hữu. |
| **M3 · Staff theo tác vụ** | API, sidebar, URL trực tiếp và trang mở sau đăng nhập phản ánh quyền được gán. Cần chọn các tác vụ và cách chuyển quyền cho Staff hiện hữu. |
| **FUNC-ENH-012 · Quản trị tài khoản đang có** | Admin xem danh sách, đổi vai trò, khóa/mở và lưu lịch sử. Cần chốt ma trận chuyển vai trò, phiên sau mở khóa và cách xử lý đơn đang có Shipper nhận. |

Yêu cầu trước đã xác nhận tự đăng ký nội bộ, dùng OTP và chờ Admin phê duyệt. Ngày 2026-12-20, người dùng chọn gộp nhiều mốc, duyệt thứ tự M2 → M3 → FUNC-ENH-012 và cho phép bắt đầu M2. Nghiệp vụ chi tiết của các mốc sau sẽ được chốt trước triển khai. [Biên bản xác thực nội bộ](2026-12-14-tach-xac-thuc-admin-customer-interview.md#vòng-2--yêu-cầu-thay-thế-đã-xác-nhận) · [Kế hoạch M2/M3](../task-plans/2026-12-14-tach-xac-thuc-admin-customer-plan.md#4-mốc-và-tiêu-chí-nghiệm-thu) · [Lộ trình FUNC-ENH-012](../TechStore_Master_Plan.xlsx)

## Vòng 2 · Quyền Staff theo tác vụ

- Người dùng đã nghiệm thu M2 và giao Orchestrator tổ chức M3 với FE, BE và TESTER. TESTER kiểm sau khi hai phần triển khai hoàn tất, đưa findings cho agent phụ trách sửa và xác minh lại trước khi Orchestrator tổng hợp nghiệm thu.
- Người dùng mở rộng đề xuất hai quyền thành **mỗi tác vụ quản trị tương ứng một vai trò**, gồm quản lý danh mục, sản phẩm, đơn hàng và các tác vụ thêm về sau. Đề xuất phân biệt vai trò tài khoản với vai trò tác vụ gắn cho Staff.
- FE, BE và TESTER xác định năm nhóm có cả màn hình quản trị và API nghiệp vụ. Phân quyền/phê duyệt tài khoản có API riêng dành cho Admin. Dashboard, Tồn kho và Banner cần phân biệt với các tác vụ đang dùng dữ liệu máy chủ.
- Người dùng đã xác nhận Admin có thể gán nhiều vai trò cho một Staff. M3 gồm tám vai trò, tính cả Dashboard, Tồn kho và Banner theo hiện trạng. Hủy đơn thuộc vai trò Quản lý đơn hàng và tuân theo điều kiện hủy hiện có. [Kế hoạch M3](../task-plans/2026-12-20-phan-quyen-admin-plan.md#m3--quyền-staff-theo-tác-vụ)

## Bàn giao

Xem phân công, trình tự triển khai và điều kiện nghiệm thu trong [kế hoạch dự thảo](../task-plans/2026-12-20-phan-quyen-admin-plan.md).
