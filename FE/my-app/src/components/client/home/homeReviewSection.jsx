import { useRef } from "react";
import { Link } from "react-router-dom";
import StarRating from "@/components/comments/starRating";

const REVIEW_GRID_CLASSES = "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 sm:gap-5";

export default function HomeReviewSection({ reviews, isLoading, hasError, onRetry }) {
  const headingRef = useRef(null);

  const handleRetry = () => {
    // Nút thử lại sẽ biến mất khi tải, nên chuyển focus về đầu khối.
    headingRef.current?.focus({ preventScroll: true });
    onRetry();
  };

  let sectionContent;

  if (isLoading) {
    sectionContent = (
      <>
        <p role="status" className="sr-only">Đang tải đánh giá.</p>
        <div className={REVIEW_GRID_CLASSES} aria-hidden="true">
          {[1, 2, 3].map((item) => (
            <div key={item} className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 motion-safe:animate-pulse">
              <div className="h-4 w-1/3 rounded bg-zinc-200" />
              <div className="h-5 w-28 rounded bg-zinc-200" />
              <div className="h-4 w-full rounded bg-zinc-100" />
              <div className="h-4 w-3/4 rounded bg-zinc-100" />
            </div>
          ))}
        </div>
      </>
    );
  } else if (hasError) {
    sectionContent = (
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-5">
        <p role="status" className="text-sm text-zinc-700">Không thể tải đánh giá.</p>
        <button
          type="button"
          onClick={handleRetry}
          className="min-h-11 rounded-full border border-zinc-300 px-4 text-sm font-semibold text-blue-700 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          Thử lại
        </button>
      </div>
    );
  } else if (reviews.length === 0) {
    sectionContent = <p className="text-zinc-600">Chưa có đánh giá</p>;
  } else {
    sectionContent = (
      <ul role="list" className={REVIEW_GRID_CLASSES}>
        {reviews.map((review) => (
          <li key={review.id} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6">
            <Link
              to={`/product_detail?id=${review.product.id}`}
              className="self-start rounded-sm font-semibold text-blue-700 underline decoration-blue-700/35 underline-offset-4 wrap-anywhere hover:decoration-blue-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
            >
              {review.product.name}
            </Link>
            <StarRating value={review.rating} size="sm" readOnly />
            <p className="text-sm leading-relaxed text-zinc-700 wrap-anywhere">{review.excerpt}</p>
            <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-sm">
              <span className="font-medium text-zinc-900 wrap-anywhere">{review.authorName}</span>
              {review.hasPurchased ? (
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                  Đã mua hàng
                </span>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section aria-labelledby="home-reviews-title" className="w-full bg-[#F9FAFB] py-12 sm:py-16">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-12">
        <h2
          id="home-reviews-title"
          ref={headingRef}
          tabIndex={-1}
          className="mb-6 rounded-sm text-2xl font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 sm:mb-8 sm:text-4xl"
        >
          Đánh giá sản phẩm
        </h2>
        {sectionContent}
      </div>
    </section>
  );
}
