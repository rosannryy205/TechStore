import { PauseIcon, PlayIcon } from "@heroicons/react/24/solid";
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { Link } from "react-router-dom";
import phoneImage from "@/assets/iphone18ProMax.webp";
import macImage from "@/assets/home/macBook.png";
import audioImage from "@/assets/home/airPodsMax.png";
import tradeImage from "@/assets/home/tradeIn.png";
import { useBannerPlayback } from "@/hooks/client/useBannerPlayback";
import { useHomeBanners } from "@/hooks/client/useHomeBanners";
import { handleImageError, resolveProductImageUrl } from "@/utils/imageHelper";
import { getBannerContent } from "./client/home/bannerContent";

// Các đường dẫn mẫu cũ trỏ tới ảnh có chữ, nền tối hoặc logo Vite.
const SAMPLE_IMAGES = {
  "/src/assets/iphone18ProMax.webp": phoneImage,
  "/src/assets/hero.png": macImage,
  "/src/assets/banner3.jpg": audioImage,
  "/src/assets/banner2.jpg": tradeImage,
};

const CONTROL_CLASS = "grid size-11 cursor-pointer place-items-center rounded-full bg-white text-[#333333] transition-colors hover:bg-[#e0e0e0] active:scale-95";

function BannerSlide({ slide, isHero, isActive }) {
  const Heading = isHero ? "h1" : "h2";
  const { title, label, link } = getBannerContent(slide, isHero);
  const fallback = isHero ? phoneImage : tradeImage;
  const imageUrl = slide.deviceImage || slide.image_url;
  const image = SAMPLE_IMAGES[imageUrl] || resolveProductImageUrl(imageUrl, fallback);

  return (
    <div
      inert={!isActive}
      aria-hidden={!isActive}
      className={[
        "col-start-1 row-start-1 mx-auto grid w-full max-w-[1280px] items-center gap-4 px-6 pt-12 text-center",
        "min-[834px]:grid-cols-2 min-[834px]:gap-10 min-[834px]:px-12 min-[834px]:pt-0 min-[834px]:text-left lg:px-20",
        "motion-safe:transition-opacity motion-safe:duration-300 motion-safe:ease-out",
        isActive ? "opacity-100" : "opacity-0",
      ].join(" ")}
    >
      <div
        className={`min-w-0 min-[834px]:py-16 lg:py-20 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out ${isActive ? "" : "motion-safe:translate-y-2"}`}
      >
        {isHero && slide.badge && (
          <p className="mb-3 text-[17px] font-semibold lg:text-[21px]">{slide.badge}</p>
        )}
        <Heading className={isHero
          ? "text-[28px] leading-[1.1] font-semibold tracking-[-0.01em] text-pretty min-[420px]:text-[34px] min-[641px]:text-[40px] min-[1069px]:text-[56px]"
          : "text-[28px] leading-[1.1] font-semibold text-balance min-[834px]:text-[34px] lg:text-[40px]"
        }>
          {title}
        </Heading>
        {slide.description && (
          <p className="mx-auto mt-4 max-w-[510px] text-[17px] leading-[1.47] tracking-[-0.374px] text-pretty text-[#333333] min-[834px]:mx-0">
            {slide.description}
          </p>
        )}
        <Link
          to={link}
          reloadDocument={link.startsWith("#") || link.startsWith("/#")}
          className="mt-6 inline-flex min-h-11 max-w-full items-center justify-center rounded-full bg-[#0066cc] px-6 py-2.5 text-center text-[17px] text-white transition-colors hover:bg-[#0071e3] active:scale-95"
        >
          {label}
        </Link>
      </div>
      <img
        key={image}
        src={image}
        alt=""
        loading={isHero ? "eager" : "lazy"}
        fetchPriority={isHero && isActive ? "high" : "auto"}
        onError={(event) => {
          if (event.currentTarget.getAttribute("src") !== fallback) {
            handleImageError(event, fallback);
          }
        }}
        className={isHero
          ? "h-[min(72vw,340px)] w-full object-contain min-[834px]:h-[clamp(380px,40vw,540px)]"
          : "max-h-[400px] w-full object-contain min-[834px]:order-first"
        }
      />
    </div>
  );
}

export default function Banner({ position = "hero_slide" }) {
  const { banners } = useHomeBanners(position);
  const isHero = position === "hero_slide";
  const slides = isHero ? banners : banners.slice(0, 1);
  const { index, isPaused, isPlaying, setIsPaused, setIsHovered, setHasFocus, move } = useBannerPlayback(slides.length);

  if (!slides.length) return null;

  return (
    <div
      className="bg-[#f5f5f7]"
      onPointerEnter={(event) => setIsHovered(event.pointerType === "mouse")}
      onPointerLeave={() => setIsHovered(false)}
      onFocus={(event) => setHasFocus(event.target.matches(":focus-visible"))}
      onBlur={() => setHasFocus(false)}
    >
      <div className="grid" aria-live={isPlaying ? "off" : "polite"} aria-atomic="true">
        {slides.map((slide, slideIndex) => (
          <BannerSlide key={slide.id} slide={slide} isHero={isHero} isActive={slideIndex === index} />
        ))}
      </div>
      {slides.length > 1 && (
        <div className="flex items-center justify-center gap-5 pb-6 min-[834px]:-mt-3">
          <button
            type="button"
            className={CONTROL_CLASS}
            aria-label="Banner trước"
            onClick={() => move(-1)}
          >
            <ChevronLeftIcon className="size-5" />
          </button>
          <span aria-hidden="true" className="flex items-center gap-2 text-sm tabular-nums">
            {slides.length > 7 ? `${index + 1} / ${slides.length}` : slides.map((banner, itemIndex) => (
              <span
                key={banner.id}
                className={itemIndex === index ? "h-2 w-6 rounded-full bg-[#0066cc]" : "size-2 rounded-full bg-[#d2d2d7]"}
              />
            ))}
          </span>
          <button
            type="button"
            className={CONTROL_CLASS}
            aria-label="Banner tiếp theo"
            onClick={() => move(1)}
          >
            <ChevronRightIcon className="size-5" />
          </button>
          <button
            type="button"
            className={CONTROL_CLASS}
            aria-label={isPaused ? "Tự động chuyển banner" : "Tạm dừng chuyển banner"}
            onClick={() => setIsPaused(!isPaused)}
          >
            {isPaused ? <PlayIcon className="size-5" /> : <PauseIcon className="size-5" />}
          </button>
        </div>
      )}
    </div>
  );
}
