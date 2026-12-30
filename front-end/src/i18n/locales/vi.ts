/*
 * QUY ƯỚC XƯNG HÔ — Hoàn chốt 19/08/2026, áp cho CẢ WEB:
 *   · gọi khách là "bạn"        (KHÔNG "quý khách")
 *   · viết tên là "Bee Z"       (KHÔNG "BeeZ" liền)
 *   · nói "team"                (KHÔNG "ê-kíp" / "Ekip")
 * Trước đây trang chủ gọi "bạn", khối Quy trình lại gọi "quý khách", và tên
 * công ty viết hai kiểu trong cùng một trang — khách đọc như hai người viết.
 * Sửa ở đây thì sửa cả en.ts, và nhớ chữ trong CƠ SỞ DỮ LIỆU (Portal → Dịch vụ)
 * cũng theo quy ước này.
 */
const vi = {
  nav: {
    home: "Trang chủ",
    services: "Dịch vụ",
    rental: "Cho thuê",
    blog: "Bài viết",
    team: "Đội ngũ",
    portfolio: "Portfolio",
    pricing: "Bảng giá",
    contact: "Liên hệ",
    letsTalk: "Nhận báo giá",
  },
  portfolio: {
    // H1 trang /portfolio (mục N3). Menu vẫn ghi "Portfolio".
    pageTitle: "Dự án TVC, sự kiện và hình ảnh Bee Z đã thực hiện",
    subtitle: "Vài dự án và hình ảnh tiêu biểu.",
    empty: "Chưa có hình ảnh nào — vui lòng quay lại sau.",
    profileHeading: "Hồ sơ năng lực",
    profileHint: "Kéo ngang để xem · bấm vào một trang để đọc rõ",
    downloadProfile: "Tải hồ sơ năng lực",
    profilePage: "Trang",
    worksHeading: "Dự án đã thực hiện",
    worksHint: "Chọn một mảng để lọc",
    all: "Tất cả",
    projectCount: "dự án",
    emptyFilter: "Chưa có dự án nào trong mảng này.",
    closeReader: "Đóng trang đang xem",
    prevPage: "Trang trước",
    nextPage: "Trang sau",
  },
  cta: {
    contactBeez: "Nhận báo giá",
    viewMyWorkss: "Xem dịch vụ",
  },
  services: {
    sectionTitle: "Lĩnh vực hoạt động",
    sectionSubtitle: "Từ TVC truyền hình đến video ngắn cho mạng xã hội",
    // H1 riêng của trang /service. Khối trang chủ vẫn dùng sectionTitle (H2), nên
    // không đổi chung một chữ: H1 cần từ khoá + "Hà Nội" (mục N3, Hoàn chốt 24/11).
    pageTitle: "Dịch vụ sản xuất video và chụp ảnh tại Hà Nội",
  },
  featured: {
    sectionTitle: "Nổi bật",
  },
  gallery: {
    sectionTitle: "Hình ảnh sản phẩm",
    sectionSubtitle: "Hậu trường và thành phẩm từ các buổi quay",
  },
  project: {
    about: "Giới thiệu",
    members: "Người thực hiện",
    productImages: "Ảnh sản phẩm / hậu trường",
    watchMore: "Xem thêm",
    clickArrows: "Bấm mũi tên",
    // Câu chuyện dự án — chỉ hiện ở dự án nào đã viết. Xem `ICaseStudy` ở backend.
    caseStudy: {
      heading: "Câu chuyện dự án",
      challenge: "Bài toán",
      approach: "Cách làm",
      result: "Kết quả",
    },
  },
  stats: {
    items: [
      { value: "800+",  label: "Dự án",        icon: "UserIcon",       details: ["TVC & quảng cáo", "Nội dung ngắn", "Phỏng vấn – Brand film", "Nội dung mạng xã hội"] },
      { value: "400+",  label: "Khách hàng",    icon: "UsersThreeIcon", details: ["Thương hiệu F&B", "Ngân hàng", "Y tế", "Giải trí"] },
      { value: "1 tỷ+", label: "Lượt xem",    icon: "VideoIcon",      details: ["YouTube", "TikTok", "Instagram Reels", "Facebook"] },
    ],
  },
  brands: {
    badge: "Một số thương hiệu đã làm cùng Bee Z",
    heading: "Khách hàng của Bee Z",
  },
  // Câu chữ do Hoàn tự soạn — sửa ở đây và ở en.ts cho khớp nhau.
  process: {
    sectionTitle: "Từ cuộc gọi đầu tiên tới thành phẩm",
    sectionSubtitle: "Quy trình",
    stepLabel: "BƯỚC",
    steps: [
      {
        title: "Nhận brief",
        desc: "Gọi hoặc gặp 30 phút. Bạn nói mục tiêu, đối tượng và ngân sách, Bee Z xác nhận lại xem đã hiểu đúng chưa.",
        when: "Trong 24 giờ",
      },
      {
        title: "Đề xuất & báo giá",
        desc: "Ý tưởng, moodboard, kịch bản khung và bảng giá chi tiết từng hạng mục.",
        when: "2–3 ngày làm việc",
      },
      {
        title: "Tiền kỳ",
        desc: "Chốt kịch bản, casting, bối cảnh, lịch quay. Bạn duyệt trước khi máy chạy.",
        when: "3–7 ngày",
      },
      {
        title: "Quay",
        desc: "Team và thiết bị của Bee Z. Bạn có thể có mặt tại hiện trường hoặc xem trực tiếp từ xa.",
        when: "1–3 ngày quay",
      },
      {
        title: "Hậu kỳ & bàn giao",
        desc: "Dựng, chỉnh màu, âm thanh. Ba vòng sửa miễn phí. Giao bản hoàn thiện chất lượng cao.",
        when: "10–14 ngày",
      },
    ],
  },
  // Chỉ có tiêu đề khối. Lời nhận xét nằm trong cơ sở dữ liệu (quản ở Portal →
  // Nhận xét), vì nó thay đổi theo thời gian và phải sửa được mà không cần
  // dựng lại web.
  testimonials: {
    sectionTitle: "Khách hàng nói gì",
    sectionSubtitle: "Nhận xét",
  },
  team: {
    heroLine1: "Đội ngũ sản xuất phim của",
    heroLine2: "Bee Z Production",
    heroSubtitle: "Những người trực tiếp làm ra từng dự án",
    aboutBadge: "Về chúng tôi",
    aboutHeading: "Chúng tôi là ai",
    aboutDescription: "Bee Z làm TVC, phim ngắn và nội dung mạng xã hội cho thương hiệu. Ý tưởng, quay, dựng, chỉnh màu, âm thanh đều do một team làm, nên không có khoảng trống giữa bên nghĩ ra và bên bấm máy.",
    stats: [
      { value: "1 tỷ+", label: "Lượt xem" },
      { value: "800+", label: "Dự án" },
      { value: "400+", label: "Khách hàng" },
    ],
    meetBadge: "Đội ngũ",
    meetHeading: "Gặp team Bee Z",
  },
  footer: {
    tagline: "Studio sản xuất TVC, phim quảng cáo và nội dung cho thương hiệu.",
    quickLinks: "Liên kết nhanh",
    contact: "Liên hệ",
    hours: "Giờ làm việc",
    followUs: "Theo dõi",
    rights: "Bản quyền © {year} Bee Z Production.",
    visitors: "Lượt truy cập",
    legal: "CÔNG TY TNHH TRUYỀN THÔNG BEE Z PRODUCTION · MST 0110989139",
    profile: "Hồ sơ năng lực (PDF)",
    privacy: "Chính sách bảo mật",
    internal: "Đăng nhập nội bộ",
  },
  contact: {
    title: "Liên hệ",
    // H1 trang /contact cố định trong code: ô heading của Contact không có đường sửa
    // nào trên Portal/API, mà H1 phải khớp với bản HTML dựng sẵn cho bot (mục N3).
    pageTitle: "Liên hệ Bee Z Production tại Hà Nội",
    // Phụ đề dưới H1 (đợt AP, 30/12/2026, mục K2, Hoàn chốt câu H4): bản cũ lấy
    // `subheading` của bản ghi Contact ("Bạn có dự án trong đầu?…"), Portal không có
    // chỗ sửa, mà trang trước vừa nói có ekip ở TP.HCM. Cố định trong code như H1.
    phuDe: "Văn phòng ở Hà Nội, có ekip tại TP. Hồ Chí Minh (Sài Gòn). Kể về dự án của bạn, Bee Z sẽ liên hệ lại.",
    intro:
      "Cần hỏi về dịch vụ, báo giá hay bất cứ điều gì, cứ nhắn. Bee Z trả lời.",
    emailLabel: "Email",
    phoneLabel: "Điện thoại",
    // Nhãn trên số điện thoại to ở /contact (đợt AQ, mục M8).
    phoneZaloLabel: "Điện thoại · Zalo",
    locationLabel: "Địa điểm",
    workingHours: "Giờ làm việc",
    connectWithUs: "Theo dõi Bee Z",
    formTitle: "Gửi tin nhắn",
    sentTitle: "Đã gửi thành công!",
    sentDesc: "Chúng tôi sẽ phản hồi sớm nhất có thể.",
    sendAnother: "Gửi tin nhắn mới",
    nameLabel: "Họ và tên",
    namePlaceholder: "Tên của bạn",
    phoneFieldLabel: "Điện thoại",
    serviceLabel: "Dịch vụ quan tâm",
    servicePlaceholder: "Chọn dịch vụ",
    messageLabel: "Tin nhắn",
    messagePlaceholder: "Kể qua về dự án...",
    submit: "Gửi tin nhắn",
    // Kiểm form trước khi gửi (đợt V, mục C3). Máy chủ nhận "email HOẶC số
    // điện thoại", nên form nói đúng như vậy thay vì đánh dấu * riêng ô email.
    lienHeGoiY: "Điền email hoặc số điện thoại, ít nhất một ô.",
    loiTen: "Cho Bee Z biết tên bạn.",
    loiLoiNhan: "Kể qua về dự án để Bee Z báo giá sát hơn.",
    loiLienHe: "Điền email hoặc số điện thoại để Bee Z liên hệ lại.",
    loiEmail: "Email chưa đúng dạng, ví dụ ten@congty.com.",
    loiSdt: "Số điện thoại chưa đủ số.",
    loiGui: "Chưa gửi được. Bạn thử lại, hoặc gọi thẳng {so}.",
    phonePlaceholder: "09xx xxx xxx",
  },
  service: {
    // Bộ số Hoàn chốt 19/08/2026, dùng CHUNG cho cả web: 9 năm · 800+ dự án
    // · 400+ thương hiệu · 1 tỷ+ lượt xem (`stats` cuối khối này + `stats` của
    // dịch vụ trong Portal → Dịch vụ; đổi một chỗ thì đổi cả chỗ kia).
    // Badge kinh nghiệm đầu trang dịch vụ ("9 năm…", rồi "Quay phim từ 2019…")
    // đã BỎ HẲN: phiếu Y 07/12/2026, Hoàn ghi "bỏ cái badge này đi". Đừng gắn lại.
    // Dòng vàng dưới tên dịch vụ trong H1. Câu chung, chỉ dùng khi mảng nào đó
    // chưa có câu riêng ở `heroAccentByTag`.
    heroAccent: "Sản xuất video",
    /**
     * Câu riêng cho từng mảng, tra theo `tag` của dịch vụ.
     *
     * VÌ SAO PHẢI RIÊNG: H1 là tín hiệu mạnh nhất của một trang. Trước đây cả
     * sáu trang dịch vụ đều kết thúc H1 bằng đúng một câu "Sản xuất video", nên
     * một nửa H1 giống hệt nhau — làm loãng đúng thứ cần sắc nét. Riêng trang
     * cưới còn sai nghĩa: chụp ảnh cưới không phải "sản xuất video".
     *
     * Thêm mảng mới mà quên khai ở đây thì tự lùi về câu chung, không vỡ trang.
     */
    // "Hà\u00a0Nội": dấu cách không ngắt, để điện thoại không bẻ dòng giữa "Hà" và "Nội".
    heroAccentByTag: {
      TVC: "Phim quảng cáo tại Hà\u00a0Nội & TP.HCM",
      "F&B": "Chụp món ăn, video sản phẩm tại Hà\u00a0Nội & TP.HCM",
      LOOKBOOK: "Lookbook, campaign tại Hà\u00a0Nội & TP.HCM",
      SHORT: "Video TikTok, Reels tại Hà\u00a0Nội & TP.HCM",
      EVENT: "Hội nghị, ra\u00a0mắt, concert tại Hà\u00a0Nội & TP.HCM",
      WEDDING: "Phóng sự cưới, pre-wedding tại Hà\u00a0Nội & TP.HCM",
    } as Record<string, string>,
    heroTagline:
      "Talking head, motion graphics, meme và video bắt trend, làm cho mọi ngành hàng.",
    startProject: "Nhận báo giá",
    xemBangGiaCuoi: "Xem bảng giá cưới",
    viewWork: "Xem dự án",
    faqTitle: "Câu hỏi thường gặp",
    showcaseTitle: "Thư viện video",
    showcaseSubtitle: "Một số dự án Bee Z đã làm",
    // {ten} = tên mảng dịch vụ viết thường, ví dụ "sản xuất tvc".
    showcaseSubtitleOf: "Một số dự án {ten} Bee Z đã làm",
    featuredBadge: "Nổi bật",
    ctaTitle: "Có dự án cần làm?",
    ctaSubtitle: "Gửi brief cho Bee Z, nhận đề xuất và báo giá trong 2–3 ngày làm việc.",
    ctaButton: "Nhận báo giá",
    // Lời kêu gọi riêng từng mảng, khoá theo slug. Trước đây mọi trang (kể cả
    // TVC, cưới) đều kết bằng câu của trang nội dung ngắn vì dùng chung một khoá.
    ctaTitleBySlug: {
      "san-xuat-tvc": "Có TVC cần sản xuất?",
      "do-an-thuc-uong-f-b": "Cần ảnh và video cho món ăn, sản phẩm?",
      "lookbook-thoi-trang": "Sắp ra bộ sưu tập mới?",
      "noi-dung-dang-ngan": "Bắt đầu làm nội dung ngắn?",
      "quay-phim-chup-anh-su-kien": "Sắp có sự kiện cần ghi hình?",
      "quay-phim-chup-anh-cuoi": "Sắp tổ chức đám cưới?",
    } as Record<string, string>,
    // Câu dưới lời kêu gọi, riêng từng mảng (đợt V, mục C6). Khớp lời hứa trong
    // bài: sự kiện báo giá trong ngày; cưới thì gọi lại xác nhận lịch.
    ctaSubtitleBySlug: {
      "quay-phim-chup-anh-su-kien": "Gửi ngày giờ, địa điểm, số máy — nhận báo giá trong ngày.",
      "quay-phim-chup-anh-cuoi": "Gửi ngày cưới và địa điểm, Bee Z Wedding Film gọi lại xác nhận lịch.",
    } as Record<string, string>,
    highlights: [
      {
        title: "Talking Head",
        desc: "Chuyên gia nói trước ống kính, kèm đồ hoạ chuyển động.",
      },
      {
        title: "Nội dung bắt trend",
        desc: "Meme, nhạc đang hot, format đang viral.",
      },
      {
        title: "Đa nền tảng",
        desc: "TikTok, YouTube Shorts, Facebook & Instagram Reels.",
      },
    ],
    stats: [
      { value: "800+", label: "Dự án" },
      { value: "9", label: "Năm kinh nghiệm" },
      { value: "1 tỷ+", label: "Lượt xem" },
      { value: "4", label: "Nền tảng" },
    ],
  },
} as const;

export default vi;
