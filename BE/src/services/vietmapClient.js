const { problem } = require("./orderStatusService");

const VIETMAP_API_URL = "https://maps.vietmap.vn/api/";
const VIETMAP_TIMEOUT_MS = 8_000;

const getVietmapApiKey = () => process.env.VIETMAP_API_KEY?.trim() || "";

const buildVietmapUrl = (path, parameters, apiKey) => {
  const url = new URL(path, VIETMAP_API_URL);
  const searchParams = new URLSearchParams({ apikey: apiKey });
  const entries = parameters instanceof URLSearchParams
    ? parameters.entries()
    : Object.entries(parameters ?? {});
  // Tuyến đường dùng nhiều tham số point theo thứ tự đi. Ghi đè cùng khóa sẽ làm mất điểm xuất phát.
  for (const [key, value] of entries) {
    searchParams.append(key, String(value));
  }
  url.search = searchParams;
  return url;
};

const requestVietmapJson = async (path, parameters, apiKey) => {
  const url = buildVietmapUrl(path, parameters, apiKey);

  let response;
  // URL chứa khóa dịch vụ và có thể có tọa độ. Chặn chuyển hướng và chỉ chuyển lỗi đã chuẩn hóa cho tầng gọi.
  try {
    response = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(VIETMAP_TIMEOUT_MS),
    });
    if (response.ok) {
      return await response.json();
    }
    await response.body?.cancel();
  } catch (error) {
    if (error.name === "TimeoutError") {
      throw problem("Dịch vụ bản đồ phản hồi quá chậm.", 504, "MAP_TIMEOUT");
    }
    throw problem("Không thể lấy dữ liệu từ dịch vụ bản đồ.", 502, "MAP_UNAVAILABLE");
  }

  if ([423, 429].includes(response.status)) {
    throw problem("Dịch vụ bản đồ tạm hết hạn mức. Vui lòng thử lại sau.", 429, "MAP_LIMIT");
  }
  throw problem("Không thể lấy dữ liệu từ dịch vụ bản đồ.", 502, "MAP_UNAVAILABLE");
};

module.exports = { getVietmapApiKey, requestVietmapJson };
