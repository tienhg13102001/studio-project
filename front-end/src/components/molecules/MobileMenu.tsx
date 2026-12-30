import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { XIcon, CaretDownIcon, PhoneIcon } from "@phosphor-icons/react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "#components/ui/button";
import { boTienToEn, useTranslation, useLanguage } from "#i18n";
import type { Translations } from "#i18n";
import { useServices } from "#hooks/useServices";
import { useLanding } from "#hooks/useLanding";
import UKFlag from "../../assets/icons/UKFlag";
import VietNamFlag from "../../assets/icons/VietNamFlag";
import { duongDanDichVu } from "#lib/urls";
import { lienKetGoi } from "#lib/soDienThoai";

type NavKey = keyof Translations["nav"];

const NAV_ITEMS: {
  key: NavKey;
  to: string;
  hasDropdown?: boolean;
  /** Trang tĩnh ngoài React — xem chú thích trong NavLinks.tsx. */
  ngoaiReact?: boolean;
}[] = [
  { key: "home", to: "/" },
  { key: "services", to: "/service", hasDropdown: true },
  // { key: "rental", to: "/rental" },
  // { key: "blog",   to: "/blog" },
  { key: "team", to: "/team" },
  { key: "portfolio", to: "/portfolio" },
  // Không còn "Bảng giá" — xem chú thích trong NavLinks.tsx (03/12/2026).
  { key: "contact", to: "/contact" },
];

type Props = {
  open: boolean;
  onClose: () => void;
};

const MobileMenu: React.FC<Props> = ({ open, onClose }) => {
  const t = useTranslation();
  const { lang, setLang, dd } = useLanguage();
  const pathname = boTienToEn(useLocation().pathname);
  const navigate = useNavigate();
  const [servicesOpen, setServicesOpen] = useState(false);
  const { data: services } = useServices(lang);
  const { data: landing } = useLanding(lang);

  // Khoá cuộn trang phía sau khi drawer mở (nếu không, nền vẫn cuộn được sau
  // lớp backdrop) và cho phép đóng bằng Escape — giống lightbox của gallery.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = original;
    };
  }, [open, onClose]);

  const isActive = (item: (typeof NAV_ITEMS)[number]) => {
    if (item.key === "home") return pathname === "/";
    return pathname.startsWith(item.to);
  };

  return createPortal(
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-30 bg-black/60 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${
          open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Drawer */}
      <div
        className={`bg-background/85 fixed top-0 right-0 z-40 flex h-full w-80 flex-col backdrop-blur-xl transition-transform duration-300 ease-in-out lg:hidden ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="border-border flex items-center justify-between border-b px-6 py-4">
          <span className="text-foreground text-base font-semibold">Menu</span>
          {/* Nút, link trong menu cao 44–48px cho dễ chạm (đợt V, mục A8 — nút đóng
              trước 32×32px, nút báo giá cao 32px). */}
          <Button variant="outline" size="icon" onClick={onClose} aria-label="Đóng menu" className="h-11 w-11">
            <XIcon size={20} />
          </Button>
        </div>

        {/* Nav Items */}
        <nav className="flex-1 overflow-y-auto px-4 py-4">
          <ul className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <li key={item.key}>
                {item.hasDropdown ? (
                  <div>
                    <button
                      onClick={() => setServicesOpen((v) => !v)}
                      className={`hover:bg-muted flex w-full items-center justify-between rounded-lg px-3 py-3 text-sm font-medium transition-colors ${
                        isActive(item) ? "text-primary bg-primary/5" : "text-foreground"
                      }`}
                    >
                      <span>{t.nav[item.key]}</span>
                      <CaretDownIcon
                        size={14}
                        className={`transition-transform duration-200 ${servicesOpen ? "rotate-180" : ""}`}
                      />
                    </button>

                    {/* Services sub-list */}
                    <div
                      className={`overflow-hidden transition-all duration-300 ${
                        servicesOpen ? "max-h-150 opacity-100" : "max-h-0 opacity-0"
                      }`}
                    >
                      <ul className="mt-1 flex flex-col gap-1 pl-2">
                        {(services ?? []).map((service) => {
                          return (
                            <li key={service.id}>
                              <Link
                                key={service.id}
                                to={dd(duongDanDichVu(service))}
                                onClick={onClose}
                                // Mục con cao 44px, chữ thường màu xám (trắng khi rê hoặc đang ở
                                // trang đó) để thấy rõ bậc dưới "Dịch vụ" (đợt AQ, mục M6).
                                className="group hover:bg-muted flex min-h-11 items-center gap-3 rounded-lg px-3 py-3 transition-colors"
                              >
                                <span
                                  className={`group-hover:text-foreground text-sm font-normal transition-colors ${
                                    pathname === duongDanDichVu(service) ? "text-foreground" : "text-muted-foreground"
                                  }`}
                                >
                                  {service.title}
                                </span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                ) : item.ngoaiReact ? (
                  <a
                    href={dd(item.to)}
                    onClick={onClose}
                    className={`hover:bg-muted flex rounded-lg px-3 py-3 text-sm font-medium transition-colors ${
                      isActive(item) ? "text-primary bg-primary/5 font-semibold" : "text-foreground"
                    }`}
                  >
                    {t.nav[item.key]}
                  </a>
                ) : (
                  <Link
                    to={dd(item.to)}
                    onClick={onClose}
                    className={`hover:bg-muted flex rounded-lg px-3 py-3 text-sm font-medium transition-colors ${
                      isActive(item) ? "text-primary bg-primary/5 font-semibold" : "text-foreground"
                    }`}
                  >
                    {t.nav[item.key]}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>

        {/* Footer Actions */}
        <div className="border-border flex flex-col gap-3 border-t px-6 py-4">
          {/* Hotline: trên mobile navbar không đủ chỗ nên đặt ở đây, ngay cạnh CTA. */}
          {landing?.phone && (
            <a
              href={lienKetGoi(landing.phone)}
              className="border-border hover:bg-muted focus-visible:ring-primary flex min-h-11 items-center justify-center gap-2 rounded-lg border py-2.5 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none"
            >
              <PhoneIcon size={16} weight="fill" className="text-primary" />
              {landing.phone}
            </a>
          )}
          <Button
            className="h-11 w-full font-semibold"
            onClick={() => {
              onClose();
              navigate(dd("/contact"));
            }}
          >
            {t.nav.letsTalk}
          </Button>
          {/* Bỏ nút chuyển sáng/tối ở trang khách: chế độ sáng đang vỡ (nhiều
              khối code cứng chữ trắng nên chữ trắng trên nền trắng). Nút vẫn
              còn trong portal — nơi dùng token màu chuẩn nên hiển thị đúng. */}
          <div className="flex items-center">
            <Button variant="outline" className="h-11" onClick={() => setLang(lang === "en" ? "vi" : "en")}>
              {lang === "en" ? (
                <>
                  <UKFlag /> EN
                </>
              ) : (
                <>
                  <VietNamFlag /> VI
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
};

export default MobileMenu;
