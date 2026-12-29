/**
 * Số điện thoại hiển thị trên web khách.
 *
 * VÌ SAO: Portal đang lưu "+84967.33.55.77" và web in nguyên văn ra chân trang,
 * thanh menu, trang Liên hệ. Hoàn dặn 04/12/2026: "đổi hết thành 0967335577,
 * đừng để +84 nữa" — khách trong nước đọc số bắt đầu bằng 0 quen hơn. Đổi ở
 * khâu HIỂN THỊ chứ không sửa dữ liệu Portal, nên ai gõ số kiểu nào trong
 * Portal thì web vẫn ra một kiểu thống nhất, giống cách viết trong bài viết và
 * bảng giá ("0967 33 55 77").
 */

/** Chỉ còn chữ số, đầu +84/84 đổi về 0: "+84967.33.55.77" → "0967335577". */
export function soTron(raw: string): string {
  const so = raw.replace(/[^\d+]/g, "");
  if (so.startsWith("+84")) return "0" + so.slice(3);
  if (so.startsWith("84") && so.length === 11) return "0" + so.slice(2);
  return so.replace(/\+/g, "");
}

/**
 * "0967335577" → "0967 33 55 77" (nhóm 4-2-2-2 như mọi chỗ khác trên web).
 * Bản Anh (`lang === "en"`) → "+84 967 33 55 77": Hoàn chốt ở phiếu đợt AP
 * (30/12/2026, câu H2) vì khách nước ngoài đọc "0967…" không biết phải bỏ số 0
 * khi gọi từ nước ngoài. Bản Việt vẫn "0967 33 55 77" như lời dặn 04/12.
 */
export function hienSoDienThoai(raw: string | undefined | null, lang?: string): string {
  if (!raw) return "";
  const so = soTron(raw);
  if (/^0\d{9}$/.test(so)) {
    if (lang === "en") return `+84 ${so.slice(1, 4)} ${so.slice(4, 6)} ${so.slice(6, 8)} ${so.slice(8)}`;
    return `${so.slice(0, 4)} ${so.slice(4, 6)} ${so.slice(6, 8)} ${so.slice(8)}`;
  }
  return so || raw.trim();
}

/**
 * Link bấm gọi: "tel:+84967335577". Đợt AP (30/12/2026, mục K3): link kèm mã
 * nước để khách dùng SIM nước ngoài (khách ChatGPT vào bản Anh là chính) gọi
 * được; SIM Việt gọi số +84 vẫn bình thường. Chữ hiện ra do hienSoDienThoai ở
 * trên quyết (bản Việt "0967 33 55 77", bản Anh "+84 967 33 55 77").
 */
export function lienKetGoi(raw: string): string {
  const so = soTron(raw);
  return /^0\d{9}$/.test(so) ? `tel:+84${so.slice(1)}` : `tel:${so}`;
}
