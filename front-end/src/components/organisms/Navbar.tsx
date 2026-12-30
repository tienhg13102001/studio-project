import { useState, useEffect } from "react";
import { ListIcon, PhoneIcon, UserIcon } from "@phosphor-icons/react";
import { useLanding } from "#hooks/useLanding";
import LogoYellow from "../../assets/icons/LogoYellow";
import { Button } from "#components/ui/button";
import NavLinks from "#components/molecules/NavLinks";
import MobileMenu from "#components/molecules/MobileMenu";
import { useLanguage, useTranslation } from "#i18n";
import { Link, useLocation, useNavigate } from "react-router-dom";
import UKFlag from "../../assets/icons/UKFlag";
import VietNamFlag from "../../assets/icons/VietNamFlag";
import { lienKetGoi } from "#lib/soDienThoai";

type Props = {};

const Navbar: React.FC<Props> = () => {
  const { lang, setLang, dd } = useLanguage();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const t = useTranslation();
  const { data: landing } = useLanding(lang);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      {/*
        Bố cục LƯỚI 3 cột `1fr auto 1fr` chứ không phải `justify-between`.

        VÌ SAO: với `justify-between`, cụm menu giữa chỉ nằm đúng tâm màn hình
        khi hai bên rộng bằng nhau. Bên trái chỉ có logo nhỏ, bên phải có số điện
        thoại + đổi ngôn ngữ + đăng nhập + nút Kết Nối — nên menu bị đẩy lệch hẳn
        sang trái. Lưới với hai cột biên bằng nhau (1fr) thì cột giữa luôn nằm
        đúng tâm, bất kể hai bên rộng bao nhiêu.

        Trên điện thoại cụm menu bị ẩn (`hidden lg:flex`), mà phần tử
        `display: none` thì KHÔNG chiếm ô lưới nào — nhóm nút bên phải tự rơi vào
        cột giữa và nằm lửng ở tâm màn hình, bên phải trống ~120px (đo 23/11/2026).
        Nên nhóm nút được ghim cứng vào cột 3 bằng `col-start-3`.
      */}
      <nav className="fixed top-0 left-0 z-20 grid w-full grid-cols-[1fr_auto_1fr] items-center px-6 py-4 md:px-[max(3rem,calc(50%_-_37rem))]">
        {/*
          KÍNH CỦA THANH ĐẦU NẰM Ở LỚP NỀN RIÊNG, KHÔNG ĐẶT TRÊN CHÍNH <nav>.

          Phần tử có `backdrop-filter` thành "gốc nền" (backdrop root) cho mọi con của
          nó: kính lồng bên trong chỉ làm mờ được những gì vẽ TRONG khung cha. Menu thả
          "Dịch vụ" là con của <nav> nhưng thò ra ngoài khung thanh đầu ⇒ trên mọi
          trang con (và trang chủ khi đã cuộn) kính của nó không làm mờ trang phía
          sau, chỉ phủ màu 70% — nhìn xuyên rõ chữ (Hoàn báo 30/12/2026 sau đợt AQ;
          đo: chữ H1 trang TVC đọc được qua menu). Lớp nền là anh em của menu, không
          phải cha, nên menu lại làm mờ được cả trang. Ngăn kéo điện thoại đo trước
          và sau như nhau.
        */}
        <div
          aria-hidden
          className={`pointer-events-none absolute inset-0 -z-10 transition-all duration-700 ${scrolled || pathname !== "/" ? "bg-background/50 shadow-sm backdrop-blur-sm" : "bg-transparent"}`}
        />
        {/*
          THẺ <Link> CHỨ KHÔNG PHẢI <div onClick>.

          Bấm chuột thì bản cũ cũng về được trang chủ, nên nhìn qua tưởng không
          sao. Nhưng một cái <div> bắt sự kiện bấm thì KHÔNG phải là đường dẫn:

            · bàn phím không tới được, Enter không ăn — người không dùng chuột
              mất hẳn nút về trang chủ
            · trình đọc màn hình không đọc ra đây là link, cũng không có tên gọi
            · bấm giữa / Ctrl+bấm không mở được tab mới, cách quen của nhiều người
            · máy tìm kiếm không thấy đường dẫn nào — đúng thứ vừa mất công chữa
              hồi tháng 8 khi 48 trang không được lập chỉ mục vì thiếu link nội bộ

          Chân trang đã dùng <Link to="/"> từ trước; nay thanh đầu làm giống.
        */}
        <Link
          to={dd("/")}
          aria-label="Về trang chủ Bee Z Production"
          // Đệm 6px + lề âm 6px: vùng bấm 44×44 (trước 32×32, dưới mức chạm 44px), hình
          // logo và vị trí giữ nguyên (đợt AQ, mục T10).
          className="-m-1.5 flex items-center justify-self-start rounded-md p-1.5"
        >
          <LogoYellow className="h-8 w-8 text-white" />
        </Link>

        {/* Center Navigation */}
        <NavLinks scrolled={scrolled} />

        {/* Right Actions */}
        <div className="col-start-3 flex items-center gap-2 justify-self-end">
          {/* Hotline — khách gọi trực tiếp, 1 chạm. Chỗ hẹp trên mobile nên chỉ
              hiện từ desktop; bản mobile nằm trong menu trượt. */}
          {landing?.phone && (
            // whitespace-nowrap + shrink-0: cột phải (1fr) hẹp hơn cụm nút ở 1024–1248px và
            // từ 1536px (menu giữa nới gap-8) nên số bị bẻ "0967 33 55 / 77", bản Anh tới 4
            // dòng (Hoàn báo 30/12/2026). Số điện thoại không bao giờ được bẻ.
            <a
              href={lienKetGoi(landing.phone)}
              className="text-foreground hover:text-primary focus-visible:ring-primary mr-1 ml-4 hidden shrink-0 items-center gap-1.5 rounded-md px-1 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:outline-none lg:inline-flex"
            >
              <PhoneIcon size={16} weight="fill" className="text-primary" />
              {landing.phone}
            </a>
          )}

          {/* Language */}
          <Button
            variant="outline"
            className="h-11 lg:h-9"
            // Tên đọc phải CHỨA chữ hiện trên nút ("VI"/"EN") để người dùng giọng nói
            // gọi đúng nút (Lighthouse label-content-name-mismatch, đợt Z mục Z6).
            aria-label={lang === "en" ? "EN, chuyển sang tiếng Việt" : "VI, switch to English"}
            onClick={() => setLang(lang === "en" ? "vi" : "en")}
          >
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

          {/* Đăng nhập nội bộ: chỉ hiện từ màn máy tính (Hoàn hỏi lại 24/11/2026).
              Trên điện thoại vẫn ẩn vì nó chiếm chỗ nút menu; team dùng
              "Đăng nhập nội bộ" ở chân trang hoặc gõ thẳng /portal. */}
          <Button
            variant="outline"
            className="hidden lg:inline-flex"
            aria-label="Đăng nhập nội bộ"
            title="Đăng nhập nội bộ"
            onClick={() => navigate("/portal")}
          >
            <UserIcon />
          </Button>

          {/* Let's Talk CTA */}
          <Button
            variant="outline"
            className="hidden lg:inline-flex"
            onClick={() => navigate(dd("/contact"))}
          >
            {t.nav.letsTalk}
          </Button>

          {/* Mobile Menu */}
          <Button
            variant="outline"
            size="icon-lg"
            className="h-11 w-11 lg:hidden"
            aria-label="Mở menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
          >
            <ListIcon size={20} />
          </Button>
        </div>

        {/* Mobile Drawer */}
        <MobileMenu open={mobileOpen} onClose={() => setMobileOpen(false)} />
      </nav>

      {/* Nút "quay lại" nổi cố định đã bỏ (24/11/2026): trên điện thoại nó đè
          lên chữ, thẻ video và ô nhập ở mọi trang con, mà việc nó làm (về trang
          chủ) logo bên trái đã làm, còn "quay lại" thì trình duyệt sẵn có. */}
    </>
  );
};

export default Navbar;
