import { useEffect, useRef, useState, useCallback } from "react";
import type { Lang } from "#i18n";
import { apiFetch, invalidateApiCache, resolveAssetUrl } from "#lib/api";
import { localized } from "#lib/localized";
import type { ApiPaginatedServices, ApiService } from "#lib/apiTypes";

export type ServiceDisplay = {
  id: string;
  /**
   * Tên đường dẫn (/service/<slug>). Thiếu ô này thì menu, thẻ dịch vụ trang chủ
   * lùi về mã máy: /service/<mã> vẫn mở được (máy chủ trả trang rồi JS chuyển),
   * nhưng /en/service/<mã> bị máy chủ trả 404 — Google chạy JS nhặt được 6 link
   * 404 ở menu bản Anh (soát 30/12/2026, đợt AP mục W9).
   */
  slug?: string;
  thumbnailImage: string;
  title: string;
  description: string;
};

function mapService(s: ApiService, lang: Lang): ServiceDisplay {
  return {
    id: s.id,
    slug: s.slug,
    thumbnailImage: resolveAssetUrl(s.thumbnailImage),
    title: localized(s.title, lang),
    description: localized(s.description, lang),
  };
}

export function useServices(lang: Lang) {
  const [raw, setRaw] = useState<ApiService[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetched = useRef(false);

  const fetch = useCallback(() => {
    setLoading(true);
    apiFetch<ApiPaginatedServices>("/api/services?limit=100")
      .then((res) => setRaw(res.items))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const refetch = useCallback(() => {
    invalidateApiCache("/api/services?limit=100");
    fetch();
  }, [fetch]);

  useEffect(() => {
    if (fetched.current) return;
    fetched.current = true;
    fetch();
  }, [fetch]);

  const data = raw?.map((s) => mapService(s, lang)) ?? null;
  return { data, raw, loading, error, refetch };
}
