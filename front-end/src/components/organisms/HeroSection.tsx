import HeroCTA from "#components/molecules/HeroCTA";
import { useLanguage } from "#i18n";
import { useLanding } from "#hooks/useLanding";
import { useSettings } from "#hooks/useSettings";
import { ArrowDownIcon } from "@phosphor-icons/react";
import LogoYellow from "../../assets/icons/LogoYellow";
import VideoBackground from "./VideoBackground";

const HeroSection = () => {
  const { lang } = useLanguage();
  const { data } = useLanding(lang);
  const { backgroundImage } = useSettings();

  // Chữ dự phòng trong lúc chờ Portal = ĐÚNG câu đang đặt trong Portal (đợt V,
  // mục A4). Trước đây là câu cũ "Chào mừng đến với…": 4G chậm thì câu cũ hiện
  // từ 3,05s tới 4,02s rồi mới đổi, chữ nhảy cao gấp đôi. Portal vẫn sửa được
  // như cũ — sửa câu trong Portal thì nhớ sửa cả ở đây cho khớp.
  const content = data ?? {
    heroLine1: lang === "en" ? "Production house in Hanoi & HCMC" : "Production house tại Hà Nội & TP.HCM",
    heroLine2: "Bee Z Production",
    subheading:
      lang === "en"
        ? "Bee Z Production - Hanoi's premier video production agency crafting unforgettable content for brands that dare to be different"
        : "Bee Z Production - Agency sản xuất video hàng đầu Hà Nội, kiến tạo nội dung đáng nhớ cho những thương hiệu dám khác biệt",
  };

  // Không để dòng chữ lớn nhất web ngắt "Hà / Nội" hay để "TP.HCM" đứng một mình
  // (đợt V, mục A7): khoảng trắng trong các cụm này thành khoảng trắng không ngắt.
  const giuCum = (chu: string) =>
    chu
      .replace(/Hà Nội/g, "Hà\u00a0Nội")
      .replace(/& /g, "&\u00a0")
      .replace(/Bee Z/g, "Bee\u00a0Z");

  const handleScrollDown = () => {
    window.scrollBy({ top: window.innerHeight, behavior: "smooth" });
  };

  return (
    // Điện thoại: cao đúng màn thật của iPhone (svh — lúc thanh trình duyệt đang
    // hiện) và chừa đáy cho thanh "Chat Zalo · Gọi điện" (đợt V, mục A1): trước
    // đây thanh che mũi tên 33/40px, máy 360×640 che cả hàng icon mạng xã hội.
    <section className="relative z-10 flex min-h-svh grow flex-col items-center justify-center px-4 pt-20 pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] text-center md:min-h-screen md:pb-0 lg:pb-24">
      {/* MÀN ĐẦU CHỈ MỘT ĐIỂM NHẤN — video nền (Hoàn chốt 24/11/2026).
          Trước đó 5 thứ lặp mãi cùng lúc: video, chữ quét sáng, tia điện quanh
          logo, mũi tên nảy, vòng sáng nút Zalo. Logo giờ đứng yên (bỏ tia điện
          theo ý Hoàn), chữ vàng đứng yên. `LogoTiaDien` và `ShinyText` vẫn giữ
          trong mã nguồn nếu sau này muốn dùng chỗ khác. */}
      <div className="mb-6">
        <LogoYellow className="h-16 w-16 md:h-20 md:w-20 lg:h-24 lg:w-24" />
      </div>
      <h1 className="mb-4 text-4xl leading-tight font-bold tracking-tight md:text-6xl lg:text-7xl">
        <span className="block text-white md:text-balance">{giuCum(content.heroLine1)}</span>
        <span className="text-primary block">{giuCum(content.heroLine2)}</span>
      </h1>
      <p className="mx-auto mb-5 max-w-2xl text-sm leading-relaxed font-light text-gray-300 md:mb-10 md:text-base">
        {content.subheading}
      </p>
      <HeroCTA />
      {/* Mũi tên đứng yên (thôi nảy). Là <button> thật để bàn phím và trình đọc
          màn hình dùng được. Điện thoại không có mũi tên (đợt V, mục A1): thanh
          đáy đã là lối đi tiếp, mà mũi tên nằm đúng chỗ thanh đó che. */}
      <button
        type="button"
        aria-label={lang === "en" ? "Scroll to the next section" : "Cuộn xuống phần tiếp theo"}
        className="focus-visible:ring-primary absolute bottom-8 left-1/2 z-10 hidden -translate-x-1/2 cursor-pointer rounded-full p-1 focus-visible:ring-2 focus-visible:outline-none md:block"
        onClick={handleScrollDown}
      >
        <ArrowDownIcon size={32} className="text-primary" />
      </button>
      {/* Ảnh nền cấu hình trong portal được dùng làm ảnh chờ cho video, và thay
          hẳn video trên điện thoại. */}
      <VideoBackground src={data?.videoBackground} poster={backgroundImage || undefined} />
    </section>
  );
};

export default HeroSection;
