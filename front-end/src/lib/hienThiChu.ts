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
  "Hà Nội",
];
const RE_CUM = new RegExp(`(${CUM_GIU_LIEN.join("|")})`, "giu");

export function giuLienCum(chu: string): ReactNode {
  const phan = chu.split(RE_CUM);
  if (phan.length === 1) return chu;
  // File .ts (alias #lib/* chỉ trỏ tới .ts) nên dựng thẻ bằng createElement, không JSX.
  return phan.map((p, i) => (i % 2 === 1 ? createElement("span", { key: i, className: "whitespace-nowrap" }, p) : p));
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
