import { useEffect, useState } from "react";

const SLIDE_INTERVAL_MS = 6000;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

export function useBannerPlayback(count) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(() => window.matchMedia(REDUCED_MOTION).matches);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const index = activeIndex < count ? activeIndex : 0;
  const isPlaying = count > 1 && !isPaused && !isHovered && !hasFocus;

  const move = (step) => setActiveIndex((index + step + count) % count);

  useEffect(() => {
    const motion = window.matchMedia(REDUCED_MOTION);
    const handleMotionChange = () => {
      if (motion.matches) setIsPaused(true);
    };
    motion.addEventListener("change", handleMotionChange);
    return () => motion.removeEventListener("change", handleMotionChange);
  }, []);

  useEffect(() => {
    if (!isPlaying) return;

    let timer;
    const scheduleSlide = () => {
      window.clearTimeout(timer);
      if (!document.hidden) {
        timer = window.setTimeout(() => setActiveIndex((index + 1) % count), SLIDE_INTERVAL_MS);
      }
    };

    scheduleSlide();
    document.addEventListener("visibilitychange", scheduleSlide);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", scheduleSlide);
    };
  }, [count, index, isPlaying]);

  return { index, isPaused, isPlaying, setIsPaused, setIsHovered, setHasFocus, move };
}
