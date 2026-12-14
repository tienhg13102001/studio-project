import { useEffect, useState } from "react";
import { apiFetch } from "#lib/api";

/** `nhom` chỉ có ở chiều "source": nhóm nguồn do máy chủ phân loại (lib/nguon-khach.ts). */
export type BreakdownRow = { key: string; count: number; nhom?: string };

export type ChieuPhanRa = "source" | "device" | "path" | "vao-trang" | "hanh-dong";

/**
 * Đọc phân rã lượt truy cập trong `days` ngày gần nhất, đã gộp + sắp xếp giảm
 * dần ở backend (lấy 20 mục nhiều nhất).
 *
 * Các chiều:
 *   source / device — đếm KHÁCH DUY NHẤT, mỗi người một lần trong ngày
 *   path            — đếm LƯỢT XEM TRANG, một người xem mười trang là mười lượt
 *   vao-trang       — khách duy nhất theo cặp "nhóm nguồn|trang vào đầu tiên" (đợt C)
 *   hanh-dong       — khách bấm liên hệ, khoá "hành động|nhóm nguồn|trang vào|trang bấm" (đợt C)
 *
 * Hai loại số này KHÔNG cộng so sánh được với nhau. Chỗ hiển thị phải nói rõ
 * đâu là "khách", đâu là "lượt xem".
 */
export function useVisitorBreakdown(dim: ChieuPhanRa, days = 30) {
  const [data, setData] = useState<BreakdownRow[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch<BreakdownRow[]>(`/api/visitors/breakdown?dim=${dim}&days=${days}`)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [dim, days]);

  return { data, loading };
}

/**
 * Ngày đầu tiên chiều `dim` có số (null nếu chưa có). Trang vào đầu tiên và khách
 * liên hệ chỉ ghi từ đợt C, nên thẻ phải nói rõ "ghi từ ngày …".
 */
export function useNgayBatDau(dim: ChieuPhanRa) {
  const [day, setDay] = useState<string | null>(null);
  useEffect(() => {
    apiFetch<{ day: string | null }>(`/api/visitors/bat-dau?dim=${dim}`)
      .then((r) => setDay(r.day))
      .catch(() => setDay(null));
  }, [dim]);
  return day;
}
