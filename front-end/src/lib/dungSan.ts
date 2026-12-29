/**
 * Dữ liệu ghi sẵn vào HTML lúc dựng web (đợt AC, 07/12/2026).
 *
 * VÌ SAO: trang dịch vụ, dự án, bài viết phải chờ JavaScript chạy xong rồi mới
 * gọi API, chờ API trả về rồi mới vẽ. Trang dự án còn gọi HAI lần nối nhau (dự
 * án thuộc dịch vụ nào → dữ liệu dịch vụ đó). Lighthouse giả lập điện thoại đo
 * 07/12: chữ/ảnh chính hiện xong sau 3,4–4,1 s. Hôm 06/12 Google còn đặt noindex
 * nhầm vì API hụt đúng lúc nó dựng trang (đợt W). Nay scripts/prerender-meta.mjs
 * ghi sẵn đúng những phản hồi API trang cần vào thẻ
 * `<script type="application/json" id="du-lieu-dung-san">`, nên React vẽ được
 * ngay lần đầu, không chờ mạng.
 *
 * HAI LUẬT AN TOÀN — đừng nới:
 * 1. Chỉ dùng khi đang đứng ĐÚNG địa chỉ trang đã dựng ra nó. index.html (trang
 *    chủ) cũng là tệp mở ra Portal; Portal mà đọc bản ghi sẵn (chụp lúc dựng
 *    web) rồi bấm Lưu là ghi đè dữ liệu mới bằng dữ liệu cũ.
 * 2. Bản ghi sẵn có thể đã cũ (sửa Portal sau lần dựng web). api.ts vẫn hỏi máy
 *    chủ ngay sau đó; khác thì thay bản mới và phát SU_KIEN_DU_LIEU_MOI để trang
 *    vẽ lại (hooks/useDuLieuMoi.ts).
 */
type GoiDungSan = { trang: string; duLieu: Record<string, unknown> };

let goi: GoiDungSan | null | undefined;

const chuanDuong = (p: string) => p.replace(/\/+$/, "") || "/";

function docGoi(): GoiDungSan | null {
  if (goi !== undefined) return goi;
  goi = null;
  try {
    const el = document.getElementById("du-lieu-dung-san");
    if (el?.textContent) {
      const g = JSON.parse(el.textContent) as Partial<GoiDungSan>;
      if (typeof g?.trang === "string" && g.duLieu && typeof g.duLieu === "object") {
        goi = { trang: g.trang, duLieu: g.duLieu };
      }
    }
  } catch {
    // Thẻ hỏng thì coi như không có: trang tự gọi API như trước.
    goi = null;
  }
  return goi;
}

/** Bản ghi sẵn của một đường API — chỉ khi đang đứng đúng trang đã dựng ra nó. */
export function layDungSan<T>(duongApi: string): T | undefined {
  const g = docGoi();
  if (!g || chuanDuong(window.location.pathname) !== chuanDuong(g.trang)) return undefined;
  return g.duLieu[duongApi] as T | undefined;
}

/**
 * Khoá khổ video trang dự án trong gói: "kho-video:" + đường video GỐC trong dữ
 * liệu dự án. Không phải đường API nên apiFetch không bao giờ đụng tới.
 */
export const KHOA_KHO_VIDEO = "kho-video:";

/**
 * Khoá ảnh nền màn đầu trang /su-kien/<loai> trong gói (đợt AP, mục W10): đường
 * ảnh GỐC (chưa qua resolveAssetUrl) của dự án `anhDuAn`. Trang vẽ được ảnh ngay
 * thay vì chờ /api/projects. Không phải đường API nên apiFetch không đụng tới.
 * PHẢI giống hệt KHOA_ANH_NEN_SU_KIEN trong scripts/prerender-meta.mjs.
 */
export const KHOA_ANH_NEN_SU_KIEN = "anh-nen-su-kien:";

/** Phát khi bản ghi sẵn của một đường API hoá ra đã cũ; `detail` là đường API đó. */
export const SU_KIEN_DU_LIEU_MOI = "beez:du-lieu-moi";
