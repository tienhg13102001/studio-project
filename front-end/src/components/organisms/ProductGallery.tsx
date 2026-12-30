import Reveal from "#components/Reveal";
import SectionHeader from "#components/molecules/SectionHeader";
import { useProjectPhotos } from "#hooks/useProjectPhotos";
import { useLanguage, useTranslation } from "#i18n";
import { localized } from "#lib/localized";
import { srcSetAnh } from "#lib/api";
import { cn } from "#lib/utils";
import { XIcon } from "@phosphor-icons/react";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type FC } from "react";

// Số ảnh tối đa mỗi nhóm — giữ khối gallery gọn trong khung, không dàn quá dài.
const MAX_PER_GROUP = 12;
// Nhóm KHÔNG hiện ở khối này: Hoàn bỏ tab "Đồ ăn & sản phẩm" (30/12/2026) vì ảnh không
// đẹp bằng các tab khác. Chỉ ẩn ở trang chủ; ảnh vẫn nằm trong Portal và trang dự án.
const AN_NHOM = new Set(["F&B"]);
const GAP = 6; // khoảng cách giữa các ảnh (px) — nhỏ cho thoáng nhẹ
// Tỉ lệ mặc định (w/h) khi chưa đo được ảnh — đa số ảnh là chân dung nên giả định dọc.
const DEFAULT_RATIO = 0.72;

type Row = { indexes: number[]; height: number };

/**
 * Justified-rows layout (kiểu Flickr): mỗi ảnh giữ NGUYÊN tỉ lệ gốc (không crop);
 * mỗi hàng được scale để lấp đầy đúng chiều rộng khung, các hàng cao bằng nhau.
 * Hàng cuối không bị kéo giãn full-width (giữ chiều cao mục tiêu) để ảnh lẻ không
 * phình to bất thường.
 */
function justify(ratios: number[], width: number, targetHeight: number): Row[] {
  if (width <= 0) return [];
  const rows: Row[] = [];
  let cur: number[] = [];
  let ratioSum = 0;
  for (let i = 0; i < ratios.length; i++) {
    cur.push(i);
    ratioSum += ratios[i];
    const rowWidth = ratioSum * targetHeight + GAP * (cur.length - 1);
    if (rowWidth >= width) {
      const avail = width - GAP * (cur.length - 1);
      rows.push({ indexes: cur, height: avail / ratioSum });
      cur = [];
      ratioSum = 0;
    }
  }
  if (cur.length) {
    const avail = width - GAP * (cur.length - 1);
    rows.push({ indexes: cur, height: Math.min(targetHeight, avail / ratioSum) });
  }
  return rows;
}

/**
 * Một ô ảnh: hiện skeleton pulse trong lúc tải, fade-in mượt khi `onLoad`, đồng
 * thời báo tỉ lệ gốc lên trên để layout justified tính toán. Bấm để mở lightbox.
 */
const GalleryImage: FC<{
  src: string;
  index: number;
  /** Tên mảng việc của ảnh — dùng làm mô tả thay thế, xem chú thích ở thẻ `img`. */
  groupLabel: string;
  style: CSSProperties;
  onOpen: (src: string) => void;
  onRatio: (src: string, ratio: number) => void;
}> = ({ src, index, groupLabel, style, onOpen, onRatio }) => {
  const [loaded, setLoaded] = useState(false);

  return (
    <button
      type="button"
      onClick={() => onOpen(src)}
      aria-label={`Phóng to ảnh ${index + 1} — ${groupLabel}`}
      style={style}
      className="group border-border/40 bg-muted focus-visible:ring-primary relative block shrink-0 overflow-hidden rounded-anh border focus-visible:ring-2 focus-visible:outline-none"
    >
      {!loaded && <div className="bg-foreground/8 absolute inset-0 animate-pulse" />}
      {/*
        MÔ TẢ THAY THẾ Ở ĐÂY LÀ CHO MÁY TÌM KIẾM, không phải cho máy đọc màn hình.

        Nút bọc ngoài đã có `aria-label` nên máy đọc màn hình lấy tên từ đó và BỎ
        QUA `alt` — không bị đọc trùng. Nhưng Google thì vẫn đọc `alt` để xếp hạng
        Google Hình ảnh, mà trước đây ô này để rỗng nên toàn bộ ảnh sản phẩm của
        Bee Z không bao giờ xuất hiện được ở đó.

        Đây là ảnh dự án thật, không phải hoạ tiết trang trí — nên `alt=""` (vốn
        có nghĩa "ảnh này không mang thông tin") là khai sai.
      */}
      {/* Bản thu nhỏ đúng cỡ ô (đợt V, mục T1): ô chỉ 100–230px mà trước đây tải
          ảnh gốc 1.280–1.920px — 937 KB, bản thu nhỏ 273 KB. Khung phóng to vẫn
          mở ảnh gốc (`onOpen(src)`). */}
      <img
        src={src}
        srcSet={srcSetAnh(src)}
        sizes={typeof style.width === "number" ? `${Math.ceil(style.width)}px` : "(min-width: 768px) 240px, 45vw"}
        alt={`${groupLabel} — Bee Z Production`}
        loading="lazy"
        decoding="async"
        onLoad={(e) => {
          const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
          if (w > 0 && h > 0) onRatio(src, w / h);
          setLoaded(true);
        }}
        className={cn(
          "h-full w-full object-cover transition-all duration-700 ease-out group-hover:scale-105",
          loaded ? "scale-100 opacity-100 blur-0" : "scale-105 opacity-0 blur-sm",
        )}
      />
    </button>
  );
};

const ProductGallery: FC = () => {
  const t = useTranslation();
  const { lang } = useLanguage();
  const { groups: tatCa, loading } = useProjectPhotos();
  const groups = useMemo(() => tatCa?.filter((g) => !AN_NHOM.has(g.tag)) ?? null, [tatCa]);
  // Tag đang chọn. null = chưa chọn → mặc định rơi về nhóm đầu tiên (xem `active`).
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  // Tỉ lệ gốc (w/h) của từng ảnh, đo khi ảnh load — dùng cho layout justified.
  const [ratios, setRatios] = useState<Record<string, number>>({});
  // Chiều rộng thật của khung gallery — theo dõi để layout co giãn theo màn hình.
  const [width, setWidth] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const active = useMemo(
    () => groups?.find((g) => g.tag === activeTag) ?? groups?.[0] ?? null,
    [groups, activeTag],
  );
  const items = useMemo(() => active?.photos.slice(0, MAX_PER_GROUP) ?? [], [active]);

  // Theo dõi chiều rộng khung để tính lại layout khi resize.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [active]);

  const rows = useMemo(() => {
    if (!width) return [];
    const targetHeight = width < 480 ? 190 : width < 640 ? 230 : 260;
    const rs = items.map((src) => ratios[src] ?? DEFAULT_RATIO);
    return justify(rs, width, targetHeight);
  }, [items, ratios, width]);

  // GIỮ TỈ LỆ ĐO LẦN ĐẦU, không cập nhật ở các lần `load` sau.
  // Ảnh có srcset theo bề ngang (`320w`…) thì naturalWidth/Height KHÔNG phải cỡ tệp mà là
  // cỡ quy đổi theo `sizes`, làm tròn số nguyên ⇒ tỉ lệ đo lệch theo `sizes` (0,7534 ↔
  // 0,7500). Mà `sizes` lại lấy theo bề ngang ô = chiều cao hàng × tỉ lệ ⇒ đổi tỉ lệ →
  // dàn lại hàng → đổi `sizes` → trình duyệt bắn `load` lần nữa → tỉ lệ lại lệch… Vòng
  // lặp không dừng: đo 30/12/2026 trên web thật, đứng yên 6 giây mà ảnh tải 56.000–166.000
  // lần, bố cục nhảy qua lại giữa 2 kiểu — Hoàn thấy "rung bần bật" ở tab Đồ ăn.
  const onRatio = (src: string, ratio: number) =>
    setRatios((prev) => (src in prev ? prev : { ...prev, [src]: ratio }));

  // Đóng lightbox bằng Escape + khoá scroll body khi đang mở.
  useEffect(() => {
    if (!lightboxSrc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxSrc(null);
    };
    window.addEventListener("keydown", onKey);
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = original;
    };
  }, [lightboxSrc]);

  if (loading) {
    return (
      <section className="overflow-hidden py-16 font-sans md:py-24">
        <div className="mx-auto w-full max-w-7xl px-6 md:px-12">
          <SectionHeader title={t.gallery.sectionTitle} subtitle={t.gallery.sectionSubtitle} trai />
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="bg-foreground/8 h-60 flex-1 animate-pulse rounded-anh"
                style={{ minWidth: i % 2 ? 180 : 220 }}
              />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (!groups || groups.length === 0 || !active) return null;

  return (
    <section className="overflow-hidden py-16 font-sans md:py-24">
      <div className="mx-auto w-full max-w-7xl px-6 md:px-12">
        <Reveal>
          <SectionHeader title={t.gallery.sectionTitle} subtitle={t.gallery.sectionSubtitle} trai />
        </Reveal>

        {/* Tabs lọc theo tag (chỉ hiện khi có nhiều hơn 1 nhóm). */}
        {groups.length > 1 && (
          <Reveal>
            {/* Tab chữ như bộ lọc /portfolio (đợt AQ, mục M9): chữ trắng + gạch vàng 2px ở
                mục đang chọn, cao 44px; căn trái theo tiêu đề khối (M3). */}
            <div className="mb-8 flex flex-wrap gap-x-6 gap-y-1">
              {groups.map((g) => {
                const isActive = g.tag === active.tag;
                const label = localized(g.title, lang) || g.tag;
                return (
                  <button
                    key={g.tag}
                    type="button"
                    onClick={() => setActiveTag(g.tag)}
                    className={cn(
                      "min-h-11 border-b-2 py-2 text-sm font-medium whitespace-nowrap transition-colors",
                      isActive
                        ? "border-primary text-foreground"
                        : "text-muted-foreground hover:text-foreground border-transparent",
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </Reveal>
        )}

        {/* Justified rows, ảnh giữ đúng tỉ lệ (không crop). Tràn hết bề ngang khung (đợt AQ, M3):
            tiêu đề đã căn trái, lưới 768px căn giữa thì lệch trục với tiêu đề và tab. */}
        <div ref={containerRef} className="flex flex-col" style={{ gap: GAP }}>
          {rows.map((row, ri) => (
            <div key={`${active.tag}-${ri}`} className="flex" style={{ gap: GAP }}>
              {row.indexes.map((i) => {
                const src = items[i];
                const ratio = ratios[src] ?? DEFAULT_RATIO;
                return (
                  <GalleryImage
                    key={`${src}-${i}`}
                    src={src}
                    index={i}
                    groupLabel={localized(active.title, lang) || active.tag}
                    style={{ width: row.height * ratio, height: row.height }}
                    onOpen={setLightboxSrc}
                    onRatio={onRatio}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Lightbox: phóng to ảnh khi bấm. */}
      {lightboxSrc && (
        <div
          className="animate-in fade-in fixed inset-0 z-120 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm duration-200"
          onClick={() => setLightboxSrc(null)}
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            onClick={() => setLightboxSrc(null)}
            aria-label="Đóng"
            className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white transition-colors hover:bg-white/20"
          >
            <XIcon size={24} />
          </button>
          <img
            src={lightboxSrc}
            alt={`${localized(active.title, lang) || active.tag} — Bee Z Production`}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[95vw] rounded-anh object-contain shadow-2xl"
          />
        </div>
      )}
    </section>
  );
};

export default ProductGallery;
