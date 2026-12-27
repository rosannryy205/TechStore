# Code Review Guide — Nâng cấp giao diện phân quyền quản trị

Ngày tạo 2026-12-13 | Mốc 1 và phần refactor | [Plan](../task-plans/2026-12-13-giao-dien-phan-quyen-quan-tri-plan.md) | HEAD `ed7b6175d580ff0ac9beea629ea1c58e581c6fda` | Worktree `thiet-ke-giao-dien-phan-quyen`, nhánh `UI/giao-dien-phan-quyen`.

Trạng thái **Đã triển khai · Chờ người dùng nghiệm thu**.

## 1. Điều cần biết trước khi duyệt

- Trang `/admin/customers/roles` chia vùng tra cứu email và thông tin tài khoản thành hai thẻ. Vai trò, trạng thái tài khoản và quyền duyệt được trình bày riêng. Bước xác nhận cấp Shipper nêu rõ email và vai trò sau cập nhật.
- Trình duyệt dùng dữ liệu và phản hồi API mô phỏng. Phần đã kiểm gồm Chrome và thao tác bàn phím. Còn bước nghiệm thu trên backend thực và bằng trình đọc màn hình nếu cần kiểm khả năng đọc thông báo.
- Sau bàn giao ban đầu, người dùng yêu cầu sửa mục được tô trong sidebar. Khi mở route phân quyền, **Phân quyền (Roles)** được tô và có `aria-current="page"`. [HeaderAdmin](../../FE/my-app/src/components/headerAdmin.jsx#L453)
- Sau PR #31, sidebar lọc mục **Đánh giá sản phẩm** qua `canAccessAdminPath`. Admin thấy mục này và vào `/admin/comments`. Staff legacy không thấy mục. [Bộ lọc sidebar](../../FE/my-app/src/components/headerAdmin.jsx#L442) · [Đồng bộ API · M5](2026-12-26-dong-bo-api-change-log.md#mốc-5--màn-hình-đánh-giá-trong-khu-quản-trị)
- Phần refactor đã tách trạng thái và lời gọi service sang `useAdminDeliveryAccess`. Page điều phối form, hiển thị và focus. Phản hồi đến sau khi rời trang được bỏ qua ở tầng hook. [Hook](../../FE/my-app/src/hooks/admin/useAdminDeliveryAccess.js#L4)
- [Review độc lập](../code-reviews/2026-12-13-giao-dien-phan-quyen-quan-tri-code-review.md) đã hoàn tất cho giao diện ban đầu và phần refactor. Phần bổ sung sidebar đã được tự review như một sửa lỗi hiển thị cục bộ.

## 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Tra email | Form và kết quả chung một khung. Vai trò hiển thị bằng mã. | Hai vùng rõ ràng. Hiển thị nhãn vai trò, trạng thái ban đầu, đang tìm, 404 và lỗi tra cứu. | AC-01 |
| Tác vụ phân quyền | Staff cấp hoặc thu hồi trực tiếp. Customer đang hoạt động có xác nhận cấp Shipper. Lỗi hiển thị cạnh form tra cứu. | Giữ các bước và điều kiện nghiệp vụ. Xác nhận Shipper nêu email, lỗi cập nhật hiển thị ở thẻ tài khoản và vẫn có thể thử lại. | AC-02 |
| Bố cục | Khung giữa trang. | Thẻ trắng viền mảnh trên nền `canvas-parchment`, hai cột khi vùng nội dung đủ rộng, một cột khi hẹp. Điều khiển chính đạt ít nhất 44 × 44 px. | AC-03 |
| Route và API | Route dành cho Admin, ba tác vụ có API hiện hành. | Luồng dùng route và `deliveryAccessService` hiện hành. | AC-04 |
| Mục sidebar được tô | `Danh sách khách hàng` khớp tiền tố của đường dẫn phân quyền. | Mục **Phân quyền (Roles)** được chọn. **Danh sách khách hàng** khớp đường dẫn của mục đó. | AC-05 |
| Phân tầng | Page vừa điều phối yêu cầu vừa xử lý DOM. | Hook quản lý dữ liệu, yêu cầu và xác nhận. Page điều phối form, focus và hiển thị. | AC-06, AC-07 |

## 3. Luồng xử lý

- Tra cứu → `handleFind` ở page → `findAccount` trong hook → `deliveryAccessService.find(email)` → page nhận kết quả và đưa focus đến tiêu đề. Bắt đầu lần tra cứu mới sẽ xóa tài khoản và xác nhận trước đó.
- Ví dụ thành công. `linh@example.test` là Staff chưa có quyền → **Cấp quyền duyệt đơn** → PUT gửi `can_approve_orders: true` → UI hiển thị quyền đã cấp theo phản hồi API.
- Ví dụ lỗi. PUT thu hồi trả 409 → giữ thông tin quyền đang hiển thị, đưa lỗi đến thẻ tài khoản và giữ focus ở nút thu hồi để có thể thử lại. Tra email trả 404 → thẻ báo không tìm thấy và focus về ô email.

## 4. Thứ tự mở code

| Ưu tiên | File, hàm và dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | [FE/my-app/src/hooks/admin/useAdminDeliveryAccess.js · runRequest · 16](../../FE/my-app/src/hooks/admin/useAdminDeliveryAccess.js#L16) | Chặn yêu cầu trùng, đặt lại kết quả khi tra tiếp, giữ kết quả khi cập nhật lỗi và bỏ qua phản hồi sau khi rời trang. | Thao tác nhầm tài khoản hoặc gửi lại trong lúc chờ. | Làm chậm API, bấm lặp, rời trang khi chờ hoặc thử email không tồn tại. |
| Cao | [FE/my-app/src/hooks/admin/useAdminDeliveryAccess.js · toggleApproval · 51](../../FE/my-app/src/hooks/admin/useAdminDeliveryAccess.js#L51) và [grantShipper · 60](../../FE/my-app/src/hooks/admin/useAdminDeliveryAccess.js#L60) | Gửi đúng ID, giá trị quyền và tác vụ. [Page dòng 164](../../FE/my-app/src/pages/admin/deliveryAccess.jsx#L164) hiển thị thao tác Shipper cho Customer đang hoạt động. | Cấp sai quyền hoặc cấp Shipper trước khi xác nhận. | Xem request PUT. Hủy xác nhận rồi kiểm không phát sinh PUT. |
| Vừa | [FE/my-app/src/pages/admin/deliveryAccess.jsx · DeliveryAccess · 32](../../FE/my-app/src/pages/admin/deliveryAccess.jsx#L32), [103](../../FE/my-app/src/pages/admin/deliveryAccess.jsx#L103), [193](../../FE/my-app/src/pages/admin/deliveryAccess.jsx#L193) | Điều hướng focus, chuyển số cột theo chiều rộng nội dung, giữ vùng thông báo cập nhật cố định. | Mất focus, tràn ngang hoặc bỏ sót cập nhật trạng thái. | Dùng Tab, Enter và xem email dài ở màn 390 px. |
| Vừa | [FE/my-app/tests/deliveryAccess.test.mjs · test hồi quy · 7](../../FE/my-app/tests/deliveryAccess.test.mjs#L7) | Mô phỏng tra 404 khi đang xem xác nhận cấp Shipper của tài khoản cũ. | Xác nhận cũ còn có thể thao tác sau khi tra lại. | Chạy `node --test tests/deliveryAccess.test.mjs` trong `FE/my-app`. |
| Vừa | [FE/my-app/src/components/headerAdmin.jsx · HeaderAdmin · 453](../../FE/my-app/src/components/headerAdmin.jsx#L453) và [SidebarItem · 397](../../FE/my-app/src/components/headerAdmin.jsx#L397) | Giới hạn cách khớp cho mục Danh sách khách hàng và đánh dấu mục con đang được tô bằng `aria-current`. | Tô sai mục khi mở phân quyền hoặc quay lại trang trước. | Mở `/admin/customers/roles` và so sánh với `/admin/customers`. |

- Câu hỏi tự review. Nếu đang xác nhận cấp Shipper rồi gửi một email khác, lúc API chưa trả thì màn hình hiển thị gì? Staff đã khóa và Customer đã khóa thấy các thao tác nào?

## 5. Phạm vi thay đổi

- Sửa `FE/my-app/src/pages/admin/deliveryAccess.jsx` cho giao diện, phản hồi và focus. Thêm `FE/my-app/tests/deliveryAccess.test.mjs` cho hồi quy AC-04.
- Sửa `FE/my-app/src/components/headerAdmin.jsx` cho trạng thái chọn của sidebar theo yêu cầu bổ sung ngày 2026-12-13. Phạm vi cũ chỉ gồm trang phân quyền. Phạm vi mới có thêm AC-05 vì mục Danh sách khách hàng tô nhầm.
- Sửa biên bản phỏng vấn và plan cùng task để ghi nhận duyệt mốc 1. Thêm Code Review Guide này và báo cáo review độc lập trong `docs/code-reviews/`.
- Sau khi người dùng duyệt refactor ngày 2026-12-13, thêm `FE/my-app/src/hooks/admin/useAdminDeliveryAccess.js`, sửa phần điều phối của `deliveryAccess.jsx` và cập nhật plan, Guide cùng báo cáo review. Baseline của refactor đã có diff giao diện và sidebar, test cùng tài liệu từ mốc 1. File sidebar, test hiện có và phần thay đổi sẵn của `package-lock.json` khớp bản nền của refactor.
- `InlineAlert`, `deliveryAccessService`, route, backend và DB được sử dụng theo contract hiện hành. Kiểm lại route Admin/Staff và request PUT từ UI. Phần frontend truyền ID của tài khoản tra được, còn backend thực thi quyền và điều kiện cập nhật.
- `package-lock.json` có một thay đổi unstaged từ trước. Biên bản và plan đã có ở dạng untracked tại đầu mốc. Trang phân quyền, test và review độc lập đã có ở đầu phần bổ sung sidebar.

## 6. Kiểm chứng và nghiệm thu

| AC | Kết quả | Bằng chứng |
| --- | --- | --- |
| AC-01 | Đạt với API mô phỏng | Chrome chạy tra bằng Enter, email sai định dạng, đang tìm, kết quả, 404 và lỗi mạng. Test JSDOM kiểm xóa kết quả cũ, vùng thông báo và focus sau 404. |
| AC-02 | Đạt với API mô phỏng | Chrome cấp và thu hồi quyền, thử lỗi 409 và thử lại, chặn gửi lặp, thử Staff khóa, chế độ chỉ đọc, hủy và xác nhận Shipper. Review độc lập thử lỗi khi cấp Shipper. |
| AC-03 | Đạt trên Chrome | 390 × 844 và 820 × 1180 xếp dọc, 1440 × 900 hai cột. Kiểm email dài, cuộn dọc, không tràn ngang, vùng chạm từ 44 px, focus, Tab và Enter. Ảnh được chụp khi lớp tải trang đã đóng. |
| AC-04 | Đạt trong phạm vi kiểm | Diff giữ nguyên route và API. Chrome mô phỏng phiên Admin truy cập được và phiên Staff được chuyển về `/`. Test kiểm phương thức và dữ liệu PUT từ giao diện. |
| AC-05 | Đạt trên Chrome | Kiểm trạng thái tô và `aria-current` tại 390 × 844, 820 × 1180, 1440 × 900. Mở trực tiếp, mở từ sidebar, Back, thử URL có dấu `/` cuối và query, kiểm cả hai mục lân cận. |
| AC-06 | Đạt | Rà diff so với bản sẵn ở đầu refactor. Page gọi hook, hook gọi service. Lint, build và review độc lập đạt. |
| AC-07 | Đạt với API mô phỏng | Chạy lại 46 test frontend và Chrome tại ba kích thước. Kiểm 404, lỗi 409/503, giữ focus khi lỗi, chặn gửi lặp, hủy xác nhận, tra mới sau khi rời trang và mục chọn sidebar đúng. Phản hồi tra cũ trả sau kết quả mới không ghi đè dữ liệu đang hiển thị. |

- Trong `FE/my-app`, `npm run lint` đạt, `npm run build` đạt với cảnh báo chunk chính vượt 500 kB, `npm test` đạt 46/46. `git diff --check` và `git diff --cached --check` đạt. Mốc chỉ sửa JavaScript frontend.
- Chrome chạy tại `http://127.0.0.1:5179/admin/customers/roles` qua Playwright. Đã kiểm URL, tiêu đề, nội dung được render, trạng thái không có lỗi Vite và console. Các lỗi tài nguyên 404, 409 và lỗi mạng là trường hợp mô phỏng có chủ đích.
- Tự kiểm trên môi trường có backend. Đăng nhập Admin, tra một tài khoản Staff thử, kiểm vai trò và trạng thái rồi thao tác với tài khoản thử theo AC-02.
- Kiểm còn thiếu gồm backend thật và trình đọc màn hình. Điểm dừng là nghiệm thu phần refactor của mốc 1.
