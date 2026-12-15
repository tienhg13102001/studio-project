/**
 * Ngôn ngữ nằm TRONG ĐƯỜNG DẪN (đợt J, 25/11/2026).
 *
 * VÌ SAO: trước đây tiếng Anh chỉ là một lựa chọn lưu trong trình duyệt
 * (`localStorage`), cùng một địa chỉ. Google không bấm nút EN, nên nó không bao
 * giờ thấy bản tiếng Anh và không thể xếp hạng câu tìm kiếm tiếng Anh nào. Giờ
 * mỗi trang có hai địa chỉ: `/service/san-xuat-tvc` (Việt) và
 * `/en/service/san-xuat-tvc` (Anh), khai cặp với nhau bằng hreflang.
 *
 * Bài viết CHỈ có tiếng Việt: link tới chúng giữ nguyên, không gắn /en (nginx
 * cũng chuyển /en/bai-viet… về bản Việt). Hai bảng giá tĩnh có bản Anh dựng lúc
 * build: /en/bang-gia (đợt Q, scripts/dich-bang-gia-en.mjs) và /en/bang-gia-psc/
 * (đợt U, 03/12/2026, scripts/dien-chu-bang-gia-psc.mjs).
 * Danh sách này PHẢI KHỚP map `$duong_cu` trong nginx.conf.
 */
import type { Lang } from "./LanguageContext";

// ve-bee-z: trang Về Bee Z (đợt Y, 06/12/2026), chỉ có tiếng Việt như bài viết.
// Trang theo loại sự kiện /su-kien/<loai> có bản Anh từ đợt AK (15/12/2026):
// /en/su-kien/<loai>, giữ slug Việt như /en/service và /en/du-an.
const CHI_TIENG_VIET = /^\/(bai-viet|portal|ve-bee-z)(\/|$|\?|#)/;

// Bài viết CHỈ có tiếng Anh (đợt AC, 07/12/2026): không có bản Việt tương ứng.
const CHI_TIENG_ANH = /^\/en\/articles(\/|$|\?|#)/;

/** Trang chỉ có tiếng Anh — bấm VI thì phải sang trang khác, không chỉ bỏ /en. */
export const chiCoTiengAnh = (p: string): boolean => CHI_TIENG_ANH.test(p);

/** `/en`, `/en/…` → "en"; mọi đường khác → "vi". */
export const ngonNguTuDuongDan = (pathname: string): Lang =>
  /^\/en(\/|$)/.test(pathname) ? "en" : "vi";

/** Bỏ tiền tố `/en`: `/en/team` → `/team`, `/en` → `/`. */
export const boTienToEn = (pathname: string): string =>
  pathname.replace(/^\/en(?=\/|$)/, "") || "/";

/** Đường này có bản tiếng Anh không (trang của React, không phải tệp tĩnh). */
export const coBanTiengAnh = (p: string): boolean =>
  p.startsWith("/") && !p.startsWith("/en/") && p !== "/en" && !CHI_TIENG_VIET.test(p) && !/\.[a-z0-9]+$/i.test(p);

/** Đường dẫn Việt → đường dẫn đúng ngôn ngữ đang xem. */
export const theoNgonNgu = (p: string, lang: Lang): string => {
  if (lang !== "en" || !coBanTiengAnh(p)) return p;
  return p === "/" ? "/en" : `/en${p}`;
};
