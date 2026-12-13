const { problem } = require("./orderStatusService");
const { getVietmapApiKey, requestVietmapJson } = require("./vietmapClient");

const ROUTE_PATH = "route/v4";
const ARRIVED_THRESHOLD_METERS = 30;

const isValidCoordinatePair = (point) => Array.isArray(point)
  && point.length >= 2
  && Number.isFinite(point[0])
  && Math.abs(point[0]) <= 180
  && Number.isFinite(point[1])
  && Math.abs(point[1]) <= 90;

const buildRouteParams = (origin, destination) => {
  const params = new URLSearchParams({
    vehicle: "motorcycle",
    points_encoded: "false",
  });
  // Vietmap Route v4 nhận tọa độ từng point theo thứ tự latitude,longitude.
  params.append("point", `${origin.latitude},${origin.longitude}`);
  params.append("point", `${destination.latitude},${destination.longitude}`);
  return params;
};

const extractRouteData = (payload) => {
  if (typeof payload?.code === "string" && payload.code !== "OK") {
    throw problem("Không tìm thấy tuyến đường giữa vị trí hiện tại và điểm giao.", 422, "ROUTE_NOT_FOUND");
  }

  const routePath = payload?.paths?.[0];
  const { type, coordinates } = routePath?.points ?? {};
  const { distance, time } = routePath ?? {};
  if (
    type !== "LineString"
    || !Array.isArray(coordinates)
    || coordinates.length < 1
    || !coordinates.every(isValidCoordinatePair)
    || !Number.isFinite(distance)
    || distance < 0
    || !Number.isFinite(time)
    || time < 0
  ) {
    throw problem("Dịch vụ bản đồ không trả tuyến hợp lệ.", 502, "MAP_INVALID_RESPONSE");
  }

  return {
    geometry: {
      type,
      coordinates: coordinates.map(([lng, lat]) => [lng, lat]),
    },
    distance_m: distance,
    duration_s: time / 1000,
    is_arrived: distance <= ARRIVED_THRESHOLD_METERS || coordinates.length === 1,
  };
};

const getRoute = async (origin, destination) => {
  const apiKey = getVietmapApiKey();
  if (!apiKey) {
    throw problem("Dịch vụ bản đồ chưa được cấu hình.", 503, "MAP_UNCONFIGURED");
  }

  const payload = await requestVietmapJson(ROUTE_PATH, buildRouteParams(origin, destination), apiKey);
  return extractRouteData(payload);
};

module.exports = { getRoute };
