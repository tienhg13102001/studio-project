import { Fragment, useEffect, useState } from "react";
import { giuLienCum } from "#lib/hienThiChu";

/** Splits a plain string on `\n` → inserts <br />, ReactNode is rendered as-is */
function renderTitle(title: React.ReactNode): React.ReactNode {
  if (typeof title !== "string") return title;
  return title.split("\n").map((line, i, arr) => (
    <Fragment key={i}>
      {giuLienCum(line)}
      {i < arr.length - 1 && <br />}
    </Fragment>
  ));
}

type PageHeroProps =
  | {
      /** Image background mode — used by ServicePage */
      variant: "image";
      title: string;
      image: string;
      icon?: React.ReactNode;
      height?: string;
    }
  | {
      /** Centered text mode — used by ContactPage and similar */
      variant?: "text";
      title: React.ReactNode;
      subtitle?: React.ReactNode;
    };

const PageHero: React.FC<PageHeroProps> = (props) => {
  const [lineReady, setLineReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setLineReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  if (props.variant === "image") {
    const { title, image, icon, height = "h-[80dvh]" } = props;
    return (
      <div className={`relative ${height} mx-auto w-full overflow-hidden`}>
        <img src={image} alt={title} className="mt-17 h-full w-full object-cover object-top" />
        <div className="from-background via-background/40 absolute inset-0 bg-linear-to-t to-transparent" />
        <div className="absolute bottom-0 left-0 px-6 pb-10 md:px-12">
          {icon && (
            <div className="bg-primary text-primary-foreground mb-3 flex h-12 w-12 items-center justify-center rounded-xl">
              {icon}
            </div>
          )}
          <h1 className="text-4xl font-bold text-white md:text-5xl">{title}</h1>
        </div>
      </div>
    );
  }

  // Default: centered text hero
  // Đợt AQ (30/12/2026, mục T1): giãn dòng 1,0 làm dấu tiếng Việt chạm dòng trên, và
  // gạch vàng dài nằm sát dưới chữ đọc thành gạch chân một từ ("Production" ở /contact).
  // Giờ cùng kiểu với SectionHeader: gạch vàng ngắn ĐỨNG TRÊN tiêu đề, giãn dòng 1,12,
  // chia dòng cân. Điện thoại bớt 32px khoảng trống dưới thanh đầu trang.
  const { title, subtitle } = props;
  return (
    <div className="flex flex-col items-center justify-center px-6 pt-24 pb-10 text-center sm:pt-32 sm:pb-16">
      <div
        className={`bg-primary mb-6 h-0.5 w-8 transition-transform duration-700 ease-out ${
          lineReady ? "scale-x-100" : "scale-x-0"
        }`}
      />
      <h1 className="text-foreground text-3xl leading-[1.12] font-bold tracking-[-0.025em] text-balance sm:text-4xl md:text-5xl">
        {renderTitle(title)}
      </h1>
      {subtitle && (
        <p className="text-muted-foreground mx-auto mt-3 max-w-xl text-sm leading-relaxed sm:mt-4 sm:text-base">
          {subtitle}
        </p>
      )}
    </div>
  );
};

export default PageHero;
