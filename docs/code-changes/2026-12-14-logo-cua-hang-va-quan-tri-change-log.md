# Code Review Guide — Logo cửa hàng và quản trị

Ngày tạo: 2026-12-14 | Mốc: Đổi logo trong giao diện | Plan: chỉnh UI cục bộ theo [`DESIGN.md`](../../DESIGN.md) | Baseline: `751e878b732bd93c32c2b94a1b60c8bd18b94489` cùng diff M1 có sẵn | Worktree: `TechStore/UI-auth_admin` | Branch: `UI/auth_admin`

Trạng thái: Đã triển khai, chờ người dùng nghiệm thu.

## 1. Điều cần biết trước khi duyệt

- Cửa hàng dùng chữ T nét xanh trên nền sáng. Khu quản trị dùng biểu tượng lưới trên nền đen than và chữ **Admin**. Cổng nội bộ, topbar, sidebar và footer dùng cùng một nhận diện quản trị.
- Màu và chữ theo `DESIGN.md`. Thay đổi nằm trong các thành phần trình bày logo.

## 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Nhận diện khu vực | Hai header dùng chung tia sét. Cổng nội bộ chỉ ghi TechStore. | Cửa hàng và quản trị dùng hai biểu tượng riêng. Nhãn Admin thấy được trên mobile. | AC-01 |
| Điều hướng logo | Logo cửa hàng dẫn về `/`. Logo quản trị dẫn về dashboard. | Đường dẫn giữ theo khu vực, link có vùng chạm tối thiểu 44 px và viền focus xanh. | AC-02 |

## 3. Luồng xử lý

- Header chọn thành phần thương hiệu theo khu vực đang render. Sidebar thu gọn chỉ hiển thị biểu tượng lưới của Admin. Cổng nội bộ dùng bản chữ cho nền sáng.
- Ví dụ kiểm tra: Tab đến logo cửa hàng ở `/contact`, nhấn Enter để về `/`. Mở hoặc thu gọn sidebar và kiểm biểu tượng vẫn đúng vai trò giao diện.

## 4. Mở code theo thứ tự này

| Ưu tiên | File:hàm:dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | `FE/my-app/src/components/common/techStoreBrand.jsx:TechStoreBrand:3` · `TechStoreAdminBrand:27` | Hai nhận diện dùng cùng tên, kiểu chữ và bảng màu. Icon trang trí nằm ngoài tên đọc của liên kết. | Nhầm khu vực hoặc chữ kém rõ trên nền sáng/tối. | So sánh topbar cửa hàng, topbar quản trị và `/admin/login`. |
| Vừa | [headerAdmin.jsx · HeaderAdmin](../../FE/my-app/src/components/headerAdmin.jsx#L426) | Dùng lại nhãn và biểu tượng trong topbar, drawer và sidebar thu gọn. | Mất nhận diện hoặc logo lấn nút điều hướng trên mobile. | Mở drawer ở 390 px và thu gọn sidebar ở desktop. |

## 5. Phạm vi thay đổi

- **Thêm** `FE/my-app/src/components/common/techStoreBrand.jsx`.
- **Sửa** `FE/my-app/src/components/header.jsx`, `headerAdmin.jsx`, `footerAdmin.jsx` và `admin/auth/internalAuthLayout.jsx` tại phần logo. Các thay đổi xác thực M1 trong cùng worktree là baseline của lượt này.

## 6. Kiểm chứng và nghiệm thu

- `npm run lint`, `npm run build`, `npm test` (49/49) và `git diff --check` đã qua. Build có cảnh báo kích thước chunk trước đó.
- AC-01 và AC-02 đạt trên Chrome/Playwright tại 390×900, 834×900 và 1440×900, với phản hồi phiên giả lập cho cửa hàng và Admin. Đã kiểm logo, vùng chạm, focus bàn phím, link, drawer và sidebar thu gọn. Ảnh kiểm chứng ở thư mục tạm `techstore-logo-qa` ngoài repository.
- Điểm dừng: người dùng xem mẫu logo và nghiệm thu thay đổi giao diện.
