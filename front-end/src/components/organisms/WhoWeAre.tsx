import MarqueeRow from "#components/molecules/MarqueeRow";
import SplitText from "#components/molecules/SplitText";
import { useLanguage, useTranslation } from "#i18n";
import Reveal from "#components/Reveal";
import { useTeamContent } from "#hooks/useTeamContent";
import { usePortfolio } from "#hooks/usePortfolio";
import { resolveAssetUrl, srcSetAnh } from "#lib/api";

/**
 * Ảnh dùng khi phần Portfolio trong portal chưa có gì. Trước đây dải ảnh này
 * lấy cứng 5 tấm ở đây nên muốn đổi phải sửa mã nguồn — nay ưu tiên ảnh thật
 * trong Portfolio để chủ studio tự thay được từ portal.
 */
const FALLBACK_IMAGES = [
  "/NAQ03133.webp",
  "/feature1.webp",
  "/feature2.webp",
  "/services1.webp",
  "/services2.webp",
];

/** Lấy tối đa ngần này ảnh cho dải chạy — đủ dài mà không tải quá nhiều. */
const MAX_STRIP_IMAGES = 10;

const WhoWeAre: React.FC = () => {
  const t = useTranslation();
  const { lang } = useLanguage();
  const { data, loading } = useTeamContent();
  const { data: portfolio, loading: dangTaiPortfolio } = usePortfolio();

  // Chưa có trả lời từ máy chủ thì CHƯA vẽ bản dự phòng (07/12/2026): trước đây
  // vẽ ngay ảnh /user1.webp + chữ mặc định rồi mới đổi sang ảnh, chữ trong Portal,
  // khách thấy ảnh "nhảy sang ảnh khác rồi nhảy lại". Bản dự phòng chỉ dùng khi
  // Portal để trống hoặc máy chủ lỗi.
  const choNoiDung = loading && !data;
  const galleryImages: string[] | null =
    portfolio && portfolio.length > 0
      ? portfolio.slice(0, MAX_STRIP_IMAGES).map((p) => resolveAssetUrl(p.image))
      : dangTaiPortfolio
        ? null
        : FALLBACK_IMAGES;

  // `.trim()` (đợt V, mục C9): tiêu đề trong Portal có dấu cách đầu dòng làm
  // "Chúng tôi là ai?" thụt 14px so với dòng dưới.
  const aboutBadge = data?.aboutBadge?.[lang]?.trim() || t.team.aboutBadge;
  const aboutHeading = data?.aboutHeading?.[lang]?.trim() || t.team.aboutHeading;
  const aboutDescription = data?.aboutDescription?.[lang]?.trim() || t.team.aboutDescription;
  const aboutImageSrc = data?.aboutImage ? resolveAssetUrl(data.aboutImage) : "/user1.webp";

  return (
    <section className="relative overflow-hidden">
      {/* Main content row */}
      <div className="mx-auto max-w-7xl px-6 md:px-12 pb-16 pt-10 grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-16 items-center">
        {/* Left — featured image */}
        <Reveal direction="right">
          <div className="relative">
            <div className="bg-muted/40 overflow-hidden rounded-2xl shadow-2xl aspect-5/6">
              {!choNoiDung && (
                <img
                  src={aboutImageSrc}
                  srcSet={srcSetAnh(aboutImageSrc)}
                  sizes="(min-width: 768px) 45vw, 100vw"
                  alt="Đội ngũ Bee Z Production tại phim trường"
                  loading="lazy"
                  decoding="async"
                  width={600}
                  height={720}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            {/* Decorative accent */}
            <div className="absolute -bottom-4 -right-4 h-24 w-24 rounded-2xl bg-primary/20 -z-10" />
            <div className="absolute -top-4 -left-4 h-16 w-16 rounded-xl bg-primary/10 -z-10" />
          </div>
        </Reveal>

        {/* Right — text */}
        <Reveal direction="left" delay={120}>
          {!choNoiDung && (
            <div className="flex flex-col gap-6">
              <span className="inline-flex w-fit items-center rounded-sm border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-primary">
                {aboutBadge}
              </span>
              {/* Tên đọc đặt ở h2, các chữ cái bên trong aria-hidden — xem SplitText. */}
              <h2 className="text-foreground text-4xl font-bold leading-tight md:text-5xl" aria-label={aboutHeading}>
                <SplitText>{aboutHeading}</SplitText>
              </h2>
              <p className="text-muted-foreground text-base leading-relaxed max-w-lg whitespace-pre-line">
                {aboutDescription}
              </p>
            </div>
          )}
        </Reveal>
      </div>

      {/* Stats marquee */}
      <div className="border-y border-border/50 bg-muted/30 py-4 overflow-hidden w-2/3 md:w-1/2 max-w-7xl mx-auto">
        <MarqueeRow direction="left">
          {[...t.team.stats, ...t.team.stats, ...t.team.stats].map((stat, i) => (
            <div key={i} className="flex shrink-0 items-center gap-3">
              <span className="text-primary text-2xl font-bold">{stat.value}</span>
              <span className="text-muted-foreground text-sm font-medium">{stat.label}</span>
              <span className="text-border mx-2 text-xl">•</span>
            </div>
          ))}
        </MarqueeRow>
      </div>

      {/* Dải ảnh chạy NGƯỢC chiều với dải số liệu phía trên cho có nhịp. */}
      <Reveal>
        <div className="pt-10 pb-4 overflow-hidden">
          <MarqueeRow direction="right">
            {/* Đang tải Portfolio: ô trống đúng cỡ giữ chiều cao dải, không hiện ảnh dự phòng. */}
            {!galleryImages &&
              Array.from({ length: 10 }, (_, i) => <div key={i} className="bg-muted/40 h-48 w-72 shrink-0 rounded-xl" />)}
            {galleryImages?.concat(galleryImages).map((src, i) => (
              <div key={i} className="shrink-0 h-48 w-72 overflow-hidden rounded-xl shadow-md">
                {/* Bản thu nhỏ đúng cỡ ô 288×192 (đợt V, mục T1 — trước tải 9 ảnh
                    gốc ~940 KB). */}
                <img
                  src={src}
                  srcSet={srcSetAnh(src)}
                  sizes="288px"
                  alt={`Hậu trường sản xuất của Bee Z Production ${i + 1}`}
                  loading="lazy"
                  decoding="async"
                  width={288}
                  height={192}
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>
            ))}
          </MarqueeRow>
        </div>
      </Reveal>
    </section>
  );
};

export default WhoWeAre;
