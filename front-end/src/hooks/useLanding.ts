import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "#i18n";
import { apiFetch, invalidateApiCache, resolveAssetUrl } from "#lib/api";
import { localized } from "#lib/localized";
import type { ApiLanding } from "#lib/apiTypes";
import { hienSoDienThoai } from "#lib/soDienThoai";

export type LandingDisplay = {
  heroLine1: string;
  heroLine2: string;
  subheading: string;
  videoBackground: string;
  phone: string;
  email: string;
  address: string;
  socials: {
    zalo: string;
    facebook: string;
    instagram: string;
    tiktok: string;
  };
};

export function useLanding(lang: Lang) {
  const [raw, setRaw] = useState<ApiLanding | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetched = useRef(false);

  const fetch = useCallback(() => {
    setLoading(true);
    apiFetch<ApiLanding>("/api/landing")
      .then(setRaw)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const refetch = useCallback(() => {
    invalidateApiCache("/api/landing");
    fetch();
  }, [fetch]);

  useEffect(() => {
    if (fetched.current) return;
    fetched.current = true;
    fetch();
  }, [fetch]);

  const data: LandingDisplay | null = raw
    ? {
        heroLine1: localized(raw.heroLine1, lang),
        heroLine2: localized(raw.heroLine2, lang),
        subheading: localized(raw.subheading, lang),
        videoBackground: resolveAssetUrl(raw.videoBackground),
        // Hiển thị kiểu "0967 33 55 77" (bản Anh "+84 967 33 55 77") dù Portal lưu
        // "+84…" — xem lib/soDienThoai.ts. Portal (LandingTab) đọc `raw` nên vẫn thấy đúng số đã lưu.
        phone: hienSoDienThoai(raw.phone, lang),
        email: raw.email ?? "",
        address: localized(raw.address, lang),
        socials: {
          zalo: raw.socials?.zalo ?? "",
          facebook: raw.socials?.facebook ?? "",
          instagram: raw.socials?.instagram ?? "",
          tiktok: raw.socials?.tiktok ?? "",
        },
      }
    : null;

  return { data, raw, loading, error, refetch };
}
