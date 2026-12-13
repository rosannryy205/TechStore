import { useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { scrollWindowToTop } from "@/utils/scroll";

const QUERY_SCROLLED_ROUTES = new Set(["/product_detail", "/admin/orders"]);

/**
 * Tự động đưa viewport về đầu trang khi chuyển route hoặc đổi trang con theo query.
 * Giữ nguyên vị trí cuộn cho bộ lọc nội trang trên /products và split-view trên /shipper.
 */
export default function ScrollToTop() {
  const location = useLocation();
  const previousLocationRef = useRef(null);

  useLayoutEffect(() => {
    const previous = previousLocationRef.current;
    previousLocationRef.current = {
      pathname: location.pathname,
      search: location.search,
      key: location.key,
    };

    if (!previous || previous.key === location.key) return;

    const isPathnameChanged = previous.pathname !== location.pathname;
    const isRouteQueryChanged =
      QUERY_SCROLLED_ROUTES.has(location.pathname) && previous.search !== location.search;

    if (isPathnameChanged || isRouteQueryChanged) {
      scrollWindowToTop();
    }
  }, [location]);

  return null;
}
