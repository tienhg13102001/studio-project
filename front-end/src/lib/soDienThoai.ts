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

/** "0967335577" → "0967 33 55 77" (nhóm 4-2-2-2 như mọi chỗ khác trên web). */
export function hienSoDienThoai(raw: string | undefined | null): string {
  if (!raw) return "";
  const so = soTron(raw);
  if (/^0\d{9}$/.test(so)) return `${so.slice(0, 4)} ${so.slice(4, 6)} ${so.slice(6, 8)} ${so.slice(8)}`;
  return so || raw.trim();
}

/** Link bấm gọi: "tel:0967335577". */
export function lienKetGoi(raw: string): string {
  return `tel:${soTron(raw)}`;
}
