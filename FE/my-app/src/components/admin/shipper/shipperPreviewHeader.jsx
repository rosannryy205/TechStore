import { useRef, useState } from "react";
import { ArrowRightStartOnRectangleIcon, Bars3Icon, ChevronLeftIcon } from "@heroicons/react/24/outline";
import { Link } from "react-router-dom";

const HEADER_SHELL = "mx-auto w-full max-w-[1440px] px-[17px] min-[834px]:px-6";
const NAV_LINK = "inline-flex min-h-11 items-center px-2 text-xs tracking-[-0.12px]";
const NAV_CONTROL = "size-11 cursor-pointer place-items-center";

export default function ShipperPreviewHeader({ isDetailOpen, isLoggingOut, onShowOrders, onLogout, isPreview = true }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);

  function handleMenuEscape(event) {
    if (event.key === "Escape" && isMenuOpen) {
      setIsMenuOpen(false);
      menuButtonRef.current?.focus();
    }
  }

  function handleShowOrders() {
    setIsMenuOpen(false);
    onShowOrders();
  }

  return (
    <header className="sticky top-0 z-[5]" onKeyDown={handleMenuEscape}>
      <div className="relative z-[1] bg-black text-white">
        <nav className={`${HEADER_SHELL} grid h-11 grid-cols-[minmax(88px,1fr)_auto_minmax(88px,1fr)] items-center min-[834px]:flex min-[834px]:gap-6`} aria-label="TechStore">
          {isPreview && <button
            ref={menuButtonRef}
            type="button"
            className={`${NAV_CONTROL} inline-grid min-[834px]:hidden`}
            aria-label={isMenuOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={isMenuOpen}
            aria-controls="shipper-mobile-menu"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            <Bars3Icon aria-hidden="true" className="size-5" />
          </button>}
          <Link to={isPreview ? "/" : "/shipper"} className="col-start-2 inline-flex min-h-11 items-center gap-2 text-[13px] leading-none font-semibold tracking-[0.3px] uppercase" aria-label={isPreview ? "Trang chủ TechStore" : "Trang giao hàng TechStore"}>
            <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--shipper-primary)]">
              <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none">
                <path
                  d="M13 3L4 14h7l-2 7 9-11h-7l2-7z"
                  fill="currentColor"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            TechStore
          </Link>
          {isPreview && <Link to="/admin/orders" className={`${NAV_LINK} max-[834px]:hidden`}>Về quản trị</Link>}
          <button
            type="button"
            className="col-start-3 ms-auto inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs whitespace-nowrap hover:text-sky-200 disabled:cursor-wait disabled:opacity-60 min-[834px]:px-2"
            aria-label="Đăng xuất"
            aria-busy={isLoggingOut}
            disabled={isLoggingOut}
            onClick={onLogout}
          >
            <ArrowRightStartOnRectangleIcon aria-hidden="true" className="size-5" />
            <span>Đăng xuất</span>
          </button>
        </nav>
        {isPreview && <nav id="shipper-mobile-menu" className="absolute inset-x-0 top-11 bg-black px-[17px] min-[834px]:hidden" aria-label="Menu TechStore" hidden={!isMenuOpen}>
          <Link to="/admin/orders" className={NAV_LINK}>Về quản trị</Link>
        </nav>}
      </div>

      <nav className="border-b border-(--shipper-hairline) bg-(--shipper-parchment)/80 backdrop-blur-[20px] backdrop-saturate-[1.8]" aria-label="Shipper">
        <div className={`${HEADER_SHELL} flex h-[calc(var(--shipper-subnav-height)-1px)] items-center`}>
          {isDetailOpen && (
            <button type="button" className={`${NAV_CONTROL} -ms-3 inline-grid text-(color:--shipper-primary) min-[834px]:hidden`} aria-label="Quay lại danh sách đơn giao" onClick={handleShowOrders}>
              <ChevronLeftIcon aria-hidden="true" className="size-5" />
            </button>
          )}
          <span className="font-[family-name:var(--shipper-display-font)] text-[21px] leading-[1.19] font-semibold tracking-[0.231px]">Shipper</span>
        </div>
      </nav>
    </header>
  );
}
