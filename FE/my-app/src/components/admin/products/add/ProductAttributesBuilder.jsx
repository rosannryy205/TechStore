import { PlusIcon, TrashIcon, ViewColumnsIcon } from "@heroicons/react/24/outline";

export function ProductAttributesBuilder({
  variantAttributes,
  productAttributes,
  onAddAttribute,
  onChangeAttribute,
  onRemoveAttribute,
  onGenerateVariants,
}) {
  return (
    <div>
      <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-[#1d1d1f]">
            Product Variants (Cartesian Generator)
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Select options to generate combinations automatically.
          </p>
        </div>
        <button
          type="button"
          onClick={onGenerateVariants}
          className="flex items-center gap-2 rounded-lg bg-[#0066cc] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0071e3]"
        >
          <ViewColumnsIcon className="h-4 w-4" />
          <span>Generate Combinations</span>
        </button>
      </div>

      {/* Attribute Selector */}
      <div className="mb-8 space-y-4 rounded-xl border border-gray-100 bg-gray-50 p-4">
        <h3 className="text-sm font-medium text-gray-700">
          Tùy chọn biến thể (Admin thêm thủ công):
        </h3>
        {productAttributes.map((pa, index) => {
          const options = variantAttributes.find((attr) => String(attr.id) === String(pa.attribute_id))?.options;
          const hintId = `product-attribute-options-${pa.localId}`;
          return (
            <div
              key={pa.localId}
              className="flex flex-col sm:flex-row gap-4 items-start sm:items-center"
            >
              <div className="w-full sm:w-1/3">
                <select
                  aria-label="Thuộc tính biến thể"
                  value={pa.attribute_id}
                  onChange={(e) =>
                    onChangeAttribute(index, "attribute_id", e.target.value)
                  }
                  className="min-h-11 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-[#0066cc] focus:outline-none focus:ring-1 focus:ring-[#0066cc]"
                >
                  <option value="">-- Chọn thuộc tính --</option>
                  {variantAttributes.map((attr) => (
                    <option key={attr.id} value={attr.id}>
                      {attr.display_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex w-full items-start gap-2 sm:w-2/3">
                <div className="min-w-0 flex-1">
                  <input
                    type="text"
                    aria-label="Giá trị thuộc tính"
                    value={pa.values}
                    onChange={(e) =>
                      onChangeAttribute(index, "values", e.target.value)
                    }
                    aria-describedby={options?.length ? hintId : undefined}
                    placeholder="Nhập giá trị, cách nhau bằng dấu phẩy (vd: Đen, Trắng, Đỏ)"
                    className="min-h-11 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-[#0066cc] focus:outline-none focus:ring-1 focus:ring-[#0066cc]"
                  />
                  {options?.length > 0 && (
                    <p id={hintId} className="mt-1 wrap-anywhere text-xs text-gray-600">
                      Gợi ý giá trị {options.map((option) => option.value).join(", ")}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Xóa dòng thuộc tính"
                  onClick={() => onRemoveAttribute(index)}
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500 focus-visible:outline-2 focus-visible:outline-[#0071e3]"
                >
                  <TrashIcon className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}

        <button
          type="button"
          onClick={onAddAttribute}
          className="flex items-center gap-1 text-sm font-medium text-[#0066cc] hover:text-[#005bb5]"
        >
          <PlusIcon className="h-4 w-4" />
          Thêm thuộc tính khác
        </button>
      </div>
    </div>
  );
}
