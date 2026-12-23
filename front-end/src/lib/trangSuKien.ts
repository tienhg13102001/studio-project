import duLieu from "../data/trang-su-kien.json";
import duLieuEn from "../data/trang-su-kien-en.json";
import type { Lang } from "#i18n";

/**
 * Dữ liệu trang theo LOẠI sự kiện (/su-kien/<loai>, đợt X, 06/12/2026). Nguồn là
 * src/data/trang-su-kien.json — cùng tệp scripts/prerender-meta.mjs đọc để dựng
 * sẵn HTML cho bot, nên chữ bot thấy ở lượt quét đầu khớp chữ sau khi JS chạy.
 *
 * Bản Anh (/en/su-kien/<loai>, đợt AK, 15/12/2026) nằm ở trang-su-kien-en.json,
 * CHỈ gồm phần chữ; ảnh nền và dự án lấy chung từ tệp Việt để hai bản không lệch
 * nhau về dự án. Bài viết thì KHÔNG lấy chung (đợt AL, 23/12/2026): bài Việt và bài
 * Anh là hai bộ bài khác nhau, nên tệp Anh có khoá `baiViet` riêng (slug bài ở
 * /en/articles/<slug>).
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
type PhanChu = Omit<TrangSuKien, "anhDuAn" | "duAn" | "baiViet"> & { baiViet?: string[] };

/** Nhãn cố định trên trang — để trong JSON để bản dựng sẵn cho bot dùng đúng chữ này. */
export type NhanSuKien = {
  tenDichVu: string;
  giaThamKhao: string;
  duAnDaLam: string;
  docThem: string;
  baiViet: string;
  loaiKhac: string;
  /** Tiêu đề khối link ở chân trang + nhãn cho máy đọc màn hình. */
  chanTrang: string;
  chanTrangAria: string;
  /** Chữ dẫn trước các link loại sự kiện trên trang dịch vụ Sự kiện. */
  xemRieng: string;
};

export const TRANG_SU_KIEN = duLieu as unknown as Record<string, TrangSuKien>;
const TRANG_SU_KIEN_EN = duLieuEn as unknown as Record<string, PhanChu>;

/** Các loại đang có trang, theo thứ tự trong tệp dữ liệu (bỏ khoá ghi chú "_…"). */
export const LOAI_SU_KIEN = Object.keys(TRANG_SU_KIEN).filter((k) => !k.startsWith("_"));

/**
 * Trang của một loại theo ngôn ngữ. Bản Anh thiếu loại nào (thêm loại mới mà
 * chưa dịch) thì trả undefined → trang /en đó ra 404 thay vì hiện chữ Việt.
 */
export const trangSuKienTheo = (loai: string, lang: Lang): TrangSuKien | undefined => {
  if (!LOAI_SU_KIEN.includes(loai)) return undefined;
  const vi = TRANG_SU_KIEN[loai];
  if (lang === "vi") return vi;
  const en = TRANG_SU_KIEN_EN[loai];
  // Không rơi về `vi.baiViet`: slug bài Việt không có ở /en/articles, link sẽ ra 404.
  return en ? { ...en, anhDuAn: vi.anhDuAn, duAn: vi.duAn, baiViet: en.baiViet ?? [] } : undefined;
};

export const NHAN_SU_KIEN: Record<Lang, NhanSuKien> = {
  vi: duLieu._nhan,
  en: duLieuEn._nhan,
};

/**
 * Câu số liệu chung cho cả 5 trang (đợt AJ, 14/12/2026). Bot AI hay trích câu có số
 * và tên khách cụ thể; số phải khớp ô số liệu trang dịch vụ Sự kiện trên Portal.
 */
export const UY_TIN_SU_KIEN: string = duLieu._uyTin;
/** Bản Anh của câu trên — trang dịch vụ Sự kiện bản /en và 5 trang /en/su-kien dùng. */
export const UY_TIN_SU_KIEN_EN: string = duLieu._uyTinEn;

/** Trang dịch vụ cha của mọi trang loại sự kiện. */
export const SLUG_DICH_VU_SU_KIEN = "quay-phim-chup-anh-su-kien";
