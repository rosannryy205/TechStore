const INSTANT_TOP_SCROLL = { top: 0, left: 0, behavior: "instant" };

export function scrollWindowToTop() {
  if (typeof window === "undefined") return;
  try {
    // Ghi đè html { scroll-behavior: smooth } để chuyển trang mở ngay ở đầu trang.
    window.scrollTo(INSTANT_TOP_SCROLL);
  } catch {
    const rootStyle = typeof document !== "undefined" ? document.documentElement?.style : null;
    const previousBehavior = rootStyle?.scrollBehavior ?? "";
    if (rootStyle) rootStyle.scrollBehavior = "auto";
    try {
      window.scrollTo(0, 0);
    } finally {
      if (rootStyle) rootStyle.scrollBehavior = previousBehavior;
    }
  }
}

export function handleNavigationLinkClick(event) {
  // React Router <Link> gọi preventDefault() trước khi event nổi lên container nên không lọc defaultPrevented.
  if (
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return;
  }

  const anchor = event.target?.closest?.("a[href]");
  if (!anchor) return;
  if (anchor.target && anchor.target !== "_self") return;
  if (anchor.hasAttribute("download")) return;

  scrollWindowToTop();
}
