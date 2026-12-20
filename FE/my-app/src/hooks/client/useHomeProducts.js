import { useState, useEffect } from "react";
import { productService } from "@/services/api/client/productService";

function mapProductsForHome(products) {
  return (products ?? []).map((p) => {
    const firstImage = (p.images && p.images[0]) || null;
    const image =
      firstImage?.img_url ||
      firstImage?.image_url ||
      firstImage?.url ||
      firstImage?.path ||
      "";

    const productId = p.id ?? p._id;
    const tagline = p.description || "";
    const variants = (p.variants || []).filter((variant) => Number(variant.status ?? 1) === 1);
    const brandName = p.brand?.name || "";

    // Tính toán mức giá khởi điểm từ các biến thể
    let minPrice = null;
    let originalPrice = null;
    let hasSale = false;

    for (const variant of variants) {
      const price = Number(variant.price);
      if (!Number.isFinite(price) || price <= 0) continue;

      const salePrice = Number(variant.sale_price);
      const effectivePrice = salePrice > 0 && salePrice < price ? salePrice : price;
      if (minPrice === null || effectivePrice < minPrice) {
        minPrice = effectivePrice;
        originalPrice = price;
        hasSale = effectivePrice < price;
      }
    }

    return {
      id: productId,
      name: p.name,
      tagline,
      image,
      brand: brandName,
      variants,
      minPrice,
      originalPrice,
      hasSale,
      href: productId ? `/product_detail?id=${productId}` : "/product_detail",
      cta: "Mua ngay",
      learnMoreHref: productId ? `/product_detail?id=${productId}` : "/product_detail",
    };
  });
}

export function useHomeProducts() {
  const [newArrivals, setNewArrivals] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [popular, setPopular] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let ignore = false;

    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [newArrivalsData, featuresData, popularData] = await Promise.all([
          productService.getNewArrivals(),
          productService.getFeaturedProducts(),
          productService.getPopularProducts(),
        ]);

        if (!ignore) {
          setNewArrivals(mapProductsForHome(newArrivalsData));
          setFeatured(mapProductsForHome(featuresData));
          setPopular(mapProductsForHome(popularData));
        }
      } catch (err) {
        if (!ignore) {
          setError(err?.message || "Lỗi khi tải dữ liệu sản phẩm trang chủ.");
          setNewArrivals([]);
          setFeatured([]);
          setPopular([]);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      ignore = true;
    };
  }, []);

  return {
    newArrivals,
    featured,
    popular,
    loading,
    error,
  };
}
