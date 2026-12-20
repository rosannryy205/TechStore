import Banner from "@/components/banner";
import CategoryRibbon from "@/components/client/home/categoryRibbon";
import HighlightSection from "@/components/client/home/HighlightSection";
import ProductGridSection from "@/components/client/home/ProductGridSection";
import { BudgetSection, OfferSection } from "@/components/client/home/shoppingSections";
import { SF_TEXT } from "@/constants/typography";
import { useHomeProducts } from "@/hooks/client/useHomeProducts";

export default function Home() {
  const { newArrivals, featured, popular, loading, error } = useHomeProducts();

  return (
    <div
      className="bg-white text-[#1d1d1f] wrap-anywhere [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-4 [&_:focus-visible]:outline-[#0071e3]"
      style={{ fontFamily: SF_TEXT }}
    >
      <section aria-label="Banner chính">
        <Banner />
      </section>
      <CategoryRibbon />
      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-center gap-x-4 bg-[#fafafc] px-6 pt-6 text-center">
          Không thể tải danh sách sản phẩm.
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-11 cursor-pointer font-semibold text-[#0066cc] hover:underline active:scale-95"
          >
            Thử lại
          </button>
        </div>
      )}
      <ProductGridSection
        id="new-arrivals"
        title="Sản phẩm mới"
        products={newArrivals.length ? newArrivals : featured}
        isLoading={loading}
        hasError={Boolean(error)}
      />
      <OfferSection />
      <ProductGridSection
        id="popular"
        title="Sản phẩm phổ biến"
        products={popular}
        isLoading={loading}
        hasError={Boolean(error)}
      />
      <BudgetSection />
      <HighlightSection />
    </div>
  );
}
