# Kế hoạch nâng cấp giao diện phân quyền quản trị

Ngày tạo 2026-12-13 · Mốc 1 · Đã triển khai, chờ nghiệm thu

## Mục tiêu và hiện trạng

Giúp Admin tìm đúng tài khoản, nhận biết vai trò, trạng thái và quyền duyệt đơn trước khi thao tác. Người dùng chốt nâng cấp giao diện trước và thực hiện chức năng nghiệp vụ sau. [Biên bản phỏng vấn](../interviews/2026-12-13-giao-dien-phan-quyen-quan-tri-interview.md)

| Hành vi | Hiện tại | Đề xuất mốc 1 |
| --- | --- | --- |
| Tìm và đọc kết quả | Một khung chứa form và kết quả khi có dữ liệu. Vai trò hiển thị bằng mã như `staff`. | Tách vùng tìm theo email và vùng thông tin tài khoản. Hiển thị nhãn vai trò và trạng thái bằng chữ. Có hướng dẫn ngắn lúc chưa tìm, báo đang tìm và báo không tìm thấy. |
| Thao tác quyền | Staff có nút cấp hoặc thu hồi quyền duyệt đơn. Customer đang hoạt động có xác nhận cấp Shipper tại chỗ. | Đặt thao tác cạnh trạng thái quyền, hiển thị rõ tài khoản đang được xử lý. Giữ số bước và điều kiện hiện tại cho từng thao tác. |
| Lỗi khi thao tác | Thông báo lỗi chung cạnh form tìm kiếm. | Báo lỗi tìm kiếm cạnh form và lỗi cập nhật cạnh quyền đang sửa. Hiển thị lại trạng thái quyền theo phản hồi thành công của máy chủ. |
| Thiết bị | Nội dung trong một khung giữa trang. | Bố cục hai vùng cạnh nhau khi đủ rộng và xếp dọc trên mobile/tablet. Email dài xuống dòng. Vùng chạm chính tối thiểu 44 × 44 px. |

## Phạm vi và quy tắc nghiệp vụ

- Phạm vi ban đầu của mốc 1 là trang `DeliveryAccess` tại `/admin/customers/roles`. Route, menu, API, schema và quyền truy cập ngoài trang nằm ngoài phạm vi ban đầu. Người dùng sau đó bổ sung yêu cầu về trạng thái chọn của sidebar tại AC-05. [Route](../../FE/my-app/src/App.jsx#L100) · [Trang](../../FE/my-app/src/pages/admin/deliveryAccess.jsx#L32)
- Giữ tra email, cấp/thu hồi quyền duyệt cho Staff ở cả hai trạng thái tài khoản và cấp vai trò Shipper cho Customer đang hoạt động sau xác nhận. Kết quả là Admin, Shipper hoặc Customer đã khóa chỉ hiển thị thông tin tài khoản. Khi hiển thị Staff đã khóa, tách nhãn trạng thái tài khoản khỏi trạng thái cấp quyền để người xem phân biệt hai thông tin này. [Service frontend](../../FE/my-app/src/services/api/admin/deliveryAccessService.js#L5) · [Quy tắc backend](../../BE/src/services/admin/deliveryAccessService.js#L12)
- Mốc nghiệp vụ được chốt riêng sau khi người dùng xem mốc 1. Danh sách tài khoản, đổi vai trò tổng quát, khóa/mở và lịch sử thay đổi thuộc phạm vi cần chốt ở mốc đó.

## Luồng đề xuất

- Admin nhập `linh@example.test` → bấm **Tìm tài khoản** hoặc Enter → ứng dụng tra email bằng API hiện tại → kết quả Staff đang hoạt động, chưa được cấp quyền duyệt xuất hiện bên cạnh form hoặc bên dưới trên màn hình hẹp.
- Admin bấm **Cấp quyền duyệt đơn** → hiện trạng thái đang lưu và chặn gửi lại → khi API thành công, hiển thị đã được cấp quyền cùng nút thu hồi. Khi API thất bại, giữ thông tin quyền đang hiển thị và báo lỗi ở vùng thao tác để Admin có thể thử lại.
- Với Customer đang hoạt động, Admin bấm **Cấp vai trò Shipper** → thấy tài khoản và tác động của thao tác → chọn **Quay lại** hoặc xác nhận. API cấp Shipper chỉ được gọi khi xác nhận. Khi tra email trả về 404, màn báo không tìm thấy và không hiển thị thao tác cho kết quả cũ.

## Triển khai, tác động và phục hồi

- `FE/my-app/src/pages/admin/deliveryAccess.jsx` (`DeliveryAccess`, `handleFind`, `handleRequest`) là file nguồn dự kiến sửa. Tái sử dụng `deliveryAccessService` và xác nhận tại chỗ. Có thể dùng `InlineAlert` cho phản hồi tại nơi thao tác. Giữ logic nghiệp vụ ở backend.
- Dùng layout admin và Tailwind. Áp dụng nền `canvas-parchment`, thẻ `store-utility-card` trắng với viền `hairline` và bo 18 px, ô email theo `search-input`, nút chính theo `button-primary` và viền focus theo `primary-focus`. Dùng chuỗi font SF Pro và font hệ thống trong `DESIGN.md` cho trang này vì hằng typography hiện tại trỏ tới Outfit. Kiểm tra focus khi mở và đóng xác nhận. [Quy chuẩn thiết kế](../../DESIGN.md#components) · [Typography hiện có](../../FE/my-app/src/constants/typography.js#L1)
- Rủi ro chính là thao tác nhầm tài khoản khi đổi kết quả hoặc gửi nhiều lần trong lúc đang lưu. Xóa kết quả và xác nhận cũ khi bắt đầu tra tiếp, giữ ngữ cảnh tài khoản ở bước xác nhận và khóa các nút liên quan trong lúc gửi. Kiểm tra bằng phản hồi chậm và lỗi từ API mô phỏng.
- Khi cần hoàn nguyên giao diện, phục hồi phần diff của trang về baseline. Mốc này không cần migration, và hoàn nguyên giao diện không đảo các cập nhật quyền hợp lệ đã được Admin thực hiện qua API hiện có.

## Tiêu chí nghiệm thu và kiểm chứng dự kiến

| AC | Tiêu chí | Kiểm chứng dự kiến |
| --- | --- | --- |
| AC-01 | Admin tra email và đọc được tài khoản, vai trò và trạng thái. Trạng thái ban đầu, đang tải, không tìm thấy và lỗi được phân biệt. | Mở route admin với dữ liệu thử, thử email đúng, email sai định dạng, 404 và mạng lỗi. Kiểm tra tra lần hai xóa kết quả cũ. |
| AC-02 | Luồng cấp/thu hồi quyền duyệt của Staff và cấp Shipper sau xác nhận vẫn gọi đúng API. | Thử với Staff đang hoạt động, Staff đã khóa và Customer đang hoạt động. Kiểm tra hủy xác nhận, bấm lặp khi đang lưu, phản hồi thất bại và màn chỉ đọc cho Admin, Shipper và Customer đã khóa. |
| AC-03 | Bố cục hoạt động ở 390 × 844, 820 × 1180 và 1440 × 900. | Mở giao diện trong trình duyệt, kiểm email dài, tràn ngang, cuộn, vùng chạm, trạng thái focus, Tab và Enter. |
| AC-04 | Quyền truy cập trang và hợp đồng API được giữ nguyên. | Rà diff và kiểm tra Admin mở được route, Staff bị chặn khi mở trực tiếp. Chạy lint, build và test frontend hiện có, bổ sung một kiểm tra tự động cho nhánh UI mới nếu có. |
| AC-05 | Sidebar tô đúng **Phân quyền (Roles)** khi mở `/admin/customers/roles`. | Mở route trực tiếp và từ sidebar, kiểm mục đang chọn trên desktop và trong drawer mobile/tablet. |

Sau triển khai, ghi kết quả thực tế vào Code Review Guide và thực hiện review độc lập trước nghiệm thu theo `AGENTS.md`.

## Baseline, phê duyệt và điểm dừng

- Worktree `thiet-ke-giao-dien-phan-quyen`, nhánh `UI/giao-dien-phan-quyen`, HEAD `ed7b6175d580ff0ac9beea629ea1c58e581c6fda`. `package-lock.json` có một thay đổi unstaged từ trước task. Biên bản phỏng vấn là file untracked được tạo trong vòng trước. Index trống.
- Ngày 2026-12-13, người dùng chốt làm giao diện trước và duyệt triển khai mốc 1 theo `DESIGN.md`. Sau mốc 1, dừng chờ người dùng nghiệm thu và chốt mốc nghiệp vụ.
- Kiểm chứng hồi quy dùng thêm `FE/my-app/tests/deliveryAccess.test.mjs` theo AC-04. Xem [Code Review Guide](../code-changes/2026-12-13-giao-dien-phan-quyen-quan-tri-change-log.md) và [review độc lập](../code-reviews/2026-12-13-giao-dien-phan-quyen-quan-tri-code-review.md) cho kết quả và giới hạn.
- Ngày 2026-12-13, sau khi xem bàn giao mốc 1, người dùng yêu cầu sửa luôn mục được tô trong sidebar. Bổ sung AC-05. Trong `HeaderAdmin`, mục Danh sách khách hàng khớp đúng đường dẫn để các mục Phân quyền và Nhóm khách hàng nhận được trạng thái chọn riêng. Hoàn nguyên bổ sung bằng cách phục hồi phần diff của `headerAdmin.jsx`.

## Mốc refactor · Tách hook quản trị phân quyền

Ngày 2026-12-13 · Người dùng đã duyệt triển khai refactor theo `AGENTS.md` Mục 1.2. Đã triển khai, chờ nghiệm thu.

- **Trước refactor.** `DeliveryAccess` quản lý tài khoản, yêu cầu đang chạy, phản hồi, trạng thái xác nhận và trực tiếp điều phối ba lời gọi API. Cùng file xử lý focus của DOM và hiển thị giao diện. Khối điều phối yêu cầu bắt đầu ở dòng 64 của page trong bản nền trước refactor.
- **Sau refactor.** Thêm `FE/my-app/src/hooks/admin/useAdminDeliveryAccess.js` theo mẫu hook admin hiện có. Hook giữ trạng thái tài khoản, xác nhận Shipper, phản hồi và chặn yêu cầu trùng. Hook cung cấp các thao tác tra email, cấp hoặc thu hồi quyền duyệt và cấp Shipper. Page đọc form, gọi hook, điều hướng focus và render với token hiện tại. Hook gọi `deliveryAccessService` đã có. Phạm vi code gồm một hook mới và phần điều phối của page. [Mẫu hook](../../FE/my-app/src/hooks/admin/useAdminCategories.js#L6) · [API service](../../FE/my-app/src/services/api/admin/deliveryAccessService.js#L5)
- **Luồng và quy tắc.** Ví dụ `linh@example.test` → page đọc email → hook gọi service → page nhận kết quả và focus tiêu đề. Tra tiếp xóa tài khoản và xác nhận cũ. Khi API trả 404, hook cung cấp trạng thái không tìm thấy để page trả focus về email. Khi PUT lỗi, giữ tài khoản và xác nhận đang hiển thị để có thể thử lại. Giữ điều kiện Staff và Customer, kiểu xác nhận, thông báo, API và điều hướng đã duyệt ở mốc 1.
- **Rủi ro và phục hồi.** Kiểm luồng focus, gửi lặp và dọn yêu cầu khi rời trang. Hook bỏ qua cập nhật UI từ phản hồi đến sau khi page unmount, dùng cleanup cục bộ. Nếu hoàn nguyên, phục hồi riêng phần thay đổi của refactor trên page và phần hook thêm mới. Giữ baseline đang có của giao diện và sidebar.

| AC | Tiêu chí refactor | Kiểm chứng dự kiến |
| --- | --- | --- |
| AC-06 | Page điều phối, hook quản lý trạng thái và dùng API service hiện hành. | Rà diff theo Mục 3.6 và chạy lint/build. |
| AC-07 | Tra email, trạng thái lỗi, cấp hoặc thu hồi quyền, xác nhận Shipper và focus giữ hành vi của mốc 1. | Chạy test frontend hiện có và kịch bản Chrome với API mô phỏng. Kiểm 404, lỗi cập nhật, bấm lặp, hủy xác nhận, rời trang khi API đang trả chậm và trạng thái chọn của sidebar. |

- **Baseline của refactor.** HEAD `ed7b6175d580ff0ac9beea629ea1c58e581c6fda`, nhánh `UI/giao-dien-phan-quyen`. Tại đầu lượt, `deliveryAccess.jsx` và `headerAdmin.jsx` đã có thay đổi từ mốc 1. `package-lock.json` có thay đổi từ trước task. Test, plan, biên bản, Code Review Guide và báo cáo review của mốc 1 đang untracked. Index trống.
- **Điểm dừng.** Sau triển khai, cập nhật Guide, review độc lập phần diff của refactor và bàn giao để người dùng nghiệm thu.
- **Kết quả.** Đã tách [hook admin](../../FE/my-app/src/hooks/admin/useAdminDeliveryAccess.js#L4). Kết quả kiểm chứng AC-06/07 được ghi trong [Code Review Guide](../code-changes/2026-12-13-giao-dien-phan-quyen-quan-tri-change-log.md) và [review độc lập](../code-reviews/2026-12-13-giao-dien-phan-quyen-quan-tri-code-review.md#mốc-refactor--tách-hook-quản-trị-phân-quyền).
