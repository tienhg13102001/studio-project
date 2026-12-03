import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import type { TrangThaiDoiNgonNgu } from "../../i18n/LanguageContext";

/**
 * Về đầu trang mỗi khi đổi đường dẫn — TRỪ khi đổi do bấm VI/EN (đợt V, mục A13):
 * cùng một trang, chỉ khác ngôn ngữ, nên giữ nguyên chỗ khách đang đọc.
 *
 * Trang mới dựng lại từ đầu (và có thể đang chờ dữ liệu), nên lúc đầu chưa đủ
 * cao để cuộn tới chỗ cũ: thử lại theo từng khung hình tới khi trang đủ cao,
 * tối đa 2 giây, rồi cuộn tới chỗ xa nhất có thể.
 */
const ScrollToTop: React.FC = () => {
  const { pathname, state } = useLocation();
  const giuCuon = (state as Partial<TrangThaiDoiNgonNgu> | null)?.giuCuon;

  useEffect(() => {
    if (typeof giuCuon !== "number" || giuCuon <= 0) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      return;
    }
    const batDau = performance.now();
    let khung = 0;
    const thu = () => {
      const duCao = document.documentElement.scrollHeight - window.innerHeight >= giuCuon;
      if (duCao || performance.now() - batDau > 2000) {
        window.scrollTo({ top: giuCuon, left: 0, behavior: "instant" });
        return;
      }
      khung = requestAnimationFrame(thu);
    };
    khung = requestAnimationFrame(thu);
    return () => cancelAnimationFrame(khung);
    // Chỉ chạy khi đường dẫn đổi; `giuCuon` đi kèm đúng lần chuyển đó.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return null;
};

export default ScrollToTop;
