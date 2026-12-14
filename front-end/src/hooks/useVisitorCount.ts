import { useEffect, useRef, useState } from "react";
import { apiPost } from "#lib/api";
import { laMayNoiBo } from "#lib/mayNoiBo";

/**
 * Ghi nhận một lượt truy cập (1 lần mỗi khi tải trang) và trả về tổng số lượt.
 * Backend tự chống trùng theo IP + ngày nên gọi nhiều lần cùng ngày không tăng.
 */
export function useVisitorCount() {
  const [total, setTotal] = useState<number | null>(null);
  const recorded = useRef(false);

  useEffect(() => {
    if (recorded.current) return;
    recorded.current = true;
    // Máy của team (đợt C): không đếm, để số khách chỉ còn khách thật.
    if (laMayNoiBo()) return;

    // Gửi kèm nguồn để backend phân rã traffic. `utm_source` (khi gắn tag link
    // marketing) chuẩn xác nhất; referrer là phương án suy luận dự phòng.
    const utm = new URLSearchParams(window.location.search).get("utm_source");
    apiPost<{ total: number }>("/api/visitors", {
      referrer: document.referrer || undefined,
      utm: utm || undefined,
      // Trang khách mở đầu tiên — để biết khách Google, khách AI vào trang nào (đợt C).
      path: window.location.pathname,
    })
      .then((res) => setTotal(res.total))
      .catch(() => {
        // Lỗi mạng: bỏ qua, không hiển thị bộ đếm.
      });
  }, []);

  return total;
}
