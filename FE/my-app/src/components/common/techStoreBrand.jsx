const BRAND_TYPE = "SF Pro Text, system-ui, -apple-system, sans-serif";

export function TechStoreBrand() {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap" style={{ fontFamily: BRAND_TYPE }}>
      <span aria-hidden="true" className="relative size-7 shrink-0 rounded-lg border border-[#e0e0e0] bg-[#f5f5f7] text-[#0066cc]">
        <span className="absolute top-[7px] left-[6px] h-[2px] w-[14px] rounded-full bg-current" />
        <span className="absolute top-[7px] left-[12px] h-[13px] w-[2px] rounded-full bg-current" />
        <span className="absolute right-[5px] bottom-[5px] size-[3px] rounded-full bg-current" />
      </span>
      <span className="text-[17px] leading-[1.24] font-semibold tracking-[-0.374px] text-[#1d1d1f]">TechStore</span>
    </span>
  );
}

export function TechStoreAdminMark() {
  return (
    <span aria-hidden="true" className="grid size-7 shrink-0 grid-cols-2 grid-rows-2 gap-[2px] rounded-lg border border-[#333333] bg-[#1d1d1f] p-[5px]">
      <span className="rounded-[2px] bg-white" />
      <span className="rounded-[2px] bg-[#2997ff]" />
      <span className="rounded-[2px] bg-white" />
      <span className="rounded-[2px] bg-white" />
    </span>
  );
}

export function TechStoreAdminBrand({ onDark = false, compactOnMobile = false }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap" style={{ fontFamily: BRAND_TYPE }}>
      <TechStoreAdminMark />
      <span className="inline-flex items-baseline gap-1.5 text-[14px] leading-[1.29] font-semibold tracking-[-0.224px]">
        <span className={`${compactOnMobile ? "hidden sm:inline" : ""} ${onDark ? "text-white" : "text-[#1d1d1f]"}`}>
          TechStore
        </span>
        <span className={onDark ? "text-[#2997ff]" : "text-[#0066cc]"}>Admin</span>
      </span>
    </span>
  );
}
