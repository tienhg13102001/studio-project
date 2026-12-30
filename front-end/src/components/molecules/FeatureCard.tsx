import { srcSetAnh } from "#lib/api";
import { Link } from "react-router-dom";
type CardProps = {
  id: string | number;
  tag: string;
  thumbnailImage: string;
  title: string;
  subtitle: string;
};

type Props = {
  card: CardProps;
  variant: "vertical" | "horizontal";
  /**
   * Địa chỉ trang dự án. Có thì thẻ là LINK THẬT (<a href>) — đợt R, 03/12/2026:
   * trước đây thẻ là <button> mở trang bằng onClick, mà máy tìm kiếm chỉ đi theo
   * <a href>, nên trang chủ (trang Google ghé nhiều nhất) không dẫn tới dự án nào
   * kể cả sau khi chạy JavaScript. Link của react-router vẫn chuyển trang ngay
   * trong web như cũ; giữ Ctrl/Cmd thì mở tab mới được.
   */
  to?: string;
  /** Gửi kèm khi chuyển trang (vd cờ `tuTrongWeb` để nút quay lại biết đường lùi). */
  state?: unknown;
  /** Chỉ dùng khi KHÔNG có `to` (dự án chưa có tên đường dẫn). */
  onClick?: () => void;
};

const FeatureCard: React.FC<Props> = ({ card, variant, to, state, onClick }) => {
  const isVertical = variant === "vertical";
  // `block`: thẻ <a> mặc định là inline; <button> cũ là inline-block.
  const lop = `group bg-card border-border focus-visible:ring-primary block shrink-0 cursor-pointer overflow-hidden rounded-anh border text-left transition-transform duration-300 focus-visible:ring-2 focus-visible:outline-none ${
    isVertical ? "w-45 md:w-55" : "w-75 md:w-95"
  }`;

  const ruot = (
    <>
      {/* Thumbnail */}
      <div className={`relative overflow-hidden ${isVertical ? "h-62.5 md:h-80" : "h-40 md:h-55"}`}>
        <img
          src={card.thumbnailImage}
          srcSet={srcSetAnh(card.thumbnailImage)}
          // Thẻ DỌC 180×250 / 220×320 mà phần lớn ảnh bìa là ảnh NGANG 16:9: object-cover
          // phủ theo CHIỀU CAO nên tệp phải rộng ≈ cao thẻ × 16/9 (250 → 444, 320 → 569).
          // Khai "220px" thì trình duyệt tải tệp 320w rồi phóng ×1,78 — thẻ dọc mờ hơn
          // thẻ ngang (Hoàn hỏi 30/12/2026). Cùng lý do với `sizesTheDoc` ở lib/api.ts.
          sizes={isVertical ? "(min-width: 768px) 569px, 444px" : "380px"}
          alt={card.title}
          loading="lazy"
          decoding="async"
          width={480}
          height={320}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        <span className="bg-primary text-primary-foreground absolute top-3 left-3 rounded px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase shadow md:text-xs">
          {card.tag}
        </span>
        <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent opacity-50" />
      </div>

      {/* Info */}
      <div className="p-3">
        <h3
          className={`text-foreground line-clamp-2 font-semibold ${isVertical ? "text-sm" : "text-sm md:text-base"}`}
          title={card.title}
        >
          {card.title}
        </h3>
        <p
          className={`text-muted-foreground mt-0.5 truncate ${isVertical ? "text-xs" : "text-xs md:text-sm"}`}
          title={card.subtitle}
        >
          {card.subtitle}
        </p>
      </div>
    </>
  );

  if (to) {
    return (
      <Link to={to} state={state} className={lop}>
        {ruot}
      </Link>
    );
  }

  return (
    // <button> chứ không phải <div onClick>: hàng giờ đứng yên cho khách tự chọn,
    // nên thẻ phải bấm được bằng bàn phím và đọc được bằng trình đọc màn hình.
    <button type="button" onClick={onClick} className={lop}>
      {ruot}
    </button>
  );
};

export default FeatureCard;
