import { useEffect, useState } from "react";
import { categoryService } from "@/services/api/client/categoryService";

export function useHomeCategories() {
  const [dbCategories, setDbCategories] = useState([]);

  useEffect(() => {
    let ignore = false;
    const fetchCategories = async () => {
      try {
        const categories = await categoryService.getCategories();
        if (!ignore && Array.isArray(categories)) {
          setDbCategories(categories);
        }
      } catch {
        if (!ignore) setDbCategories([]);
      }
    };
    fetchCategories();
    return () => {
      ignore = true;
    };
  }, []);

  return { categories: dbCategories };
}
