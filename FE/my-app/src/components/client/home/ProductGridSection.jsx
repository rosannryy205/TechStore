import { useState } from "react";
import HomeSkeleton from "./HomeSkeleton";
import ProductCard, { ProductQuickView } from "./ProductCard";

export default function ProductGridSection({ id, title, products, isLoading, hasError }) {
  const [previewProduct, setPreviewProduct] = useState(null);

  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-16 bg-[#fafafc] px-5 py-8 sm:px-8 lg:px-12 lg:py-12"
    >
      <div className="mx-auto max-w-[1344px]">
        <h2 id={`${id}-title`} className="mb-6 text-[28px] leading-tight font-semibold lg:mb-8 lg:text-[40px]">
          {title}
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:gap-5 min-[641px]:grid-cols-2 min-[835px]:grid-cols-3 min-[1069px]:grid-cols-4 min-[1440px]:grid-cols-5" aria-busy={isLoading}>
          {isLoading && <HomeSkeleton />}
          {!isLoading && products.map((product) => (
            <ProductCard key={product.id ?? product.href} product={product} onPreview={setPreviewProduct} />
          ))}
          {!isLoading && !products.length && (
            <p className="col-span-full rounded-[18px] bg-white p-6 text-[#333333]">
              {hasError ? "Dữ liệu tạm thời chưa khả dụng." : "Chưa có sản phẩm trong nhóm này."}
            </p>
          )}
        </div>
        {previewProduct && (
          <ProductQuickView product={previewProduct} onClose={() => setPreviewProduct(null)} />
        )}
      </div>
    </section>
  );
}
