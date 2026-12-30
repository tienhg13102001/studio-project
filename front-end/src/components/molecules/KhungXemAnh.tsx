import { CaretLeftIcon, CaretRightIcon, XIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";

type Props = {
  /** Đường dẫn ảnh gốc (khung phóng to luôn mở bản gốc, không mở bản thu nhỏ). */
  anh: string[];
  /** Ảnh đang mở; null = đóng. */
  viTri: number | null;
  doiViTri: (i: number | null) => void;
  /** Chữ thay thế cho ảnh, ví dụ tên dự án. */
  ten: string;
  en?: boolean;
};

/**
 * Khung phóng to ảnh ở trang dự án riêng (đợt V, mục B3).
 *
 * VÌ SAO: khung xem dự án ở trang chủ (ProjectDetail) bấm ảnh là phóng to được;
 * khi tách mỗi dự án thành một trang riêng (24/11) thì mất — 0/8 ảnh cưới Đình
 * Tú & Ngọc Huyền bấm được, trên điện thoại mỗi ảnh chỉ 165×124px. Giữ đúng kiểu
 * khung cũ (nền đen, mờ nền, Esc để đóng) và thêm lối đi giữa các ảnh: phím ←/→,
 * nút hai bên, vuốt ngang trên điện thoại.
 */
const KhungXemAnh = ({ anh, viTri, doiViTri, ten, en = false }: Props) => {
  const nutDong = useRef<HTMLButtonElement>(null);
  const cham = useRef<{ x: number; y: number } | null>(null);
  const mo = viTri !== null && viTri >= 0 && viTri < anh.length;
  const tong = anh.length;
  const dich = mo && viTri !== null ? anh[viTri] : null;
  // Ảnh hai bên để tải trước (chuỗi, không phải mảng: mảng `anh` dựng lại mỗi lượt vẽ).
  const keBen = mo && viTri !== null && tong > 1 ? [anh[(viTri + 1) % tong], anh[(viTri - 1 + tong) % tong]] : [];
  const [sau, truoc] = keBen;
  /**
   * Ảnh ĐANG HIỆN, khác ảnh đích khi ảnh đích chưa tải xong (đợt AQ, mục T7).
   * Trước đây bấm "Ảnh sau" là gỡ ảnh cũ ngay: 120ms sau bộ đếm đã "2 / 11" mà giữa
   * khung đen trơn, mỗi ảnh gốc 204–226 KB nên 4G yếu trống vài trăm ms mỗi lần vuốt.
   * Giờ giữ ảnh cũ (mờ đi) tới khi ảnh mới tải xong, và tải trước ảnh hai bên.
   */
  const [hien, setHien] = useState<string | null>(null);

  const sang = (buoc: number) => {
    if (viTri === null) return;
    doiViTri((viTri + buoc + tong) % tong);
  };

  useEffect(() => {
    if (!mo) return;
    // Khoá cuộn trang phía sau, trả lại nút đang trỏ khi đóng (bàn phím không lạc).
    const truoc = document.activeElement as HTMLElement | null;
    const tranCu = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    nutDong.current?.focus();
    return () => {
      document.body.style.overflow = tranCu;
      truoc?.focus?.();
      // Mở lại lần sau không được thoáng thấy ảnh của lần xem trước.
      setHien(null);
    };
  }, [mo]);

  useEffect(() => {
    if (!dich) return;
    let huy = false;
    const im = new Image();
    im.onload = im.onerror = () => {
      if (!huy) setHien(dich);
    };
    im.src = dich;
    // Tải trước ảnh trước + ảnh sau: khoảng 0,4 MB thêm mỗi lần mở khung.
    for (const k of [sau, truoc]) if (k) new Image().src = k;
    return () => {
      huy = true;
    };
  }, [dich, sau, truoc]);

  useEffect(() => {
    if (!mo) return;
    const phim = (e: KeyboardEvent) => {
      if (e.key === "Escape") doiViTri(null);
      else if (e.key === "ArrowRight") doiViTri(((viTri ?? 0) + 1) % tong);
      else if (e.key === "ArrowLeft") doiViTri(((viTri ?? 0) - 1 + tong) % tong);
    };
    window.addEventListener("keydown", phim);
    return () => window.removeEventListener("keydown", phim);
  }, [mo, viTri, tong, doiViTri]);

  if (!mo || viTri === null) return null;

  const nutBen =
    "absolute top-1/2 z-10 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none sm:flex";

  return (
    <div
      className="animate-in fade-in fixed inset-0 z-120 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm duration-200"
      onClick={() => doiViTri(null)}
      onTouchStart={(e) => {
        cham.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }}
      onTouchEnd={(e) => {
        const dau = cham.current;
        cham.current = null;
        if (!dau || tong < 2) return;
        const dx = e.changedTouches[0].clientX - dau.x;
        const dy = e.changedTouches[0].clientY - dau.y;
        // Vuốt ngang rõ ràng (hơn 50px, ngang nhiều hơn dọc) mới đổi ảnh.
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) sang(dx < 0 ? 1 : -1);
      }}
      role="dialog"
      aria-modal="true"
      aria-label={en ? `${ten} — photo ${viTri + 1} of ${tong}` : `${ten} — ảnh ${viTri + 1}/${tong}`}
    >
      <button
        ref={nutDong}
        type="button"
        onClick={() => doiViTri(null)}
        aria-label={en ? "Close" : "Đóng"}
        className="absolute top-4 right-4 z-10 flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
      >
        <XIcon size={22} />
      </button>

      {tong > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              sang(-1);
            }}
            aria-label={en ? "Previous photo" : "Ảnh trước"}
            className={`${nutBen} left-4`}
          >
            <CaretLeftIcon size={24} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              sang(1);
            }}
            aria-label={en ? "Next photo" : "Ảnh sau"}
            className={`${nutBen} right-4`}
          >
            <CaretRightIcon size={24} />
          </button>
        </>
      )}

      <img
        src={hien ?? anh[viTri]}
        alt={en ? `${ten} — photo ${viTri + 1}` : `${ten} — ảnh ${viTri + 1}`}
        onClick={(e) => e.stopPropagation()}
        className={`rounded-anh max-h-[88vh] max-w-[95vw] object-contain shadow-2xl transition-opacity duration-150 sm:max-w-[calc(100vw-10rem)] ${
          hien && hien !== anh[viTri] ? "opacity-60" : "opacity-100"
        }`}
      />

      {tong > 1 && (
        <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-sm text-white/70 tabular-nums">
          {viTri + 1} / {tong}
        </p>
      )}
    </div>
  );
};

export default KhungXemAnh;
