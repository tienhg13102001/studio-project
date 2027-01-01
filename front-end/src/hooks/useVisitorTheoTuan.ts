import { useEffect, useState } from "react";
import { apiFetch } from "#lib/api";

/** Một tuần (thứ Hai → Chủ nhật, giờ VN) — xem GET /api/visitors/theo-tuan. */
export type TuanKhach = {
  tuan: string;
  /** Khách thật (khách duy nhất mỗi ngày, cộng cả tuần). */
  that: number;
  /** Khách thật theo nhóm nguồn (khoá như NHOM_NGUON ở back-end). */
  nhom: Record<string, number>;
  /** Khách mở trang, kể cả chưa thao tác; null ở tuần chưa có số này. */
  mo: number | null;
  moNhom: Record<string, number>;
  /** Khách thật chỉ tính những ngày có số mở trang — để trừ ra lượt chưa thao tác. */
  thatCoMo: number;
};

export function useVisitorTheoTuan(tuan = 12) {
  // "Đang tải" suy ra từ số tuần của số đang có, khỏi setState trong effect.
  const [kq, setKq] = useState<{
    tuan: number;
    data: { homNay: string; tuan: TuanKhach[] } | null;
  } | null>(null);
  useEffect(() => {
    let bo = false;
    apiFetch<{ homNay: string; tuan: TuanKhach[] }>(`/api/visitors/theo-tuan?tuan=${tuan}`)
      .then((data) => !bo && setKq({ tuan, data }))
      .catch(() => !bo && setKq({ tuan, data: null }));
    return () => {
      bo = true;
    };
  }, [tuan]);
  const loading = kq?.tuan !== tuan;
  return { data: loading ? null : kq.data, loading };
}
