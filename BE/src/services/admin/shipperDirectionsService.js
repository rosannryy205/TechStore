const DIRECTIONS_PATH = "/openrouteservice/v2/directions/driving-car/geojson";
const DIRECTIONS_TIMEOUT_MS = 8_000;

const createDirectionsError = (statusCode, message) => Object.assign(new Error(message), { statusCode });

const getDirections = async (origin, destination) => {
  const { ORS_BASE_URL, ORS_API_KEY } = process.env;
  if (!ORS_BASE_URL || !ORS_API_KEY) {
    throw createDirectionsError(503, "Dịch vụ bản đồ chưa được cấu hình.");
  }

  let response;
  let routePayload;
  try {
    const endpoint = new URL(DIRECTIONS_PATH, ORS_BASE_URL);
    if (endpoint.protocol !== "https:") {
      throw createDirectionsError(503, "Địa chỉ dịch vụ bản đồ phải dùng HTTPS.");
    }

    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Accept: "application/geo+json",
        Authorization: ORS_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        coordinates: [
          [origin.longitude, origin.latitude],
          [destination.longitude, destination.latitude],
        ],
        instructions: false,
      }),
      redirect: "error",
      signal: AbortSignal.timeout(DIRECTIONS_TIMEOUT_MS),
    });
    if (response.ok) {
      routePayload = await response.json();
    } else {
      await response.body?.cancel();
    }
  } catch (error) {
    if (error.statusCode) throw error;
    if (error.name === "TimeoutError") {
      throw createDirectionsError(504, "Dịch vụ bản đồ phản hồi quá chậm.");
    }
    throw createDirectionsError(502, "Không thể lấy dữ liệu từ dịch vụ bản đồ.");
  }

  if (response.status === 429) {
    throw createDirectionsError(429, "Dịch vụ bản đồ tạm hết hạn mức. Hãy thử lại sau.");
  }

  const feature = routePayload?.features?.[0];
  const { type, coordinates } = feature?.geometry ?? {};
  const { distance, duration } = feature?.properties?.summary ?? {};
  if (type !== "LineString" || !Array.isArray(coordinates) || coordinates.length < 2
    || !coordinates.every((point) => Array.isArray(point) && Number.isFinite(point[0]) && Number.isFinite(point[1]))
    || !Number.isFinite(distance) || distance < 0 || !Number.isFinite(duration) || duration < 0) {
    throw createDirectionsError(502, "Dịch vụ bản đồ không trả tuyến hợp lệ.");
  }

  return {
    geometry: { type, coordinates },
    distance_m: distance,
    duration_s: duration,
  };
};

module.exports = { getDirections };
