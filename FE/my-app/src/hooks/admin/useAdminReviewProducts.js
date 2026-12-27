import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { adminProductService } from "@/services/api/admin/productService";

export function useAdminReviewProducts() {
  const [searchParams, setSearchParams] = useSearchParams();
  const productId = searchParams.get("productId");
  const [products, setProducts] = useState(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    adminProductService.getProducts({ signal: controller.signal }).then((result) => {
      if (!controller.signal.aborted) setProducts(result.map(({ id, name }) => ({ id: String(id), name })));
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(failure.message || "Không thể tải sản phẩm.");
    });
    return () => controller.abort();
  }, [revision]);

  const query = search.trim().toLowerCase();
  const selectedProduct = products?.find(({ id }) => id === productId);
  const matchingProducts = products?.filter(({ id, name }) => id.includes(query) || name.toLowerCase().includes(query)) ?? [];
  const options = selectedProduct && !matchingProducts.includes(selectedProduct)
    ? [selectedProduct, ...matchingProducts]
    : matchingProducts;

  const selectProduct = (id) => setSearchParams((previous) => {
    const next = new URLSearchParams(previous);
    if (id) next.set("productId", id);
    else next.delete("productId");
    return next;
  });

  const retry = () => {
    setError("");
    setRevision((value) => value + 1);
  };

  return {
    search, setSearch, options, selectedProduct, selectProduct, retry,
    isLoading: products === null && !error,
    hasProducts: products?.length > 0,
    hasMatches: matchingProducts.length > 0,
    hasInvalidSelection: Boolean(products && productId && !selectedProduct),
    error,
  };
}
