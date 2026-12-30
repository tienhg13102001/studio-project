import { useState, useRef } from "react";
import { CaretDownIcon } from "@phosphor-icons/react";
import { Link, useLocation } from "react-router-dom";
import { boTienToEn, useTranslation, useLanguage } from "#i18n";
import type { Translations } from "#i18n";
import { useServices } from "#hooks/useServices";
import { duongDanDichVu } from "#lib/urls";

type NavKey = keyof Translations["nav"];

const NAV_ITEMS: {
  key: NavKey;
  to: string;
  hasDropdown?: boolean;
  /**
   * Trang TĨNH nằm ngoài React — phải dùng thẻ <a> thường.
   *
   * VÌ SAO: <Link> của React Router định tuyến trong trình duyệt, không gọi lại
   * máy chủ. Mà /bang-gia là file tĩnh do nginx phục vụ, React không có route
   * nào khớp — nên bấm <Link> sẽ rơi thẳng vào trang 404 dù file vẫn nằm đó.
   */
  ngoaiReact?: boolean;
}[] = [
  { key: "home", to: "/" },
  { key: "services", to: "/service", hasDropdown: true },
  // { key: "rental", to: "/rental" },
  // { key: "blog",   to: "/blog" },
  { key: "team", to: "/team" },
  { key: "portfolio", to: "/portfolio" },
  // KHÔNG còn "Bảng giá": Hoàn ẩn bảng giá sản xuất khỏi web (03/12/2026): khách đã chốt giá cao hơn mà lên web thấy giá thấp hơn thì khó nói. Trang /bang-gia vẫn sống ở link cũ để Hoàn gửi riêng, nhưng không còn link nào trên web, Google không lập chỉ mục.
  { key: "contact", to: "/contact" },
];

type Props = {
  scrolled: boolean;
};

const NavLinks: React.FC<Props> = ({ scrolled }) => {
  const t = useTranslation();
  const { lang, dd } = useLanguage();
  // So khớp mục đang mở theo đường dẫn ĐÃ BỎ /en, để bản Anh sáng đúng mục.
  const pathname = boTienToEn(useLocation().pathname);
  const [openDropdown, setOpenDropdown] = useState<NavKey | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { data: services } = useServices(lang);

  const isActive = (item: (typeof NAV_ITEMS)[number]) => {
    if (item.key === "home") return pathname === "/";
    return pathname.startsWith(item.to);
  };

  const handleMouseEnter = (key: NavKey) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpenDropdown(key);
  };

  const handleMouseLeave = () => {
    closeTimer.current = setTimeout(() => setOpenDropdown(null), 150);
  };

  const linkClass = (item: (typeof NAV_ITEMS)[number]) => {
    const active = isActive(item);
    const base =
      "relative flex items-center gap-1 transition-colors duration-200 after:absolute after:bottom-[-4px] after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-200 hover:after:scale-x-100";
    if (active) {
      return `${base} after:scale-x-100 ${scrolled ? "text-foreground" : "text-primary"}`;
    }
    return `${base} ${scrolled ? "text-muted-foreground hover:text-foreground" : pathname !== "/" ? "text-foreground/70 hover:text-foreground" : "text-white/70 hover:text-white"}`;
  };

  return (
    // Khoảng cách co theo bề ngang: thêm mục "Bảng giá" (24/11/2026) thì ở 1280px
    // chữ "Liên hệ" dính sát số điện thoại nếu vẫn giữ gap-8.
    <nav className="hidden items-center gap-5 text-sm font-medium lg:flex 2xl:gap-8">
      {NAV_ITEMS.map((item) => (
        <div
          key={item.key}
          className="relative"
          onMouseEnter={() => (item.hasDropdown ? handleMouseEnter(item.key) : undefined)}
          onMouseLeave={item.hasDropdown ? handleMouseLeave : undefined}
          // Bàn phím (Tab) mở được menu xổ và đi tiếp vào từng dịch vụ (đợt V, mục
          // A10); Tab ra khỏi cả khối hoặc bấm Esc thì đóng.
          onFocus={item.hasDropdown ? () => handleMouseEnter(item.key) : undefined}
          onBlur={
            item.hasDropdown
              ? (e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpenDropdown(null);
                }
              : undefined
          }
          onKeyDown={item.hasDropdown ? (e) => e.key === "Escape" && setOpenDropdown(null) : undefined}
        >
          {item.hasDropdown ? (
            <Link to={dd(item.to)} className={linkClass(item)}>
              {t.nav[item.key]}
              <CaretDownIcon
                size={11}
                className={`transition-transform duration-200 ${openDropdown === item.key ? "rotate-180" : ""}`}
              />
            </Link>
          ) : item.ngoaiReact ? (
            <a href={dd(item.to)} className={linkClass(item)}>
              {t.nav[item.key]}
            </a>
          ) : (
            <Link to={dd(item.to)} className={linkClass(item)}>
              {t.nav[item.key]}
            </Link>
          )}

          {/* Services Dropdown */}
          {item.key === "services" && openDropdown === "services" && (
            // Kính thật cùng họ với thanh đầu trang (đợt AQ, mục M6): trước nền 95% + bóng đổ
            // nên trông như tấm đặc trong khi thanh đầu là kính 50%.
            <div
              className="border-border bg-background/70 absolute top-full left-1/2 mt-3 w-[36rem] -translate-x-1/2 rounded-xl border p-3 backdrop-blur-xl"
              onMouseEnter={() => handleMouseEnter("services")}
              onMouseLeave={handleMouseLeave}
            >
              {/* Arrow */}
              <div className="border-border bg-background/70 absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 rounded-sm border-t border-l" />

              <div className="grid grid-cols-2 gap-2">
                {(services ?? []).map((service) => {
                  return (
                    // Chỉ tên dịch vụ (đợt V, mục A10): dòng mô tả bị cắt "…" giữa
                    // câu ở cả 6/6 dịch vụ ("…cho thương hiệu —…"). Tên đã đủ rõ,
                    // menu gọn từ 284px còn ~180px.
                    <Link
                      key={service.id}
                      to={dd(duongDanDichVu(service))}
                      className="hover:bg-muted focus-visible:bg-muted text-foreground block rounded-lg px-3.5 py-3 text-sm font-semibold transition-colors focus-visible:outline-none"
                    >
                      {service.title}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ))}
    </nav>
  );
};

export default NavLinks;
