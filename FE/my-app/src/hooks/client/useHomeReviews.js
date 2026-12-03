import { useEffect, useState } from "react";
import { reviewService } from "@/services/api/client/reviewService";

export function useHomeReviews() {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const currentResult = result?.revision === revision ? result : null;

  useEffect(() => {
    const controller = new AbortController();

    const loadReviews = async () => {
      try {
        const response = await reviewService.getHomeReviews({ signal: controller.signal });
        if (!Array.isArray(response?.data)) throw new Error("Invalid review response");
        if (!controller.signal.aborted) {
          setResult({ revision, reviews: response.data });
        }
      } catch {
        if (!controller.signal.aborted) setResult({ revision, hasError: true });
      }
    };

    loadReviews();
    return () => controller.abort();
  }, [revision]);

  return {
    reviews: currentResult?.reviews ?? [],
    isLoading: currentResult === null,
    hasError: currentResult?.hasError ?? false,
    retry: () => setRevision((previousRevision) => previousRevision + 1),
  };
}
