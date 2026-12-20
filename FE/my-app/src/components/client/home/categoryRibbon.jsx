import { Squares2X2Icon } from "@heroicons/react/24/outline";
import { Link } from "react-router-dom";
import accessories from "@/assets/home/accessories.png";
import audio from "@/assets/home/audio.png";
import ipad from "@/assets/home/ipad.png";
import mac from "@/assets/home/mac.png";
import phone from "@/assets/home/phone.png";
import watch from "@/assets/home/watch.png";
import { useHomeCategories } from "@/hooks/client/useHomeCategories";

const CATEGORY_IMAGES = { accessories, audio, ipad, mac, phone, watch };

const ECOSYSTEM_CATEGORIES = [
  {
    id: "all",
    name: "Tất cả",
    slug: "",
    href: "/products",
    iconType: "all",
  },
  {
    id: "phone",
    name: "iPhone",
    slug: "phone",
    href: "/products?cate=phone",
    iconType: "phone",
  },
  {
    id: "mac",
    name: "Mac",
    slug: "mac",
    href: "/products?cate=mac",
    iconType: "mac",
  },
  {
    id: "ipad",
    name: "iPad",
    slug: "ipad",
    href: "/products?cate=ipad",
    iconType: "ipad",
  },
  {
    id: "watch",
    name: "Watch",
    slug: "watch",
    href: "/products?cate=watch",
    iconType: "watch",
  },
  {
    id: "audio",
    name: "AirPods",
    slug: "audio",
    href: "/products?cate=audio",
    iconType: "audio",
  },
  {
    id: "accessories",
    name: "Phụ kiện",
    slug: "accessories",
    href: "/products?cate=accessories",
    iconType: "accessories",
  },
];

function resolveIconType(name = "", slug = "") {
  const text = `${name} ${slug}`.toLowerCase();
  if (text.includes("phone") || text.includes("thoại") || text.includes("iphone")) return "phone";
  if (text.includes("ipad") || text.includes("tablet") || text.includes("bảng")) return "ipad";
  if (text.includes("mac") || text.includes("laptop") || text.includes("máy tính")) return "mac";
  if (text.includes("watch") || text.includes("đồng hồ")) return "watch";
  if (text.includes("tai nghe") || text.includes("audio") || text.includes("airpods") || text.includes("âm thanh")) return "audio";
  if (text.includes("phụ kiện") || text.includes("accessor")) return "accessories";
  return null;
}

function getDisplayCategories(dbCategories) {
  const list = [ECOSYSTEM_CATEGORIES[0]];
  const addedSlugs = new Set();
  dbCategories.forEach((cat) => {
    if (cat.slug) {
      addedSlugs.add(cat.slug.toLowerCase());
      list.push({
        id: cat.id || cat.slug,
        name: cat.name,
        slug: cat.slug,
        href: `/products?cate=${encodeURIComponent(cat.slug)}`,
        iconType: resolveIconType(cat.name, cat.slug),
      });
    }
  });

  if (dbCategories.length < 3) {
    ECOSYSTEM_CATEGORIES.slice(1).forEach((ecoCat) => {
      if (!addedSlugs.has(ecoCat.slug.toLowerCase())) {
        list.push(ecoCat);
      }
    });
  }

  return list;
}

export default function CategoryRibbon() {
  const { categories } = useHomeCategories();

  return (
    <nav aria-label="Danh mục sản phẩm" className="bg-[#f5f5f7] px-4">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-start justify-center gap-y-6 border-t border-[#e0e0e0] py-8">
        {getDisplayCategories(categories).map((category) => (
          <Link
            key={category.id}
            to={category.href}
            className="flex w-1/4 flex-col items-center gap-3 rounded-lg px-1 text-center text-sm font-medium transition-colors hover:text-[#0066cc] md:w-1/7"
          >
            {CATEGORY_IMAGES[category.iconType] ? (
              <img src={CATEGORY_IMAGES[category.iconType]} alt="" className="h-12 w-full object-contain sm:h-16 lg:h-20" />
            ) : (
              <span className="grid h-12 place-items-center sm:h-16 lg:h-20">
                <Squares2X2Icon className="size-8 sm:size-10" strokeWidth={1.25} />
              </span>
            )}
            {category.name}
          </Link>
        ))}
      </div>
    </nav>
  );
}
