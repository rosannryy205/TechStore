import InlineAlert from "@/components/InlineAlert";
import { CommentSection } from "@/components/comments";
import { useAuth } from "@/contexts/authContext";
import { useAdminReviewProducts } from "@/hooks/admin/useAdminReviewProducts";
import { SF_DISPLAY, SF_TEXT } from "@/constants/typography";

const FIELD_CLASS = "min-h-11 w-full rounded-lg border border-[#e0e0e0] bg-white px-3 text-[15px] text-[#1d1d1f] focus-visible:outline-2 focus-visible:outline-[#0071e3]";

export default function ReviewManagement() {
  const { user } = useAuth();
  const {
    search, setSearch, options, selectedProduct, selectProduct, retry,
    isLoading, hasProducts, hasMatches, hasInvalidSelection, error,
  } = useAdminReviewProducts();

  return (
    <section className="mx-auto w-full min-w-0 max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8" style={{ fontFamily: SF_TEXT }}>
      <h1 className="text-[28px] font-semibold tracking-tight text-[#1d1d1f] sm:text-[34px]" style={{ fontFamily: SF_DISPLAY }}>
        Đánh giá sản phẩm
      </h1>

      <section aria-label="Chọn sản phẩm" className="min-w-0 rounded-[18px] border border-[#e0e0e0] bg-white p-4 sm:p-6">
        {isLoading ? (
          <p role="status" className="text-sm text-[#59595e]">Đang tải sản phẩm…</p>
        ) : error ? (
          <div role="alert" className="space-y-2">
            <p className="text-sm text-red-700">{error}</p>
            <button
              type="button"
              onClick={retry}
              className="min-h-11 rounded-full border border-[#0066cc] px-4 text-sm font-medium text-[#0066cc] focus-visible:outline-2 focus-visible:outline-[#0071e3]"
            >
              Thử lại
            </button>
          </div>
        ) : hasProducts ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="min-w-0 space-y-2">
                <label htmlFor="review-product-search" className="block text-sm font-medium text-[#1d1d1f]">
                  Tìm sản phẩm theo tên hoặc mã (ID)
                </label>
                <input
                  id="review-product-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className={FIELD_CLASS}
                />
              </div>
              <div className="min-w-0 space-y-2">
                <label htmlFor="review-product" className="block text-sm font-medium text-[#1d1d1f]">
                  Sản phẩm
                </label>
                <select
                  id="review-product"
                  value={selectedProduct?.id ?? ""}
                  onChange={(event) => selectProduct(event.target.value)}
                  className={FIELD_CLASS}
                >
                  <option value="">Chọn một sản phẩm</option>
                  {options.map(({ id, name }) => (
                    <option key={id} value={id}>{name} (#{id})</option>
                  ))}
                </select>
              </div>
            </div>
            {!hasMatches && <p role="status" className="mt-3 text-sm text-[#59595e]">Không có sản phẩm khớp từ khóa.</p>}
          </>
        ) : (
          <p role="status" className="text-sm text-[#59595e]">Chưa có sản phẩm.</p>
        )}
      </section>

      {selectedProduct ? (
        <CommentSection
          key={`${user.id}:${selectedProduct.id}`}
          user={user}
          productId={selectedProduct.id}
          heading={selectedProduct.name}
          isManagementView
        />
      ) : hasInvalidSelection ? (
        <InlineAlert message="Sản phẩm trong đường dẫn không có trong danh sách. Hãy chọn sản phẩm khác." />
      ) : hasProducts && (
        <InlineAlert message="Chọn sản phẩm để xem đánh giá và phản hồi." />
      )}
    </section>
  );
}
