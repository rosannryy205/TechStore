import { useEffect, useRef, useState } from "react";
import { shipperPreviewService } from "@/services/api/admin/shipperPreviewService";

const SAMPLE_ORIGIN = { latitude: 10.7757, longitude: 106.6995 };
const POSITION_TIMEOUT_MS = 8_000;

const LOCATION_ERRORS = {
  1: "Bạn chưa cấp quyền vị trí. Hãy cấp quyền hoặc dùng điểm xuất phát mẫu.",
  2: "Chưa xác định được vị trí. Hãy thử lại hoặc dùng điểm xuất phát mẫu.",
  3: "Tìm vị trí quá lâu. Hãy thử lại hoặc dùng điểm xuất phát mẫu.",
};

const DIRECTIONS_ERRORS = {
  404: "Backend đang kết nối chưa có API chỉ đường của Shipper.",
  503: "Dịch vụ chỉ đường đang tạm gián đoạn. Hãy thử lại sau.",
  504: "Dịch vụ chỉ đường phản hồi quá chậm. Hãy thử lại.",
};

export function useShipperDirections(destination) {
  const [directions, setDirections] = useState(null);
  const [status, setStatus] = useState("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const activeRequest = useRef(null);

  useEffect(() => () => activeRequest.current?.abort(), []);

  async function loadDirections(origin, originLabel, signal) {
    if (signal.aborted) return;
    setStatus("loading");

    try {
      const route = await shipperPreviewService.getDirections(origin, destination, signal);
      if (!signal.aborted) {
        setDirections({ ...route, origin, originLabel });
        setStatus("idle");
      }
    } catch (error) {
      if (!signal.aborted) {
        setErrorMessage(error.status === 422 || error.status === 429
          ? error.message
          : DIRECTIONS_ERRORS[error.status] ?? "Chưa lấy được tuyến đường. Hãy thử lại.");
        setStatus("idle");
      }
    }
  }

  function requestDirections(useSampleOrigin = false) {
    activeRequest.current?.abort();
    const controller = new AbortController();
    const { signal } = controller;
    activeRequest.current = controller;
    setDirections(null);
    setErrorMessage("");

    if (useSampleOrigin) {
      void loadDirections(SAMPLE_ORIGIN, "Điểm xuất phát mẫu", signal);
      return;
    }

    if (!navigator.geolocation || !window.isSecureContext) {
      setErrorMessage("Trình duyệt chưa thể lấy vị trí. Bạn có thể dùng điểm xuất phát mẫu.");
      setStatus("idle");
      return;
    }

    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude } }) => loadDirections({ latitude, longitude }, "Vị trí hiện tại", signal),
      (error) => {
        if (signal.aborted) return;
        setErrorMessage(LOCATION_ERRORS[error.code] ?? LOCATION_ERRORS[2]);
        setStatus("idle");
      },
      { timeout: POSITION_TIMEOUT_MS },
    );
  }

  return { directions, status, errorMessage, requestDirections };
}
