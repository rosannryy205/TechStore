# Kế hoạch triển khai tính năng giao hàng bằng GPS (Vietmap Route v4)

Ngày tạo: 2026-12-10 · Trạng thái: Đã triển khai & review độc lập (2026-12-10) — Chờ nghiệm thu · [Biên bản phỏng vấn](../interviews/2026-12-10-giao-hang-gps-interview.md) · [ADR 0005](../adr/0005-vietmap-routing-and-leaflet-map-boundary.md) · [Code Review Guide](../code-changes/2026-12-10-giao-hang-gps-change-log.md) · [Code Review](../code-reviews/2026-12-10-giao-hang-gps-code-review.md)

## 1. Mục tiêu, hiện trạng và phạm vi

### Mục tiêu
Giúp Shipper trên trang `/shipper` bật dẫn đường GPS theo thời gian thực từ **Vị trí hiện tại của Shipper** tới **Điểm giao hàng** đã xác định bằng Vietmap, hiển thị **Tuyến giao hàng** (đường đi, 2 dấu hiệu đầu/cuối phân biệt rõ, tổng quãng đường và thời gian dự kiến) trên bản đồ tích hợp, đồng thời thay thế hoàn toàn OpenRouteService (ORS) bằng **Vietmap Route v4**.

### Hiện trạng đã khảo sát
- Trang `/shipper` ([shipper.jsx](../../FE/my-app/src/pages/client/shipper.jsx#L21-L25), [shipperDeliveryDetail.jsx](../../FE/my-app/src/components/admin/shipper/shipperDeliveryDetail.jsx#L121), [useShipperDestination.js](../../FE/my-app/src/hooks/client/useShipperDestination.js#L19-L22)) đã gọi `GET /api/shipper/orders/:id/destination` ([shipperOrderRoutes.js](../../BE/src/routes/client/shipperOrderRoutes.js#L22), [shipperGeocodingService.js](../../BE/src/services/client/shipperGeocodingService.js#L53)) để lấy tọa độ Điểm giao hàng từ Vietmap Geocoding v4 và tối đa 3 vị trí gợi ý, nhưng chưa có API chỉ đường và chưa lấy GPS thiết bị.
- Trang `/shipper-preview` dev-only ([shipperPreview.jsx](../../FE/my-app/src/pages/admin/shipperPreview.jsx), [shipperOrderDetail.jsx](../../FE/my-app/src/components/admin/shipper/shipperOrderDetail.jsx), [useShipperDirections.js](../../FE/my-app/src/hooks/admin/useShipperDirections.js)) đang gọi `POST /api/admin/shipper-preview/directions` ([shipperDirectionsService.js](../../BE/src/services/admin/shipperDirectionsService.js)) qua OpenRouteService (`driving-car`) với `getCurrentPosition` một lần hoặc điểm mẫu.
- Component [shipperMap.jsx](../../FE/my-app/src/components/admin/shipper/shipperMap.jsx#L35-L86) là nơi duy nhất dùng `leaflet@1.9.4` + OpenStreetMap tiles; đang tắt `dragging` trên thiết bị cảm ứng, ép `fitBounds` mỗi khi `geometry` đổi và chỉ hiển thị 1 marker Điểm giao hàng.

### Phạm vi làm và không làm
- **Làm:** Backend Vietmap Routing Service v4 (`vehicle=motorcycle`), endpoint `POST /api/shipper/orders/:id/directions`, chuyển `/shipper-preview` sang dùng chung Vietmap Routing Service, hook theo dõi GPS `watchPosition` có lọc nhiễu + tự động tính lại tuyến theo ngưỡng, nâng cấp `ShipperMap` và `ShipperDeliveryDetail` theo [DESIGN.md](../../DESIGN.md), cùng test Backend/Frontend cho các nhánh thành công và lỗi.
- **Không làm:** Không lưu tọa độ GPS hay lịch sử lộ trình vào MySQL (không sửa schema/migration), không mở live tracking cho Khách hàng/Admin, không chuyển nền bản đồ sang Vietmap Vector Tile (giữ Leaflet + OpenStreetMap theo [ADR 0005](../adr/0005-vietmap-routing-and-leaflet-map-boundary.md)), không làm chỉ dẫn rẽ từng bước (turn-by-turn) hay chọn loại phương tiện ngoài `motorcycle`.

## 2. Hành vi trước và sau

| Khu vực | Trước | Sau |
| --- | --- | --- |
| Dịch vụ tính tuyến Backend | [shipperDirectionsService.js](../../BE/src/services/admin/shipperDirectionsService.js) gọi OpenRouteService (`ORS_BASE_URL`, `ORS_API_KEY`, `driving-car`), yêu cầu `LineString >= 2` điểm. | Tách [vietmapRoutingService.js](../../BE/src/services/vietmapRoutingService.js) gọi Vietmap `route/v4` (`VIETMAP_API_KEY`, `vehicle=motorcycle`, `points_encoded=false`), xử lý cả `LineString` 1 điểm / `<= 30` m (`is_arrived`) và `code !== "OK"` (HTTP 422). |
| API Shipper thật | [shipperOrderRoutes.js](../../BE/src/routes/client/shipperOrderRoutes.js) chỉ có `/destination`, `/claim`, `/result`; chưa có endpoint chỉ đường. | Bổ sung `POST /api/shipper/orders/:id/directions` kiểm tra quyền đơn (`shipping` trống Shipper hoặc `awaiting_receipt` của chính Shipper), rate limit 30 lượt/phút/Shipper, `Cache-Control: no-store`. |
| Màn hình `/shipper` | Chỉ hiển thị ghim Điểm giao hàng và dropdown **Đổi vị trí**; không có nút chỉ đường hay vị trí Shipper. | Có cụm điều khiển tuyến phía trên bản đồ (chỉ đường ở cả **Đơn cần giao** và **Đơn của tôi**), theo dõi GPS liên tục `watchPosition`, không có điểm xuất phát mẫu giả, giữ GPS liền mạch khi **Nhận đơn** chính đơn đang xem. |
| Component `ShipperMap` | Chỉ có 1 marker đích, luôn `fitBounds` khi `geometry` đổi, tắt kéo bản đồ trên thiết bị cảm ứng. | Hiển thị rõ 2 marker khác màu (Vị trí hiện tại của Shipper & Điểm giao hàng) + vòng sai số tùy chọn, chỉ `fitBounds` khi khởi tạo/đổi đích/bấm **Căn giữa tuyến**, mở kéo bản đồ cảm ứng khi đang dẫn đường. |
| Bản xem thử `/shipper-preview` | Dùng ORS (`driving-car`) cho đơn mẫu. | Dùng chung Vietmap Route v4 (`motorcycle`) qua `shipperDirectionsService.js`, tương thích trạng thái đã đến gần và lỗi 422, giữ nút **Dùng điểm xuất phát mẫu** riêng cho bản preview dev-only. |

## 3. Quy tắc nghiệp vụ đã xác nhận, giả định và quyết định mở

- **Quy tắc nghiệp vụ đã chốt:**
  1. Thiết bị nguồn là trình duyệt/thiết bị đang đăng nhập của Shipper; dùng `navigator.geolocation.watchPosition` theo thời gian thực khi Shipper chủ động bật **Chỉ đường**.
  2. Áp dụng trên `/shipper` cho cả tab **Đơn cần giao** (`shipping`) và **Đơn của tôi** (`awaiting_receipt`), kiểm tra lại quyền sở hữu/khả dụng của Order ở Backend trước và sau khi gọi Vietmap.
  3. Mặc định `vehicle=motorcycle`; hiển thị đường tuyến, 2 điểm đầu/cuối, tổng quãng đường (km) và thời gian dự kiến (phút).
  4. Di chuyển chấm vị trí Shipper liên tục trên bản đồ không tốn API; chỉ tự động gọi lại Vietmap Route v4 khi `coords.accuracy <= 100` m, cách lần gọi API trước **≥ 20 giây**, **và** (cách điểm tính tuyến gần nhất **≥ 50 m** hoặc lệch khỏi tuyến hiện tại **≥ 40 m**).
  5. Khi auto-reroute gặp lỗi tạm thời (mạng, timeout, 429) mà đã có tuyến hợp lệ trước đó: giữ nguyên tuyến gần nhất và hiện cảnh báo nhẹ + nút **Tính lại tuyến**.
  6. Khi `distance_m <= 30` hoặc Vietmap trả `LineString` 1 tọa độ: trả `is_arrived: true` và hiển thị **"Bạn đã ở gần điểm giao"**.
  7. Tự động dừng `watchPosition` và hủy request đang chờ khi đổi sang đơn khác, đóng chi tiết, đổi tab thủ công hoặc hoàn tất/thất bại đơn; giữ nguyên phiên theo dõi nếu vừa bấm **Nhận đơn** cho chính đơn đang mở.
  8. Khi đổi vị trí gợi ý (`candidates`) trong lúc đang dẫn đường, tự động tính lại tuyến tới Điểm giao hàng mới (và hủy request cũ nếu đang chạy).
  9. Không lưu tọa độ GPS vào DB; không hiện nút **Dùng điểm xuất phát mẫu** trên `/shipper` thật.
- **Giả định vận hành:** `BE/.env` đã có `VIETMAP_API_KEY` hợp lệ (Services Key); kiểm thử GPS thực tế trên điện thoại yêu cầu HTTPS hoặc `localhost` (Secure Context của trình duyệt).
- **Quyết định còn mở:** Không còn (đã chốt hết qua Vòng 1–3).

## 4. Luồng dữ liệu chính và luồng lỗi

### Luồng chính (bật dẫn đường & theo dõi di chuyển)
1. Shipper mở `/shipper` → chọn Order (đã có `destination` từ `GET /api/shipper/orders/:id/destination`) → bấm **Chỉ đường**.
2. Hook `useShipperRoute` kiểm tra `navigator.geolocation` & `window.isSecureContext` → bật `watchPosition({ enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 })`.
3. Nhận tọa độ hợp lệ đầu tiên → cập nhật marker Shipper → gọi `POST /api/shipper/orders/:id/directions` với `{ origin, destination }` → Validator kiểm tọa độ & `id` → Service kiểm quyền Order → gọi Vietmap `route/v4` → Service kiểm lại trạng thái Order → trả `{ geometry, distance_m, duration_s, is_arrived }`.
4. `ShipperMap` vẽ tuyến GeoJSON, gắn marker Shipper + marker Điểm giao hàng, `fitBounds` một lần theo `fitTrigger`, mở kéo cảm ứng.
5. Khi có tọa độ mới từ `watchPosition`:
   - Cập nhật ngay marker Shipper (giữ nguyên khung nhìn hiện tại).
   - Nếu `accuracy > 100` m → bật cảnh báo tín hiệu yếu, không gọi API.
   - Nếu thỏa điều kiện `>= 20` giây và (`di chuyển >= 50 m` hoặc `lệch tuyến >= 40 m`) → hủy request trước (nếu có) bằng `AbortController` → gọi API tính lại tuyến → cập nhật đường vẽ và km/phút mà không ép `fitBounds` lại.

```json
// Ví dụ response chuẩn hóa khi đang di chuyển (HTTP 200)
{
  "success": true,
  "data": {
    "geometry": { "type": "LineString", "coordinates": [[106.69916, 10.775564], [106.69985, 10.7798]] },
    "distance_m": 1319.4,
    "duration_s": 162.657,
    "is_arrived": false
  }
}

// Ví dụ response chuẩn hóa khi đã sát Điểm giao hàng (HTTP 200)
{
  "success": true,
  "data": {
    "geometry": { "type": "LineString", "coordinates": [[106.69916, 10.775564]] },
    "distance_m": 0,
    "duration_s": 0,
    "is_arrived": true
  }
}
```

### Luồng lỗi và xử lý biên
- **Thiếu HTTPS / từ chối quyền vị trí / mất tín hiệu GPS:** Dừng theo dõi, giữ nguyên địa chỉ + ghim đích, hiển thị thông báo hướng dẫn rõ ràng kèm nút **Thử lại** (không hiện điểm mẫu ở `/shipper`).
- **Auto-reroute lỗi tạm thời (429 / 502 / 503 / 504):** Giữ tuyến gần nhất trên bản đồ, hiện cảnh báo nhẹ và nút **Tính lại tuyến**.
- **Đơn vừa bị Shipper khác nhận hoặc hết hiệu lực:** Backend trả HTTP 404 (`NOT_FOUND`), Frontend lập tức dừng `watchPosition`, xóa tuyến và làm mới danh sách.
- **Vietmap trả `code !== "OK"` (ngoài biên giới VN / không tìm thấy đường):** Backend trả HTTP 422 (`ROUTE_NOT_FOUND`), thông báo *"Không tìm thấy tuyến đường giữa vị trí hiện tại và điểm giao."*
- **Quá giới hạn tần suất (30 lượt/phút/Shipper hoặc Vietmap trả 423/429):** Backend trả HTTP 429 (`MAP_LIMIT` hoặc thông điệp rate-limit); **Timeout (> 8s):** HTTP 504 (`MAP_TIMEOUT`); **Thiếu `VIETMAP_API_KEY`:** HTTP 503 (`MAP_UNCONFIGURED`); **Payload Vietmap sai định dạng:** HTTP 502 (`MAP_INVALID_RESPONSE`).

## 5. Giải pháp đề xuất, danh sách file, rủi ro và phục hồi

### Kiến trúc giải pháp
- Tách chung [vietmapRoutingService.js](../../BE/src/services/vietmapRoutingService.js) theo chuẩn CommonJS và tầng `Route → Validator/Middleware → Controller → Service` trong `AGENTS.md`, tái sử dụng helper `problem(...)` từ [orderStatusService.js](../../BE/src/services/orderStatusService.js) giống [shipperGeocodingService.js](../../BE/src/services/client/shipperGeocodingService.js#L1) để tương thích hoàn toàn với [errorHandler.js](../../BE/src/middleware/errorHandler.js).
- Tách hàm thuần [geoDistance.js](../../FE/my-app/src/utils/geoDistance.js) (tính khoảng cách Haversine và khoảng cách từ điểm GPS đến đoạn thẳng polyline theo mét) để kiểm chứng độc lập bằng unit test không phụ thuộc DOM/Google Maps/Leaflet.
- Gom toàn bộ nâng cấp bản đồ trong [shipperMap.jsx](../../FE/my-app/src/components/admin/shipper/shipperMap.jsx) mà vẫn giữ tương thích ngược với các props cũ của `ShipperOrderDetail` và `ShipperDeliveryDetail`.

### Danh sách file dự kiến (theo từng mốc)

**Mốc 1 · Backend Vietmap Routing v4**
- `BE/src/services/vietmapRoutingService.js` *(thêm mới)*: gọi `https://maps.vietmap.vn/api/route/v4`, `vehicle=motorcycle`, `points_encoded=false`, đổi `time` (ms) sang `duration_s`, chuẩn hóa `is_arrived` (`distance <= 30` hoặc 1 điểm) và các mã lỗi 422/429/502/503/504.
- `BE/src/services/admin/shipperDirectionsService.js` *(sửa)*: ủy quyền cho `vietmapRoutingService.getRoute`, loại bỏ `ORS_BASE_URL` và `ORS_API_KEY`.
- `BE/src/services/client/shipperOrderService.js` *(sửa)*: thêm `getShipperDirections({ orderId, actorId, origin, destination })` kiểm tra quyền Order trước và sau khi gọi Vietmap (cùng pattern `getShipperDestination`).
- `BE/src/validators/shipperOrderValidators.js` *(sửa)*: thêm `directionsRules()` kiểm `idRule()` + `origin` + `destination` (tái sử dụng kiểm tọa độ).
- `BE/src/controllers/client/shipperOrderController.js` *(sửa)*: thêm handler `getDirections` với `Cache-Control: no-store`.
- `BE/src/routes/client/shipperOrderRoutes.js` *(sửa)*: đăng ký `POST /:id/directions` với `directionsLimiter` (30 lượt/phút/Shipper).
- `BE/tests/shipperPreview.test.js` *(sửa)* & `BE/tests/shipperDirections.test.js` *(thêm mới)*: test đầy đủ quyền, validation, rate limit và các nhánh phản hồi Vietmap.

**Mốc 2 · Frontend GPS Live Tracking & UI `/shipper`**
- `FE/my-app/src/utils/geoDistance.js` *(thêm mới)*: `calculateDistanceMeters`, `distancePointToRouteMeters`.
- `FE/my-app/src/services/api/client/shipperOrderService.js` *(sửa)*: thêm `getDirections(id, origin, destination, signal)`.
- `FE/my-app/src/hooks/client/useShipperRoute.js` *(thêm mới)*: quản lý `watchPosition`, lọc `accuracy > 100`, ngưỡng 50 m / 40 m + cooldown 20 s, `AbortController`, giữ tuyến cũ khi auto-reroute lỗi, tự tính lại khi đổi `destination`/`candidate`, tự dừng khi đổi đơn hoặc đóng chi tiết.
- `FE/my-app/src/components/admin/shipper/shipperMap.jsx` *(sửa)*: vẽ 2 marker khác màu (Vị trí Shipper + Điểm giao hàng) và vòng sai số tùy chọn, cơ chế `fitTrigger` chống nhảy khung nhìn, bật `dragging` cảm ứng khi `allowTouchDrag` bật, hỗ trợ tuyến 1 điểm khi `is_arrived`.
- `FE/my-app/src/components/admin/shipper/shipperDeliveryDetail.jsx` *(sửa)*: đặt cụm thông tin & nút điều khiển tuyến (**Chỉ đường / Tính lại tuyến / Dừng theo dõi / Căn giữa tuyến**, km, phút, cảnh báo GPS/lỗi nhẹ) ngay phía trên khung bản đồ; không hiển thị nút điểm mẫu.
- `FE/my-app/src/pages/client/shipper.jsx` *(sửa)*: giữ phiên GPS liền mạch khi bấm **Nhận đơn** chuyển từ `Đơn cần giao` sang `Đơn của tôi` cho chính đơn đang mở; dừng khi chọn đơn khác hoặc chuyển tab thủ công.
- `FE/my-app/src/hooks/admin/useShipperDirections.js` & `FE/my-app/src/components/admin/shipper/shipperOrderDetail.jsx` *(sửa)*: xử lý thông báo lỗi 422 và trạng thái `is_arrived` trên `/shipper-preview`.
- `FE/my-app/tests/geoDistance.test.mjs` & `FE/my-app/tests/shipperRoute.test.mjs` *(thêm mới)*: test tính khoảng cách, điều kiện auto-reroute, lọc `accuracy > 100`, giữ tuyến cũ khi lỗi và hủy request cũ.

### Tác động ngoài phạm vi, rủi ro và phục hồi
- **Tác động:** Không đụng DB/schema/migration, không ảnh hưởng luồng đặt hàng, thanh toán, giỏ hàng hoặc duyệt đơn của Admin/Staff; chỉ chuyển phần tính tuyến của `/shipper-preview` từ ORS sang Vietmap.
- **Rủi ro & giảm thiểu:**
  - *GPS dao động trong nhà hoặc thiết bị không có HTTPS:* Lọc `accuracy > 100` m khỏi auto-reroute và hiện thông báo rõ trên UI khi thiếu Secure Context.
  - *Tiêu hao quota Vietmap:* Kết hợp cooldown 20 giây + ngưỡng di chuyển/lệch tuyến ở FE và rate limit 30 lượt/phút/Shipper ở BE.
- **Phục hồi:** Có thể hoàn tác độc lập từng mốc theo Git diff vì không có thay đổi cơ sở dữ liệu hay phụ thuộc gói npm mới.

## 6. Các mốc triển khai và điểm dừng duyệt

1. **Mốc 1 · Backend Vietmap Route v4 & API chỉ đường Shipper:** Triển khai `vietmapRoutingService.js`, API `POST /api/shipper/orders/:id/directions`, chuyển `shipperDirectionsService.js` sang Vietmap, chạy test Backend và hồi quy liên quan, cập nhật Code Review Guide. *Điểm dừng nếu duyệt riêng Mốc 1.*
2. **Mốc 2 · Frontend GPS Live Tracking & Giao diện bản đồ:** Triển khai `geoDistance.js`, `useShipperRoute.js`, nâng cấp `ShipperMap`, `ShipperDeliveryDetail`, `Shipper` và `/shipper-preview`; chạy lint/build/test FE; kiểm tra UI theo `DESIGN.md` ở mobile (360/390 px), tablet (768–1024 px) và desktop (>= 1280 px); cập nhật Code Review Guide và thực hiện review độc lập trước nghiệm thu.

## 7. Tiêu chí nghiệm thu (AC) và kiểm thử dự kiến

| AC | Tiêu chí kiểm chứng |
| --- | --- |
| AC-01 | `vietmapRoutingService.js` gọi đúng `route/v4` (`vehicle=motorcycle`, `points_encoded=false`), trả `{ geometry, distance_m, duration_s, is_arrived }`, đổi đúng `time` ms → s, xử lý `is_arrived` khi `distance_m <= 30` hoặc 1 điểm, map đúng các mã lỗi 422/429/502/503/504 và không lộ `VIETMAP_API_KEY`. |
| AC-02 | `POST /api/shipper/orders/:id/directions` chặn 401 (chưa đăng nhập), 403 (không phải Shipper), 400 (tọa độ hoặc `id` sai), 404 (đơn đã có Shipper khác nhận hoặc không hợp lệ), và 429 sau 30 lượt/phút/Shipper. |
| AC-03 | `/shipper-preview` hoạt động bình thường với Vietmap Route v4 thay cho ORS và pass toàn bộ test tương ứng. |
| AC-04 | Trên `/shipper`, Shipper bật **Chỉ đường** ở cả **Đơn cần giao** và **Đơn của tôi** lấy được GPS liên tục (`watchPosition`), vẽ tuyến đường, 2 marker khác màu (Vị trí hiện tại của Shipper & Điểm giao hàng), hiển thị km và phút; không có nút **Dùng điểm xuất phát mẫu**. |
| AC-05 | Khi GPS di chuyển dưới ngưỡng hoặc trong cooldown 20 s hoặc `accuracy > 100` m, chỉ cập nhật marker mà không gọi lại API và không ép `fitBounds` lại; chỉ auto-reroute khi đủ ngưỡng di chuyển/lệch tuyến + cooldown, hủy request cũ đang bay bằng `AbortController` và giữ tuyến cũ nếu lượt auto-reroute lỗi. |
| AC-06 | Khi đổi sang đơn khác, đóng chi tiết, đổi tab thủ công hoặc đơn kết thúc: `watchPosition` tự dừng và tuyến cũ được xóa; khi bấm **Nhận đơn** chính đơn đang mở thì giữ phiên theo dõi liền mạch; khi đổi vị trí gợi ý (`candidates`) trong lúc đang dẫn đường thì tự tính lại tuyến tới điểm mới. |
| AC-07 | Khi từ chối quyền GPS / không phải HTTPS / mất tín hiệu / không có tuyến (422): thông tin đơn và ghim Điểm giao hàng vẫn thao tác được bình thường, có thông báo rõ ràng và nút **Thử lại**. |
| AC-08 | Giao diện cụm điều khiển tuyến và bản đồ đạt chuẩn [DESIGN.md](../../DESIGN.md) trên mobile (360/390 px), tablet (768–1024 px) và desktop (>= 1280 px): không tràn ngang, vùng chạm >= 44 px, hỗ trợ bàn phím/focus, kéo bản đồ cảm ứng hoạt động khi đang dẫn đường, pass `npm run lint`, `npm run build` và test toàn bộ FE + BE. |

## 8. Baseline và trạng thái phê duyệt

- **Worktree:** `C:\Users\USER\orca\workspaces\TechStore\tinh-nang-giao-hang-GPS` · **Nhánh:** `feat/shipping-GPS` · **HEAD:** `7f1603ae75c7949109e6200d8ec857da91d1c5fc`
- **Thay đổi trước task:** `M package-lock.json` (giữ nguyên, không nằm trong diff của task).
- **Trạng thái phê duyệt:** **Đã duyệt triển khai cả Mốc 1 & Mốc 2 ngày 2026-12-10 (qua lệnh `/goal`).** Đã triển khai, kiểm thử, tạo Code Review Guide và hoàn tất review độc lập; chờ người dùng nghiệm thu cuối.
- **Sai khác nhỏ sau review độc lập (giữ nguyên API/DB contract):** Tách thêm [vietmapClient.js](../../BE/src/services/vietmapClient.js) dùng chung HTTP client Vietmap cho Geocoding & Routing, và tách [coordinateValidators.js](../../BE/src/validators/coordinateValidators.js) để validator production không import từ module preview dev-only.
