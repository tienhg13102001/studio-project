type Props = {
  title: string;
  subtitle: string;
  /**
   * Cỡ H2 của trang con (30px) thay cho cỡ trang chủ (48px). Đợt AP, mục G5: ở
   * trang dịch vụ, "Khách hàng nói gì" từng là chữ to nhất sau H1 trong khi
   * "Thư viện video", "Câu hỏi thường gặp" chỉ 30px — một trang nên một bậc H2.
   */
  nho?: boolean;
  /**
   * Căn trái theo mép khung chung (đợt AQ, 30/12/2026, mục M3): 7/7 tiêu đề khối
   * trang chủ căn giữa, mép hộp tiêu đề lệch nhau 24 / 32 / 64 / 304 / 428px.
   * Tiêu đề màn đầu, dải logo khách, khối "Có dự án cần làm?" vẫn căn giữa.
   */
  trai?: boolean;
  /** Link nằm bên phải tiêu đề, ví dụ "Xem tất cả dự án →" (chỉ dùng khi `trai`). */
  phai?: React.ReactNode;
};

const SectionHeader: React.FC<Props> = ({ title, subtitle, nho = false, trai = false, phai }) => {
  const chu = (
    <>
      <div className={`mb-6 h-0.5 w-8 bg-primary ${trai ? "" : "mx-auto"}`}></div>
      {/* leading 1.12: chữ Việt có dấu chồng trên dưới, leading 1.0 làm hai dòng chạm nhau.
          text-balance: không để một chữ trơ trọi ở dòng cuối trên điện thoại. */}
      <h2
        className={`mb-4 font-bold leading-[1.12] tracking-tight text-balance text-foreground ${nho ? "text-3xl" : "text-4xl md:text-5xl"}`}
      >
        {title}
      </h2>
      {/* muted-foreground thay gray-400: gray-400 ánh xanh, lệch tông chữ phụ ở mọi chỗ khác. */}
      {subtitle && <p className="text-sm text-balance text-muted-foreground md:text-base">{subtitle}</p>}
    </>
  );

  if (!trai) return <div className={nho ? "mb-10 text-center" : "mb-16 text-center"}>{chu}</div>;

  return (
    <div className={`flex flex-wrap items-end justify-between gap-x-6 gap-y-2 ${nho ? "mb-10" : "mb-16"}`}>
      {/* max-w-4xl: tiêu đề dài nhất ("Từ cuộc gọi đầu tiên tới thành phẩm", ~880px) vẫn một dòng ở 1280. */}
      <div className="max-w-4xl">{chu}</div>
      {phai}
    </div>
  );
};

export default SectionHeader;
