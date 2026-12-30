import { PlusIcon } from "@heroicons/react/24/outline";

export default function AttributeForm({
  formData,
  isLoading,
  error,
  onChange,
  onSubmit,
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="mb-6 text-lg font-semibold text-[#1d1d1f]">
        Thêm thuộc tính mới
      </h2>

      {error && (
        <div role="alert" className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-800 border border-red-200">
          {error}
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-5">
        <div>
          <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-gray-700">
            Mã thuộc tính <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={onChange}
            placeholder="VD: color"
            maxLength={100}
            className="block min-h-11 w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-900 transition-colors focus:border-[#0066cc] focus:outline-none focus:ring-1 focus:ring-[#0066cc]"
            required
          />
        </div>

        <div>
          <label htmlFor="displayName" className="mb-1.5 block text-sm font-medium text-gray-700">
            Nhãn hiển thị <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="displayName"
            name="displayName"
            value={formData.displayName}
            onChange={onChange}
            placeholder="VD: Màu sắc"
            maxLength={100}
            className="block min-h-11 w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-900 transition-colors focus:border-[#0066cc] focus:outline-none focus:ring-1 focus:ring-[#0066cc]"
            required
          />
        </div>

        <div>
          <label htmlFor="values" className="mb-1.5 block text-sm font-medium text-gray-700">
            Các giá trị <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="values"
            name="values"
            aria-describedby="attribute-values-hint"
            value={formData.values}
            onChange={onChange}
            placeholder="Phân cách bằng dấu phẩy (Đỏ, Xanh...)"
            className="block min-h-11 w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-900 transition-colors focus:border-[#0066cc] focus:outline-none focus:ring-1 focus:ring-[#0066cc]"
            required
          />
          <p id="attribute-values-hint" className="mt-1 text-xs text-gray-500">
            Nhập các giá trị cách nhau bằng dấu phẩy (,).
          </p>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={isLoading}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0066cc] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0071e3] focus:outline-none focus:ring-2 focus:ring-[#0071e3] focus:ring-offset-2 disabled:bg-blue-300 cursor-pointer"
          >
            {isLoading ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
            ) : (
              <PlusIcon className="h-5 w-5" />
            )}
            <span>{isLoading ? "Đang xử lý..." : "Lưu thuộc tính"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
