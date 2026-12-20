import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { Link } from "react-router-dom";
import offerImage from "@/assets/home/ipadOffer.jpg";
import { PRICE_RANGES } from "@/constants/productFilters";
import { changeProductCriteria } from "@/utils/productSearch";

function getProductsLink(key, value) {
  const query = changeProductCriteria(new URLSearchParams(), key, value);
  return `/products?${query}`;
}

export function OfferSection() {
  return (
    <section aria-labelledby="home-offers" className="bg-[#f5f5f7]">
      <div className="mx-auto grid max-w-[1280px] items-center px-5 pt-12 text-center min-[834px]:grid-cols-2 min-[834px]:px-12 min-[834px]:pt-0 min-[834px]:text-left">
        <div className="min-[834px]:py-16 lg:pl-8">
          <h2 id="home-offers" className="text-[28px] leading-tight font-semibold lg:text-[40px]">
            Ưu đãi nổi bật
          </h2>
          <p className="mt-3 text-[17px] leading-[1.47] text-[#333333]">
            Khám phá các thiết bị đang giảm giá tại TechStore.
          </p>
          <Link
            to={getProductsLink("sale", true)}
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#0066cc] px-6 text-[17px] text-white transition-colors hover:bg-[#0071e3] active:scale-95"
          >
            Xem ưu đãi
            <ArrowRightIcon className="size-4" />
          </Link>
        </div>
        <img src={offerImage} alt="" width="1350" height="759" loading="lazy" className="mx-auto w-full max-w-[600px]" />
      </div>
    </section>
  );
}

export function BudgetSection() {
  return (
    <section aria-labelledby="home-budget" className="px-5 py-12 sm:px-8 lg:px-12 lg:py-16">
      <div className="mx-auto max-w-[1344px]">
        <h2 id="home-budget" className="mb-6 text-[28px] leading-tight font-semibold lg:mb-8 lg:text-[40px]">
          Mua theo ngân sách
        </h2>
        <div className="grid gap-3 min-[641px]:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {PRICE_RANGES.filter((range) => range.id !== "all").map((range) => (
            <Link
              key={range.id}
              to={getProductsLink("price", range.id)}
              className="group flex min-h-16 items-center justify-between gap-2 rounded-[18px] bg-[#f5f5f7] px-6 py-4 text-[17px] font-semibold transition-colors hover:text-[#0066cc] active:scale-95 lg:py-8"
            >
              {range.label}
              <ArrowRightIcon className="size-5 shrink-0 text-[#0066cc] motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
