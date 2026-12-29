import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLanguage } from "#i18n";

/**
 * Đoạn mở đầu ở màn đầu trang dịch vụ và trang loại sự kiện.
 *
 * VÌ SAO GẬP: trên điện thoại đoạn này dài 6–9 dòng, đẩy nút "Nhận báo giá" xuống
 * sát thanh liên hệ đáy. Ngày 07/12 từng cắt cứng 3 dòng, nhưng không có cách mở
 * và dấu "…" rơi giữa con số ("video sau 5–…") nên trông như chữ lỗi; đợt AP bỏ
 * cắt thì Hoàn thấy "hơi nhiều chữ" và hỏi "cho bấm vào xổ ra được không"
 * (phiếu AP, 30/12/2026, mục G3). Nên: gập 3 dòng KÈM nút "Xem thêm", bấm thì
 * hiện đủ. Máy tính (≥ md) luôn hiện đủ, không có nút.
 *
 * Nút chỉ hiện khi chữ thật sự bị gập (đo scrollHeight), nên đoạn ngắn không có
 * nút thừa. Chữ vẫn nằm đủ trong trang (chỉ ẩn bằng CSS), bot đọc bản dựng sẵn riêng.
 */
type Props = {
  children: ReactNode;
  /** Lớp thêm cho khối (hiệu ứng hiện dần của trang). */
  className?: string;
};

const DoanMoDauGap = ({ children, className = "" }: Props) => {
  const { lang } = useLanguage();
  const ref = useRef<HTMLParagraphElement>(null);
  const [mo, setMo] = useState(false);
  const [biGap, setBiGap] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setBiGap(el.scrollHeight > el.clientHeight + 1));
    ro.observe(el);
    return () => ro.disconnect();
  }, [children]);

  return (
    <div className={`mx-auto mt-6 max-w-2xl ${className}`}>
      <p
        ref={ref}
        id="doan-mo-dau"
        className={`text-muted-foreground text-base leading-relaxed md:text-lg ${mo ? "" : "line-clamp-3 md:line-clamp-none"}`}
      >
        {children}
      </p>
      {biGap && !mo && (
        <button
          type="button"
          aria-expanded={false}
          aria-controls="doan-mo-dau"
          onClick={() => setMo(true)}
          className="text-primary hover:text-primary/80 focus-visible:ring-primary mt-1 inline-flex min-h-11 items-center rounded-md px-2 text-sm font-semibold underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:outline-none md:hidden"
        >
          {lang === "en" ? "Read more" : "Xem thêm"}
        </button>
      )}
    </div>
  );
};

export default DoanMoDauGap;
