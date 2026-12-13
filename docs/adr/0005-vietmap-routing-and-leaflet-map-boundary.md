# Dùng Vietmap cho dữ liệu chỉ đường ở Backend và giữ Leaflet/OpenStreetMap ở Frontend

Status: accepted · 2026-12-10

Toàn bộ dịch vụ dữ liệu bản đồ ở Backend gồm Geocoding v4 (`autocomplete/v4`, `search/v4`, `place/v4`) và Routing v4 (`route/v4`, `vehicle=motorcycle`, `points_encoded=false`) dùng thống nhất nhà cung cấp **Vietmap** thông qua `VIETMAP_API_KEY` lưu tại `BE/.env`, thay thế hoàn toàn OpenRouteService (`ORS_*`) cho cả `/shipper` và `/shipper-preview`. Lớp hiển thị bản đồ ở Frontend vẫn giữ **Leaflet + OpenStreetMap** đóng gói trong [shipperMap.jsx](../../FE/my-app/src/components/admin/shipper/shipperMap.jsx) thay vì chuyển sang Vietmap Vector Map (`@vietmap/vietmap-gl-js`).

## Considered Options

- **Phương án A (được chọn):** Backend gọi Vietmap Geocoding v4 và Vietmap Route v4 bằng `VIETMAP_API_KEY` hiện có; Frontend giữ Leaflet + OpenStreetMap để vẽ điểm và tuyến đường GeoJSON.
- **Phương án B (bị từ chối tại thời điểm này):** Thay luôn bản đồ nền bằng `@vietmap/vietmap-gl-js` (hoặc plugin Leaflet) dùng Vector Tile của Vietmap. Đã kiểm chứng trực tiếp với `VIETMAP_API_KEY` trong `BE/.env`: Geocoding v4 và Route v4 trả HTTP 200, còn endpoint Tilemap (`maps/tiles/...pbf`, `maps/tiles/tm/...png`) trả HTTP 423 vì Vietmap tách `Services Key` (chạy ở server) khỏi `Tilemap Key` (đặt công khai ở Frontend và tính quota riêng).

## Consequences

- Tận dụng ngay `VIETMAP_API_KEY` sẵn có, không lộ khóa API bản đồ ra trình duyệt và không tiêu tốn thêm hạn mức Tilemap.
- `ShipperMap` là điểm phụ thuộc duy nhất của Leaflet ở toàn bộ Frontend, nên nếu dự án cấp thêm `Tilemap Key` về sau thì chỉ cần thay lớp hiển thị bên trong [shipperMap.jsx](../../FE/my-app/src/components/admin/shipper/shipperMap.jsx) mà không phá vỡ hợp đồng API Backend hay hook Frontend.
