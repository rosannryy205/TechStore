# Phỏng vấn xây dựng giao diện Shipper

Ngày tạo 2026-12-03 · Đã chốt thứ tự ưu tiên · Đã duyệt mốc 1A và 1B

## Mục tiêu

Xác định luồng giao hàng của Shipper trên desktop, tablet và mobile. Dùng mobile làm chuẩn cho các thao tác tại điểm giao. Xác định cách hiển thị bản đồ và tính đường bằng cấu hình ORS đã có ở Backend.

## Hiện trạng đã đối chiếu

| Khu vực | Bằng chứng và tác động |
| --- | --- |
| Vai trò | Admin/Staff chuyển Order đến Shipping. Xác nhận kết quả giao thuộc Shipper trên giao diện riêng. Model User hiện có `admin`, `staff`, `customer`. [ADR 0004](../adr/0004-order-shipping-role-boundary.md) · [GLOSSARY.md](../../GLOSSARY.md) · [User model](../../BE/src/models/userModel.js#L35) |
| Luồng giao | Master Plan có `FUNC-MISS-029` cho role, phân công và quyền đọc đơn của Shipper, tiếp theo là `FUNC-MISS-030` cho Shipping → Completed và xử lý COD. API đơn quản trị hiện chỉ cho tiến đến Shipping. [TechStore Master Plan](../TechStore_Master_Plan.xlsx) · [API và validator hiện tại](../../BE/src/validators/adminOrderValidators.js#L5) |
| Điều hướng | Menu quản trị có mục “Theo dõi bản đồ (Shipper)”. Route tương ứng và màn hình Shipper chưa có trong App. [Menu quản trị](../../FE/my-app/src/components/headerAdmin.jsx#L46) · [App](../../FE/my-app/src/App.jsx) |
| Điểm giao | Order lưu địa chỉ dạng văn bản. Nguồn tọa độ đáng tin cậy cho điểm giao vẫn cần chốt. [Order model](../../BE/src/models/orderModel.js#L31) |
| Bản đồ và chỉ đường | `BE/.env` đã có `ORS_API_KEY` và `ORS_BASE_URL` cho HeiGIT. Chưa có mã tích hợp trong FE/BE. Kiểm tra trực tiếp Directions bằng hai tọa độ mẫu ở TP.HCM trả HTTP 200 và tuyến khoảng 1,44 km. Nền bản đồ cần nguồn hiển thị riêng. Backend giữ khóa ORS. [Tài liệu Directions](https://giscience.github.io/openrouteservice/api-reference/endpoints/directions/) · [Giải thích về ảnh nền bản đồ](https://ask.openrouteservice.org/t/fetch-map-image/5492) |

## Vòng 1 · Phạm vi, bản đồ và trải nghiệm chính

| Câu | Quyết định cần chốt | Đề xuất | Trả lời |
| --- | --- | --- | --- |
| Q1 | Việc nào đi trước? | Duyệt giao diện với đơn mẫu và tính đường bằng API thật. Sau khi xem được luồng trên cả ba nhóm thiết bị, tiếp tục phỏng vấn về vận hành. | Người dùng chốt ưu tiên UI và API trước khi đào sâu nghiệp vụ. Đơn mẫu và phạm vi bản xem thử là đề xuất trong plan. |
| Q2 | Bản đồ v1 cần hỗ trợ mức nào? | Chọn một đơn mẫu → lấy vị trí hiện tại khi bấm chỉ đường → hiển thị tuyến đến điểm giao, quãng đường và thời gian ước tính. Có thể chọn điểm xuất phát mẫu khi thiếu GPS. | Trong phạm vi mốc 1B đã duyệt |
| Q3 | Shipper nên thấy gì đầu tiên trên từng thiết bị? | Mobile mở danh sách đơn mẫu, chạm một đơn để xem địa chỉ và mở bản đồ. Tablet dọc ưu tiên một cột. Tablet ngang và desktop đặt danh sách cạnh chi tiết hoặc bản đồ nếu đủ chỗ. | Trong phạm vi mốc 1A đã duyệt |

## Các vòng tiếp theo

| Vòng | Phụ thuộc | Nội dung cần chốt và tình huống đối chiếu |
| --- | --- | --- |
| 2 · Trải nghiệm và bản đồ | Duyệt kế hoạch mốc đầu | Kiểm chứng danh sách, chi tiết, chỉ đường, GPS bị từ chối và lỗi dịch vụ trên ba nhóm thiết bị. Chốt các điểm tương tác sau khi có bản xem thử. |
| 3 · Phân công và kết quả giao | Sau khi xem bản UI và bản đồ | Ai cấp tài khoản, gán hoặc đổi Shipper, dữ liệu được xem, giao thành công/thất bại, COD, email, nguồn tọa độ cho đơn thật và phương tiện giao. Đối chiếu `FUNC-MISS-029` và `FUNC-MISS-030`. |

## Kịch bản dùng để phỏng vấn

- Mở đơn mẫu `TS-101` trên điện thoại, xem địa chỉ và yêu cầu tuyến đến điểm giao. Trình duyệt từ chối GPS vẫn cho xem điểm giao và có lựa chọn dùng điểm xuất phát mẫu.
- Trên mobile thử vùng an toàn cuối màn hình, cử chỉ bản đồ và cuộn nội dung. Trên tablet thử cả hai hướng. Trên desktop thử chọn qua lại giữa hai đơn và kiểm tra chi tiết, bản đồ đều theo đúng đơn đang chọn.
- Ở vòng nghiệp vụ, xét đơn Shipping vừa được chuyển từ Shipper A sang B khi A còn mở màn hình, và đơn COD được xác nhận giao hai lần.

## Baseline và bàn giao

- Worktree `UI_Shipper`, nhánh `UI/Shipper_UI`, HEAD `a1960e2fe680ac94deeaa2f428545bf770a4bab9`. Có sẵn thay đổi unstaged tại `package-lock.json`. Không có thay đổi staged hoặc file untracked tại baseline.
- Đã chốt ưu tiên giao diện responsive và API bản đồ trước khi đào sâu nghiệp vụ. Người dùng yêu cầu triển khai hai mốc đầu theo [DESIGN.md](../../DESIGN.md) và ghi quy tắc áp dụng vào `AGENTS.md`. Dữ liệu mẫu, bố cục và hành vi chỉ đường theo [kế hoạch mốc đầu](../task-plans/2026-12-03-giao-dien-shipper-plan.md).

## Vòng 3 · Kết quả giao hàng

- Đã chốt quyền nghiệp vụ. Admin/Staff duyệt đến `Shipping` (Đang giao). Shipper xác nhận **Giao thành công** hoặc **Giao thất bại**. Quyết định khớp [ADR 0004](../adr/0004-order-shipping-role-boundary.md) và được ghi lại trong [GLOSSARY.md](../../GLOSSARY.md).
- Đã yêu cầu thêm hai nút ở chi tiết đơn và thay các nút header theo yêu cầu. Triển khai trong bản xem thử với đơn mẫu. Quyết định về cách ghi kết quả giao lên Order thật vẫn thuộc mốc nghiệp vụ. [Kế hoạch](../task-plans/2026-12-03-giao-dien-shipper-plan.md)

| Câu | Quyết định cần chốt | Đề xuất | Trả lời |
| --- | --- | --- | --- |
| Q1 | Thời điểm phân công | Admin/Staff chọn Shipper khi chuyển đơn sang Đang giao. Chỉ Shipper được phân công hiện tại có quyền xác nhận kết quả. Nếu đổi phân công khi màn hình cũ đang mở, API chặn người cũ. | Đề xuất được thay bằng luồng Shipper tự nhận ở vòng 4. |
| Q2 | Giao thất bại và giao lại | Shipper ghi lý do thất bại và giữ Order ở Đang giao để có thể giao lại. Ví dụ khách không nghe máy, lần giao được ghi nhận thất bại, đơn vẫn có thể giao vào hôm sau. | Chờ trả lời |

## Vòng 4 · Nhiều Shipper tự nhận đơn

Ngày cập nhật 2026-12-04.

- Người dùng chốt nhiều tài khoản Shipper có thể đăng nhập vào giao diện giao hàng, xem các đơn cần giao kèm địa chỉ và thông tin khách hàng, rồi tự **Nhận đơn**. Một Order đã nhận thuộc Shipper đó và biến mất khỏi danh sách đơn có thể nhận của người khác.
- Người dùng yêu cầu dùng `orders.shipper_id` để lưu Shipper phụ trách và thêm `shipper` vào `users.role`. Quyết định này thay đề xuất Admin chọn Shipper và phương án bảng phân công hiện tại trong `FUNC-MISS-029`. ADR 0004 vẫn dùng để đối chiếu ranh giới duyệt và xác nhận kết quả. [ADR 0004](../adr/0004-order-shipping-role-boundary.md) · [Master Plan](../TechStore_Master_Plan.xlsx)
- Người dùng chốt **Chờ nhận** là trạng thái mới trong database. Đơn chưa có Shipper giữ **Đang giao**. Khi Shipper nhận, Order chuyển **Đang giao → Chờ nhận** và lưu người phụ trách. Đề xuất đặt tên danh sách tìm đơn là **Đơn cần giao** để hiển thị đúng ý nghĩa của trạng thái. Hai Shipper bấm cùng lúc thì chỉ một bên nhận được đơn.

| Câu | Quyết định cần chốt | Đề xuất | Trả lời |
| --- | --- | --- | --- |
| Q1 | Trạng thái và dữ liệu trước/sau khi nhận | **Đơn cần giao** hiện mã đơn, tên và địa chỉ người nhận. Sau khi nhận, **Đơn của tôi** hiện **Chờ nhận** và đề xuất hiện thêm số điện thoại. Dữ liệu lấy từ Order tại thời điểm đặt hàng. | Đã chốt đổi Đang giao → Chờ nhận khi Shipper nhận. Thời điểm hiện số điện thoại giữ ở mức đề xuất để duyệt giao diện. |
| Q2 | Phạm vi sau khi nhận | Kiểm chứng đăng nhập, danh sách và tự nhận đơn trước. Chốt mốc riêng cho ghi kết quả giao thật, xử lý đơn nhận nhầm và COD trước khi đưa vào vận hành. | Đồng ý. |
| Q3 | Đơn Đang giao có trước ngày bật | Ví dụ `TS-101` đã đưa cho một người giao bên ngoài qua điện thoại. Trong TechStore đơn vẫn là `shipping` và sau migration `shipper_id` trống. Nếu hiện đơn này trong **Đơn cần giao**, một Shipper khác có thể nhận trùng. Nếu chưa có đơn đã bàn giao bên ngoài, các đơn Đang giao chưa có người phụ trách có thể xuất hiện như bình thường. | Người dùng chưa rõ câu hỏi. Chờ xác nhận có đơn như ví dụ hay không. |
| Q4 | Cấp tài khoản và quyền tài khoản Shipper | Admin cấp vai trò qua công cụ nội bộ. Đăng ký công khai cấp Customer và tài khoản Shipper dùng cho giao hàng. | Đồng ý. Tài khoản Shipper do Admin cấp, người dùng không tự đăng ký vai trò. |

- Mốc kết quả giao sẽ chốt các tình huống Shipper nhận nhầm, tài khoản phụ trách bị khóa, người nhận vắng mặt, giao lại và giao thành công đơn COD. [Kế hoạch mốc tự nhận đơn](../task-plans/2026-12-03-giao-dien-shipper-plan.md#mốc-2--shipper-tự-nhận-đơn-thật)

## Vòng 5 · Rà luồng giao hàng trước triển khai

Ngày cập nhật 2026-12-04.

- Người dùng chốt tên hiển thị **Chờ nhận hàng**, giữ **Đang giao** cho đơn chưa có Shipper và yêu cầu chỉ vai trò Shipper xác nhận kết quả giao cuối cùng. Đề xuất Backend giới hạn quyền xác nhận cho đúng Shipper đang phụ trách theo `shipper_id`, kiểm tra Order còn **Chờ nhận hàng** tại thời điểm ghi và lưu lịch sử theo người thực hiện.
- Kiểm tra trực tiếp trên MySQL cấu hình cho worktree bằng truy vấn chỉ đọc. `users.role` hiện có `admin`, `staff`, `customer`. `orders.order_status` hiện có `pending`, `confirmed`, `processing`, `shipping`, `completed`, `cancelled`. `orders.shipper_id` và khóa ngoại tương ứng chưa có. `users.id` có kiểu `INT`. Có 0 tài khoản Shipper và 0 đơn `shipping`, nên bản DB này không có đơn cũ cần đối soát. Với môi trường khác, kiểm tra lại trước khi bật nhận đơn.
- Code đã chặn Admin/Staff duyệt qua `shipping`. Hiện cấp quyền theo vai trò đang hoạt động. Trang Shipper dùng đơn mẫu, lưu kết quả ở Frontend và API preview chỉ gọi chỉ đường. [Backend duyệt đơn](../../BE/src/services/orderStatusService.js#L47) · [Giao diện preview](../../FE/my-app/src/pages/admin/shipperPreview.jsx#L72) · [API preview](../../BE/src/routes/admin/shipperPreviewRoutes.js#L19)

| Câu | Quyết định | Người dùng chốt |
| --- | --- | --- |
| Q1 | Staff được phân công xử lý đơn | Admin cấp quyền duyệt theo tài khoản Staff. Chỉ Staff đã được cấp quyền mới được duyệt. Đề xuất lưu một quyền riêng và dùng thao tác cấp, thu hồi của Admin trong công cụ nội bộ. |
| Q2 | Giao thất bại và giao lại | Đồng ý. Thất bại là kết quả cuối và bắt buộc lý do. Khi khách chỉ tạm vắng và còn giao lại, giữ **Chờ nhận hàng** với Shipper hiện tại. Hoàn kho và hoàn tiền xử lý riêng. |
| Q3 | Xác nhận thu COD | Đồng ý. Chỉ hoàn tất đơn COD sau khi Shipper xác nhận đã thu tiền. Ghi `completed` và `payment_status = paid` cùng lúc. Đơn trả trước giữ trạng thái thanh toán đã có. |

Các quyết định nghiệp vụ đã chốt ngày 2026-12-04. Người dùng xác nhận luôn phương án số điện thoại chỉ hiển thị cho Shipper đã nhận đơn và duyệt triển khai 2A–2C. [Kế hoạch đã duyệt](../task-plans/2026-12-03-giao-dien-shipper-plan.md#mốc-2--shipper-tự-nhận-đơn-thật)

## Vòng 6 · Bản đồ điểm giao của đơn thật

Ngày cập nhật 2026-12-06.

- Người dùng yêu cầu kiểm tra bản đồ theo địa chỉ đơn khi Shipper chọn đơn cần giao.
- Kiểm tra render chi tiết với một địa chỉ thử ở cả `shipping` và `awaiting_receipt`. Cả hai có địa chỉ dạng chữ. Bản đồ hiện chỉ dùng tọa độ mẫu ở trang preview. [Chi tiết đơn thật](../../FE/my-app/src/components/admin/shipper/shipperDeliveryDetail.jsx#L46) · [Tọa độ preview](../../FE/my-app/src/pages/admin/shipperPreviewOrders.js#L6)
- Người dùng xác nhận hiện bản đồ cả trước và sau khi nhận. Shipper mở **Đơn cần giao** để xem trước điểm giao và tiếp tục thấy cùng điểm ở **Đơn của tôi** sau khi nhận.
- Nguồn tọa độ cần xác định trước triển khai. Đề xuất giữ địa chỉ đã lưu trên đơn làm căn cứ. Khi không xác định được điểm đáng tin cậy, hiển thị địa chỉ dạng chữ và báo trạng thái để Shipper vẫn thao tác được.
- Thử Pelias của HeiGIT với địa chỉ công cộng trong cấu hình hiện tại. Địa chỉ số nhà của Dinh Độc Lập không có kết quả. Truy vấn tên địa danh trả điểm ở các tỉnh, thành khác. Đề xuất VIETMAP cho tra cứu địa chỉ Việt Nam. Chưa có khóa VIETMAP trong môi trường hiện tại. [Geocode v4](https://maps.vietmap.vn/docs/map-api/geocode-version/geocode-v4/)
- Người dùng duyệt dùng VIETMAP, cho phép gửi chuỗi địa chỉ giao hàng, yêu cầu triển khai và kiểm thử với phản hồi giả lập.

## Vòng 7 · Tìm điểm giao từ địa chỉ tự do

Ngày cập nhật 2026-12-06.

- Người dùng bác bỏ nghiệp vụ đòi địa chỉ khớp từng thành phần. Khách có thể nhập tên địa điểm, tên đường, số nhà, hẻm, khu phố hoặc các chi tiết họ biết. Yêu cầu áp dụng chung cho tất cả địa chỉ, gồm cả đơn đã có.
- Đã kiểm bằng VIETMAP thật. Truy vấn theo tên AEON và khu vực có kết quả chứa đúng địa điểm. TS-3 có nhiều điểm khác nhau cùng số nhà. Hai tình huống cho thấy kết quả tìm kiếm cần được trình bày để Shipper đối chiếu.
- Người dùng duyệt dùng thứ tự kết quả do VIETMAP trả về. Hiện kết quả đầu dưới nhãn **Vị trí gợi ý**, cho Shipper chọn một kết quả khác nếu có. Giữ địa chỉ trên đơn, giữ khả năng nhận đơn khi chưa có tọa độ và giữ lựa chọn khi đơn chuyển tab trong cùng phiên trang. Người dùng yêu cầu kiểm lại với VIETMAP thật.
