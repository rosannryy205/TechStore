# Kế hoạch giao diện Shipper và tích hợp bản đồ

Ngày tạo 2026-12-03 · Mốc đầu · Đã duyệt triển khai 1A và 1B

Mốc 2 đang chốt nghiệp vụ và chờ phê duyệt triển khai. [Kế hoạch Shipper tự nhận đơn thật](#mốc-2--shipper-tự-nhận-đơn-thật)

[Biên bản phỏng vấn](../interviews/2026-12-03-giao-dien-shipper-interview.md)

## Mục tiêu và phạm vi

Hiện tại, TechStore có luồng quản trị Order đến Shipping và một mục menu bản đồ chưa có trang tương ứng. Mốc đầu tạo một trang Shipper xem thử với danh sách và chi tiết đơn mẫu, bản đồ tương tác và tuyến chỉ đường thực tế. Mốc sau mới xác định luồng phân công, tài khoản Shipper, dữ liệu đơn thật, xác nhận giao thành công/thất bại và COD. [App](../../FE/my-app/src/App.jsx) · [Menu quản trị](../../FE/my-app/src/components/headerAdmin.jsx#L46) · [ADR 0004](../adr/0004-order-shipping-role-boundary.md)

- **Đã chốt** — Ưu tiên giao diện và API, hoàn thiện trải nghiệm mobile cùng khả năng dùng trên tablet và desktop, sau đó mới đào sâu nghiệp vụ.
- **Đề xuất để duyệt** — Trang riêng `/shipper-preview` trong môi trường phát triển, mở bằng phiên Admin/Staff hiện có. Dữ liệu đơn mẫu có tọa độ điểm giao sẵn. Việc chọn nguồn tọa độ cho đơn thật thuộc vòng sau.
- **Đề xuất bố cục** — Mobile đi từ danh sách đến chi tiết rồi bản đồ, giữ thao tác chính trong tầm tay và bảo toàn đơn đang chọn khi quay lại. Tablet dọc dùng một cột. Tablet ngang và desktop đặt danh sách cạnh phần chi tiết và bản đồ khi đủ chiều rộng.
- **Đề xuất bản đồ** — Một tuyến cho đơn đang chọn. Lấy GPS một lần khi người dùng bấm “Chỉ đường”. Có thể chọn điểm xuất phát mẫu khi GPS bị từ chối hoặc trình duyệt thiếu hỗ trợ. Dùng Leaflet để vẽ tuyến và nền OpenStreetMap có ghi nguồn cho lượt xem thử. Profile `driving-car` dùng cho bài thử, phương tiện vận hành sẽ chốt ở vòng nghiệp vụ. [Leaflet](https://leafletjs.com/examples/quick-start/) · [Chính sách tile OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/) · [Geolocation API](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/getCurrentPosition)

## Luồng dữ liệu

1. Mở trang xem thử → chọn đơn mẫu `TS-101` → đọc địa chỉ và thấy ghim điểm giao.
2. Bấm “Chỉ đường” → lấy GPS hoặc người dùng chọn điểm xuất phát mẫu → Frontend gửi cặp tọa độ qua `httpClient.js` → API nội bộ kiểm phiên, quyền, dữ liệu và giới hạn tần suất → Backend gọi ORS Directions với khóa từ `BE/.env`.
3. API trả hình học tuyến, quãng đường theo mét và thời lượng theo giây → giao diện vẽ tuyến và hiển thị ước tính. Khi đổi đơn trong lúc tải, bỏ kết quả của đơn cũ. Khi GPS, ORS hoặc lớp nền lỗi, địa chỉ và danh sách vẫn thao tác được, giao diện báo lỗi và hiện tùy chọn thử lại phù hợp.

**Bằng chứng khảo sát.** Gọi trực tiếp ORS Directions qua host HeiGIT được cấu hình trong `BE/.env` với hai tọa độ mẫu `[106.6995, 10.7757]` và `[106.7042, 10.7789]`. Nhận HTTP 200, GeoJSON `LineString` gồm 25 điểm, 1.443,7 m và 165,4 giây. Đây là kết quả kiểm tra dịch vụ ngoài. Đường đi qua API TechStore và giao diện sẽ được kiểm chứng khi triển khai. [Tài liệu Directions](https://giscience.github.io/openrouteservice/api-reference/endpoints/directions/) · [Địa chỉ API HeiGIT](https://ask.openrouteservice.org/t/deprecating-api-openrouteservice-org-in-favour-of-api-heigit-org/7912)

## Mốc triển khai và điểm duyệt

| Mốc | Thay đổi dự kiến | Phụ thuộc và điểm kiểm tra |
| --- | --- | --- |
| 1A · Giao diện | Đăng ký trang xem thử trong [App.jsx](../../FE/my-app/src/App.jsx). Thêm page, component và dữ liệu mẫu của màn Shipper. Dùng React, Tailwind và các thành phần chung phù hợp. | Sau khi duyệt plan. Kiểm được danh sách và chi tiết mobile, tablet, desktop với đơn mẫu. |
| 1B · Bản đồ | Thêm component Leaflet, hook GPS/tuyến và API service dùng [httpClient.js](../../FE/my-app/src/services/api/httpClient.js). Mount API xem thử trong [app.js](../../BE/src/app.js) theo Route → Validator → Controller → Service, dùng middleware phiên và quyền của Backend. | Sau khi duyệt plan. Điểm kiểm tra chung là chọn một đơn và thấy tuyến thật, đi kèm nhánh lỗi. |
| Mốc nghiệp vụ | Phỏng vấn phân công, quyền xem đơn thật, xác nhận giao và COD sau khi có bản xem thử. | Người dùng đánh giá bản giao diện và duyệt kế hoạch nghiệp vụ riêng. |

Mốc đầu dự kiến thêm một thư viện bản đồ vào Frontend và một endpoint nội bộ `POST /api/admin/shipper-preview/directions`. Body nhận điểm xuất phát và đích dưới dạng tọa độ có tên trường rõ ràng. Service chuyển sang thứ tự kinh độ, vĩ độ khi gọi ORS. Route và trang chỉ bật trong môi trường phát triển. Tận dụng phiên Admin/Staff đang hoạt động, kiểm tra quyền trên server và giới hạn truy vấn đến ORS. Dữ liệu GPS chỉ phục vụ lần tính đường. Nếu cần phục hồi, gỡ route xem thử và phần tích hợp theo diff mốc này. Mốc đầu dùng dữ liệu mẫu và không cần migration. [Route đơn hiện có](../../BE/src/routes/admin/orderRoutes.js) · [Xử lý ngoại lệ](../../BE/src/middleware/errorHandler.js)

## Tiêu chí nghiệm thu đề xuất

| AC | Tiêu chí và cách kiểm chứng |
| --- | --- |
| AC-01 | Trong khung 360 và 390 px, từ thẻ đơn mở được chi tiết và bản đồ bằng thao tác chạm. Quay về danh sách vẫn giữ đúng đơn đang chọn. Kiểm tra không cuộn ngang, vùng an toàn ở mép dưới và thao tác cuộn quanh bản đồ. |
| AC-02 | Tablet 768–1024 px kiểm tra cả dọc và ngang. Desktop từ 1280 px hiển thị đồng thời danh sách và nội dung của đơn đang chọn. Xoay thiết bị hoặc đổi chiều rộng không làm mất lựa chọn. |
| AC-03 | Với cặp tọa độ mẫu, API TechStore nhận tuyến thật và giao diện hiển thị tuyến, quãng đường, thời gian. Kiểm tra khóa chỉ có ở server và không xuất hiện trong request của trình duyệt hoặc bản build. |
| AC-04 | Từ chối GPS, gửi tọa độ ngoài khoảng, mô phỏng timeout/hết hạn mức, hoặc đổi đơn khi đang tải. Địa chỉ vẫn đọc được, lỗi có thể xử lý và tuyến cũ không hiện trên đơn mới. |
| AC-05 | Thiếu phiên hoặc dùng phiên Customer bị Backend từ chối. API xem thử không được mount ngoài môi trường phát triển. Kiểm tra luồng đơn hàng hiện có qua các bài test hồi quy liên quan. |

Khi triển khai, chạy `git diff --check`, syntax check cho JS Backend và lint/build/test của FE cùng test API. Kiểm tra GPS trên thiết bị có HTTPS hoặc ngữ cảnh bảo mật thích hợp. Ghi rõ phạm vi đã thử trên thiết bị thật và trình duyệt mô phỏng trong Code Review Guide, rồi review độc lập trước nghiệm thu.

## Baseline và phê duyệt

Worktree `UI_Shipper` · nhánh `UI/Shipper_UI` · HEAD `a1960e2fe680ac94deeaa2f428545bf770a4bab9`. Có thay đổi unstaged tại `package-lock.json` từ trước, và biên bản phỏng vấn đang là file untracked.

Người dùng yêu cầu thực hiện cả 1A và 1B theo [DESIGN.md](../../DESIGN.md), đồng thời bổ sung quy tắc tuân thủ thiết kế vào [AGENTS.md](../../AGENTS.md). Quy chuẩn áp dụng vào giao diện tác nghiệp theo token và breakpoint tại root. Sau mốc đầu, dùng bản xem thử để đi tiếp vào nghiệp vụ.

Sau khi xem thử, người dùng báo header chưa theo quy chuẩn và không lấy được tuyến. Đã áp dụng hai hàng điều hướng cố định theo `DESIGN.md` và tách kết nối dev của `UI_Shipper` sang Backend cổng 4317 để tránh trỏ vào worktree ở cổng 3000. Tiêu chí mốc đầu giữ theo bảng trên. [Bằng chứng và cấu hình worktree](../code-changes/2026-12-03-giao-dien-shipper-change-log.md#sửa-sau-khi-người-dùng-xem-thử--header-và-kết-nối-backend)

Người dùng chốt Admin/Staff dừng ở Shipping và Shipper xác nhận giao thành công hoặc thất bại. Bản xem thử được bổ sung hai nút kết quả giao cho đơn mẫu, thay các icon tìm kiếm và giỏ ở header bằng Đăng xuất, và bỏ nút Bản đồ khỏi hàng điều hướng phụ. Lưu kết quả giao của đơn thật phụ thuộc quyết định phân công và xử lý thất bại ở vòng 3 của [biên bản phỏng vấn](../interviews/2026-12-03-giao-dien-shipper-interview.md#vòng-3--kết-quả-giao-hàng).

## Mốc 2 · Shipper tự nhận đơn thật

Ngày cập nhật 2026-12-04 · Người dùng xác nhận luồng và duyệt triển khai cả 2A–2C. [Biên bản vòng 5](../interviews/2026-12-03-giao-dien-shipper-interview.md#vòng-5--rà-luồng-giao-hàng-trước-triển-khai)

MySQL cấu hình cho worktree còn thiếu `shipper` trong `users.role`, **Chờ nhận hàng** trong `orders.order_status` và `orders.shipper_id → users.id`. `users.id` có kiểu `INT`. Tại thời điểm kiểm tra có 0 đơn `shipping`. Kiểm tra hồi quy nền chạy trên dữ liệu thử riêng với 25 test đạt. [Kết quả khảo sát](../interviews/2026-12-03-giao-dien-shipper-interview.md#vòng-5--rà-luồng-giao-hàng-trước-triển-khai)

### Trước và sau

| Khu vực | Hiện tại | Sau mốc 2 theo đề xuất |
| --- | --- | --- |
| Đăng nhập | `users.role` chỉ có Admin, Staff, Customer. Login điều hướng Admin/Staff đến Admin và những role khác về trang chủ. Bản xem thử Shipper chỉ chạy dev cho Admin/Staff. [User model](../../BE/src/models/userModel.js#L35) · [Điều hướng login](../../FE/my-app/src/auth/login.jsx#L50) · [Preview route](../../FE/my-app/src/App.jsx#L96) | Admin cấp vai trò `shipper` qua công cụ nội bộ. Đăng ký công khai cấp Customer. Phiên Shipper đang hoạt động được chuyển tới `/shipper` và dùng tài khoản cho công việc giao hàng. |
| Quyền Staff | Vai trò Staff đang hoạt động có quyền duyệt đơn. [Backend duyệt đơn](../../BE/src/services/orderStatusService.js#L13) | Chỉ Staff được Admin cấp quyền theo tài khoản mới được duyệt đơn lẻ hoặc hàng loạt. Admin và Staff đã được cấp quyền duyệt đến **Đang giao**. |
| Danh sách | Preview dùng địa chỉ và tọa độ mẫu. Order thật đã lưu tên, điện thoại, email và địa chỉ chốt lúc đặt hàng. [Trang preview](../../FE/my-app/src/pages/admin/shipperPreview.jsx#L28) · [Dữ liệu người nhận](../../BE/src/models/orderModel.js#L19) | **Đơn cần giao** chứa Order `shipping` đủ điều kiện, chưa có Shipper. **Đơn của tôi** chứa Order **Chờ nhận hàng** do phiên hiện tại phụ trách. Đề xuất hiện mã đơn, tên và địa chỉ ngay trong **Đơn cần giao**, hiện thêm số điện thoại sau khi nhận. |
| Nhận đơn | Admin/Staff duyệt tối đa tới `shipping`. Schema chưa có bước **Chờ nhận hàng**. [Luồng trạng thái](../../BE/src/services/orderStatusService.js#L5) | Khi Shipper nhận, đổi **Đang giao → Chờ nhận hàng** và gán `shipper_id` theo phiên đăng nhập. Đơn còn trống người phụ trách giữ **Đang giao**. Giá trị `order_status` đề xuất là `awaiting_receipt`. |
| Kết quả giao | Hai nút kết quả chỉ ghi vào trạng thái giao diện xem thử. [Trang preview](../../FE/my-app/src/pages/admin/shipperPreview.jsx#L72) | Shipper phụ trách chuyển **Chờ nhận hàng** sang **Đã giao thành công** hoặc **Giao thất bại**. COD thành công cần xác nhận đã thu tiền. Giao thất bại cuối cùng cần lý do. |

Mốc 2A và 2B chuẩn bị schema, vai trò, đăng nhập, danh sách, quyền xem chi tiết và nhận đơn. **Chờ nhận hàng** hiển thị trong theo dõi của khách và Admin/Staff. Quyền Admin/Staff duyệt vẫn kết thúc tại **Đang giao** theo [ADR 0004](../adr/0004-order-shipping-role-boundary.md). Đơn thật có địa chỉ dạng văn bản, hiển thị được địa chỉ khi chưa có nguồn tọa độ đáng tin cậy cho bản đồ.

### Luồng và xử lý đồng thời

- Admin hoặc Staff đã được cấp quyền duyệt Order đến **Đang giao** → Order đủ điều kiện vào **Đơn cần giao** → Shipper A bấm **Nhận đơn** → Backend lấy ID từ phiên, khóa dòng Order và kiểm `order_status = shipping`, `shipper_id IS NULL` → cùng một giao dịch cập nhật trạng thái, người phụ trách và lịch sử → Order sang **Đơn của tôi**. Dùng cách khóa dòng và ghi lịch sử đã có trong [orderStatusService.js](../../BE/src/services/orderStatusService.js#L40). Nếu một phần ghi lỗi, giao dịch hoàn tác toàn bộ.
- A và B cùng nhận Order `TS-101` → chỉ một Shipper thấy **Chờ nhận hàng** trong **Đơn của tôi** → người còn lại nhận thông báo “Đơn vừa được Shipper khác nhận” và làm mới danh sách. Nếu A gửi lại do mất phản hồi, Backend trả kết quả đã lưu khi A vẫn là người phụ trách và đơn còn **Chờ nhận hàng**. Lịch sử ghi một lần. Phản hồi lỗi của B không chứa chi tiết người nhận.
- Danh sách ở B loại đơn đã được A nhận trong lần tải kế tiếp. Tải lại định kỳ khi trang đang hiển thị, khi quay lại và ngay khi gặp xung đột. Chi tiết lấy từ mục được chọn trong trang danh sách đã kiểm quyền. Nếu mục đó biến mất sau lần tải lại, xóa lựa chọn và thông báo cho người dùng. Backend kiểm quyền và tình trạng Order mỗi lần nhận.

### Triển khai và phục hồi

1. **2A · Schema và tương thích trạng thái.** Thêm `shipper` vào `users.role`, `awaiting_receipt` và `delivery_failed` vào `orders.order_status`. Thêm `orders.shipper_id` nullable cùng kiểu `users.id`, với khóa ngoại và index phục vụ hai danh sách. Thêm `users.can_approve_orders` mặc định `false` để lưu quyền duyệt riêng của Staff. Thêm quan hệ Shipper tại [models/index.js](../../BE/src/models/index.js#L69). Dùng `STATUSES` để đọc, lọc và đếm trạng thái mới, giữ các đích duyệt hiện tại trong `NEXT`. Kiểm [Admin order service](../../BE/src/services/admin/orderService.js#L13) để trường nội bộ chỉ xuất hiện ở phản hồi được thiết kế trả trường đó. Bổ sung nhãn, bộ lọc và lịch sử chi tiết ở Admin và màn theo dõi của khách. Kiểm Order Completed có lịch sử từ trước migration. Mốc này chuẩn bị dữ liệu và màn đọc cho 2B và 2C.
2. **2B · Tài khoản, API và giao diện tự nhận.** Cơ chế nội bộ cấp vai trò dùng [requireActiveAdmin.js](../../BE/src/middleware/requireActiveAdmin.js). Kiểm đăng ký công khai vẫn cấp Customer, và chặn Shipper dùng thao tác mua hàng qua [Cart routes](../../BE/src/routes/client/cartRoutes.js#L18) và [Order routes](../../BE/src/routes/client/orderRoutes.js#L17). API Shipper có danh sách phân trang theo **Đơn cần giao** hoặc **Đơn của tôi**, và thao tác nhận đơn. Trả dữ liệu đủ trình bày danh sách lẫn chi tiết, với các trường theo quyền ở từng danh sách. Tái sử dụng `httpClient.js` và bố cục danh sách, chi tiết của preview cho route `/shipper`. Giữ phản hồi đang xử lý, thành công, lỗi và xung đột. Từ 834 px dùng bố cục danh sách cạnh chi tiết theo [DESIGN.md](../../DESIGN.md).
   - Admin cấp và thu hồi một quyền `can_approve_orders` cho Staff qua công cụ nội bộ. Kiểm quyền trong `advanceOrder`, đường gọi dùng chung cho duyệt đơn lẻ và hàng loạt. Giao diện quản trị chỉ hiện thao tác duyệt cho phiên có quyền. Giữ nghiệp vụ xem và hủy đơn theo quyền hiện hành. Khi chuyển sang bản mới, Admin cấp quyền cho những Staff cần tiếp tục duyệt.
3. **2C · Kết quả giao.** API kiểm đúng Shipper đang hoạt động phụ trách theo `shipper_id` và Order đang **Chờ nhận hàng**. Tái sử dụng `completed` cho giao thành công. Với COD, Shipper xác nhận đã thu tiền rồi Backend ghi `completed`, `payment_status = paid` và lịch sử trong cùng một giao dịch. Đơn trả trước giữ trạng thái thanh toán. **Giao thất bại** (`delivery_failed`) là kết quả cuối cần lý do trong lịch sử. Đơn còn giao lại giữ trạng thái và người phụ trách. Quy trình hoàn kho và hoàn tiền thực hiện riêng. Hoàn tất mốc này trước khi đưa luồng giao thật vào vận hành.
4. **Điểm dừng.** Người dùng duyệt cả 2A–2C và xác nhận hiển thị số điện thoại sau khi Shipper nhận. 2B và 2C phụ thuộc migration đã kiểm chứng. Nếu môi trường đưa vào vận hành có đơn `shipping` đã bàn giao bên ngoài, cần đối soát trước khi mở danh sách. Dừng sau triển khai và review độc lập để người dùng nghiệm thu.

Migration cần chạy lặp được trên MySQL cô lập, có kiểm tra trước/sau cho dữ liệu cũ. [Startup hiện chạy `sync({ alter: true })`](../../BE/src/config/db.js#L21), nên khi phát hành cần phối hợp migration với việc cập nhật các phiên bản ứng dụng dùng chung DB trước khi bật ghi trạng thái mới. Khi phục hồi, dừng thao tác nhận mới và giữ phiên bản đọc được **Chờ nhận hàng** cùng dữ liệu người phụ trách. Việc gỡ giá trị enum hoặc cột cần bước riêng sau khi sao lưu và đối soát các đơn đã nhận.

### Tiêu chí kiểm chứng dự kiến

| AC | Tiêu chí |
| --- | --- |
| AC-2-01 | Migration chạy lần đầu và chạy lại trên MySQL cô lập. Người mua, trạng thái và dữ liệu Order cũ giữ đúng. Kiểm enum, khóa ngoại, index, `shipper_id = NULL` trên đơn cũ và mặc định quyền duyệt Staff là `false`. |
| AC-2-02 | Hai phiên Shipper nhận cùng lúc. DB lưu một ID, đổi đúng sang **Chờ nhận hàng** và ghi một dòng lịch sử. Người thắng thấy đơn trong **Đơn của tôi** và thử lại được nếu mất phản hồi. Đơn và chi tiết đang mở biến mất khỏi màn hình của bên còn lại trong lượt tải mới. Danh sách của bên còn lại và phản hồi khi nhận trùng đều không trả thông tin đơn đã được người khác nhận. Thử lỗi ghi lịch sử và kiểm toàn bộ thay đổi được hoàn tác. |
| AC-2-03 | Chỉ Admin đang hoạt động cấp role Shipper qua cơ chế nội bộ. Đăng ký công khai vẫn tạo Customer. Khách, Admin/Staff hoặc tài khoản khóa không thao tác qua API giao hàng của Shipper. Đối chiếu các trường trước/sau nhận theo Q1 và quyền sử dụng API mua hàng theo Q4. |
| AC-2-04 | Kiểm 360/390 px, tablet hai hướng và desktop. Trạng thái đang tải, không còn đơn, lỗi mạng, mất quyền và xung đột có phản hồi rõ. Dùng được bàn phím, không tràn ngang với địa chỉ dài và giữ vùng chạm 44 px theo `DESIGN.md`. |
| AC-2-05 | Admin và khách đọc đúng nhãn **Chờ nhận hàng** và **Giao thất bại**, bộ lọc và lịch sử. **Đang giao** vẫn dùng cho đơn chưa được nhận. Luồng quản trị dừng ở **Đang giao**. Dữ liệu và lịch sử Completed cũ vẫn đọc được. |
| AC-2-06 | Shipper phụ trách xác nhận kết quả và ghi một dòng lịch sử. Shipper khác, Admin/Staff, Customer và tài khoản bị khóa bị từ chối. Hai kết quả gửi đồng thời chỉ có một kết quả được ghi. Lỗi ghi lịch sử hoàn tác cả trạng thái và thanh toán. |
| AC-2-07 | Admin cấp và thu hồi quyền cho Staff. Staff thiếu quyền bị từ chối khi duyệt đơn lẻ hoặc hàng loạt. Staff được cấp duyệt tối đa đến **Đang giao**. Thu hồi có hiệu lực với lần duyệt kế tiếp của phiên đang mở. Kiểm Staff, Customer và Shipper không tự cấp quyền. |
| AC-2-08 | Xác nhận giao thành công COD thiếu xác nhận đã thu tiền bị từ chối. Khi xác nhận đủ, đơn chuyển `completed` và `paid` cùng lúc. Đơn trả trước giữ trạng thái thanh toán. Thất bại cuối thiếu lý do bị từ chối. Thất bại có lý do giữ nguyên tồn kho và thanh toán. Đơn còn giao lại giữ **Chờ nhận hàng** với Shipper hiện tại. |

### Điểm rà Web Interface Guidelines từ giao diện mẫu

- [`shipperPreview.jsx:88`](../../FE/my-app/src/pages/admin/shipperPreview.jsx#L88) — Thiếu liên kết bỏ qua điều hướng. Ở màn chi tiết mobile, heading chính bị ẩn ở dòng 89.
- [`shipperPreview.jsx:28`](../../FE/my-app/src/pages/admin/shipperPreview.jsx#L28) — Đơn đang chọn và ô tìm kiếm chỉ giữ trong state. Màn thật cần URL đồng bộ tab, lựa chọn và bộ lọc phù hợp. URL chỉ chứa định danh, không chứa dữ liệu người nhận.
- [`shipperPreview.jsx:108`](../../FE/my-app/src/pages/admin/shipperPreview.jsx#L108) — Ô tìm đơn đã có label, còn thiếu `name` và `autoComplete="off"`.
- [`shipperPreview.jsx:128`](../../FE/my-app/src/pages/admin/shipperPreview.jsx#L128) — Nút chọn đơn thiếu phản hồi hover. Dòng 134 thiếu quy tắc ngắt địa chỉ có chuỗi dài liền nhau.
- [`confirmDialog.jsx:84`](../../FE/my-app/src/components/confirmDialog.jsx#L84) — Hộp thoại đặt `aria-modal` nhưng chưa đưa focus vào, giữ focus trong hộp thoại và trả lại khi đóng. Dòng 73 dùng `transition-all` và chưa có giảm chuyển động. Áp dụng nếu dùng hộp thoại này cho luồng thật.

### Baseline và phê duyệt mốc 2

Worktree `UI_Shipper`, nhánh `UI/Shipper_UI`, HEAD `a1960e2fe680ac94deeaa2f428545bf770a4bab9`. Baseline chứa các thay đổi unstaged và file untracked của preview Shipper, quy chuẩn thiết kế, glossary và tài liệu trước đó, cùng thay đổi có sẵn ở lockfile root. Index trống. Việc duyệt 1A/1B áp dụng cho bản xem thử trước đó.

- Cập nhật ngày 2026-12-04. Đề xuất ban đầu giữ **Đang giao** sau khi nhận. Người dùng chốt chuyển sang **Chờ nhận** ngay khi Shipper nhận và giữ **Đang giao** cho đơn chưa có Shipper. Người dùng đồng ý mốc 2 dừng ở tự nhận và chỉ Admin cấp tài khoản Shipper. Quyết định nghiệp vụ đã được ghi nhận. Phê duyệt triển khai 2A và 2B đang chờ. [Biên bản vòng 4](../interviews/2026-12-03-giao-dien-shipper-interview.md#vòng-4--nhiều-shipper-tự-nhận-đơn)
- Rà soát ngày 2026-12-04. Người dùng xác nhận nhãn **Chờ nhận hàng** và kết quả cuối chỉ do Shipper ghi. Kế hoạch bổ sung 2C để hoàn thiện luồng đã mô tả. Q1–Q3 vòng 5 và phê duyệt triển khai các mốc đang chờ. [Biên bản vòng 5](../interviews/2026-12-03-giao-dien-shipper-interview.md#vòng-5--rà-luồng-giao-hàng-trước-triển-khai)
- Chốt nghiệp vụ ngày 2026-12-04. Quyền duyệt Staff chuyển từ cấp theo vai trò sang cấp riêng theo tài khoản do Admin quản lý. Người dùng đồng ý quy tắc thất bại, giao lại và COD. Phương án lưu quyền và thứ tự triển khai ở 2A–2C chờ duyệt. [Biên bản vòng 5](../interviews/2026-12-03-giao-dien-shipper-interview.md#vòng-5--rà-luồng-giao-hàng-trước-triển-khai)
- Rút gọn phương án theo yêu cầu của người dùng. Kiểm quyền duyệt tại `advanceOrder`, dùng dữ liệu danh sách để hiển thị chi tiết, và dùng cách khóa dòng cùng lịch sử hiện có để xử lý nhận đơn đồng thời. Tiêu chí AC-2-02 kiểm quyền xem và nhận trùng qua điểm vào danh sách và nhận đơn.
- Phê duyệt ngày 2026-12-04. Sau khi xem lại luồng từ Admin/Staff đến Shipper và kết quả COD, người dùng xác nhận đúng ý và yêu cầu bắt đầu triển khai kế hoạch. Phạm vi thực hiện gồm 2A–2C.

## Mốc 3 · Bản đồ theo địa chỉ đơn thật

Ngày cập nhật 2026-12-06 · Người dùng đã duyệt hiện bản đồ trước và sau khi nhận, dùng VIETMAP, gửi chuỗi địa chỉ giao hàng và kiểm thử giả lập. [Biên bản vòng 6](../interviews/2026-12-03-giao-dien-shipper-interview.md#vòng-6--bản-đồ-điểm-giao-của-đơn-thật)

### Hiện trạng và luồng đề xuất

- [Shipper](../../FE/my-app/src/pages/client/shipper.jsx) mở cùng [chi tiết đơn thật](../../FE/my-app/src/components/admin/shipper/shipperDeliveryDetail.jsx#L46) trước và sau khi nhận. Cả hai trạng thái có địa chỉ dạng chữ. [Bản đồ Leaflet hiện có](../../FE/my-app/src/components/admin/shipper/shipperMap.jsx) cần vĩ độ và kinh độ. Thử Pelias hiện có trên dữ liệu công cộng cho thấy địa chỉ đầy đủ không có kết quả và tên địa danh trả điểm sai vùng.
- Chọn đơn → Frontend gửi ID đơn tới API Shipper → Backend kiểm phiên, trạng thái và người phụ trách → đọc địa chỉ chốt trên đơn rồi gọi VIETMAP Geocode/Place với cấu hình phía server → trả điểm phù hợp → Leaflet ghim trong chi tiết. API chỉ đọc đơn `shipping` chưa có người phụ trách hoặc đơn `awaiting_receipt` của chính Shipper. Đề xuất chỉ gửi chuỗi địa chỉ đến nhà cung cấp. [VIETMAP Geocode](https://maps.vietmap.vn/docs/map-api/geocode-version/geocode-v4/) · [VIETMAP Place](https://maps.vietmap.vn/docs/map-api/place-v4/)
- Chọn hai địa chỉ khác nhau → bản đồ dùng cùng đơn đang mở, bỏ phản hồi cũ nếu đổi lựa chọn. Nếu điểm chính xác chưa xác định được, nhiều kết quả không phân biệt được, thiếu khóa hoặc nhà cung cấp hết hạn mức, hiện địa chỉ chữ và trạng thái lỗi phù hợp. Nhận đơn và ghi kết quả giao vẫn thực hiện được.
- Tích hợp bản đồ ghim điểm đích trong mốc này. GPS, tính tuyến đường, sửa địa chỉ và lưu tọa độ vào DB là các bước riêng nếu có yêu cầu.

### Phạm vi, kiểm thử và phục hồi

| AC | Kiểm chứng |
| --- | --- |
| AC-3-01 | Đơn có địa chỉ khớp hiện ghim khi mở **Đơn cần giao** và tiếp tục hiện cùng điểm ở **Đơn của tôi** sau khi nhận. Đổi đơn giữa lúc tải không hiện ghim của đơn trước. |
| AC-3-02 | API dùng địa chỉ từ DB và kiểm quyền trước khi gọi nhà cung cấp. Sai vai trò, đơn đã có người khác phụ trách và đơn không thuộc trạng thái được phép không được tra cứu. Chỉ gửi địa chỉ và tham số tra cứu đến nhà cung cấp. |
| AC-3-03 | Không có kết quả đáng tin, thiếu cấu hình, hoặc lỗi dịch vụ đều giữ địa chỉ, không ghim vị trí suy đoán và không chặn thao tác giao. Kiểm cả địa chỉ sai tỉnh, sai số nhà và kết quả mơ hồ. |
| AC-3-04 | Kiểm Chrome mobile, tablet và desktop. Chạy hồi quy hai Shipper tranh đơn, nhận đơn, giao COD và chuyển trạng thái. Dùng phản hồi nhà cung cấp giả lập cho kiểm thử tự động, sau đó thử với địa chỉ công cộng khi có khóa thật. |

- Dự kiến sửa route, controller và service Shipper để bổ sung API tra cứu theo ID, thêm service gọi VIETMAP, cập nhật API client và chi tiết Shipper để tái sử dụng Leaflet. Giữ khóa `VIETMAP_API_KEY` phía server, dùng timeout và giới hạn lượt gọi. Không có migration. Nếu cần phục hồi, hoàn nguyên route và phần hiển thị của mốc, luồng địa chỉ chữ hoạt động như trước.
- Worktree `UI_Shipper`, nhánh `UI/Shipper_UI`, HEAD `a1960e2fe680ac94deeaa2f428545bf770a4bab9`. Có thay đổi sẵn ở các route, service, UI và tài liệu Shipper. Index trống. Chưa có `VIETMAP_API_KEY`, nên kiểm thử tích hợp thật phụ thuộc khóa.

### Mốc 3.1 · Chuẩn hóa địa chỉ khi đối chiếu điểm giao

Ngày cập nhật 2026-12-06 · Người dùng duyệt phần sửa TS-2 và kiểm tra với VIETMAP thật. Worktree `UI_Shipper`, nhánh `UI/Shipper_UI`, HEAD `a1960e2fe680ac94deeaa2f428545bf770a4bab9`. Service tra tọa độ và test đã có thay đổi trong worktree. Index Git trống.

- **TS-2** — VIETMAP có ứng viên khớp số nhà, đường, phường, quận và thành phố. Địa chỉ đơn lặp thành phố bằng hai cách viết và có mã bưu chính ở cuối. Tra thử bản rút gọn đã trả tọa độ. [Điểm so khớp](../../BE/src/services/client/shipperGeocodingService.js#L52)
- **TS-3** — Ba ứng viên cùng số nhà dẫn đến ba tọa độ khác nhau. Dữ liệu Place chưa xác nhận tên đường đúng với đơn. Giữ trạng thái chưa xác định được điểm giao cho đến khi có căn cứ xác nhận địa chỉ hoặc tọa độ.
- **Thay đổi dự kiến** — Sửa `normalizeAddress` tại [shipperGeocodingService.js](../../BE/src/services/client/shipperGeocodingService.js#L6). Chỉ chuẩn hóa khi đối chiếu: bỏ tiền tố “Số” ngay trước số nhà, quy `TPHCM` và `Hồ Chí Minh` về cùng cách viết, gộp hai thành phần thành phố liền nhau nếu đồng nghĩa, và bỏ mã bưu chính đứng riêng cuối địa chỉ đầy đủ. Giữ chuỗi địa chỉ lưu trên đơn, số nhà kể cả phần hẻm, tên đường, phường, quận và tỉnh/thành.
- **Luồng** — Địa chỉ trên đơn → VIETMAP Geocode → so khớp sau chuẩn hóa → đúng một ứng viên → Place → so khớp lại → hiện ghim. Sai số nhà, sai tên đường, khác khu vực hoặc còn nhiều điểm khớp → giữ địa chỉ chữ và báo chưa xác định được điểm.
- **Điểm dừng và phục hồi** — Triển khai riêng phần chuẩn hóa sau duyệt, chỉ sửa service và test Backend hiện có. Có thể hoàn nguyên diff của mốc. Kiểm lại bằng địa chỉ công cộng và đọc đơn có sẵn qua luồng tra cứu; không sửa đơn hoặc chạy migration.

| AC | Kiểm chứng |
| --- | --- |
| AC-3.1-01 | Địa chỉ giả lập có tiền tố “Số”, thành phố lặp và mã bưu chính cuối vẫn ghim đúng sau hai bước Geocode và Place. |
| AC-3.1-02 | Sai số nhà, đường, hẻm hoặc tỉnh/thành và nhiều điểm khớp không tạo ghim. TS-3 vẫn báo chưa xác định khi các ứng viên chưa khớp. |
| AC-3.1-03 | Kiểm tra lại TS-2 với VIETMAP thật và xác nhận có tọa độ cho đúng đơn. Hồi quy quyền theo Shipper, địa chỉ chữ và các thao tác giao hàng. |

Nếu người dùng cần xử lý TS-3 ngay trên giao diện, khảo sát bước nhập địa chỉ chuẩn hoặc ghim vị trí do người nhận xác nhận. Cần chốt ai được xác nhận, nguồn bằng chứng và cách lưu trước khi lập mốc riêng.

### Mốc 3.2 · Gợi ý điểm giao cho mọi định dạng địa chỉ

Ngày cập nhật 2026-12-06 · Người dùng duyệt triển khai tìm địa chỉ tự do cho mọi đơn, hiển thị ghim gợi ý, cho đổi điểm và kiểm với VIETMAP thật. [Biên bản vòng 7](../interviews/2026-12-03-giao-dien-shipper-interview.md#vòng-7--tìm-điểm-giao-từ-địa-chỉ-tự-do)

- **Trước** — [Service tra tọa độ](../../BE/src/services/client/shipperGeocodingService.js#L59) yêu cầu khớp chuỗi ở Geocode và Place. Phản hồi VIETMAP thật đã tìm được AEON theo tên nhưng có tên hiển thị và thành phần đường khác chuỗi đơn, nên ghim bị loại.
- **Sau** — Khách vẫn nhập địa chỉ tự do. Shipper mở đơn → backend dùng chuỗi đã lưu để tìm VIETMAP → UI hiện tên, địa chỉ của tối đa ba kết quả đầu → xem bản đồ của kết quả đầu dưới nhãn **Vị trí gợi ý** → Shipper có thể chọn ứng viên khác. Tọa độ được lấy bằng Place cho điểm đang xem. Địa chỉ gốc luôn hiện cạnh gợi ý. [VIETMAP Geocode v4](https://maps.vietmap.vn/docs/map-api/geocode-version/geocode-v4/) · [VIETMAP Place v4](https://maps.vietmap.vn/docs/map-api/place-v4/)
- **Ranh giới** — Áp dụng cùng một luồng cho số nhà, hẻm, tên đường, khu phố, địa danh, cách viết tắt và địa chỉ chưa đầy đủ. Thứ tự do VIETMAP xếp không xác nhận đó là đúng điểm nhận. Khi không có kết quả hoặc Place lỗi, giữ địa chỉ chữ và nút tác nghiệp. Khi còn nhiều điểm, Shipper đọc địa chỉ từng gợi ý để chọn. Việc xem hoặc chọn ghim không ghi thay đổi vào đơn.
- **Phạm vi và phục hồi** — Sửa API điểm giao và service VIETMAP để trả tên, địa chỉ và các gợi ý thuộc đơn đủ quyền. Khi yêu cầu xem ứng viên khác, backend kiểm ứng viên thuộc kết quả tra địa chỉ của đơn. Cập nhật [hook tọa độ](../../FE/my-app/src/hooks/client/useShipperDestination.js) và [chi tiết Shipper](../../FE/my-app/src/components/admin/shipper/shipperDeliveryDetail.jsx), tái sử dụng Leaflet. Giữ địa chỉ gốc, quyền Shipper, giới hạn gọi và trạng thái đơn. Không cần migration, chỉ giữ lựa chọn trong trang khi chuyển sang **Đơn của tôi**. Có thể hoàn nguyên phần API và UI của mốc để về chế độ bản đồ cũ.

| AC | Kiểm chứng |
| --- | --- |
| AC-3.2-01 | Tên địa điểm thiếu tên đường, địa chỉ ngắn/lặp phần hành chính, số nhà và hẻm được tra theo cùng luồng. Có kết quả hợp lệ thì xem được ghim gợi ý. |
| AC-3.2-02 | Nhiều vị trí khác nhau hiện tên và địa chỉ để Shipper đối chiếu. Chọn vị trí thứ hai cập nhật đúng ghim. Kết quả của đơn trước không ghi đè đơn mới. |
| AC-3.2-03 | Điểm đang xem giữ được khi nhận đơn. Không có kết quả hoặc lỗi dịch vụ vẫn nhận và giao được. Sai quyền, đơn đã được người khác nhận và ứng viên ngoài đơn bị từ chối. |
| AC-3.2-04 | Hồi quy Backend/Frontend, kiểm mobile/tablet/desktop và gọi VIETMAP thật bằng mẫu công cộng có tên địa điểm, số nhà và khu vực. |

Baseline worktree `UI_Shipper`, nhánh `UI/Shipper_UI`, HEAD `a1960e2fe680ac94deeaa2f428545bf770a4bab9`. Các file map, API Shipper và tài liệu đã có thay đổi trong worktree. Git index trống.

### Mốc 3.3 · Sửa lỗi nhận sai địa chỉ bằng VIETMAP Autocomplete v4

Ngày cập nhật 2026-12-10 · **Trạng thái: Đã duyệt Phương án A (`display_type="3"`) và đã triển khai Mốc 3.3 · Chờ kiểm tra trình duyệt sau khi khởi động lại BE cổng 4317 và nghiệm thu.**

#### 1. Nguyên nhân đã xác minh bằng bằng chứng thực tế

- **Hiện trạng:** [`searchCandidates`](../../BE/src/services/client/shipperGeocodingService.js#L29) đang gọi `https://maps.vietmap.vn/api/search/v4` (`display_type=3`), lấy tối đa 3 ứng viên đầu rồi gọi `place/v4` theo `ref_id`.
- **Tái hiện trực tiếp trên đơn thật trong DB (`orders.id = 4`):** Với chuỗi `"AEON Tân An, Long An, Tây Ninh"`, `search/v4` (mọi `display_type` 1/2/3/5/6/trống) đều bỏ từ `"AEON"` và nhầm `"Tân An"` thành `"Xã Tân Ân, Cần Đước"`, trả về:
  - `Ngã Ba Tân Ân · Xã Cần Đước, Tỉnh Tây Ninh` (`10.4925, 106.5934` — lệch ~22 km)
  - `Kem Tươi Tân Ân · Xã Cần Đước, Tỉnh Tây Ninh`
  - `Trạm Y Tế Xã Tân Ân · Lê Hồng Phong, Xã Cần Đước, Tỉnh Tây Ninh`
- **Kiểm chứng đối chiếu `search/v4` vs `autocomplete/v4` trên khóa VIETMAP thật:**
  - `AEON Tân An, Long An, Tây Ninh`: `autocomplete/v4` trả đúng `Aeon Tân An Tuyến Tránh Quốc Lộ 1 Khu Phố Bình Cư 3 | Phường Long An, Tỉnh Tây Ninh` → `place/v4` trả `(10.550668, 106.397535)` và `Galaxy Cinema Æon Tân An Tuyến Tránh QL 1` → `(10.550457, 106.397503)`.
  - `Landmark 81, Bình Thạnh, TP.HCM`: `search/v4` lệch sang `81 Bình Thành, Bình Tân` (~15 km); `autocomplete/v4` đúng `Landmark 81 Đường Điện Biên Phủ, TP.HCM`.
  - `84/1 Quốc lộ 1`: `search/v4` bỏ `84/` và nhảy ra `1 Quốc Lộ 1, Đà Nẵng`; `autocomplete/v4` giữ đúng `84/1 Quốc Lộ 1 Khu Phố 2, TP.HCM`.
  - Các địa chỉ có cấu trúc đầy đủ (`35 Quốc Lộ 1A, Thới An, Quận 12...`, `197 Trần Phú...`, `12 Nguyễn Huệ...`, `456 Cách Mạng Tháng 8...`): `autocomplete/v4` trả cùng kết quả đầu và cùng tọa độ với `search/v4`.
- **Phát hiện phụ về độ dài `ref_id`:** `autocomplete/v4` trả `ref_id` dạng `vm:ADDRESS:...` mã hóa cả chuỗi tên địa điểm, đã ghi nhận dài tới **393 ký tự** ở mẫu đơn #3 (`House Of Luggage Hol Aeon Tân An...`), tiệm cận trần `512` ký tự ở [`shipperGeocodingService.js:36`](../../BE/src/services/client/shipperGeocodingService.js#L36) và [`shipperOrderValidators.js:11`](../../BE/src/validators/shipperOrderValidators.js#L11).
- **Lý do test cũ không bắt được lỗi:** [`orderStatusApproval.test.js:119`](../../BE/tests/orderStatusApproval.test.js#L119) mock cố định `/api/search/v4` trả về `Aeon Tân An Sc` thay vì phản ánh hành vi thực tế của VIETMAP với chuỗi địa danh tự do.

#### 2. Hành vi trước và sau, phạm vi

| Khía cạnh | Trước | Sau (đề xuất) |
| --- | --- | --- |
| Endpoint tra ứng viên | Chỉ gọi `search/v4` | Gọi **`autocomplete/v4`** là nguồn chính; chỉ fallback sang `search/v4` nếu `autocomplete/v4` trả mảng rỗng `[]` |
| Chuỗi `AEON Tân An, Long An, Tây Ninh` | Ghim `Ngã Ba Tân Ân · Xã Cần Đước` (sai ~22 km) | Ghim `Aeon Tân An Tuyến Tránh Quốc Lộ 1 Khu Phố Bình Cư 3 · Phường Long An, Tỉnh Tây Ninh` (`10.5507, 106.3975`), cho phép đổi sang `Galaxy Cinema Æon Tân An` |
| Giới hạn `candidateId` / `ref_id` | Trần 512 ký tự (dễ loại nhầm `vm:ADDRESS:...` dài) | Nâng trần lên **1024 ký tự** đồng bộ giữa `shipperGeocodingService.js` và `shipperOrderValidators.js` |
| Hợp đồng API nội bộ & quyền Shipper | `GET /api/shipper/orders/:id/destination` | Giữ nguyên response shape `{ destination, candidates, selectedCandidate }`, quyền Shipper, rate-limit và luồng nhận/giao hàng |

- **Phạm vi làm:** Sửa tầng geocoding Backend, đồng bộ validator độ dài `candidate`, cập nhật/bổ sung test tự động Backend và kiểm chứng lại trên giao diện Shipper với đơn thật (`id=4`, `id=2`) cùng quy trình nhận/giao hàng.
- **Không làm trong mốc này:** Không thêm ô tìm kiếm địa chỉ tự do cho khách ở Checkout, không lưu tọa độ vào bảng `orders`, không đổi nhà cung cấp bản đồ, không chạy migration.

#### 3. Luồng xử lý chính và luồng lỗi

- **Luồng chính:** Shipper mở đơn → `GET /api/shipper/orders/:id/destination` → kiểm quyền/trạng thái đơn → đọc `order.address` từ DB → gọi VIETMAP `autocomplete/v4` (`text`, `display_type`) → chuẩn hóa tối đa 3 ứng viên hợp lệ (`ref_id` ≤ 1024 ký tự) → nếu mảng kết quả rỗng thì fallback gọi `search/v4` 1 lần → chọn ứng viên theo `candidate` (hoặc phần tử `[0]`) → gọi `place/v4` với `refid` → kiểm tra `lat/lng` hữu hạn & kiểm lại quyền đơn → trả `{ destination, candidates, selectedCandidate }`.
- **Luồng lỗi:**
  - `autocomplete/v4` lỗi mạng / timeout / 423 / 429 / dữ liệu không phải mảng → trả ngay `502` / `504` / `429` như hợp đồng hiện hành (không gọi fallback gây tốn hạn mức khi dịch vụ đang lỗi).
  - `candidate` không thuộc danh sách ứng viên trả về → trả `409 MAP_CANDIDATE_UNAVAILABLE`.
  - Cả `autocomplete/v4` và `search/v4` đều rỗng → trả `{ destination: null, candidates: [], selectedCandidate: null }`, giao diện giữ nguyên địa chỉ chữ và nút thao tác giao hàng.

#### 4. Quy tắc đã chốt, giả định và quyết định còn mở

- **Đã xác nhận từ mốc 3.2:** Khách vẫn nhập địa chỉ tự do; Shipper xem tối đa 3 vị trí gợi ý và tự đổi điểm nếu cần; địa chỉ gốc trên đơn luôn hiển thị cạnh bản đồ và không bị ghi đè.
- **Giả định:** VIETMAP tiếp tục hỗ trợ truyền `ref_id` dạng `vm:ADDRESS:...` từ `autocomplete/v4` sang `place/v4` và định dạng JSON trả về ở REST API trực tiếp là mảng (JSON có vỏ `{ code, message, data }` là định dạng hiển thị của cổng thử nghiệm VIETMAP).
- **Quyết định còn mở cần người dùng chốt trước khi code:**
  - **Chọn `display_type`:**
    - *Phương án A (khuyến nghị):* Giữ `display_type="3"` (Auto) — địa chỉ gợi ý khớp theo kiểu 2 cấp hoặc 3 cấp mà khách ghi trên đơn (`Tây Ninh` → `Phường Long An, Tỉnh Tây Ninh`; `Quận 12, TP.HCM` → `Phường Thới An, Quận 12, TP.HCM`), **không cần sửa FE hay đổi contract**.
    - *Phương án B:* Đổi sang `display_type="5"` và truyền thêm `oldAddress` (`data_old.address`) lên UI để hiện cả địa danh mới + cũ (ví dụ `Phường Long An, Tỉnh Tây Ninh (cũ: Phường 6, TP. Tân An, Long An)`). Cần sửa nhẹ FE (`shipperDeliveryDetail.jsx`) và contract `candidates[]`.

#### 5. File dự kiến, rủi ro và phục hồi

- **Dự kiến sửa:**
  - [`BE/src/services/client/shipperGeocodingService.js`](../../BE/src/services/client/shipperGeocodingService.js) — đổi `searchCandidates` sang `autocomplete/v4`, bổ sung fallback `search/v4` khi rỗng, nâng giới hạn `ref_id` lên 1024 ký tự.
  - [`BE/src/validators/shipperOrderValidators.js`](../../BE/src/validators/shipperOrderValidators.js) — đồng bộ `candidate` max length `1024`.
  - [`BE/tests/orderStatusApproval.test.js`](../../BE/tests/orderStatusApproval.test.js) — cập nhật test xác nhận gọi `autocomplete/v4`, fallback sang `search/v4` khi rỗng, chấp nhận `vm:ADDRESS:...` dài (>512 ký tự), và giữ nguyên kiểm tra lỗi/quyền.
  - *(Chỉ khi chọn Phương án B)* [`FE/my-app/src/components/admin/shipper/shipperDeliveryDetail.jsx`](../../FE/my-app/src/components/admin/shipper/shipperDeliveryDetail.jsx) và [`FE/my-app/tests/shipperDestination.test.mjs`](../../FE/my-app/tests/shipperDestination.test.mjs).
- **Rủi ro & giảm thiểu:**
  - *Địa chỉ sai hoàn toàn / vô nghĩa* (vd `999999 Đường Không Tồn Tại`): cả `autocomplete/v4` và `search/v4` của VIETMAP đều có thể trả kết quả gần đúng yếu; giao diện đã gắn nhãn **Vị trí gợi ý** và giữ địa chỉ gốc để Shipper đối chiếu.
  - *Hẻm sâu nhiều xuyệt* (vd `123/45/6 Lê Văn Sỹ, Phú Nhuận`): `autocomplete/v4` có thể xếp số nhà gốc (`123`) ở vị trí `[1]` thay vì `[0]`; danh sách chọn 3 gợi ý giúp Shipper chuyển nhanh.
  - *Khác biệt quy hoạch hạn mức VIETMAP:* gọi fallback chỉ xảy ra khi `autocomplete/v4` trả `[]`, không nhân đôi lượt gọi trong luồng thông thường.
- **Phục hồi:** Hoàn nguyên diff của 2–3 file trên; không đụng DB/migration nên đảo ngược tức thì.

#### 6. Tiêu chí nghiệm thu và kiểm chứng (Mốc 3.3)

| AC | Tiêu chí kiểm chứng |
| --- | --- |
| AC-3.3-01 | Test tự động xác nhận `getDeliveryCoordinates` gọi `autocomplete/v4` trước, truyền `ref_id` (`vm:ADDRESS:...`) sang `place/v4` (kể cả `ref_id` dài >512 và ≤1024 ký tự) và đổi ứng viên thành công. |
| AC-3.3-02 | Test tự động xác nhận chỉ fallback sang `search/v4` khi `autocomplete/v4` trả `[]`; không fallback khi `autocomplete/v4` gặp lỗi `423`/`429`/`502`/`504` hoặc dữ liệu sai định dạng; từ chối `candidate` vượt quá 1024 ký tự hoặc không nằm trong danh sách gợi ý. |
| AC-3.3-03 | Kiểm chứng trên VIETMAP thật với đơn `id=4` (`AEON Tân An, Long An, Tây Ninh`) trả đúng `Aeon Tân An Tuyến Tránh Quốc Lộ 1 Khu Phố Bình Cư 3` (`~10.5507, 106.3975`), đơn `id=2` (`35 Quốc Lộ 1A, Thới An, Quận 12...`) giữ đúng tọa độ, và các mẫu đối chứng (`Landmark 81`, `84/1 Quốc lộ 1`). |
| AC-3.3-04 | Kiểm thử hồi quy toàn bộ luồng giao nhận Shipper (test BE `orderStatusApproval.test.js`, test FE `shipperDestination.test.mjs`, lint/build FE, và kiểm tra giao diện Shipper trên trình duyệt sau khi khởi động lại BE cổng 4317). |

- **Baseline:** Worktree `UI_Shipper`, nhánh `UI/Shipper_UI`, HEAD `a1960e2fe680ac94deeaa2f428545bf770a4bab9` (worktree có sẵn các thay đổi unstaged/untracked của các mốc Shipper trước đó). **Phê duyệt:** Ngày 2026-12-10 người dùng chốt Phương án A (`display_type="3"`). **Điểm dừng:** Chờ khởi động lại Backend cổng 4317 để kiểm trên trình duyệt và nghiệm thu Mốc 3.3.
