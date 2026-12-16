import { Link } from "react-router-dom";
import { TechStoreAdminBrand } from "@/components/common/techStoreBrand";

export const INPUT_CLASS = "min-h-11 w-full rounded-lg border border-[#e0e0e0] bg-white px-3 py-2 text-[17px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071e3]";
export const LINK_CLASS = "inline-flex min-h-11 items-center rounded-lg text-[#0066cc] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071e3]";
export const LABEL_CLASS = "block text-sm leading-[1.29] font-semibold tracking-[-0.224px]";
export const ACTION_CLASS = "min-h-11 cursor-pointer rounded-full bg-[#0066cc] px-5 py-2.5 text-[17px] leading-[1.47] font-normal tracking-[-0.374px] text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071e3] active:scale-95 disabled:cursor-default disabled:opacity-50";

export default function InternalAuthLayout({ children, title }) {
  return (
    <main className="flex min-h-dvh flex-col bg-[#f5f5f7] text-[#1d1d1f]" style={{ fontFamily: "SF Pro Text, system-ui, -apple-system, sans-serif" }}>
      <header className="flex min-h-16 items-center justify-between gap-4 border-b border-[#e0e0e0] bg-white px-5 sm:px-10">
        <TechStoreAdminBrand />
        <Link to="/" className={`${LINK_CLASS} text-sm`}>Về cửa hàng</Link>
      </header>
      <div className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <section aria-labelledby="internal-auth-title" className="w-full max-w-lg rounded-[18px] border border-[#e0e0e0] bg-white p-5 sm:p-8">
          <h1 id="internal-auth-title" className="mb-6 text-[28px] leading-[1.1] font-semibold tracking-[-0.02em] sm:text-[34px]" style={{ fontFamily: "SF Pro Display, system-ui, -apple-system, sans-serif" }}>
            {title}
          </h1>
          {children}
        </section>
      </div>
    </main>
  );
}
