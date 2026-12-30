import { PencilSquareIcon, TrashIcon } from "@heroicons/react/24/outline";

export default function AttributeTableRow({ attribute }) {
  return (
    <tr className="transition-colors hover:bg-gray-50">
      <td className="px-6 py-4 wrap-anywhere">
        <div className="text-sm font-medium text-gray-900">{attribute.display_name}</div>
        <div className="text-xs text-gray-500">{attribute.name}</div>
      </td>
      <td className="px-6 py-4 text-sm text-gray-500 wrap-anywhere">
        {attribute.options?.map((option) => (
          <span
            key={option.id}
            className="inline-block mr-1 mb-1 px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded border border-gray-200"
          >
            {option.value}
          </span>
        ))}
      </td>
      <td className="whitespace-nowrap px-6 py-4">
        <span
          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
            attribute.status === 1 ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"
          }`}
        >
          {attribute.status === 1 ? "Đang hoạt động" : "Tạm ẩn"}
        </span>
      </td>
      <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
        <button className="mx-2 text-[#0066cc] transition-colors hover:text-[#005bb5] cursor-pointer">
          <PencilSquareIcon className="h-5 w-5" />
        </button>
        <button className="text-red-500 transition-colors hover:text-red-700 cursor-pointer">
          <TrashIcon className="h-5 w-5" />
        </button>
      </td>
    </tr>
  );
}
