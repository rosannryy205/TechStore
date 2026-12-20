import { useEffect, useRef } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { Link } from "react-router-dom";
import { formatVnd } from "@/utils/formatCurrency";
import { defaultProductImage, handleImageError, resolveProductImageUrl } from "@/utils/imageHelper";

const BUY_CLASS = "inline-flex min-h-11 items-center justify-center rounded-full bg-[#0066cc] px-3 text-white hover:bg-[#0071e3] motion-safe:transition-[background-color,scale] motion-safe:duration-150 motion-safe:active:scale-95";

function ProductImage({ product, className }) {
  return (
    <img
      src={resolveProductImageUrl(product.image)}
      alt=""
      className={`aspect-square object-contain ${className}`}
      loading="lazy"
      onError={(event) => {
        if (event.currentTarget.getAttribute("src") !== defaultProductImage) {
          handleImageError(event);
        }
      }}
    />
  );
}

function ProductPrice({ product }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
      <span className="text-[#0066cc]">
        {product.minPrice ? formatVnd(product.minPrice) : "Liên hệ để nhận báo giá"}
      </span>
      {product.hasSale && (
        <del className="text-sm text-[#555]">{formatVnd(product.originalPrice)}</del>
      )}
    </div>
  );
}

export default function ProductCard({ product, onPreview }) {
  return (
    <article className="group/card flex min-w-0 flex-col rounded-[18px] border border-[#f0f0f0] bg-white p-4 hover:border-[#d2d2d7] focus-within:border-[#d2d2d7] motion-safe:transition-[border-color,scale] motion-safe:duration-200 motion-safe:ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:hover:scale-103 min-[641px]:p-5">
      <Link
        to={product.href}
        className="flex grow items-center gap-4 rounded-lg min-[641px]:flex-col min-[641px]:items-stretch"
      >
        <ProductImage product={product} className="w-1/3 shrink-0 min-[641px]:w-full" />
        <div className="flex grow flex-col justify-between">
          <h3 className="mb-2 text-[17px] leading-snug font-semibold group-hover/card:text-[#0066cc] motion-safe:transition-colors motion-safe:duration-200">
            {product.name}
          </h3>
          <ProductPrice product={product} />
        </div>
      </Link>
      <div className="mt-5 grid grid-cols-2 items-center gap-2 text-sm">
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={`Xem nhanh ${product.name}`}
          onClick={() => onPreview(product)}
          className="min-h-11 cursor-pointer rounded-full border border-[#0066cc] text-[#0066cc] hover:bg-[#f5f5f7] motion-safe:transition-[background-color,scale] motion-safe:duration-150 motion-safe:active:scale-95"
        >
          Xem nhanh
        </button>
        <Link to={product.href} aria-label={`Chọn mua ${product.name}`} className={BUY_CLASS}>
          Chọn mua
        </Link>
      </div>
    </article>
  );
}

export function ProductQuickView({ product, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current.showModal();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const variants = product.variants.filter((variant) => variant.sku || variant.attributeValues?.length);

  return (
    <dialog
      ref={dialogRef}
      aria-label={product.name}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(90vw,780px)] overscroll-contain rounded-[18px] bg-white text-[#1d1d1f] backdrop:bg-slate-900/30"
    >
      <div className="relative grid items-center gap-6 px-6 pt-14 pb-6 md:grid-cols-[2fr_3fr] md:gap-10 md:p-12">
        <button
          type="button"
          aria-label="Đóng xem nhanh"
          className="absolute top-2 right-2 grid size-11 cursor-pointer place-items-center rounded-full bg-[#f5f5f7] hover:bg-[#e0e0e0] active:scale-95"
          onClick={() => dialogRef.current.close()}
        >
          <XMarkIcon className="size-5" />
        </button>
        <ProductImage product={product} className="mx-auto w-40 md:w-full" />
        <div className="min-w-0">
          <h3 className="mb-2 text-[28px] leading-tight font-semibold">{product.name}</h3>
          <ProductPrice product={product} />
          {product.tagline && (
            <p className="mt-4 line-clamp-4 text-[17px] leading-[1.47] text-[#333333]">{product.tagline}</p>
          )}
          {variants.length > 0 && (
            <div className="mt-5">
              <h4 className="font-semibold">Phiên bản</h4>
              <ul className="mt-2 divide-y divide-[#f0f0f0] text-sm">
                {variants.map((variant) => (
                  <li key={variant.id} className="flex justify-between gap-3 py-2">
                    <span>{variant.attributeValues?.map((item) => item.value).join(" · ") || variant.sku}</span>
                    {variant.stock === 0 && <span className="shrink-0">Hết hàng</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Link to={product.href} className={`${BUY_CLASS} mt-6 w-full`}>Chọn mua</Link>
        </div>
      </div>
    </dialog>
  );
}
