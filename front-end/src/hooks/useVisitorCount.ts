import { useEffect, useRef, useState } from "react";
import { apiPost } from "#lib/api";
import { laMayNoiBo } from "#lib/mayNoiBo";
import { khiThaoTac } from "#lib/congThaoTac";

/**
 * Ghi nhận một lượt truy cập (1 lần mỗi khi tải trang) và trả về tổng số lượt.
 * Backend tự chống trùng theo IP + ngày nên gọi nhiều lần cùng ngày không tăng.
 *
 * Từ 01/2027 tách hai nhịp (xem `lib/congThaoTac.ts`): lúc mở trang chỉ gửi
 * "mở trang" (để so), còn KHÁCH THẬT chỉ được đếm sau thao tác đầu tiên — máy quét
 * giả Chrome chạy JavaScript nhưng không chạm, cuộn tay, di chuột hay gõ phím.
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
    const nguon = { referrer: document.referrer || undefined, utm: utm || undefined };
    // Chụp đường dẫn NGAY lúc mở: thao tác đầu tiên có thể là cú bấm sang trang khác,
    // mà "trang vào" phải là trang khách mở đầu tiên (đợt C).
    const path = window.location.pathname;
    void apiPost("/api/visitors/mo", nguon).catch(() => {});
    khiThaoTac(() => {
      apiPost<{ total: number }>("/api/visitors", { ...nguon, path })
        .then((res) => setTotal(res.total))
        .catch(() => {
          // Lỗi mạng: bỏ qua, không hiển thị bộ đếm.
        });
    });
  }, []);

  return total;
}
