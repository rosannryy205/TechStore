const { problem } = require("../orderStatusService");
const { getVietmapApiKey, requestVietmapJson } = require("../vietmapClient");

const MAX_CANDIDATES = 3;
const MAX_CANDIDATE_ID_LENGTH = 1024;

const extractCandidates = (matches) => {
  if (!Array.isArray(matches)) throw problem("Dữ liệu bản đồ không hợp lệ.", 502, "MAP_INVALID_RESPONSE");

  const candidates = new Map();
  for (const match of matches) {
    const { ref_id: id, name, address: formattedAddress } = match ?? {};
    if (typeof id !== "string" || !id.trim() || id.length > MAX_CANDIDATE_ID_LENGTH || candidates.has(id)
      || typeof name !== "string" || typeof formattedAddress !== "string"
      || !(name.trim() || formattedAddress.trim())) continue;
    candidates.set(id, { id, name, address: formattedAddress });
    if (candidates.size === MAX_CANDIDATES) break;
  }
  return [...candidates.values()];
};

const searchCandidates = async (address, apiKey) => {
  // Autocomplete v4 xử lý chính xác địa chỉ tự do và tên địa danh; chỉ dự phòng Search v4 khi không có kết quả.
  const query = { text: address, display_type: "3" };
  const primary = extractCandidates(await requestVietmapJson("autocomplete/v4", query, apiKey));
  if (primary.length > 0) return primary;
  return extractCandidates(await requestVietmapJson("search/v4", query, apiKey));
};

const getDeliveryCoordinates = async (address, candidateId) => {
  const apiKey = getVietmapApiKey();
  if (address && !apiKey) throw problem("Dịch vụ bản đồ chưa được cấu hình.", 503, "MAP_UNCONFIGURED");

  const candidates = address ? await searchCandidates(address, apiKey) : [];
  // Chỉ tra chi tiết gợi ý còn thuộc địa chỉ hiện tại. Nếu lựa chọn cũ đã mất, trả xung đột thay vì tự chuyển sang điểm đầu tiên.
  const selected = candidateId ? candidates.find(({ id }) => id === candidateId) : candidates[0];
  if (!selected && candidateId) {
    throw problem("Vị trí gợi ý này không còn trong kết quả tìm kiếm.", 409, "MAP_CANDIDATE_UNAVAILABLE");
  }
  if (!selected) return { destination: null, candidates, selectedCandidate: null };

  const place = await requestVietmapJson("place/v4", { refid: selected.id }, apiKey);
  const { lat: latitude, lng: longitude } = place ?? {};
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90
    || !Number.isFinite(longitude) || Math.abs(longitude) > 180) {
    throw problem("Tọa độ điểm giao không hợp lệ.", 502, "MAP_INVALID_RESPONSE");
  }
  return { destination: { latitude, longitude }, candidates, selectedCandidate: selected.id };
};

module.exports = { getDeliveryCoordinates };
