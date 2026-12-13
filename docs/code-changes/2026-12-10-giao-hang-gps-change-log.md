# Code Review Guide — Tính năng giao hàng bằng GPS (Vietmap Route v4)

Ngày tạo: 2026-12-10 · Mốc: Mốc 1 (Backend) & Mốc 2 (Frontend) · Plan: [Kế hoạch](../task-plans/2026-12-10-giao-hang-gps-plan.md) · Review: [Code Review](../code-reviews/2026-12-10-giao-hang-gps-code-review.md) · Baseline: `7f1603ae75c7949109e6200d8ec857da91d1c5fc` · Worktree: `tinh-nang-giao-hang-GPS` (`feat/shipping-GPS`)
Trạng thái: Đã triển khai và hoàn tất review độc lập; chờ người dùng nghiệm thu

## 1. Điều cần biết trước khi duyệt
- **Kết quả:** Đã hoàn tất chỉ đường GPS thời gian thực (`watchPosition`) trên `/shipper` từ **Vị trí hiện tại của Shipper** tới **Điểm giao hàng**, thống nhất tầng định tuyến và Geocoding Backend sang **Vietmap** (`route/v4`, `vehicle=motorcycle`), thêm `POST /api/shipper/orders/:id/directions` (30 lượt/phút/Shipper), chuyển `/shipper-preview` sang Vietmap (bỏ OpenRouteService) và giữ Leaflet/OpenStreetMap theo [ADR 0005](../adr/0005-vietmap-routing-and-leaflet-map-boundary.md).
- **Chưa kiểm chứng / giới hạn môi trường:** Chưa kiểm thử ngoài trời trên điện thoại vật lý qua HTTPS thật; kiểm chứng trình duyệt được thực hiện trên Chrome headless (giả lập GPS qua CDP + gọi API Vietmap thật).
- **Quyết định & tác động ngoài phạm vi:** Không sửa DB/migration; `/shipper-preview` (dev-only) chuyển sang Vietmap Route v4; khi xử lý findings review độc lập đã tách thêm 2 helper dùng chung (`BE/src/services/vietmapClient.js`, `BE/src/validators/coordinateValidators.js`); `package-lock.json` ở root có sẵn trước task và được giữ nguyên.

## 2. Nghiệp vụ trước và sau
| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Tính tuyến Backend | Chỉ `/shipper-preview` dùng ORS (`driving-car`) | Dịch vụ dùng chung gọi Vietmap `route/v4` (`motorcycle`), thêm `POST /api/shipper/orders/:id/directions` (30 lượt/phút/Shipper) | AC-01, AC-02, AC-03 |
| Chỉ đường GPS trên `/shipper` | Chỉ có ghim Điểm giao hàng, chưa có GPS | Có nút **Chỉ đường** ở cả **Đơn cần giao** & **Đơn của tôi**, theo dõi `watchPosition`, không có điểm mẫu giả | AC-04, AC-07 |
| Theo dõi di chuyển & ổn định tuyến | Chưa hỗ trợ | Tự cập nhật chấm GPS miễn phí; auto-reroute khi `accuracy <= 100` m, cooldown 20 s và di chuyển `>= 50` m hoặc lệch `>= 40` m; giữ tuyến cũ nếu auto-reroute lỗi | AC-05 |
| Chuyển ngữ cảnh & thao tác bản đồ | Tắt kéo cảm ứng, ép `fitBounds` mỗi lần đổi tuyến | Giữ GPS khi bấm **Nhận đơn** chính đơn đang xem; tự dừng khi đổi đơn/đóng chi tiết; mở kéo cảm ứng khi đang dẫn đường; 2 marker đỏ/xanh | AC-06, AC-08 |

## 3. Luồng xử lý
- **Luồng chính:** Shipper chọn đơn → bấm **Chỉ đường** (`useShipperRoute.startTracking`) → bật `watchPosition` → gửi `POST /api/shipper/orders/:id/directions` → Backend kiểm quyền Order + gọi Vietmap `route/v4` → `ShipperMap` vẽ tuyến xanh `#0066cc`, chấm Shipper `#0071e3`, ghim đích `#d92d20`, `fitBounds` 1 lần và hiển thị km/phút.
- **Ví dụ thành công:** Chọn `TS-901` tại *2 Công xã Paris, TP.HCM* từ GPS `(10.7757, 106.6995)` → Vietmap trả 1.319,4 m / 162,657 s → UI hiển thị `1,3 km · ~3 phút`.
- **Ví dụ lỗi:** Từ chối GPS, thiếu HTTPS hoặc Vietmap trả 422 (`ROUTE_NOT_FOUND`) → dừng `watchPosition`, giữ nguyên thông tin đơn/ghim đích, báo lỗi + nút **Thử lại**. Khi auto-reroute gặp 504/429 → giữ nguyên tuyến gần nhất + hiện cảnh báo nhẹ.

## 4. Mở code theo thứ tự này
| Ưu tiên | File:hàm:dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | [`BE/src/services/vietmapRoutingService.js:getRoute:57`](../../BE/src/services/vietmapRoutingService.js#L57) · [`vietmapClient.js:requestVietmapJson:21`](../../BE/src/services/vietmapClient.js#L21) | Gọi `route/v4` (`motorcycle`, `points_encoded=false`) qua HTTP client Vietmap dùng chung, đổi `time` ms→s, nhận `LineString >= 1` điểm cho `is_arrived`, map 422/429/502/503/504 | Lỗi 502 giả khi đến sát đích hoặc không bắt lỗi ngoài vùng `ERROR_UNKNOWN` | Chạy `BE/tests/shipperDirections.test.js` và `shipperPreview.test.js` |
| Cao | [`BE/src/services/client/shipperOrderService.js:getShipperDirections:57`](../../BE/src/services/client/shipperOrderService.js#L57) · [`shipperOrderRoutes.js:31`](../../BE/src/routes/client/shipperOrderRoutes.js#L31) | Kiểm quyền đơn (`shipping` trống hoặc `awaiting_receipt` của chính Shipper) trước & sau khi gọi Vietmap; giới hạn 30 lượt/phút | Shipper gọi proxy tự do hoặc xem đơn đã bị người khác nhận | Kiểm test 401/403/400/404 (`where` clause) và rate limit lượt thứ 31 trong `shipperDirections.test.js` |
| Cao | [`FE/my-app/src/hooks/client/useShipperRoute.js:useShipperRoute:66`](../../FE/my-app/src/hooks/client/useShipperRoute.js#L66) | Quản lý vòng đời `watchPosition`, lọc `accuracy > 100` m, cooldown 20 s + ngưỡng 50/40 m, `AbortController`, chỉ chốt `lastDestinationKey` khi thành công, dừng tracking khi lỗi 422/lần đầu và giữ tuyến cũ khi auto-reroute lỗi | Rò rỉ `watchPosition`, kẹt `route: null` khi Nhận đơn lúc đang loading, thiếu nút **Thử lại** khi 422 | Chạy `FE/my-app/tests/shipperRoute.test.mjs` và `geoDistance.test.mjs` |
| Cao | [`FE/my-app/src/pages/client/shipper.jsx:Shipper:24`](../../FE/my-app/src/pages/client/shipper.jsx#L24) · [`shipperDeliveryDetail.jsx:ShipperDeliveryDetail:169`](../../FE/my-app/src/components/admin/shipper/shipperDeliveryDetail.jsx#L169) | Dùng `isOrderRetained` giữ phiên GPS khi bấm **Nhận đơn** chuyển tab; đặt cụm điều khiển tuyến chuẩn token `DESIGN.md` phía trên bản đồ không có điểm mẫu giả; giữ focus khi bật/tắt theo dõi | Mất GPS khi bấm **Nhận đơn**, mất focus bàn phím hoặc lệch typography `DESIGN.md` | Bấm **Chỉ đường** rồi **Nhận đơn** trên Chrome, kiểm **Dừng theo dõi** vẫn còn |
| Vừa | [`FE/my-app/src/components/admin/shipper/shipperMap.jsx:ShipperMap:68`](../../FE/my-app/src/components/admin/shipper/shipperMap.jsx#L68) | Tách lớp `originLayers` + `routeLayers`, đồng bộ vẽ lại `originLayers` khi tọa độ đích đổi, chỉ `fitBounds` qua `fitTrigger` trên `/shipper` và bật kéo cảm ứng khi đang dẫn đường | Bản đồ tự nhảy camera khi chấm GPS di chuyển hoặc mất marker Shipper khi đổi đích | Zoom/kéo map khi vị trí đổi, kiểm 2 marker đỏ/xanh và nút **Căn giữa tuyến** |

- **Câu hỏi tự review:** Vì sao chỉ ghi `lastDestinationKey` sau khi API `/directions` trả thành công thay vì ngay lúc bắt đầu request? Khi `fetchRoute` gặp lỗi 422 trong lượt đầu so với lượt auto-reroute, hành vi của `watchPosition` và UI khác nhau thế nào?

## 5. Phạm vi thay đổi
- **Backend:** Thêm `BE/src/services/vietmapClient.js`, `BE/src/services/vietmapRoutingService.js`, `BE/src/validators/coordinateValidators.js`, `BE/tests/shipperDirections.test.js`; sửa `BE/src/services/client/shipperGeocodingService.js`, `BE/src/services/admin/shipperDirectionsService.js`, `BE/src/services/client/shipperOrderService.js`, `BE/src/controllers/client/shipperOrderController.js`, `BE/src/routes/client/shipperOrderRoutes.js`, `BE/src/validators/shipperPreviewValidators.js`, `BE/src/validators/shipperOrderValidators.js`, `BE/tests/shipperPreview.test.js`.
- **Frontend:** Thêm `FE/my-app/src/utils/geoDistance.js`, `FE/my-app/src/hooks/client/useShipperRoute.js`, `FE/my-app/tests/geoDistance.test.mjs`, `FE/my-app/tests/shipperRoute.test.mjs`; sửa `FE/my-app/src/services/api/client/shipperOrderService.js`, `FE/my-app/src/components/admin/shipper/shipperMap.jsx`, `FE/my-app/src/components/admin/shipper/shipperDeliveryDetail.jsx`, `FE/my-app/src/pages/client/shipper.jsx`, `FE/my-app/src/hooks/admin/useShipperDirections.js`, `FE/my-app/src/components/admin/shipper/shipperOrderDetail.jsx`.
- **Tài liệu & baseline:** Cập nhật `GLOSSARY.md`; thêm ADR 0005, biên bản phỏng vấn, kế hoạch task, Guide này và báo cáo review độc lập. `package-lock.json` có sẵn trước task và được giữ nguyên.
- **Module dùng chung / sai khác plan:** Đã tách thêm `vietmapClient.js` (dùng chung cho Geocoding & Routing) và `coordinateValidators.js` (tránh validator production import từ preview) sau review độc lập; không ảnh hưởng contract API/DB hay luồng duyệt đơn/mua hàng.

## 6. Kiểm chứng và nghiệm thu
| AC | Kết quả | Bằng chứng hoặc giới hạn |
| --- | --- | --- |
| AC-01, AC-02, AC-03 | Đạt | `node --check` 12 file BE đạt; `BE` `npm test` **224/224 pass** (gồm `shipperPreview.test.js`, `shipperDirections.test.js`, `orderStatusApproval.test.js`, `shipperMigration.test.js`). |
| AC-04, AC-05, AC-06, AC-07 | Đạt | `FE/my-app` `npm test` **38/38 pass** (gồm `geoDistance.test.mjs`, `shipperRoute.test.mjs`, `shipperDestination.test.mjs`), kiểm đủ `watchPosition`, cooldown 20 s, `accuracy > 100` m, auto-reroute lỗi, `AbortController`, Nhận đơn lúc đang loading, 422 và 404. |
| AC-08 | Đạt (giả lập Chrome) | `npm run lint` (0 lỗi), `npm run build` đạt. Chrome headless + Vietmap API thật sau lần sửa cuối trên `360×800`, `390×844`, `768×1024`, `1024×768`, `1280×800`: không tràn ngang (`docOverflow <= 0`), mọi nút cao `44–49 px`, vẽ polyline + 2 marker (`svgPaths: 4`), Nhận đơn giữ GPS và `/shipper-preview` đạt. GPS điện thoại thật ngoài thực địa chưa kiểm. |

- **Lệnh đã chạy sau sửa cuối:** `node --check` 12 file BE; `BE`: `npm test` (224 pass); `FE/my-app`: `npm test` (38 pass), `npm run lint`, `npm run build`; `git diff --check` (0 cảnh báo); script kiểm tra Chrome headless (`verify_ui.mjs`) qua 5 viewport + `/shipper-preview`.
- **Kiểm tra thủ công còn cần:** Mở `/shipper` bằng thiết bị di động thật qua HTTPS, di chuyển ngoài trời để nghiệm thu độ mượt GPS thực tế.
- **Điểm dừng:** Chờ người dùng nghiệm thu Mốc 1 & Mốc 2.
