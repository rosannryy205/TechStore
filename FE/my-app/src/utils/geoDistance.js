const EARTH_RADIUS_METERS = 6_371_000;
const RAD_PER_DEG = Math.PI / 180;

export function isValidLatLng(point) {
  return Boolean(point)
    && Number.isFinite(point.latitude)
    && Math.abs(point.latitude) <= 90
    && Number.isFinite(point.longitude)
    && Math.abs(point.longitude) <= 180;
}

function toLatLngPoint(coord) {
  if (!Array.isArray(coord) || coord.length < 2 || !Number.isFinite(coord[0]) || !Number.isFinite(coord[1])) {
    return null;
  }
  const point = { latitude: coord[1], longitude: coord[0] };
  return isValidLatLng(point) ? point : null;
}

// Công thức Haversine đo khoảng cách trên mặt cầu giữa hai lần định vị, không tính theo chiều dài đường đi.
export function calculateDistanceMeters(pointA, pointB) {
  if (!isValidLatLng(pointA) || !isValidLatLng(pointB)) return Infinity;

  const dLat = (pointB.latitude - pointA.latitude) * RAD_PER_DEG;
  const dLng = (pointB.longitude - pointA.longitude) * RAD_PER_DEG;
  const lat1 = pointA.latitude * RAD_PER_DEG;
  const lat2 = pointB.latitude * RAD_PER_DEG;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const a = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function distancePointToSegmentMeters(point, segStart, segEnd) {
  if (!isValidLatLng(point) || !isValidLatLng(segStart) || !isValidLatLng(segEnd)) return Infinity;

  // Lấy GPS làm gốc, đổi sang mét trên mặt phẳng cục bộ. Hệ số cos hiệu chỉnh độ dài một độ kinh theo vĩ độ.
  const cosLat = Math.cos(point.latitude * RAD_PER_DEG);
  const ax = (segStart.longitude - point.longitude) * RAD_PER_DEG * EARTH_RADIUS_METERS * cosLat;
  const ay = (segStart.latitude - point.latitude) * RAD_PER_DEG * EARTH_RADIUS_METERS;
  const bx = (segEnd.longitude - point.longitude) * RAD_PER_DEG * EARTH_RADIUS_METERS * cosLat;
  const by = (segEnd.latitude - point.latitude) * RAD_PER_DEG * EARTH_RADIUS_METERS;

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(ax, ay);

  // Giới hạn hình chiếu trong đoạn đường để điểm nằm ngoài hai đầu được đo tới đầu gần nhất.
  const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lenSq));
  return Math.hypot(ax + t * dx, ay + t * dy);
}

// Đo tới đoạn gần nhất của tuyến GeoJSON. Dữ liệu lỗi trả Infinity nên cũng có thể kích hoạt tìm lại tuyến.
export function distancePointToRouteMeters(point, geometry) {
  const coordinates = geometry?.type === "LineString" ? geometry.coordinates : null;
  if (!isValidLatLng(point) || !Array.isArray(coordinates) || coordinates.length === 0) {
    return Infinity;
  }

  const points = coordinates.map(toLatLngPoint);
  if (points.some((item) => !item)) return Infinity;
  if (points.length === 1) return calculateDistanceMeters(point, points[0]);

  let minDistance = Infinity;
  for (let index = 1; index < points.length; index += 1) {
    const segmentDistance = distancePointToSegmentMeters(point, points[index - 1], points[index]);
    if (segmentDistance < minDistance) minDistance = segmentDistance;
  }
  return minDistance;
}
