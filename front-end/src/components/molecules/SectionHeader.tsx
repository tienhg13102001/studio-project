type Props = {
  title: string;
  subtitle: string;
  /**
   * Cỡ H2 của trang con (30px) thay cho cỡ trang chủ (48px). Đợt AP, mục G5: ở
   * trang dịch vụ, "Khách hàng nói gì" từng là chữ to nhất sau H1 trong khi
   * "Thư viện video", "Câu hỏi thường gặp" chỉ 30px — một trang nên một bậc H2.
   */
  nho?: boolean;
};

const SectionHeader: React.FC<Props> = ({ title, subtitle, nho = false }) => {
  return (
    <div className={nho ? "mb-10 text-center" : "mb-16 text-center"}>
      <div className="mx-auto mb-6 h-0.5 w-8 bg-primary"></div>
      {/* leading 1.12: chữ Việt có dấu chồng trên dưới, leading 1.0 làm hai dòng chạm nhau.
          text-balance: không để một chữ trơ trọi ở dòng cuối trên điện thoại. */}
      <h2
        className={`mb-4 font-bold leading-[1.12] tracking-tight text-balance text-foreground ${nho ? "text-3xl" : "text-4xl md:text-5xl"}`}
      >
        {title}
      </h2>
      {/* muted-foreground thay gray-400: gray-400 ánh xanh, lệch tông chữ phụ ở mọi chỗ khác. */}
      <p className="text-sm text-balance text-muted-foreground md:text-base">{subtitle}</p>
    </div>
  );
};

export default SectionHeader;
