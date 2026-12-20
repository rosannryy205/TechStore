import { ChatBubbleLeftRightIcon, ShieldCheckIcon, TruckIcon } from "@heroicons/react/24/outline";
import Banner from "@/components/banner";

const PERKS = [
  {
    title: "Giao hỏa tốc 2 giờ",
    description: "Kỹ thuật viên giao máy tận tay, hỗ trợ kích hoạt và chuyển dữ liệu.",
    Icon: TruckIcon,
  },
  {
    title: "Bảo hành 1 đổi 1 trong 30 ngày",
    description: "Bảo hành phần cứng chính hãng 12 tháng tại trung tâm ủy quyền.",
    Icon: ShieldCheckIcon,
  },
  {
    title: "Hỗ trợ kỹ thuật trọn đời, 24/7",
    description: "Tư vấn sử dụng, sao lưu dữ liệu và thiết lập tài khoản cá nhân.",
    Icon: ChatBubbleLeftRightIcon,
  },
];

export default function HighlightSection() {
  return (
    <section aria-label="Thu cũ đổi mới và đặc quyền">
      <Banner position="trade_in" />
      <ul className="mx-auto grid max-w-[1280px] gap-8 px-6 py-12 md:grid-cols-3 md:px-12 lg:py-20">
        {PERKS.map(({ title, description, Icon }) => (
          <li key={title}>
            <Icon className="mb-4 size-8 text-[#0066cc]" />
            <h3 className="text-[17px] font-semibold">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#333333]">{description}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
