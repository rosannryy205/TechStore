export function getBannerContent(slide, isHero) {
  const legacyTitle = [slide.titlePrefix, slide.titleMid, slide.titleSuffix].filter(Boolean).join(" ");
  const title = (legacyTitle || slide.title || "").replace(/\{img[12]\}/g, " ").replace(/\s+/g, " ").trim();
  const link = (slide.primaryCta?.link || slide.primary_cta_link || "").trim();
  const label = (slide.primaryCta?.label || slide.primary_cta_label || "").trim();
  const isInternal = /^(?:[?#]|\/(?![\\/])|[\w.-]+(?:[/?#]|$))/.test(link);
  const hasValidLink = isInternal || (/^https?:\/\//i.test(link) && URL.canParse(link));

  return {
    title: title || (isHero ? "Khám phá sản phẩm" : "Thu cũ đổi mới"),
    link: hasValidLink ? link : (isHero ? "/products" : "/products?sale=true"),
    label: (hasValidLink && label) || (isHero ? "Khám phá ngay" : "Định giá thiết bị ngay"),
  };
}
