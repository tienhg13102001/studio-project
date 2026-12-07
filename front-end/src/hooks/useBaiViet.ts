import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiFetchThuLai, invalidateApiCache } from "#lib/api";
import { layDungSan } from "#lib/dungSan";
import { useDuLieuMoi } from "#hooks/useDuLieuMoi";
import type { ApiBaiViet } from "#lib/apiTypes";

/**
 * Danh sách bài viết.
 *
 * `toanBo` = true thì đọc cả bản NHÁP kèm thân bài — CHỈ Portal dùng, máy chủ
 * chặn đường này với người chưa đăng nhập quản trị (ADMIN_ONLY_READS).
 * `ngonNgu` = "en" lấy bài CHỈ có tiếng Anh (đợt AC); mặc định chỉ bài tiếng Việt.
 */
export function useBaiViet(toanBo = false, ngonNgu: "vi" | "en" = "vi") {
  const duongDan = toanBo ? "/api/bai-viet/all" : ngonNgu === "en" ? "/api/bai-viet?ngonNgu=en" : "/api/bai-viet";
  // Trang /bai-viet ghi sẵn danh sách trong HTML (lib/dungSan.ts): vẽ ngay lần đầu.
  // Bản nháp của Portal (`/all`) không bao giờ được ghi sẵn.
  const [data, setData] = useState<ApiBaiViet[] | null>(() => layDungSan<ApiBaiViet[]>(duongDan) ?? null);
  const [loading, setLoading] = useState(() => layDungSan(duongDan) === undefined);
  const [error, setError] = useState<string | null>(null);
  const fetched = useRef(false);

  const veLai = useCallback(() => {
    apiFetchThuLai<ApiBaiViet[]>(duongDan).then(setData).catch(() => {});
  }, [duongDan]);
  useDuLieuMoi(duongDan, veLai);

  const fetch = useCallback(() => {
    if (layDungSan(duongDan) === undefined) setLoading(true);
    setError(null);
    apiFetchThuLai<ApiBaiViet[]>(duongDan)
      .then(setData)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Không tải được bài viết"))
      .finally(() => setLoading(false));
  }, [duongDan]);

  const refetch = useCallback(() => {
    invalidateApiCache(duongDan);
    fetch();
  }, [fetch, duongDan]);

  useEffect(() => {
    if (fetched.current) return;
    fetched.current = true;
    fetch();
  }, [fetch]);

  // Lọc lại theo ngôn ngữ ở đây chứ không tin hẳn máy chủ: máy chủ bản cũ (trước
  // đợt AC) bỏ qua `?ngonNgu=en` và trả mọi bài Việt — trang dịch vụ tiếng Anh sẽ
  // hiện bài Việt với link /en/articles/... không tồn tại. Gặp lúc giao diện mới
  // lên trước máy chủ mới, hoặc trang ghi sẵn từ máy chủ cũ.
  const theoNgonNgu = useMemo(
    () => (toanBo || !data ? data : data.filter((b) => (b.ngonNgu === "en") === (ngonNgu === "en"))),
    [data, toanBo, ngonNgu],
  );

  return { data: theoNgonNgu, loading, error, refetch };
}
