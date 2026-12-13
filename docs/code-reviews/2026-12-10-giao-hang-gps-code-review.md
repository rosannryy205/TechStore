# Code review — Tính năng giao hàng bằng GPS (Vietmap Route v4)

Ngày tạo: 2026-12-10 · Mốc: Mốc 1 (Backend) & Mốc 2 (Frontend) · Baseline: `7f1603ae75c7949109e6200d8ec857da91d1c5fc`

[Kế hoạch](../task-plans/2026-12-10-giao-hang-gps-plan.md) · [Code Review Guide](../code-changes/2026-12-10-giao-hang-gps-change-log.md) · [ADR 0005](../adr/0005-vietmap-routing-and-leaflet-map-boundary.md)

## Tổng quan review độc lập

Hai subagent review độc lập (`Standards Reviewer` và `Spec Reviewer`) đã đối chiếu trực tiếp toàn bộ diff từ baseline `7f1603ae75c7949109e6200d8ec857da91d1c5fc` và các file mới với `AGENTS.md`, `DESIGN.md`, `GLOSSARY.md`, `ADR 0004`, `ADR 0005`, biên bản phỏng vấn và kế hoạch triển khai. Không có finding `Blocker` hoặc `High`; toàn bộ 6 finding `Medium` (3 Standards, 3 Spec) và các finding `Low` xác thực đã được xử lý và kiểm chứng lại.

## Findings theo hai trục (đã xử lý và kiểm tra lại)

### Standards

| Mức | Điểm mở | Thực tế phát hiện → Cách xử lý và kiểm lại |
| --- | --- | --- |
| Medium | [`shipperDeliveryDetail.jsx` · buttons & tokens](../../FE/my-app/src/components/admin/shipper/shipperDeliveryDetail.jsx#L6-L8) | Dùng `text-sm font-medium` (weight 500 cấm bởi `DESIGN.md`), `text-base` (16 px) và inline hex → Khôi phục `17px / 400` cho `PRIMARY`/`SECONDARY`, dùng `{component.button-pearl-capsule}` cho **Dừng theo dõi**, dùng `17px` (`font-semibold`) cho tóm tắt tuyến và biến `--shipper-*`. Kiểm lại trên 5 viewport Chrome đạt (`44–49 px`). |
| Medium | [`vietmapRoutingService.js`](../../BE/src/services/vietmapRoutingService.js#L2) · [`shipperGeocodingService.js`](../../BE/src/services/client/shipperGeocodingService.js#L2) | Trùng lặp logic `fetch`, timeout 8 s, đọc `VIETMAP_API_KEY` và map lỗi `429/502/503/504` → Tách helper dùng chung [vietmapClient.js](../../BE/src/services/vietmapClient.js). Kiểm lại 224/224 test BE đạt. |
| Medium | [`shipperMap.jsx:111-200`](../../FE/my-app/src/components/admin/shipper/shipperMap.jsx#L111-L200) | Effect dựng lại `mapInstance` xóa `originLayers` nhưng effect vẽ `originLayers` không phụ thuộc `[latitude, longitude]` → Gọi `renderOriginLayers` ngay khi dựng map, tách cập nhật tooltip `destinationName` riêng và bổ sung deps `[latitude, longitude]`. |
| Low | [`shipperOrderValidators.js:3`](../../BE/src/validators/shipperOrderValidators.js#L3) | Validator production import `isCoordinates` từ `shipperPreviewValidators.js` (dev-only) → Tách [coordinateValidators.js](../../BE/src/validators/coordinateValidators.js) để cả hai cùng import. |
| Low | [`shipperMap.jsx:4`](../../FE/my-app/src/components/admin/shipper/shipperMap.jsx#L4) · [`geoDistance.js:4`](../../FE/my-app/src/utils/geoDistance.js#L4) | Trùng predicate kiểm tọa độ WGS84 → Export `isValidLatLng` từ `geoDistance.js` và tái sử dụng ở `shipperMap.jsx`. |
| Low | [`shipperDirections.test.js:22-56`](../../BE/tests/shipperDirections.test.js#L22-L56) · [`vietmapRoutingService.js:67`](../../BE/src/services/vietmapRoutingService.js#L67) | Dùng `function` thay vì arrow function trong file CommonJS mới và export thừa `ARRIVED_THRESHOLD_METERS` → Đã đổi sang `const ... =>` và bỏ export không dùng. |
| Low (giữ nguyên) | [`shipperDirectionsService.js:1-5`](../../BE/src/services/admin/shipperDirectionsService.js#L1-L5) | Smell *Middle Man* 1 dòng ủy quyền → Giữ lại để bảo toàn hợp đồng module của `/shipper-preview` theo kế hoạch đã duyệt (`AGENTS.md` §3.2). |

### Spec

| Mức | Điểm mở | Thực tế phát hiện → Cách xử lý và kiểm lại |
| --- | --- | --- |
| Medium | [`useShipperRoute.js:183-189`](../../FE/my-app/src/hooks/client/useShipperRoute.js#L183-L189) (AC-07) | Lỗi `422` (`ROUTE_NOT_FOUND`) hoặc lỗi lần đầu giữ `isTracking: true` và không hiện nút **Thử lại** → Gọi `stopResources()` và đặt `isTracking: false` khi lỗi không phải auto-reroute (hoặc chưa có tuyến fallback). Đã bổ sung test 422 trong `shipperRoute.test.mjs`. |
| Medium | [`useShipperRoute.js:146-147,225-230`](../../FE/my-app/src/hooks/client/useShipperRoute.js#L146-L147) (AC-06) | Ghi `lastDestinationKey` trước khi API thành công khiến bấm **Nhận đơn** đúng lúc request đầu đang `loading` bị kẹt không tải lại tuyến → Chỉ chốt `lastDestinationKey` khi request thành công và cho phép tải lại khi `!runtime.route && !runtime.inFlight`. Đã thêm test `10b` trong `shipperRoute.test.mjs`. |
| Medium | [`shipperDirections.test.js:90-185`](../../BE/tests/shipperDirections.test.js#L90-L185) (AC-02) | Stub `Order.findOne`/`Order.count` chưa kiểm tra mệnh đề `where`, chưa kiểm tuyến 1 điểm trên route Shipper và chưa khẳng định không rò rỉ API key → Đã assert `where` (`shipping` + `awaiting_receipt` theo `actorId`), case 1 điểm / biên 30 m vs 31 m và kiểm không chứa `TEST_VIETMAP_KEY` trong phản hồi lỗi. |
| Low | [`shipperDeliveryDetail.jsx:57-76`](../../FE/my-app/src/components/admin/shipper/shipperDeliveryDetail.jsx#L57-L76) (AC-08) | Đổi nút **Chỉ đường** ↔ cụm tracking làm rớt focus về `body` → Giữ focus hợp lý bằng `pendingRouteFocusRef` và `useLayoutEffect`. |
| Low | [`useShipperRoute.js:295-360`](../../FE/my-app/src/hooks/client/useShipperRoute.js#L295-L360) | Cảnh báo mất GPS tạm thời (`code: 2/3`) không tự xóa khi GPS phục hồi mà chưa auto-reroute → Đánh dấu `warningSource: "gps"` và xóa cảnh báo khi nhận lại tọa độ hợp lệ. |

## Kiểm tra sau sửa cuối và kết luận

- **Lệnh đã chạy sau sửa cuối:**
  - `node --check` trên 12 file JS Backend mới/sửa: đạt.
  - `BE`: `npm test` → **224/224 pass** (0 fail).
  - `FE/my-app`: `npm test` → **38/38 pass**; `npm run lint` → 0 lỗi; `npm run build` → thành công.
  - `git diff --check` → 0 cảnh báo.
  - Chrome headless (`verify_ui.mjs`) kết nối API Vietmap thật + Geolocation CDP trên 5 kích thước (`360×800`, `390×844`, `768×1024`, `1024×768`, `1280×800`): không tràn ngang, nút cao `44–49 px`, polyline + 2 marker hiển thị đúng, bấm **Nhận đơn** giữ phiên GPS, `/shipper-preview` vẽ tuyến thành công.
- **Giới hạn:** Môi trường chưa chạy kiểm thử di động vật lý ngoài trời qua HTTPS (cần người dùng nghiệm thu thực địa). Các bài test đơn vị/tích hợp Backend cho `/directions` dùng mock `User`/`Order` và mock `fetch` Vietmap (riêng kịch bản Chrome kiểm chứng API Vietmap thật với `TS-901`).
- **Kết luận:** **Đạt trong phạm vi kiểm chứng** — không còn finding mở ở mọi mức độ; sẵn sàng để người dùng nghiệm thu.
