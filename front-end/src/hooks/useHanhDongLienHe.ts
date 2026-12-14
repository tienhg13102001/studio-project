import { useEffect } from "react";
import { laMayNoiBo } from "#lib/mayNoiBo";

type HanhDong = "zalo" | "goi" | "email" | "ho-so";

/** Nhận ra link liên hệ theo địa chỉ, không theo nút cụ thể nào. */
function loaiLienKet(href: string): HanhDong | null {
  const h = href.toLowerCase();
  if (h.startsWith("tel:")) return "goi";
  if (h.startsWith("mailto:")) return "email";
  if (/^https?:\/\/(www\.)?zalo\.me\//.test(h) || h.startsWith("zalo:")) return "zalo";
  if (/ho-so-nang-luc[^/]*\.pdf(\?|#|$)/.test(h)) return "ho-so";
  return null;
}

/**
 * Đếm khách bấm Zalo, gọi điện, gửi email, tải hồ sơ năng lực (đợt C, 14/12/2026).
 * Form liên hệ máy chủ tự đếm khi lưu thành công (routes/contact.ts).
 *
 * VÌ SAO NGHE MỌI CÚ BẤM Ở CẤP TRANG thay vì gắn vào từng nút: số điện thoại, Zalo,
 * hồ sơ năng lực nằm ở nút nổi, thanh liên hệ điện thoại, chân trang, trang Liên hệ,
 * dải hồ sơ… và sau này sẽ còn chỗ mới. Gắn từng nút thì nút mới thêm vào sẽ lặng lẽ
 * không được đếm. Bắt theo địa chỉ link thì mọi chỗ đều tự được đếm.
 *
 * `sendBeacon`: bấm Zalo/hồ sơ là trang mới mở ra ngay, gọi API thường có thể bị
 * huỷ giữa chừng; beacon được trình duyệt gửi nốt kể cả khi trang đang đóng.
 * Máy chủ chỉ tính mỗi khách một lần/ngày/hành động và tự tra nguồn khách.
 *
 * Đặt ở lớp bọc trang khách (MainLayout), không ở Portal.
 */
export function useHanhDongLienHe() {
  useEffect(() => {
    const url = `${import.meta.env.VITE_API_URL ?? ""}/api/visitors/hanh-dong`;

    const nghe = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a) return;
      const hanhDong = loaiLienKet(a.getAttribute("href") ?? "");
      if (!hanhDong || laMayNoiBo()) return;

      const than = JSON.stringify({ hanhDong, path: window.location.pathname });
      try {
        const daGui = navigator.sendBeacon?.(url, new Blob([than], { type: "application/json" }));
        if (daGui) return;
      } catch {
        /* trình duyệt không cho beacon ⇒ thử cách thường bên dưới */
      }
      void fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: than,
        keepalive: true,
      }).catch(() => {});
    };

    // Pha bắt (capture): chạy trước mọi xử lý của nút, kể cả nút tự chặn lan truyền.
    // `auxclick`: bấm chuột giữa để mở hồ sơ năng lực ở thẻ mới cũng là một lượt.
    document.addEventListener("click", nghe, true);
    document.addEventListener("auxclick", nghe, true);
    return () => {
      document.removeEventListener("click", nghe, true);
      document.removeEventListener("auxclick", nghe, true);
    };
  }, []);
}
