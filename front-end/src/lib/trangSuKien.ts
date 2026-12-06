import duLieu from "../data/trang-su-kien.json";

/**
 * Dữ liệu trang theo LOẠI sự kiện (/su-kien/<loai>, đợt X, 06/12/2026). Nguồn là
 * src/data/trang-su-kien.json — cùng tệp scripts/prerender-meta.mjs đọc để dựng
 * sẵn HTML cho bot, nên chữ bot thấy ở lượt quét đầu khớp chữ sau khi JS chạy.
 */
export type DongGia = { ten: string; gia: string };
export type YChinh = { t: string; d: string };
export type MucNoiDung = { h: string; p?: string[]; y?: YChinh[] };
export type TrangSuKien = {
  ten: string;
  tieuDeSeo: string;
  moTaSeo: string;
  h1: string;
  dongVang: string;
  moDau: string;
  anhDuAn: string;
  gia: { dong: DongGia[]; ghiChu: string };
  muc: MucNoiDung[];
  duAn: string[];
  baiViet: string[];
  hoiDap: { q: string; a: string }[];
};

export const TRANG_SU_KIEN = duLieu as unknown as Record<string, TrangSuKien>;

/** Các loại đang có trang, theo thứ tự trong tệp dữ liệu (bỏ khoá ghi chú "_…"). */
export const LOAI_SU_KIEN = Object.keys(TRANG_SU_KIEN).filter((k) => !k.startsWith("_"));

/** Trang dịch vụ cha của mọi trang loại sự kiện. */
export const SLUG_DICH_VU_SU_KIEN = "quay-phim-chup-anh-su-kien";
