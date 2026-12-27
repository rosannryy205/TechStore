# Code Review Guide — Giao diện Shipper

Ngày tạo 2026-12-03 · Mốc 1A và 1B · Worktree `UI_Shipper` · Baseline `a1960e2fe680ac94deeaa2f428545bf770a4bab9`

[Kế hoạch đã duyệt](../task-plans/2026-12-03-giao-dien-shipper-plan.md) · [Review độc lập](../code-reviews/2026-12-03-giao-dien-shipper-code-review.md)

## Đọc theo mã hiện hành

- Shipper đăng nhập tại `/admin/login` qua `useInternalLogin` và mở `/shipper`. Nếu đăng nhập nhận phản hồi `2xx` sai định dạng, hook đọc lại `/me` rồi ghi nhận lỗi. Nếu `/me` khôi phục được phiên Shipper, trang chuyển đến `/shipper` trước khi hiện thông báo. Nếu vẫn ở form, người dùng thấy lỗi. API đọc và hủy đơn của khách yêu cầu vai trò Customer. [Route Shipper](../../FE/my-app/src/App.jsx#L145) · [Hook đăng nhập nội bộ](../../FE/my-app/src/hooks/admin/useInternalLogin.js#L11) · [Chuyển hướng theo vai trò](../../FE/my-app/src/pages/admin/internalLogin.jsx#L10) · [API đơn khách](../../BE/src/routes/client/orderRoutes.js#L17)
- Bản xem thử chỉ mount ở development và tính tuyến qua Vietmap. Phần dùng ORS và các kết quả kiểm thử ở mốc 1 ghi lại bản triển khai cũ. Luồng địa chỉ hiện hành ưu tiên Autocomplete, dùng Search khi không còn ứng viên hợp lệ và dùng Place lấy tọa độ của ứng viên được chọn. [Route xem thử](../../BE/src/app.js#L69) · [Guide GPS](2026-12-10-giao-hang-gps-change-log.md) · [Mã tra địa chỉ](../../BE/src/services/client/shipperGeocodingService.js#L22)

## Hai nút kết quả giao và Đăng xuất

- Chi tiết đơn mẫu có nút **Giao thành công** và **Giao thất bại**. Xác nhận thì lưu kết quả theo mã đơn trong phiên xem thử. Ví dụ `TS-101` giao thành công và `TS-102` giao thất bại vẫn hiện đúng khi chuyển qua lại. Bấm Quay lại trong hộp xác nhận giữ nguyên kết quả của đơn. Tải lại trang khởi tạo dữ liệu mẫu.
- Header thay các nút tìm kiếm và giỏ hàng bằng **Đăng xuất**, đồng thời bỏ nút Bản đồ ở hàng phụ. Nút Đăng xuất gọi `AuthContext.logout`. Header kiểm theo bố cục Tailwind hiện tại.
- **Mở code** — [`ShipperOrderDetail` và xác nhận](../../FE/my-app/src/components/admin/shipper/shipperOrderDetail.jsx#L23) · [`handleRecordPreviewOutcome`](../../FE/my-app/src/pages/admin/shipperPreview.jsx#L59) · [`handleLogout`](../../FE/my-app/src/pages/admin/shipperPreview.jsx#L50) · [Nút Đăng xuất](../../FE/my-app/src/components/admin/shipper/shipperPreviewHeader.jsx#L61).
- **Phạm vi** — Sửa `shipperPreview.jsx`, `shipperOrderDetail.jsx`, `shipperPreviewHeader.jsx`, `GLOSSARY.md` và tài liệu cùng task. Ghi kết quả đơn thật cần role Shipper, phân công và quy tắc khi giao thất bại. Đã mở các câu hỏi trong [biên bản vòng 3](../interviews/2026-12-03-giao-dien-shipper-interview.md#vòng-3--kết-quả-giao-hàng).
- **Kiểm chứng** — Orca ở 1440 và 390 px thấy đúng header, hai nút kết quả và không tràn ngang ở 390 px. Kiểm hủy xác nhận, xác nhận cả hai kết quả trên hai đơn khác nhau, giữ kết quả khi đổi đơn, đăng xuất về trang chủ và `/api/auth/me` trả 401. FE lint, build, 32 test và 12 test hồi quy duyệt đơn ở BE đạt.

## Đồng bộ logo và chuyển giao diện sang Tailwind

- Tại mốc này, Header Shipper dùng tia sét theo nhận diện cũ. Trong mã hiện hành, logo ở giữa thanh mobile. Bản xem thử liên kết về trang chủ, còn trang Shipper thật liên kết về `/shipper`. [Header Shipper](../../FE/my-app/src/components/admin/shipper/shipperPreviewHeader.jsx#L40) · [Header cửa hàng](../../FE/my-app/src/components/header.jsx#L303) · [Header quản trị](../../FE/my-app/src/components/headerAdmin.jsx#L540)
- Chuyển token, breakpoint, bố cục, trạng thái và selector bản đồ sang utility Tailwind tại page và các component Shipper. Bỏ `shipperPreview.css`. Leaflet nạp stylesheet gốc để bố trí tile và điều khiển bản đồ. [Token Shipper](../../FE/my-app/src/components/admin/shipper/shipperTheme.js#L4) · [Utility bản đồ](../../FE/my-app/src/components/admin/shipper/shipperMap.jsx#L8)
- Phạm vi sửa gồm `shipperPreview.jsx`, `shipperPreviewHeader.jsx`, `shipperOrderDetail.jsx`, `shipperMap.jsx` và tài liệu task. Tự review cho thay đổi giao diện cục bộ. FE lint, build và 32 test đạt. Orca xác nhận hình logo trùng cửa hàng và quản trị tại 390, 768, 1024 và 1440 px. Đã kiểm thanh 44/52 px, nút zoom 44 px, focus tìm kiếm, tràn ngang và tuyến thật 1,4 km bằng fixture Staff.

## Sửa sau khi người dùng xem thử · Header và kết nối Backend

- **Nguyên nhân.** Header ban đầu thiếu hàng điều hướng phụ và bị ẩn ở màn chi tiết mobile. Vite của `UI_Shipper` tại cổng 5175 dùng URL mặc định cổng 3000. Backend ở cổng đó thuộc worktree khác và trả 404 cho API Shipper. ORS vẫn trả tuyến khi gọi với cặp tọa độ mẫu.
- **Sửa header.** Thanh toàn cục nền đen 44 px và thanh Shipper phủ mờ 52 px cùng ghim trên đầu khi cuộn. Dưới 834 px có menu thu gọn, tên TechStore ở giữa và nút Bản đồ ở hàng dưới. Tìm kiếm, mở danh sách, mở bản đồ và quay lại đều thao tác được cả từ màn chi tiết.
- **Sửa kết nối.** Trong worktree này, `BE/.env` dùng `PORT=4317` và `FE/my-app/.env.development.local` trỏ API dev sang cổng 4317. Hai file cấu hình cục bộ được Git bỏ qua. Backend ở cổng 4317 đã chạy trong terminal Orca, khởi động bằng kết nối DB hiện có để phục vụ API, không chạy đồng bộ schema. Cổng 3000 vẫn phục vụ worktree kia.
- **Mở code.** Header tại [`shipperPreviewHeader.jsx:9`](../../FE/my-app/src/components/admin/shipper/shipperPreviewHeader.jsx#L9). Focus và chuyển màn tại [`handleShowOrders`](../../FE/my-app/src/pages/admin/shipperPreview.jsx#L46) và [`shipperOrderDetail.jsx:14`](../../FE/my-app/src/components/admin/shipper/shipperOrderDetail.jsx#L14). Thông báo lỗi API tại [`useShipperDirections.js:13`](../../FE/my-app/src/hooks/admin/useShipperDirections.js#L13).
- **Kiểm chứng.** Cùng request thiếu phiên trả 404 ở cổng 3000 và 401 đúng rào chắn ở cổng 4317. Xác nhận Vite tại 5175 đang dùng 4317. Với phiên Staff trên fixture cô lập, bấm “Dùng điểm xuất phát mẫu” trả tuyến ORS 1.403,2 m trong 143,1 giây và vẽ tuyến trong Orca. Mô phỏng 404 trên UI cho thấy thông báo chỉ rõ Backend thiếu API, sau đó thử lại thành công. Đo header 44/52 px ở 1440 và 390 px, kiểm menu và focus tìm kiếm từ màn chi tiết. Xác nhận chuyển menu tại 834 px và không tràn ngang ở 360, 768, 834 và 1024 px. FE lint, build và 32 test đạt. Hai test API Shipper đạt. Build production không chứa URL dev cổng 4317.
- **Phạm vi kiểm chứng.** Phần sửa này được tự review. Kết quả tuyến trong trình duyệt dùng dữ liệu và phiên Staff của fixture. Backend dev thực tế được kiểm tra đường dẫn, rào chắn phiên và cấu hình URL. Chưa xác minh GPS trên điện thoại vật lý.

## 1. Điều cần biết trước khi duyệt

- Đã triển khai trang `/shipper-preview` cho Admin/Staff trong môi trường phát triển. Trang dùng đơn mẫu, nền OpenStreetMap và tuyến thật từ ORS qua Backend.
- Đã kiểm responsive và luồng chỉ đường trong Orca. Quyền GPS được mô phỏng. Chưa thử iOS/Android vật lý, vùng an toàn theo thiết bị thật và trình đọc màn hình.
- Người dùng nghiệm thu bản xem thử rồi quyết định phạm vi cho vòng nghiệp vụ.

## 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Duyệt đơn mẫu trên nhiều kích thước | Mục menu bản đồ chưa có màn hình | Tìm, chọn và đọc địa chỉ đơn. Mobile một màn mỗi bước, tablet ngang và desktop có hai cột. | AC-01, AC-02 |
| Xem tuyến và xử lý lỗi | ORS có cấu hình ở Backend | Có bản đồ, tuyến, quãng đường, thời gian, phương án dùng điểm mẫu và thông báo lỗi. | AC-03, AC-04 |
| Truy cập bản xem thử | Chưa có giao diện hay API | API kiểm phiên Admin/Staff, giới hạn truy vấn theo tài khoản và chỉ được đăng ký ở development. | AC-05 |

## 3. Luồng xử lý

- Luồng tại mốc xem thử ban đầu — Menu *Đơn hàng → Theo dõi bản đồ (Shipper)* → chọn đơn mẫu → điểm xuất phát GPS hoặc điểm mẫu → API nội bộ → ORS → bản đồ vẽ tuyến.
- Ví dụ thành công — Với `TS-101` và điểm xuất phát mẫu, ORS trả đường dài 1.403,2 m trong 143,1 giây. UI hiển thị khoảng 1,4 km và 2 phút.
- Ví dụ lỗi — Từ chối GPS vẫn xem được địa chỉ và có thể yêu cầu tuyến từ điểm mẫu. Khi đổi sang `TS-102` trong lúc chờ tuyến `TS-101`, request cũ bị hủy và kết quả về muộn bị bỏ qua.

## 4. Mở code theo thứ tự này

| Ưu tiên | Điểm mở | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | [`FE/my-app/src/pages/admin/shipperPreview.jsx:26`](../../FE/my-app/src/pages/admin/shipperPreview.jsx#L26) · [`shipperOrderDetail.jsx:14`](../../FE/my-app/src/components/admin/shipper/shipperOrderDetail.jsx#L14) | `ShipperPreview` giữ đơn đang chọn khi mở/đóng chi tiết hoặc đổi kích thước. Dưới 834 px chỉ hiện một màn. | Chọn nhầm đơn, mất focus hoặc thao tác bị che trên điện thoại. | Mở `TS-101` ở 390 px, quay về, kiểm đúng dòng được chọn và nhận focus. |
| Cao | [`FE/my-app/src/hooks/admin/useShipperDirections.js:47`](../../FE/my-app/src/hooks/admin/useShipperDirections.js#L47) · [`shipperMap.jsx`](../../FE/my-app/src/components/admin/shipper/shipperMap.jsx) | `requestDirections` xin GPS theo thao tác người dùng và hủy yêu cầu cũ. `ShipperMap` xử lý vòng đời bản đồ, lỗi tile và vừa khung tuyến khi đổi viewport. | Tuyến đơn cũ xuất hiện trên đơn mới, lỗi làm mất thao tác. | Chuyển đơn lúc đang tính tuyến. Thử từ chối GPS rồi chọn điểm mẫu. |
| Cao | [`app.js` · mount dev](../../BE/src/app.js#L69) · [`shipperPreviewRoutes.js` · POST directions](../../BE/src/routes/admin/shipperPreviewRoutes.js#L27) · [`shipperDirectionsService.js` · getDirections](../../BE/src/services/admin/shipperDirectionsService.js#L3) | Mount dev-only, kiểm phiên/quyền/tọa độ và hạn mức. `getDirections` gửi khóa từ server, chuẩn hóa GeoJSON và xử lý timeout. | Mất hạn mức, sai thứ tự tọa độ hoặc hiển thị đường sai. | Chạy test API. So sánh phiên Staff với Customer và gửi vĩ độ 91. |
| Vừa | [`AGENTS.md:162`](../../AGENTS.md#L162) | Đọc `DESIGN.md` tại root trước khi làm UI, dùng token và ghi bằng chứng kiểm tra responsive. | Quy chuẩn thiết kế bị bỏ qua khi thay đổi UI lần sau. | Kiểm mục quy chuẩn và bảng đối chiếu ở dưới. |

- Câu hỏi tự review — Chuyện gì xảy ra nếu kết quả của `TS-101` về sau khi đã chọn `TS-102`? API xử lý thế nào với phiên Customer hợp lệ?

## 5. Phạm vi thay đổi

- **Sửa FE** — `src/App.jsx`, `src/components/headerAdmin.jsx`, `package.json` và `package-lock.json` trong `FE/my-app/`. Route xem thử nạp riêng khi cần. Thêm Leaflet 1.9.4.
- **Thêm FE** — `src/pages/admin/shipperPreview.jsx`, `shipperPreviewOrders.js`, `src/components/admin/shipper/shipperMap.jsx`, `shipperOrderDetail.jsx`, `shipperPreviewHeader.jsx`, `src/hooks/admin/useShipperDirections.js`, `src/services/api/admin/shipperPreviewService.js`.
- **Sửa BE** — `BE/src/app.js` để đăng ký route xem thử khi development.
- **Thêm BE** — `BE/src/routes/admin/shipperPreviewRoutes.js`, `src/validators/shipperPreviewValidators.js`, `src/controllers/admin/shipperPreviewController.js`, `src/services/admin/shipperDirectionsService.js`, `tests/shipperPreview.test.js`.
- **Tài liệu** — Sửa `AGENTS.md`, cập nhật biên bản và kế hoạch cùng task, thêm Guide này và review độc lập. `DESIGN.md` do người dùng thêm và `package-lock.json` tại root là thay đổi có trước.
- **Tác động và quyết định** — Thêm API dev-only và kết nối ORS ở server. Tận dụng phiên và quyền Order Operator hiện có. Luồng dùng dữ liệu mẫu theo plan, chưa cần migration. Chọn bốn địa danh công cộng làm đơn mẫu. Áp dụng bố cục và token của `DESIGN.md` cho công cụ tác nghiệp.

## 6. Kiểm chứng và nghiệm thu

| AC | Kết quả | Bằng chứng hoặc giới hạn |
| --- | --- | --- |
| AC-01 | Đạt trong Orca | 360 × 800 và 390 × 844. Mở đơn, xem tuyến, quay lại, giữ đơn và trả focus về danh sách. Nút chính 49 px, không tràn ngang. Safe area vật lý chưa kiểm. |
| AC-02 | Đạt trong Orca | 768 × 1024, 1024 × 768, 1280 × 850 và 1440 × 900. Bố cục chuyển đúng ở 834 px và giữ đơn được chọn. |
| AC-03 | Đạt | HTTP thật từ API TechStore và tuyến vẽ trong Orca. Frontend gửi tọa độ cho API nội bộ. Bundle production không chứa route xem thử hoặc biến khóa ORS. |
| AC-04 | Đạt trong phạm vi kiểm thử | GPS từ chối và chấp thuận được mô phỏng trong trình duyệt. Kiểm 400, 429, timeout 504, tuyến không hợp lệ và phản hồi muộn. |
| AC-05 | Đạt | Fixture MySQL cô lập xác nhận Staff 200, khách 403 và thiếu phiên 401. Test xác nhận 404 ở production và hồi quy đơn hàng. |

- `git diff --check`, `git diff --cached --check` và `node --check` đều đạt. FE lint/build và 32 test đạt. BE 194 test đạt, gồm 2 test Shipper mới. Vite vẫn cảnh báo bundle chính lớn hơn 500 kB.
- Đối chiếu phác thảo và bản chạy qua ảnh Orca ở desktop 1440 px và mobile 390 px. Kiểm thanh điều hướng 44 px, chữ 40/28 px, nền trắng/parchment, viền 1 px/radius 18 px, Action Blue, bố cục hai cột/một màn, và nội dung đầu màn hình. Nhãn thao tác thay đổi theo trạng thái tuyến. Street map và bộ điều khiển dùng dữ liệu OSM/Leaflet thật. Địa chỉ mẫu hiển thị gọn với TP.HCM.
- Tự thử tại môi trường phát triển — chạy Backend với `NODE_ENV=development`, chạy Frontend bằng `npm run dev`, đăng nhập Admin/Staff và mở mục bản đồ trong menu Đơn hàng.
- Điểm dừng — Chờ người dùng nghiệm thu mốc 1A và 1B. Các quyết định về phân công, đơn thật, COD, kết quả giao và phương tiện sẽ được phỏng vấn sau.

## Cập nhật yêu cầu mốc 2 · 2026-12-04

- Đề xuất ban đầu giữ **Đang giao** sau khi nhận đơn. Người dùng chốt đổi đơn sang **Chờ nhận** khi Shipper nhận và giữ **Đang giao** cho đơn chưa có Shipper.
- Người dùng đồng ý kiểm chứng đăng nhập, danh sách và nhận đơn trước khi triển khai ghi kết quả giao thật. Admin cấp vai trò Shipper qua công cụ nội bộ, còn đăng ký công khai cấp Customer.
- Thay đổi này được ghi vào tài liệu. Schema, API và màn hình mốc 2 chờ phê duyệt triển khai. [Kế hoạch mốc 2](../task-plans/2026-12-03-giao-dien-shipper-plan.md#mốc-2--shipper-tự-nhận-đơn-thật)
- Sau khi người dùng mô tả lại, nhãn được xác nhận là **Chờ nhận hàng**, còn quyền ghi kết quả cuối thuộc Shipper. Kết quả kiểm tra chỉ đọc của MySQL xác nhận cả ba thay đổi schema vẫn cần triển khai. Đã chạy 25 test nền qua `node --test --test-reporter=tap tests/shipperPreview.test.js tests/orderStatusApproval.test.js tests/accountStatusAuth.test.js` trong `BE`, tất cả đạt. [Biên bản vòng 5](../interviews/2026-12-03-giao-dien-shipper-interview.md#vòng-5--rà-luồng-giao-hàng-trước-triển-khai)
- Người dùng chốt Admin cấp quyền duyệt riêng cho từng tài khoản Staff. Người dùng đồng ý ghi lý do cho giao thất bại cuối cùng, giữ đơn còn giao lại ở **Chờ nhận hàng**, và ghi nhận hoàn tất đơn COD cùng thanh toán sau khi thu tiền. Kế hoạch 2A–2C đã được cập nhật và chờ duyệt triển khai. [Kế hoạch](../task-plans/2026-12-03-giao-dien-shipper-plan.md#mốc-2--shipper-tự-nhận-đơn-thật)

## Code Review Guide · Mốc 2A–2C

Ngày cập nhật 2026-12-04 · Worktree `UI_Shipper` · Nhánh `UI/Shipper_UI` · Baseline `a1960e2fe680ac94deeaa2f428545bf770a4bab9`

Đã triển khai theo [kế hoạch được duyệt](../task-plans/2026-12-03-giao-dien-shipper-plan.md#triển-khai-và-phục-hồi) · Chờ người dùng nghiệm thu.

### 1. Điều cần biết trước khi duyệt

- Mốc 2A bổ sung schema và các màn đọc trạng thái. Mốc 2B bổ sung công cụ cấp vai trò, quyền duyệt Staff và trang Shipper nhận đơn thật. Mốc 2C ghi kết quả giao, lịch sử và thu COD cùng giao dịch.
- Bốn worktree hiện trỏ vào cùng database. Migration đã kiểm tra trên MySQL cô lập. Khi đưa vào vận hành, cần chạy `npm run migrate:shipper` trong `BE` với database đích đã xác nhận, phối hợp các ứng dụng dùng chung schema vì startup đang có `sync({ alter: true })`. Admin cấp quyền cho Staff cần duyệt khi chuyển sang bản mới.
- Tài khoản đã được cấp vai trò Shipper vẫn có quyền xem và hủy đơn cũ của chính mình theo quy tắc hiện có. Backend chặn giỏ hàng và đặt đơn mới. Đơn COD thiếu số tiền hợp lệ cần đối soát trước khi hoàn tất.

### 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Phân quyền | Staff đang hoạt động được duyệt đơn | Admin cấp quyền theo tài khoản Staff. Admin và Staff có quyền duyệt đến Đang giao. | AC-2-03, AC-2-07 |
| Nhận đơn | Giao diện xem thử dùng đơn mẫu | Một Shipper nhận được đơn Đang giao. Hệ thống gán người phụ trách, ghi lịch sử và chuyển Chờ nhận hàng. | AC-2-01, AC-2-02, AC-2-04, AC-2-05 |
| Kết quả | Kết quả tại bản xem thử nằm trong bộ nhớ trình duyệt | Shipper phụ trách ghi kết quả thật. COD đã thu ghi hoàn tất và thanh toán cùng giao dịch. | AC-2-06, AC-2-08 |

### 3. Luồng xử lý

- Hai Shipper cùng nhận `QA-SHIP-1` → Backend kiểm tài khoản và khóa dòng Order → lưu một người phụ trách và một lịch sử → bên còn lại thấy đơn biến mất ở lần tải mới hoặc nhận xung đột nếu vẫn bấm trên dữ liệu cũ.
- Shipper xác nhận COD → kiểm số tiền và xác nhận đã thu → cập nhật `completed`, `paid` và lịch sử. Nếu ghi lịch sử lỗi, hai trạng thái giữ nguyên.
- Giao thất bại yêu cầu lý do. Nếu còn giao lại thì giữ đơn Chờ nhận hàng với người phụ trách đang có.

### 4. Mở code theo thứ tự này

| Ưu tiên | Điểm mở | Logic và rủi ro | Cách tự kiểm chứng |
| --- | --- | --- | --- |
| Cao | [addShipperDelivery.js · migrate:21](../../BE/src/migrations/addShipperDelivery.js#L21) | Mở rộng enum, thêm quyền và khóa ngoại. Sai ở đây ảnh hưởng toàn bộ luồng đọc/ghi Order. | Chạy migration hai lần trên schema cũ, kiểm đơn cũ và FK. |
| Cao | [orderStatusService.js · advanceOrder:62](../../BE/src/services/orderStatusService.js#L62) · [deliveryAccessService.js · updateDeliveryAccess:51](../../BE/src/services/admin/deliveryAccessService.js#L51) | Duyệt đơn lẻ, hàng loạt kiểm quyền của phiên hiện tại. | Admin thu hồi quyền, dùng lại phiên Staff để thử duyệt. |
| Cao | [orderStatusService.js · claimOrder:88](../../BE/src/services/orderStatusService.js#L88) | Khóa Order để một đơn chỉ có một người nhận. | Hai phiên gửi nhận đơn đồng thời, bên thắng gửi lại. |
| Cao | [orderStatusService.js · finishDelivery:106](../../BE/src/services/orderStatusService.js#L106) | Kiểm người phụ trách, COD và lịch sử trong cùng giao dịch. | Thử sai Shipper, thiếu xác nhận thu COD và lỗi ghi lịch sử. |
| Vừa | [shipper.jsx · Shipper:15](../../FE/my-app/src/pages/client/shipper.jsx#L15) · [shipperDeliveryDetail.jsx · ShipperDeliveryDetail:17](../../FE/my-app/src/components/admin/shipper/shipperDeliveryDetail.jsx#L17) | Hai danh sách có cùng nguồn dữ liệu với chi tiết. Khi mục đã chọn biến mất, chi tiết được đóng. | Mở hai phiên, nhận trên một phiên rồi làm mới phiên kia. Kiểm bàn phím và trạng thái form. |

- Câu hỏi tự review — Nếu yêu cầu nhận đơn thành công nhưng mất phản hồi, lần gửi lại tác động gì đến lịch sử? Nếu thu hồi quyền trong lúc Staff còn mở trang, Backend dựa vào dữ liệu nào ở lần duyệt tiếp theo?

### 5. Phạm vi thay đổi

- **Sửa BE** — `package.json`, `src/app.js`, `src/models/index.js`, `orderModel.js`, `userModel.js`, `src/controllers/admin/orderController.js`, `src/middleware/requireOrderOperator.js`, `src/routes/client/cartRoutes.js`, `orderRoutes.js`, `src/services/admin/orderService.js` và `src/services/orderStatusService.js`.
- **Thêm BE** — `src/migrations/addShipperDelivery.js`, `src/middleware/requireShipper.js`, `requireShoppingAccount.js`, `src/controllers/admin/deliveryAccessController.js`, `src/controllers/client/shipperOrderController.js`, `src/routes/admin/deliveryAccessRoutes.js`, `src/routes/client/shipperOrderRoutes.js`, `src/services/admin/deliveryAccessService.js`, `src/services/client/shipperOrderService.js` và `src/validators/shipperOrderValidators.js`.
- **Sửa FE** — `src/App.jsx`, `src/auth/login.jsx`, `src/constants/orderStatus.js`, `src/hooks/admin/useAdminOrders.js`, `src/pages/admin/orders/orderManagement.jsx`, `src/pages/admin/shipperPreview.jsx`, `src/components/admin/shipper/shipperPreviewHeader.jsx`, `src/components/admin/orders/orderDetailDrawer.jsx`, `orderStatusTabs.jsx`, `orderTable.jsx`, `orderTableRow.jsx`, `src/components/client/userProfile/OrderTrackingStepper.jsx` và `ProfileOrdersTab.jsx`.
- **Thêm FE** — `src/pages/admin/deliveryAccess.jsx`, `src/pages/client/shipper.jsx`, `src/hooks/client/useShipperOrders.js`, `src/components/admin/shipper/shipperDeliveryDetail.jsx`, `shipperTheme.js`, `src/services/api/admin/deliveryAccessService.js` và `src/services/api/client/shipperOrderService.js`.
- **Kiểm thử và tài liệu** — Sửa `BE/tests/orderStatusApproval.test.js`, `BE/tests/orderBrowserFixture.js`, thêm `BE/tests/shipperMigration.test.js`. Cập nhật kế hoạch, biên bản, Guide, review độc lập và câu ghi lịch sử triển khai ban đầu trong ADR 0004. Lockfiles, `DESIGN.md`, glossary và phần còn lại của preview là thay đổi có trước.
- **Tác động** — Mở rộng enum và quyền duyệt, thêm API giao hàng và cấp quyền. Kiểm hồi quy checkout, tài khoản, hủy và duyệt đơn cũ. Công cụ Admin cấp vai trò cho một tài khoản đã tồn tại và có email. Điện thoại chỉ xuất hiện trong danh sách đơn của Shipper phụ trách.

### 6. Kiểm chứng và nghiệm thu

| AC | Kết quả | Bằng chứng |
| --- | --- | --- |
| AC-2-01 | Đạt | `shipperMigration.test.js` nâng cấp schema cũ, giữ đơn Shipping/Completed, quá trình chạy lại, FK và index. |
| AC-2-02 | Đạt | Hai phiên nhận, thử lại, số điện thoại theo quyền, thông báo và hoàn tác khi lỗi ghi lịch sử. Kiểm hai phiên Chrome. |
| AC-2-03 | Đạt | API chặn vai trò sai và tài khoản khóa, chỉ Admin cấp Shipper, kiểm hồi quy đăng ký và dữ liệu tài khoản. |
| AC-2-04 | Đạt trong Chrome mô phỏng | 360 × 800, 390 × 844, 768 × 1024, 1024 × 768 và 1440 × 900. Kiểm danh sách, chi tiết, vùng chạm nút Nhận đơn 47 px, tràn ngang, focus và phản hồi thao tác. |
| AC-2-05 | Đạt | Bộ lọc, lịch sử Admin, nhãn mới và tiến trình khách. Chrome mở đơn giao thất bại và thấy lý do. |
| AC-2-06 | Đạt | Từ chối sai vai trò, sai chủ, khóa tài khoản, ghi lặp và lỗi lịch sử. |
| AC-2-07 | Đạt | Cấp/thu hồi qua màn Admin; API kiểm cả đơn lẻ, hàng loạt và phiên Staff đang mở. |
| AC-2-08 | Đạt | Chrome chặn submit COD trước xác nhận và thất bại trước nhập lý do. API kiểm giao dịch COD, trả trước, tồn kho và thanh toán khi thất bại. |

- `npm test` BE đạt 199 test. FE lint, build và 32 test đạt. `node --check` và `git diff --check` đạt. Vite báo bundle chính vượt 500 kB như baseline.
- Bằng chứng giao diện dùng Chrome với tài khoản và đơn giả lập, không có lỗi console trên luồng đã kiểm. Chưa kiểm trên thiết bị thật hoặc bằng trình đọc màn hình. Bản đồ xem thử vẫn dùng tọa độ mẫu, đơn thật hiển thị địa chỉ văn bản.
- Sau khi tiếp tục phiên ngày 2026-12-05, MySQL của worktree ở cổng 3306 từ chối kết nối. Thư mục schema giả lập `techstore_order_browser_30536` còn trên đĩa, nên việc dọn qua MySQL chưa hoàn tất.
- Điểm dừng — Chờ người dùng nghiệm thu và xác nhận môi trường áp dụng migration.

## Code Review Guide — Mốc 3 · Bản đồ điểm giao đơn thật

Mốc ghi ngày 2026-12-06 · [Kế hoạch](../task-plans/2026-12-03-giao-dien-shipper-plan.md#mốc-3--bản-đồ-theo-địa-chỉ-đơn-thật) · Baseline `a1960e2fe680ac94deeaa2f428545bf770a4bab9` · Worktree `UI_Shipper`.

Trạng thái **Đã triển khai, đã kiểm thử giả lập và VIETMAP thật trên đơn thử** · Chờ review độc lập và người dùng nghiệm thu.

### 1. Điều cần biết trước khi duyệt

- Chi tiết đơn hiển thị ghim từ địa chỉ đã lưu cả trước và sau khi nhận. Khi địa chỉ không khớp hoặc dịch vụ lỗi, địa chỉ chữ và các thao tác giao vẫn dùng được.
- Backend cần `VIETMAP_API_KEY` là khóa Services trong `BE/.env` hoặc môi trường chạy. Lượt triển khai ban đầu dùng giả lập. Người dùng đã cấu hình khóa để kiểm thử VIETMAP thật ở lượt sau. [Tài liệu cấu hình](https://maps.vietmap.vn/docs/map-api/quickstart/)
- Lần khởi tạo trình duyệt thử đầu tiên đã nạp model trước khi đặt tên DB thử, khiến `sync()` trỏ nhầm vào `pj26`. MySQL ghi nhận lệnh chèn mẫu thất bại với 0 dòng bị ảnh hưởng, và thời điểm sửa bảng/index gần nhất cách trước sự cố hơn 16 phút theo bộ đếm MySQL. Kiểm tra sau xác nhận không có tài khoản hay đơn mẫu trong `pj26`. Lượt chạy lại kiểm tên schema trước khi sync và chạy trên DB cô lập.

### 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Mở đơn trước và sau nhận | Địa chỉ dạng chữ | Địa chỉ và ghim đúng đơn khi có kết quả khớp | AC-3-01 |
| Sai quyền, không khớp hoặc lỗi | Chưa có tra địa chỉ | Kiểm đơn trước và sau khi gọi VIETMAP. Địa chỉ chữ vẫn hiển thị khi không ghim được. | AC-3-02, AC-3-03 |

### 3. Luồng xử lý

- Tại mốc 3, chọn đơn → gửi ID → Backend đọc chuỗi địa chỉ từ đơn hợp lệ → VIETMAP Geocode/Place trả điểm → đối chiếu địa chỉ và quyền → Leaflet hiển thị ghim.
- Nếu đổi đơn khi đang tải, hủy request và bỏ phản hồi cũ. Nếu Shipper khác giành đơn khi đang tra cứu, API trả 404. Nếu VIETMAP trả sai tỉnh hoặc số nhà, API trả kết quả không có điểm. Nút Nhận đơn hoặc các nút kết quả giao tiếp tục xử lý theo trạng thái đơn.

### 4. Mở code theo thứ tự này

| Ưu tiên | File, hàm và dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | [BE/src/services/client/shipperOrderService.js · getShipperDestination:44](../../BE/src/services/client/shipperOrderService.js#L44) | Đọc địa chỉ từ DB, kiểm vai trò ở route và quyền theo trạng thái/chủ đơn ở service. Kiểm lại sau khi tra. | Trả tọa độ cho người vừa mất quyền hoặc dùng địa chỉ do client tự gửi. | Chạy test giả lập hai Shipper. |
| Cao | [BE/src/services/client/shipperGeocodingService.js · getDeliveryCoordinates:30](../../BE/src/services/client/shipperGeocodingService.js#L30) | Luồng hiện hành dùng danh sách ứng viên như mốc 3.3 và kiểm miền tọa độ từ Place. | Ghim tọa độ sai hoặc dùng ứng viên đã hết hiệu lực. | Thử hai ứng viên, ứng viên ngoài danh sách và tọa độ không hợp lệ. |
| Cao | [FE/my-app/src/hooks/client/useShipperDestination.js · useShipperDestination:4](../../FE/my-app/src/hooks/client/useShipperDestination.js#L4) · [shipperDeliveryDetail.jsx · địa chỉ giao:96](../../FE/my-app/src/components/admin/shipper/shipperDeliveryDetail.jsx#L96) | Gắn tọa độ với ID và địa chỉ, bỏ phản hồi muộn, giữ kết quả trong trang khi nhận đơn. | Ghim của đơn cũ xuất hiện khi đổi lựa chọn. | Chọn hai đơn liên tiếp rồi nhận một đơn đã có ghim. |

- Câu hỏi tự review — Nếu có hai kết quả Geocode cùng khớp thì khi nào Place được gọi? Điều gì xảy ra nếu Shipper B nhận đơn trong lúc Shipper A đang đợi tọa độ?

### 5. Phạm vi thay đổi

- **Backend** — Thêm `BE/src/services/client/shipperGeocodingService.js`. Sửa `BE/src/services/client/shipperOrderService.js`, `BE/src/controllers/client/shipperOrderController.js`, `BE/src/routes/client/shipperOrderRoutes.js`, `BE/tests/orderStatusApproval.test.js`.
- **Frontend** — Thêm `FE/my-app/src/hooks/client/useShipperDestination.js` và `FE/my-app/tests/shipperDestination.test.mjs`. Sửa `FE/my-app/src/pages/client/shipper.jsx`, `FE/my-app/src/components/admin/shipper/shipperDeliveryDetail.jsx` và `FE/my-app/src/services/api/client/shipperOrderService.js`.
- **Tài liệu** — Cập nhật biên bản, kế hoạch Shipper và Guide này. Route, controller, service cũ và UI của mốc trước đã hiện diện trong baseline worktree. Không có migration hoặc thay đổi trạng thái đơn.

### 6. Kiểm chứng và nghiệm thu

| AC | Kết quả | Bằng chứng |
| --- | --- | --- |
| AC-3-01 | Đạt với giả lập | Chrome thấy ghim trước/sau nhận. Cùng đơn giữ một lần gọi API tọa độ. Đổi đơn đổi ghim. Test FE kiểm hủy và bỏ phản hồi muộn. |
| AC-3-02 | Đạt | API test kiểm thiếu phiên, sai vai trò, sai ID, chủ đơn, quyền thay đổi trong lúc tra cứu và tham số gửi VIETMAP. |
| AC-3-03 | Đạt với giả lập | API test kiểm địa chỉ trống, sai số nhà, sai tỉnh, mơ hồ, thiếu khóa, timeout, tọa độ sai và hết hạn mức. Chrome vẫn có địa chỉ và nút Nhận đơn khi không xác định được điểm. |
| AC-3-04 | Đạt giả lập và kiểm thử địa chỉ công cộng | 20/20 test Backend liên quan, 34/34 test Frontend, FE lint/build và kiểm cú pháp đạt. Kết quả gọi VIETMAP thật ghi ở phần kiểm lại bên dưới. |

- Chrome giả lập 390×844, 768×1024, 1440×900. Ghim và tile nền hiện, nút zoom 44×44 px, nhận focus, không tràn ngang. Chưa kiểm trên thiết bị vật lý. Schema thử của Chrome đã được dọn.
- Điểm dừng của lượt đầu — Chờ kiểm địa chỉ công cộng sau khi cấp khóa Services.

### Kiểm lại với VIETMAP thật · 2026-12-06

- VIETMAP Geocode và Place trả HTTP 200 cho địa chỉ mẫu. Phản hồi Place thực tế có lúc dùng `address` cho phần hành chính, với số nhà nằm trong `hs_num` và tên đường trong `street`. Mã ban đầu loại kết quả hợp lệ vì lấy phố và số nhà từ `address`.
- Tại mốc này, bản sửa ghép `hs_num` và `street` trước khi so khớp, kèm ca hồi quy từ chối sai số nhà. Luồng gợi ý hiện hành ở mốc 3.3 bên dưới dùng Place để đọc tọa độ của ứng viên đã chọn.
- Từ ứng dụng, địa chỉ 197 Trần Phú ghim thành công trên Chrome 390×844 trước và sau nhận, cùng địa chỉ và một lượt gọi API tra tọa độ. Chrome 1440×900 ghim được địa chỉ công cộng thứ hai và giữ nút Nhận đơn cho số nhà không tìm thấy. Kiểm trực tiếp dịch vụ cho hai cách ghi địa chỉ cũ/mới của 197 Trần Phú trả cùng tọa độ.
- Backend 20/20 test liên quan và kiểm cú pháp đạt sau bản sửa. Chạy trình duyệt bằng ứng dụng thật, khóa thật và các đơn mẫu trong schema cô lập. Schema này đã được dọn sau khi thử. Chưa thử địa chỉ khách trên DB đang dùng hoặc thiết bị vật lý. Review độc lập còn chờ.

## Code Review Guide — Mốc 3.1 · Chuẩn hóa địa chỉ TS-2

Ngày ghi 2026-12-06 · [Kế hoạch đã duyệt](../task-plans/2026-12-03-giao-dien-shipper-plan.md#mốc-31--chuẩn-hóa-địa-chỉ-khi-đối-chiếu-điểm-giao) · Baseline `a1960e2fe680ac94deeaa2f428545bf770a4bab9` · Worktree `UI_Shipper`.

Trạng thái **Đã triển khai, chờ xác minh ghim trên đơn thật và người dùng nghiệm thu.**

### 1. Điều cần biết trước khi duyệt

- Chuẩn hóa định dạng địa chỉ ở bước so khớp để nhận ra thành phố ghi lặp và mã bưu chính cuối chuỗi. VIETMAP thật trả HTTP 423 ở Geocode khi kiểm đơn TS-2, nên chưa có bằng chứng ghim trên đơn thật sau bản sửa.
- Backend đã khởi động lại trên cổng 4317, kiểm HTTP 200. TS-3 vẫn cần xác minh điểm giao vì các ứng viên từng trả về khác tên đường hoặc khác tọa độ.

### 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Đối chiếu định dạng địa chỉ | Phần thành phố lặp và mã bưu chính có thể làm mất kết quả đúng | Dùng các thành phần địa chỉ tương đương khi so khớp | AC-3.1-01 |
| Đối chiếu địa chỉ sai hoặc mơ hồ | Giữ địa chỉ chữ | Vẫn giữ địa chỉ chữ khi không có đúng một ứng viên khớp | AC-3.1-02 |

### 3. Luồng xử lý

- Địa chỉ đã lưu → Geocode → chuẩn hóa chuỗi dùng để so khớp → đúng một ứng viên → Place → kiểm lại địa chỉ và trả tọa độ.
- Khi có “Số 197” và “TPHCM, Thành phố Hồ Chí Minh, 00700”, phép đối chiếu dùng “197” và một thành phần thành phố. Địa chỉ lưu và gửi đi vẫn giữ nguyên.

### 4. Mở code theo thứ tự này

| Ưu tiên | File, hàm và dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | `normalizeAddress` tại mốc 3.1 | Bỏ chữ “Số” đi trước số nhà, mã bưu chính đứng riêng cuối địa chỉ đầy đủ và thành phố Hồ Chí Minh bị lặp liền nhau. Luồng hiện hành dùng bước lọc ứng viên ở mốc 3.3. | Bỏ mất thành phần phân biệt các điểm giao. | Đọc lại quy tắc đối chiếu trong mốc 3.1. |
| Cao | [BE/tests/orderStatusApproval.test.js · ca gợi ý điểm giao:133](../../BE/tests/orderStatusApproval.test.js#L133) | Fixture hiện hành kiểm danh sách ứng viên, lựa chọn theo đơn và phản hồi Place giả lập. | Chấp nhận một lựa chọn ngoài danh sách. | Chạy test Backend và xem các assertion `candidate`. |

- Câu hỏi tự review — Nếu VIETMAP trả 197/1 trong khi địa chỉ ghi số 197, ghim có được hiện không?

### 5. Phạm vi thay đổi

- **Sửa** service và test Backend nêu ở trên. Cập nhật kế hoạch và Guide. Các phần triển khai Shipper sẵn có thuộc baseline worktree.
- Giữ hợp đồng API và quyền Shipper. Không thực hiện migration hay ghi vào đơn hàng.

### 6. Kiểm chứng và nghiệm thu

| AC | Kết quả | Bằng chứng |
| --- | --- | --- |
| AC-3.1-01 | Đạt | Test hồi quy trả `null` trước bản sửa và trả tọa độ sau bản sửa. |
| AC-3.1-02 | Đạt giả lập | Ca sai số, sai đường, sai hẻm, sai khu vực và kết quả mơ hồ vẫn trả `null`. Chưa kiểm lại TS-3 trên API thật trong lượt này. |
| AC-3.1-03 | Chưa xác minh với VIETMAP thật | Geocode trả 423 cho TS-2 cả khi thử lại sau đó. Địa chỉ công cộng dùng làm đối chứng cũng trả 423. Backend mới phản hồi HTTP 200 trên 4317 và TS-2, TS-3 vẫn ở trạng thái Chờ nhận hàng. |

- Kiểm cú pháp, whitespace và 20/20 test Backend liên quan đều đạt. Chờ kết quả VIETMAP thật trước khi kết luận TS-2 hiện ghim.

## Code Review Guide — Mốc 3.3 · Sửa nhận sai địa chỉ bằng VIETMAP Autocomplete v4

Ngày tạo: 2026-12-10 | Mốc: 3.3 (Phương án A) | Plan: [Mốc 3.3](../task-plans/2026-12-03-giao-dien-shipper-plan.md#mốc-33--sửa-lỗi-nhận-sai-địa-chỉ-bằng-vietmap-autocomplete-v4) | Baseline: `a1960e2fe680ac94deeaa2f428545bf770a4bab9` | Worktree: `UI_Shipper`
Trạng thái: Đã triển khai và kiểm thử tự động + VIETMAP thật; Chờ khởi động lại BE cổng 4317 để kiểm trình duyệt và người dùng nghiệm thu

### 1. Điều cần biết trước khi duyệt
- Kết quả: Chuyển tra cứu ứng viên địa chỉ Shipper từ VIETMAP `search/v4` sang **`autocomplete/v4`** (`display_type="3"`), chỉ fallback `search/v4` khi `autocomplete/v4` rỗng, và nâng giới hạn độ dài `ref_id`/`candidate` lên `1024` ký tự.
- Chưa đạt / chưa kiểm chứng / rủi ro quan trọng: Tại lần thử mốc 3.3, tiến trình Backend trên cổng `4317` chạy bằng `node server.js` (PID `15884`, không dùng `nodemon`), nên **cần khởi động lại Backend** trước khi kiểm lại trên trình duyệt. Chưa chạy review độc lập và chưa thao tác lại trực tiếp trên UI trình duyệt sau bản sửa. Địa chỉ vô nghĩa hoàn toàn vẫn có thể được VIETMAP gợi ý gần đúng yếu (UI giữ địa chỉ gốc và nhãn *Vị trí gợi ý*).
- Quyết định còn cần duyệt và tác động ngoài phạm vi: Đã chốt Phương án A (`display_type="3"`). Không đổi API contract, không sửa FE hay DB/migration.

### 2. Nghiệp vụ trước và sau
| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Tra cứu địa chỉ tự do / địa danh (vd `AEON Tân An, Long An, Tây Ninh`) | `search/v4` trả `Ngã Ba Tân Ân · Xã Cần Đước` (lệch ~22 km) | `autocomplete/v4` trả `Aeon Tân An Tuyến Tránh Quốc Lộ 1 Khu Phố Bình Cư 3 · Phường Long An, Tỉnh Tây Ninh` (`10.5507, 106.3975`) và ứng viên 2 `Galaxy Cinema Æon Tân An` | AC-3.3-01, AC-3.3-03 |
| Fallback & bảo vệ hạn mức | Chỉ gọi `search/v4` | Chỉ fallback `search/v4` khi `autocomplete/v4` rỗng `[]`; lỗi `423`/`429`/`502`/`504` trả lỗi ngay, không gọi lặp | AC-3.3-02 |
| `ref_id` dài (`vm:ADDRESS:...`) | Cắt/từ chối quá `512` ký tự | Chấp nhận đến `1024` ký tự đồng bộ giữa service và validator | AC-3.3-01, AC-3.3-02 |

### 3. Luồng xử lý
- Luồng chính: `GET /api/shipper/orders/:id/destination` → kiểm phiên/quyền/trạng thái đơn → [`searchCandidates`](../../BE/src/services/client/shipperGeocodingService.js#L22) gọi `autocomplete/v4` (`display_type="3"`) → (chỉ khi rỗng mới gọi `search/v4`) → [`extractCandidates`](../../BE/src/services/client/shipperGeocodingService.js#L7) lấy tối đa 3 ứng viên (`ref_id` ≤ 1024) → gọi `place/v4` lấy `lat/lng` → kiểm lại quyền đơn → trả `{ destination, candidates, selectedCandidate }`.
- Ví dụ thành công: `AEON Tân An, Long An, Tây Ninh` → `autocomplete/v4` trả 2 ứng viên hợp lệ → `place/v4` trả `(10.550668, 106.397535)`; đổi sang ứng viên 2 trả `(10.550457, 106.397503)`.
- Ví dụ lỗi: `autocomplete/v4` trả `423`/timeout/JSON không phải mảng → dừng ngay với `429`/`504`/`502` (0 gọi `search/v4`); `?candidate=` dài `1025` ký tự → `400`; `candidate` không thuộc 3 ứng viên → `409 MAP_CANDIDATE_UNAVAILABLE`.

### 4. Mở code theo thứ tự này
| Ưu tiên | File:hàm:dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | [`BE/src/services/client/shipperGeocodingService.js` · `searchCandidates`:22](../../BE/src/services/client/shipperGeocodingService.js#L22) | Gọi `autocomplete/v4` trước, chỉ fallback `search/v4` khi mảng kết quả sau lọc rỗng. | Gọi thừa gấp đôi hạn mức VIETMAP hoặc nuốt lỗi dịch vụ. | Xem test ca rỗng vs ca `423`/`504`/`502` trong `orderStatusApproval.test.js`. |
| Cao | [`BE/src/services/client/shipperGeocodingService.js` · `extractCandidates`:7](../../BE/src/services/client/shipperGeocodingService.js#L7) | Lọc ứng viên hợp lệ và nâng trần `MAX_CANDIDATE_ID_LENGTH = 1024`. | Loại nhầm `vm:ADDRESS:...` dài của địa điểm hợp lệ. | Thử `ref_id` 600 ký tự và 1025 ký tự trong test. |
| Vừa | [`BE/src/validators/shipperOrderValidators.js` · `destinationRules`:10](../../BE/src/validators/shipperOrderValidators.js#L10) | Đồng bộ `max: 1024` cho query `candidate`. | Shipper bấm đổi gợi ý dài >512 ký tự bị chặn `400`. | Gửi `?candidate=` dài 600 vs 1025 ký tự. |
| Vừa | [`BE/tests/orderStatusApproval.test.js` · ca gợi ý điểm giao:133](../../BE/tests/orderStatusApproval.test.js#L133) | Khóa hồi quy `autocomplete/v4`, fallback khi rỗng, không fallback khi lỗi, và `ref_id` dài. | Mock sai endpoint khiến lỗi cũ tái diễn. | Chạy `node --test tests/orderStatusApproval.test.js` trong `BE`. |

- Câu hỏi tự review: Nếu `autocomplete/v4` trả `[null]` (mảng không có phần tử hợp lệ nào) thì `searchCandidates` có fallback sang `search/v4` không? Khi `autocomplete/v4` trả `423` thì có bao nhiêu request đi tới VIETMAP?

### 5. Phạm vi thay đổi
- **Sửa BE (thuộc Mốc 3.3):** `BE/src/services/client/shipperGeocodingService.js`, `BE/src/validators/shipperOrderValidators.js`, `BE/tests/orderStatusApproval.test.js`.
- **Tài liệu:** `docs/task-plans/2026-12-03-giao-dien-shipper-plan.md`, `docs/code-changes/2026-12-03-giao-dien-shipper-change-log.md`. Các file sửa/untracked khác trong worktree tồn tại trước Mốc 3.3.
- Module dùng chung / hồi quy: Không sửa FE, DB hay phân quyền; đã chạy toàn bộ test BE và FE để xác nhận không ảnh hưởng luồng nhận đơn, COD, duyệt/hủy đơn.

### 6. Kiểm chứng và nghiệm thu
| AC | Đạt / Chưa đạt / Chưa kiểm chứng | Bằng chứng hoặc giới hạn |
| --- | --- | --- |
| AC-3.3-01 | Đạt | `BE/tests/orderStatusApproval.test.js` đỏ trước sửa, xanh sau sửa (kiểm `autocomplete/v4`, `ref_id` 611 ký tự, đổi ứng viên). |
| AC-3.3-02 | Đạt | Test kiểm fallback `search/v4` khi rỗng, không fallback khi `423`/`504`/payload sai, từ chối `candidate` 1025 ký tự (`400`) và ứng viên ngoài danh sách (`409`). |
| AC-3.3-03 | Đạt (gọi service với VIETMAP thật) | Đơn `id=4` (`AEON Tân An, Long An, Tây Ninh`) trả `Aeon Tân An...` `(10.5507, 106.3975)` + ứng viên 2 `Galaxy Cinema...` `(10.5505, 106.3975)`; đơn `id=2`, `Landmark 81`, `84/1 Quốc lộ 1` đều đúng. |
| AC-3.3-04 | Đạt phần tự động; chưa kiểm trình duyệt sau restart BE | BE `npm test`: **217/217 pass**; FE `npm test`: **34/34 pass**; FE `npm run lint` & `npm run build` đạt; `node --check` & `git diff --check` đạt. |

- Lệnh đã chạy: `node --check` (2 file BE), `cd BE; npm test` (217/217 pass), `cd FE/my-app; npm test` (34/34 pass), `npm run lint` (0 lỗi), `npm run build` (thành công), `git diff --check` (sạch), chạy trực tiếp `getDeliveryCoordinates` với khóa VIETMAP thật.
- Kịch bản kiểm tra thủ công ghi nhận tại mốc 3.3: Khởi động lại Backend thử nghiệm cổng `4317` → mở giao diện Shipper trên trình duyệt → chọn đơn `AEON Tân An, Long An, Tây Ninh` → kiểm tra vị trí gợi ý là *Aeon Tân An Tuyến Tránh Quốc Lộ 1 Khu Phố Bình Cư 3*, ghim bản đồ tại TP. Tân An, đổi sang *Galaxy Cinema Æon Tân An*, và thử thao tác nhận/hoàn tất giao hàng.
- Điểm dừng của mốc 3.3 là chờ kiểm lại giao diện và quyết định nghiệm thu hoặc yêu cầu review độc lập.
