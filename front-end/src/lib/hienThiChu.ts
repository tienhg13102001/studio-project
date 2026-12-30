import { createElement, type ReactNode } from "react";

/**
 * Cụm từ ghép không được bẻ đôi khi xuống dòng ở tiêu đề lớn (đợt AD, mục AC2-08):
 * "chụp | ảnh", "lễ kỷ | niệm", "lễ | hội" đọc rất gãy. Bọc cụm trong
 * `whitespace-nowrap` thay vì đổi sang dấu cách không ngắt: chữ máy đọc
 * (textContent) giữ y hệt H1 trong bản dựng sẵn (scripts/prerender-meta.mjs).
 */
// 10/12/2026 thêm cụm của trang Ra mắt sản phẩm: "sự | kiện", "Hà | Nội" bị bẻ ở 1280 và 390.
const CUM_GIU_LIEN = [
  "lễ kỷ niệm",
  "lễ ký kết",
  "chụp ảnh",
  "quay phim",
  "lễ hội",
  "hội thảo",
  "hội nghị",
  "fan meeting",
  "âm nhạc",
  "sự kiện",
  "ra mắt",
  "sản phẩm",
  // Đợt AQ: H1 /team cân dòng (text-balance) thành "Đội ngũ sản | xuất phim của".
  "sản xuất",
  "Hà Nội",
  // Đợt AQ (30/12/2026, mục T3): tên thương hiệu bị bẻ "Bee | Z" ở 6 chỗ thân bài và mô tả thẻ.
  "Bee Z",
];
const RE_CUM = new RegExp(`(${CUM_GIU_LIEN.join("|")})`, "giu");

export function giuLienCum(chu: string): ReactNode {
  const phan = chu.split(RE_CUM);
  if (phan.length === 1) return chu;
  // File .ts (alias #lib/* chỉ trỏ tới .ts) nên dựng thẻ bằng createElement, không JSX.
  return phan.map((p, i) => (i % 2 === 1 ? createElement("span", { key: i, className: "whitespace-nowrap" }, p) : p));
}

/**
 * Một đoạn giá trong bảng "Giá tham khảo" (phần giữa hai dấu "·").
 *
 * Đoạn NGẮN giữ nguyên một dòng (mục AC2-01: "14.000.000đ | một ngày" bẻ đôi đọc
 * thành hai giá). Đoạn DÀI thì không ép được: bản tiếng Anh (đợt AK, 15/12/2026)
 * có đoạn tới 50 ký tự, ép một dòng thì lòi khỏi thẻ ở điện thoại 360–390px (đo
 * được tới 133px). Nên đoạn dài được xuống dòng, chỉ giữ số tiền dính với chữ đứng
 * ngay sau nó ("VND 2,500,000 for", "1.500.000đ mỗi") — không dòng nào kết thúc
 * bằng một con số trơ trọi. 30 ký tự vừa một dòng ở 360px (đo 15/12/2026).
 * Chữ máy đọc (textContent) không đổi, khớp bản dựng sẵn cho bot.
 */
const DOAN_GIA_NGAN = 30;
const RE_TIEN = /((?:VND )?\d[\d.,]*\d(?:đ)?(?: \S+)?)/u;
export function doanGia(g: string): ReactNode {
  if (g.length <= DOAN_GIA_NGAN) return createElement("span", { className: "whitespace-nowrap" }, g);
  return g.split(RE_TIEN).map((p, i) => (i % 2 === 1 ? createElement("span", { key: i, className: "whitespace-nowrap" }, p) : p));
}

const chuan = (s: string) => s.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();

/**
 * Phụ đề thẻ dự án chỉ lặp lại tên (trùng hẳn, hoặc mở đầu bằng đúng tên rồi bị
 * cắt một dòng) thì không in — mục AC2-11. Gốc là phụ đề nhập trong Portal.
 */
export function phuDeLapTen(ten: string, phuDe: string | undefined | null): boolean {
  if (!phuDe?.trim()) return true;
  return chuan(phuDe).startsWith(chuan(ten));
}
