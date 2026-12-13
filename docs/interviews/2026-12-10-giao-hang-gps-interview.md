# Phỏng vấn thiết kế tính năng giao hàng bằng GPS

Ngày tạo 2026-12-10 · Đã chốt toàn bộ yêu cầu (Vòng 1–3 và Phương án A) · Chờ duyệt kế hoạch triển khai

## Mục tiêu

Tích hợp tính năng vẽ **Tuyến giao hàng** trên bản đồ từ **Vị trí hiện tại của Shipper** (lấy từ GPS thiết bị đang thao tác) tới **Điểm giao hàng** đã được xác định qua Vietmap trên màn hình `/shipper`, đồng thời thống nhất tầng tính tuyến ở Backend sang Vietmap Route v4 thay thế OpenRouteService (ORS).

## Hiện trạng đã đối chiếu

| Khu vực | Bằng chứng và tác động |
| --- | --- |
| Trang `/shipper` thật | Đã lấy tọa độ **Điểm giao hàng** và tối đa 3 vị trí gợi ý (`candidates`) qua Vietmap Geocoding v4 (`GET /api/shipper/orders/:id/destination`), nhưng chưa truyền `geometry` và chưa có thao tác chỉ đường từ GPS. [shipper.jsx](../../FE/my-app/src/pages/client/shipper.jsx#L23) · [shipperDeliveryDetail.jsx](../../FE/my-app/src/components/admin/shipper/shipperDeliveryDetail.jsx#L121) · [shipperGeocodingService.js](../../BE/src/services/client/shipperGeocodingService.js#L53) |
| Bản xem thử `/shipper-preview` | Đang gọi OpenRouteService (`ORS_BASE_URL`, `ORS_API_KEY`, `driving-car`) qua API dev-only `POST /api/admin/shipper-preview/directions` và dùng `getCurrentPosition` một lần hoặc điểm mẫu `SAMPLE_ORIGIN`. [shipperPreviewRoutes.js](../../BE/src/routes/admin/shipperPreviewRoutes.js#L19) · [shipperDirectionsService.js](../../BE/src/services/admin/shipperDirectionsService.js#L6) · [useShipperDirections.js](../../FE/my-app/src/hooks/admin/useShipperDirections.js#L4) |
| Bản đồ Leaflet | Chỉ tồn tại duy nhất trong `ShipperMap` (`leaflet@1.9.4` + nền OpenStreetMap); đang tắt kéo bản đồ trên thiết bị cảm ứng (`pointer: coarse`), luôn gọi `fitBounds` mỗi khi `geometry` đổi và chưa hiển thị marker riêng cho vị trí Shipper. [shipperMap.jsx](../../FE/my-app/src/components/admin/shipper/shipperMap.jsx#L38) · [shipperMap.jsx](../../FE/my-app/src/components/admin/shipper/shipperMap.jsx#L85) |
| Kiểm chứng trực tiếp Vietmap | Đã chạy thử với `VIETMAP_API_KEY` trong `BE/.env` vào `https://maps.vietmap.vn/api/route/v4` (`vehicle=motorcycle`, `points_encoded=false`): cặp tọa độ TP.HCM trả HTTP 200, `code: "OK"`, `distance: 1319.4` m, `time: 162657` ms, `points` dạng GeoJSON `LineString` 26 điểm `[lng, lat]`; hai điểm trùng nhau trả `distance: 0`, `time: 0`, `LineString` gồm **1 điểm**; tọa độ ngoài phạm vi (`0,0`) trả HTTP 200 kèm `code: "ERROR_UNKNOWN"`; endpoint Tilemap (`maps/tiles/...pbf`, `maps/tiles/tm/...png`) trả HTTP 423. |
| Thuật ngữ & phân quyền | Đã cập nhật 3 thuật ngữ chuẩn (**Điểm giao hàng**, **Vị trí hiện tại của Shipper**, **Tuyến giao hàng**) vào từ điển dự án và đối chiếu ranh giới vai trò Shipper. [GLOSSARY.md](../../GLOSSARY.md#L70-L81) · [ADR 0004](../adr/0004-order-shipping-role-boundary.md) |

## Vòng 1 · Phạm vi, thiết bị nguồn và kiến trúc Vietmap

| Câu | Quyết định cần chốt | Phương án đã chốt |
| --- | --- | --- |
| Q1 | "Thiết bị nguồn" và chuẩn hóa thuật ngữ | Lấy GPS trực tiếp từ trình duyệt/thiết bị đang đăng nhập của Shipper làm **Vị trí hiện tại của Shipper**; chuẩn hóa 3 thuật ngữ trong `GLOSSARY.md`. |
| Q2 | Phạm vi người dùng và trạng thái Order | Chỉ phục vụ Shipper trên `/shipper` (không thêm live tracking cho Khách hàng/Admin); cho phép xem tuyến ở cả **Đơn cần giao** (`shipping`) lẫn **Đơn của tôi** (`awaiting_receipt`) khi Shipper chủ động bấm thao tác. |
| Q3 | Mức độ dùng hệ sinh thái Vietmap | Chốt **Phương án A** (sau khi đối chiếu tính khả thi của Phương án B dùng `@vietmap/vietmap-gl-js@6.0.1` + `Tilemap Key`): dùng **Vietmap Route v4** ở Backend qua `VIETMAP_API_KEY` sẵn có, giữ **Leaflet + OpenStreetMap** ở Frontend. |
| Q4 | Cơ chế lấy GPS thiết bị | Chọn **Cách 2**: theo dõi GPS liên tục (`watchPosition`), tự động cập nhật **Vị trí hiện tại của Shipper** di chuyển trên bản đồ theo thời gian thực. |
| Q5 | Phương tiện mặc định và thông tin tuyến | Mặc định `vehicle=motorcycle`; hiển thị tuyến trên bản đồ, 2 marker đầu/cuối phân biệt rõ, tổng quãng đường (km) và thời gian dự kiến (phút); chưa làm danh sách rẽ từng bước. |
| Q6 | Xử lý ORS và `/shipper-preview` | Chuyển luôn `/shipper-preview` sang dùng chung Vietmap Routing Service với `/shipper`, bỏ phụ thuộc OpenRouteService. |

## Vòng 2 · Cơ chế `watchPosition`, quyền API và trải nghiệm bản đồ

| Câu | Quyết định cần chốt | Phương án đã chốt |
| --- | --- | --- |
| Q7 | Điều kiện tự động tính lại tuyến | `watchPosition` di chuyển chấm vị trí real-time không tốn API; chỉ tự động gọi lại Vietmap Route v4 khi Shipper đi cách điểm tính tuyến gần nhất **≥ 50 m** hoặc lệch khỏi tuyến **≥ 40 m** **và** cách lần gọi API trước **≥ 20 giây**; có nút **Tính lại tuyến** và **Dừng theo dõi**. |
| Q8 | Vòng đời GPS khi chuyển ngữ cảnh | Tự động dừng `watchPosition`, xóa tuyến cũ và hủy request đang chạy khi đổi sang đơn khác, quay về danh sách, đổi tab thủ công hoặc đơn kết thúc / mất quyền. |
| Q9 | Đổi vị trí gợi ý (`candidates`) | Nếu đang bật dẫn đường và Shipper đổi sang vị trí gợi ý khác trong dropdown **Đổi vị trí**, hủy request tuyến cũ (nếu có) và tự động tính lại tuyến tới Điểm giao hàng mới; khi chưa bật GPS chỉ di chuyển ghim đích. |
| Q10 | Lỗi GPS / thiếu quyền / thiếu HTTPS | Không hiển thị nút **Dùng điểm xuất phát mẫu** trên `/shipper` thật (chỉ giữ ở `/shipper-preview` dev-only); khi từ chối GPS, thiếu HTTPS hoặc mất tín hiệu thì giữ nguyên thông tin giao hàng + ghim đích, báo lỗi rõ ràng kèm nút **Thử lại**. |
| Q11 | Endpoint Backend và rate limit | Tạo endpoint `POST /api/shipper/orders/:id/directions` (`requireAuth`, `requireShipper`), kiểm tra quyền Order `:id` (`shipping` chưa có shipper hoặc `awaiting_receipt` của chính Shipper đó), rate limit **30 lượt/phút/Shipper**, dùng chung Vietmap Routing Service với preview. |
| Q12 | Hành vi camera / `fitBounds` | Giữ nguyên vùng nhìn/zoom khi chấm GPS di chuyển; chỉ tự động `fitBounds` khi khởi tạo tuyến mới, khi đổi Điểm giao hàng hoặc khi Shipper bấm nút **Căn giữa tuyến**. |

## Vòng 3 · Trường hợp biên thực tế và tài liệu

| Câu | Quyết định cần chốt | Phương án đã chốt |
| --- | --- | --- |
| Q13 | Lưu trữ dữ liệu GPS | Không lưu tọa độ GPS hay lịch sử lộ trình vào MySQL; không phát sinh migration DB. |
| Q14 | Lỗi mạng khi auto-reroute và GPS yếu | Nếu đã có tuyến hợp lệ mà lượt tự động tính lại lỗi (mạng, timeout, 429), giữ nguyên tuyến gần nhất và hiện cảnh báo nhẹ kèm nút **Tính lại tuyến**. Nếu `coords.accuracy > 100` m, bỏ qua auto-reroute và hiện cảnh báo tín hiệu GPS yếu. |
| Q15 | Hai điểm trùng/sát nhau và ngoài vùng | Chấp nhận phản hồi `LineString` có 1 điểm hoặc `distance <= 30` m của Vietmap Route v4 và hiển thị trạng thái **"Bạn đã ở gần điểm giao"**; chuẩn hóa `code !== "OK"` (tọa độ ngoài vùng hoặc không có đường đi) sang HTTP 422 **"Không tìm thấy tuyến đường giữa vị trí hiện tại và điểm giao."**. |
| Q16 | Bố cục thao tác và chuyển trạng thái tại chỗ | Đặt cụm thông tin & điều khiển tuyến ngay **phía trên** khung bản đồ trong `ShipperDeliveryDetail`; phân biệt rõ màu 2 marker; bật kéo bản đồ trên thiết bị cảm ứng khi đang dẫn đường; giữ phiên GPS liền mạch khi bấm **Nhận đơn** cho chính đơn đang mở. |
| Q17 | Tài liệu quyết định | Ghi nhận [ADR 0005](../adr/0005-vietmap-routing-and-leaflet-map-boundary.md) và biên bản phỏng vấn này trước khi lập kế hoạch triển khai. |

## Ranh giới bàn giao và tài liệu liên quan

- Tài liệu từ điển: [GLOSSARY.md](../../GLOSSARY.md#L70-L81)
- Quyết định kiến trúc: [ADR 0005](../adr/0005-vietmap-routing-and-leaflet-map-boundary.md)
- Kế hoạch triển khai chi tiết: [Kế hoạch tính năng giao hàng bằng GPS](../task-plans/2026-12-10-giao-hang-gps-plan.md)
- Baseline tại thời điểm phỏng vấn: worktree `tinh-nang-giao-hang-GPS`, nhánh `feat/shipping-GPS`, HEAD `7f1603ae75c7949109e6200d8ec857da91d1c5fc` (có thay đổi có sẵn tại `package-lock.json`). Chưa sửa mã nguồn trong giai đoạn phỏng vấn và lập kế hoạch.
