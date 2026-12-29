/**
 * Sinh dữ liệu có cấu trúc (JSON-LD) cho các trang public.
 *
 * Đây là "danh thiếp máy đọc được" của Bee Z: Google dùng để hiện kết quả giàu
 * thông tin (câu hỏi thường gặp nở ra, thông tin doanh nghiệp), còn các trợ lý
 * AI dùng để biết Bee Z là ai, làm gì, ở đâu khi có người hỏi.
 *
 * Nguyên tắc: chỉ khai báo thứ CÓ THẬT trong dữ liệu — thiếu thì bỏ trường đó đi,
 * không bịa. Khai sai còn hại hơn không khai.
 */

export const SITE_URL = "https://www.beezvn.com";

/** Bỏ các khoá rỗng để JSON-LD không chứa trường trống. */
function compact<T extends Record<string, unknown>>(obj: T): T {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ""),
  ) as T;
}

/*
 * Khối "Bee Z là ai" (ProfessionalService, "@id": `${SITE_URL}/#organization`)
 * KHÔNG dựng ở đây nữa: nó nằm tĩnh trong front-end/index.html từ 24/11/2026 để
 * có một nguồn duy nhất, có sẵn trong HTML thô. Các khối dưới chỉ trỏ tới nó.
 */

/*
 * Khối WebSite (tên web trên kết quả Google) cũng đã chuyển vào index.html,
 * 07/12/2026 đợt Z mục Z4, cùng lý do: một nguồn, có sẵn trong HTML thô.
 */

/**
 * Nơi Bee Z nhận việc — PHẢI giống hệt `areaServed` của khối doanh nghiệp trong
 * index.html và `VUNG_PHUC_VU` trong scripts/prerender-meta.mjs (đợt AH,
 * 13/12/2026). Trước đó các khối Service chỉ khai "Vietnam", trong khi đo AI
 * 10/12 cho thấy câu hỏi "quay sự kiện TP.HCM" chưa lần nào nhắc Bee Z.
 */
export const VUNG_PHUC_VU = [
  { "@type": "City", name: "Hà Nội" },
  { "@type": "City", name: "Thành phố Hồ Chí Minh" },
  { "@type": "Country", name: "Việt Nam" },
];

/**
 * Người đứng tên bài viết (đợt AH). "@id" trùng với `founder` trong index.html
 * để máy hiểu đây là cùng một người; `url` trỏ trang Về Bee Z, nơi kể về Hoàn.
 * Giống hệt `TAC_GIA` trong scripts/prerender-meta.mjs.
 */
export const TAC_GIA = {
  "@type": "Person",
  "@id": `${SITE_URL}/#nguyen-hoan`,
  name: "Nguyễn Hoàn",
  jobTitle: "Founder",
  url: `${SITE_URL}/ve-bee-z`,
  worksFor: { "@id": `${SITE_URL}/#organization` },
};

/**
 * Giá thấp nhất của mảng sự kiện (VND, chưa VAT) — dòng "Chụp ảnh: Từ 5.000.000đ
 * một buổi" và "Quay 1 máy: 5.000.000đ một buổi" có trên cả 5 trang /su-kien.
 * Đợt AP (30/12/2026, mục W3): trước đó máy chỉ đọc được `priceRange` "Từ
 * 50.000.000 ₫ (TVC)" của khối công ty, nên AI có thể đáp "quay sự kiện ở Bee Z
 * từ 50 triệu". PHẢI giống hệt GIA_TU_SU_KIEN trong scripts/prerender-meta.mjs.
 */
export const GIA_TU_SU_KIEN = 5_000_000;

/** Khối giá cho máy đọc: chỉ khai mức thấp nhất có thật trên trang. */
function giaTuSchema(giaTu: number) {
  return {
    "@type": "AggregateOffer",
    priceCurrency: "VND",
    lowPrice: giaTu,
    priceSpecification: { "@type": "UnitPriceSpecification", valueAddedTaxIncluded: false },
  };
}

/** Một dịch vụ cụ thể (trang /service/:id). `giaTu` chỉ truyền khi trang có ghi giá. */
export function serviceSchema(input: { name: string; description: string; path: string; image?: string; giaTu?: number }) {
  return compact({
    "@context": "https://schema.org",
    "@type": "Service",
    name: input.name,
    description: input.description,
    url: `${SITE_URL}${input.path}`,
    image: input.image,
    provider: { "@id": `${SITE_URL}/#organization` },
    areaServed: VUNG_PHUC_VU,
    offers: input.giaTu ? giaTuSchema(input.giaTu) : undefined,
  });
}

/**
 * Câu hỏi thường gặp — Google có thể hiện trực tiếp trong kết quả tìm kiếm, và
 * AI hay trích đúng dạng hỏi-đáp này. Dữ liệu lấy từ FAQ đã nhập trong portal.
 */
export function faqSchema(faqs: { question: string; answer: string }[]) {
  const usable = faqs.filter((f) => f.question?.trim() && f.answer?.trim());
  if (usable.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: usable.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

/** Đường dẫn phân cấp, giúp Google hiện "Trang chủ › Dịch vụ › …". */
export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}
