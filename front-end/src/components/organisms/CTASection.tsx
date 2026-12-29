import Reveal from "#components/Reveal";
import SplitText from "#components/molecules/SplitText";
import { Button } from "#components/ui/button";
import { useLanguage, useTranslation } from "#i18n";
import { ArrowRightIcon, ChartLineUpIcon } from "@phosphor-icons/react";
import { useNavigate } from "react-router-dom";

type Props = {
  /** Câu kêu gọi riêng của trang; bỏ trống thì lấy theo mảng (`slug`), rồi câu chung. */
  title?: string;
  subtitle?: string;
  /** Slug mảng dịch vụ của trang (dịch vụ, dự án, bài viết) — chọn câu theo mảng. */
  slug?: string;
};

const CTASection = ({ title: tieuDe, subtitle: phuDe, slug }: Props) => {
  const t = useTranslation();
  const navigate = useNavigate();
  const { dd } = useLanguage();
  const title = tieuDe || (slug ? t.service.ctaTitleBySlug[slug] : undefined);
  // Câu dưới theo mảng (đợt V, mục C6): bài sự kiện hứa "báo giá trong ngày" mà
  // khối này in "2–3 ngày làm việc" ngay bên dưới; bài cưới nhận chữ "brief" lạ
  // với cô dâu chú rể. Mảng chưa khai thì dùng câu chung.
  const subtitle = phuDe || (slug ? t.service.ctaSubtitleBySlug[slug] : undefined);
  return (
    <section className="relative overflow-hidden px-6 py-24 text-center">
      <div className="from-primary/10 via-background pointer-events-none absolute inset-0 bg-linear-to-t to-transparent" />
      <div className="relative mx-auto max-w-2xl">
        <Reveal>
          {/* Tên đọc đặt ở h2 (ARIA cho phép), các chữ cái bên trong aria-hidden — xem SplitText. */}
          <h2 className="text-foreground text-3xl font-bold md:text-4xl" aria-label={title || t.service.ctaTitle}>
            <SplitText>{title || t.service.ctaTitle}</SplitText>
          </h2>
          <p className="text-muted-foreground mt-3 text-base">{subtitle || t.service.ctaSubtitle}</p>
          <Button
            // Có mảng thì mang theo để trang Liên hệ chọn sẵn dịch vụ (đợt AP, K1).
            onClick={() => navigate(dd(slug ? `/contact?dich-vu=${slug}` : "/contact"))}
            className="bg-primary text-primary-foreground hover:bg-primary/90 mt-8 h-auto min-h-11 gap-2 rounded-xl px-8 py-3 text-sm font-semibold"
          >
            <ChartLineUpIcon size={18} weight="bold" />
            {t.service.ctaButton}
            <ArrowRightIcon size={16} weight="bold" />
          </Button>
        </Reveal>
      </div>
    </section>
  );
};

export default CTASection;
