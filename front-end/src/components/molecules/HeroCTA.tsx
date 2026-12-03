import { Button } from "#components/ui/button";
import SocialLinks from "#components/molecules/SocialLinks";
import { useLanguage, useTranslation } from "#i18n";
import { useNavigate } from "react-router-dom";

const HeroCTA = () => {
  const t = useTranslation();
  const navigate = useNavigate();
  const { dd } = useLanguage();

  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-6">
      <div className="flex gap-3 sm:gap-6">
        <Button
          variant="default"
          className="min-h-11 rounded-xl px-6 py-3 text-sm font-bold md:px-9 md:py-6 md:text-lg"
          onClick={() => navigate(dd("/contact"))}
        >
          {t.cta.contactBeez}
        </Button>
        <Button
          variant="outline"
          className="min-h-11 rounded-xl border-white/60 bg-transparent px-6 py-3 text-sm font-bold text-white hover:bg-white/10 hover:text-white md:px-9 md:py-6 md:text-lg"
          onClick={() => document.getElementById("services")?.scrollIntoView({ behavior: "smooth" })}
        >
          {t.cta.viewMyWorkss}
        </Button>
      </div>
      <div className="mx-2 hidden h-10 w-px bg-gray-600 sm:block" />
      {/* Giữ sẵn chỗ cao 40px cho hàng icon (đợt V, mục A4): icon chỉ hiện khi
          dữ liệu Portal về, trước đây hàng này xuất hiện muộn làm chữ phía trên
          nhảy lên. */}
      <div className="flex min-h-10 items-center">
        <SocialLinks showPhone={false} />
      </div>
    </div>
  );
};

export default HeroCTA;
