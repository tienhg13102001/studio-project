import { useLanding } from "#hooks/useLanding";
import { useLanguage } from "#i18n";
import { cn } from "#lib/utils";
import { FacebookLogoIcon, InstagramLogoIcon, PhoneIcon, TiktokLogoIcon } from "@phosphor-icons/react";
import LogoZalo from "../../assets/icons/LogoZalo";
import { lienKetGoi } from "#lib/soDienThoai";

type Props = {
  /** sm = 44px (chân trang; đợt AQ, mục T10 — trước 36px, dưới mức chạm 44px), md = 40px */
  size?: "sm" | "md";
  /** Include phone "Call now" button (default true). Disable when phone is shown elsewhere. */
  showPhone?: boolean;
  className?: string;
};

const SocialLinks = ({ size = "md", showPhone = true, className }: Props) => {
  const { lang } = useLanguage();
  const { data } = useLanding(lang);

  const dim = size === "sm" ? "h-11 w-11" : "h-10 w-10";
  /*
    Icon mạng xã hội MỘT MÀU (đợt AQ, mục G7 — Hoàn chọn "G7-DON" ở phiếu mẫu 30/12):
    4 màu thương hiệu (gradient Instagram, xanh Facebook, đen TikTok, xanh Zalo) chen vào
    bộ đen–vàng. Giờ xám viền mảnh, rê chuột thành vàng Bee Z. Nút gọi vẫn nền vàng.
  */
  const donSac =
    "bg-transparent text-muted-foreground inset-ring-1 inset-ring-foreground/18 hover:text-primary hover:inset-ring-primary/60";

  const items = [
    showPhone && data?.phone && {
      key: "phone",
      href: lienKetGoi(data.phone),
      external: false,
      label: "Phone",
      bg: "bg-primary",
      content: (
        <PhoneIcon className="text-primary-foreground h-1/2 w-1/2" weight="fill" />
      ),
    },
    data?.socials.instagram && {
      key: "instagram",
      href: data.socials.instagram,
      external: true,
      label: "Instagram",
      bg: donSac,
      content: <InstagramLogoIcon className="h-2/3 w-2/3" />,
    },
    data?.socials.facebook && {
      key: "facebook",
      href: data.socials.facebook,
      external: true,
      label: "Facebook",
      bg: donSac,
      content: <FacebookLogoIcon className="h-2/3 w-2/3" />,
    },
    data?.socials.tiktok && {
      key: "tiktok",
      href: data.socials.tiktok,
      external: true,
      label: "TikTok",
      bg: donSac,
      content: <TiktokLogoIcon className="h-3/5 w-3/5" weight="fill" />,
    },
    data?.socials.zalo && {
      key: "zalo",
      href: data.socials.zalo,
      external: true,
      label: "Zalo",
      bg: donSac,
      // Bong bóng Zalo theo màu chữ, chữ "Zalo" khoét bằng màu nền (lớp .zalo-don trong index.css).
      content: <LogoZalo className="zalo-don h-[56%] w-[56%]" />,
    },
  ].filter(Boolean) as Array<{
    key: string;
    href: string;
    external: boolean;
    label: string;
    bg: string;
    content: React.ReactNode;
  }>;

  if (items.length === 0) return null;

  return (
    <div className={cn("flex items-center gap-3", className)}>
      {items.map((item) => (
        <a
          key={item.key}
          href={item.href}
          aria-label={item.label}
          {...(item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className={cn(
            "flex items-center justify-center rounded-full transition-[color,box-shadow,transform] duration-200 hover:scale-110",
            dim,
            item.bg,
          )}
        >
          {item.content}
        </a>
      ))}
    </div>
  );
};

export default SocialLinks;
