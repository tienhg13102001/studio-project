import { Router } from "express";
import { Service } from "../models/Service.ts";
import { Project } from "../models/Project.ts";
import { BaiViet } from "../models/BaiViet.ts";

/**
 * Sinh sitemap.xml từ dữ liệu thật.
 *
 * Bản tĩnh trước đây chỉ liệt kê vài trang cố định, nên 6 trang dịch vụ — nội
 * dung giá trị nhất của website — không hề được khai báo với máy tìm kiếm.
 * Sinh động thì thêm/xoá dịch vụ trong portal là sitemap tự cập nhật, không ai
 * phải nhớ sửa file.
 *
 * Từng dự án cũng được khai. Bản dựng đã sinh sẵn cho mỗi dự án một trang HTML
 * có tiêu đề, mô tả và ảnh riêng (`front-end/scripts/prerender-meta.mjs`), nhưng
 * chúng chỉ tới được máy tìm kiếm qua đường lần theo link trong trang dịch vụ —
 * mà nội dung dự án lại nằm sau một cú bấm, nên rất dễ bị bỏ sót. Khai thẳng ra
 * đây là cách chắc chắn nhất để chúng được lập chỉ mục.
 *
 * KHÔNG liệt kê /portal: công cụ nội bộ cần đăng nhập (robots.txt cũng đã chặn).
 * (/bao-gia và /hop-dong đã gỡ hẳn khỏi web.)
 */

const router = Router();

const SITE = "https://www.beezvn.com";

/**
 * `cap`: trang có bản tiếng Anh (đợt J, 25/11/2026) — khai thêm cặp
 * xhtml:link hreflang vi/en/x-default, khớp thẻ trong HTML (Seo.tsx và
 * scripts/prerender-meta.mjs). Bài viết: chỉ 3 cặp Việt ↔ Anh cùng nội dung có cap
 * (CAP_BAI_VIET, đợt AP 30/12/2026), các bài còn lại không có. /bang-gia-psc/ có
 * bản Anh /en/bang-gia-psc/ từ đợt U (03/12/2026) — cặp hreflang khớp thẻ trong chính HTML.
 * /bang-gia và /en/bang-gia đã gỡ khỏi sitemap 03/12/2026 (ẩn khỏi web, chỉ gửi link riêng).
 */
/** `lastmodEn`: ngày riêng cho bản /en khi chỉ bản Anh đổi chữ (haiBan dùng). Không ghi ra XML. */
type Entry = { loc: string; changefreq: string; priority: string; lastmod?: string; lastmodEn?: string; cap?: { vi: string; en: string } };

/** Đường Việt → đường Anh. */
const sangEn = (p: string) => (p === "/" ? "/en" : `/en${p}`);
/** Những trang tĩnh có bản Anh. */
const TINH_CO_BAN_ANH = new Set([
  "/", "/service", "/portfolio", "/team", "/contact", "/chinh-sach-bao-mat",
  // Bảng giá cưới: bản Anh dựng lúc build (scripts/dien-chu-bang-gia-psc.mjs), đợt U 03/12/2026.
  "/bang-gia-psc/", "/bang-gia-psc/bao-gia.html",
  // Trang theo loại sự kiện: bản Anh /en/su-kien/<loai> từ đợt AK (15/12/2026).
  "/su-kien/hoi-nghi", "/su-kien/concert", "/su-kien/ra-mat-san-pham", "/su-kien/livestream", "/su-kien/le-ky-niem",
]);

/**
 * Ngày sửa chữ gần nhất của 5 trang /su-kien (lastmod trong sitemap, đợt AK).
 * Chữ nằm trong front-end/src/data/trang-su-kien.json (+ -en.json) mà back-end
 * không đọc được (hai bản Docker dựng riêng), nên ghi tay: SỬA CHỮ TRANG NÀO
 * Ở ĐÓ THÌ ĐỔI NGÀY NÀY. Ngày sai còn hại hơn không có ngày — Google thôi tin lastmod.
 * Đợt AO (29/12/2026): cả 5 trang thêm "TP. Hồ Chí Minh (Sài Gòn)"; /su-kien/ra-mat-san-pham thêm thẻ dự án Maserati.
 * Đợt AP (30/12/2026): cả 5 trang thêm bài TP.HCM vào khối "Đọc thêm", 2 trang rút mô tả.
 * ĐỔI THÀNH NGÀY ĐẨY nếu đợt AP không đẩy trong ngày 30/12.
 */
const NGAY_SUA_TRANG_SU_KIEN = "2026-12-30";
/**
 * Bản /en của 5 trang đó đổi riêng (đợt AL, 23/12/2026: khối "Read more" hiện bài
 * tiếng Anh; đợt AN, 28/12/2026: thêm bài giá video-production-cost-vietnam-2026 vào
 * khối đó). Bản Việt không đổi chữ nên giữ ngày cũ, không báo Google sửa khống.
 */
// Đợt AP (30/12/2026): bản Anh cả 5 trang thêm "(Saigon)" — ĐỔI THÀNH NGÀY ĐẨY như trên.
const NGAY_SUA_TRANG_SU_KIEN_EN = "2026-12-30";

/**
 * Ngày sửa chữ trang chủ (/ và /en) — đợt AP (30/12/2026) thêm câu định nghĩa Bee Z
 * dưới khối dịch vụ. Trang chủ còn hiện dự án nên lastmod lấy ngày MUỘN HƠN giữa
 * ngày này và ngày sửa dự án mới nhất. Các trang tĩnh khác (team, contact…) chưa
 * biết ngày sửa chữ thật nên vẫn để trống — ngày đoán còn hại hơn không ngày.
 * ĐỔI THÀNH NGÀY ĐẨY nếu đợt AP không đẩy trong ngày 30/12.
 */
const NGAY_SUA_TRANG_CHU = "2026-12-30";

/**
 * Cặp bài Việt ↔ Anh cùng nội dung (đợt AP, W8): slug Việt → slug Anh. BẢN CHÉP của
 * front-end/src/data/cap-bai-viet.json (back-end không đọc được tệp front-end) —
 * sửa một chỗ thì sửa cả hai. Chỉ khai khi cả hai bài đang đăng.
 */
const CAP_BAI_VIET: Record<string, string> = {
  "quay-phim-chup-anh-su-kien-tphcm": "event-videography-photography-ho-chi-minh-city",
  "bang-gia-quay-phim-su-kien-ha-noi-2026": "event-videography-photography-prices-vietnam",
  "livestream-dai-hoi-co-dong": "agm-livestream-vietnam",
};

/**
 * Nhân đôi một mục thành hai bản Việt + Anh, cả hai mang cùng cặp `cap`.
 * Bản Anh ưu tiên thấp hơn một chút: khách chính của Bee Z tìm bằng tiếng Việt.
 */
function haiBan(e: Entry): Entry[] {
  const cap = { vi: e.loc, en: sangEn(e.loc) };
  return [
    { ...e, cap },
    { ...e, loc: cap.en, cap, lastmod: e.lastmodEn ?? e.lastmod, priority: (Math.max(0.1, Number(e.priority) - 0.1)).toFixed(1) },
  ];
}

const STATIC: Entry[] = [
  { loc: "/", changefreq: "weekly", priority: "1.0" },
  { loc: "/service", changefreq: "weekly", priority: "0.9" },
  { loc: "/portfolio", changefreq: "weekly", priority: "0.9" },
  { loc: "/team", changefreq: "monthly", priority: "0.8" },
  // Hai trang bảng giá là file tĩnh nằm trong front-end/public/, nginx phục vụ
  // thẳng — React không có route nào cho chúng. Vẫn phải khai ở đây vì sitemap
  // sinh từ backend chứ không đọc thư mục, nên trang tĩnh không tự vào được.
  //
  // /bang-gia-psc (bảng giá cưới Bee Z Wedding Film): 18/11–24/11/2026 để noindex
  // và không khai; từ 24/11 mở lại (xem dòng bên dưới).
  // /bang-gia KHÔNG còn ở đây (03/12/2026): Hoàn ẩn bảng giá sản xuất khỏi web, trang
  // mang noindex và chỉ gửi link riêng. Khai trong sitemap mà trang noindex là hai tín
  // hiệu ngược nhau — Search Console sẽ báo lỗi.
  // 24/11/2026 Hoàn chốt mở lại cho Google: đã bỏ noindex ở index.html và
  // bao-gia.html (trang cảm ơn xac-nhan.html vẫn noindex, không khai ở đây).
  // Có dấu "/" cuối vì nginx chuyển /bang-gia-psc → /bang-gia-psc/.
  { loc: "/bang-gia-psc/", changefreq: "monthly", priority: "0.7" },
  { loc: "/bang-gia-psc/bao-gia.html", changefreq: "monthly", priority: "0.5" },
  { loc: "/contact", changefreq: "monthly", priority: "0.7" },
  { loc: "/chinh-sach-bao-mat", changefreq: "yearly", priority: "0.3" },
  // Trang theo loại sự kiện (đợt X, 06/12/2026; bản Anh + lastmod từ đợt AK,
  // 15/12/2026 — có trong TINH_CO_BAN_ANH ở trên). Danh sách PHẢI KHỚP khoá trong
  // front-end/src/data/trang-su-kien.json (back-end không đọc được tệp của front-end)
  // và map $la_trang_spa trong nginx.conf.
  { loc: "/su-kien/hoi-nghi", changefreq: "monthly", priority: "0.8", lastmod: NGAY_SUA_TRANG_SU_KIEN, lastmodEn: NGAY_SUA_TRANG_SU_KIEN_EN },
  { loc: "/su-kien/concert", changefreq: "monthly", priority: "0.8", lastmod: NGAY_SUA_TRANG_SU_KIEN, lastmodEn: NGAY_SUA_TRANG_SU_KIEN_EN },
  { loc: "/su-kien/ra-mat-san-pham", changefreq: "monthly", priority: "0.8", lastmod: NGAY_SUA_TRANG_SU_KIEN, lastmodEn: NGAY_SUA_TRANG_SU_KIEN_EN },
  { loc: "/su-kien/livestream", changefreq: "monthly", priority: "0.8", lastmod: NGAY_SUA_TRANG_SU_KIEN, lastmodEn: NGAY_SUA_TRANG_SU_KIEN_EN },
  { loc: "/su-kien/le-ky-niem", changefreq: "monthly", priority: "0.8", lastmod: NGAY_SUA_TRANG_SU_KIEN, lastmodEn: NGAY_SUA_TRANG_SU_KIEN_EN },
  // Trang Về Bee Z (đợt Y, 06/12/2026), chỉ tiếng Việt.
  { loc: "/ve-bee-z", changefreq: "monthly", priority: "0.7" },
];

/** Chỉ lấy phần ngày (YYYY-MM-DD) — đủ chi tiết cho sitemap. */
const day = (d?: Date | null) => (d ? new Date(d).toISOString().slice(0, 10) : undefined);

const escapeXml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function toXml(entries: Entry[]): string {
  const urls = entries
    .map((e) => {
      const lastmod = e.lastmod ? `\n    <lastmod>${e.lastmod}</lastmod>` : "";
      const alt = e.cap
        ? [
            ["vi", e.cap.vi],
            ["en", e.cap.en],
            ["x-default", e.cap.vi],
          ]
            .map(([l, p]) => `\n    <xhtml:link rel="alternate" hreflang="${l}" href="${escapeXml(SITE + p)}"/>`)
            .join("")
        : "";
      return `  <url>
    <loc>${escapeXml(SITE + e.loc)}</loc>${alt}${lastmod}
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`;
}

router.get("/", async (_req, res, next) => {
  try {
    const [services, projects, baiViet] = await Promise.all([
      Service.find().select("_id slug updatedAt").lean(),
      Project.find().select("slug service updatedAt").lean(),
      // Chỉ bài đã đăng; bản nháp không bao giờ lộ ra sitemap.
      BaiViet.find({ trangThai: "dang", ngayDang: { $ne: null, $lte: new Date() } })
        .select("slug ngonNgu updatedAt")
        .sort({ ngayDang: -1 })
        .lean(),
    ]);

    // Bài tiếng Anh (đợt AC) ở /en/articles/<slug>, không có bản Việt nên không
    // khai cặp hreflang, và không tính vào danh sách /bai-viet.
    const baiAnh = baiViet.filter((b) => (b as { ngonNgu?: string }).ngonNgu === "en");
    const baiVietChiViet = baiViet.filter((b) => (b as { ngonNgu?: string }).ngonNgu !== "en");
    const slugViet = new Set(baiVietChiViet.map((b) => (b as { slug: string }).slug));
    const slugAnh = new Set(baiAnh.map((b) => (b as { slug: string }).slug));
    // Cặp chỉ khai khi CẢ HAI bài đang đăng — cặp trỏ sang trang 404 thì Google bỏ cả cặp.
    const capBai = (viSlug?: string) => {
      const enSlug = viSlug ? CAP_BAI_VIET[viSlug] : undefined;
      return viSlug && enSlug && slugViet.has(viSlug) && slugAnh.has(enSlug)
        ? { vi: `/bai-viet/${viSlug}`, en: `/en/articles/${enSlug}` }
        : undefined;
    };

    // Ngày sửa gần nhất của bất kỳ dự án nào — dùng cho trang portfolio.
    const latestProject = projects
      .map((p) => (p as { updatedAt?: Date }).updatedAt)
      .filter(Boolean)
      .sort((a, b) => new Date(b as Date).getTime() - new Date(a as Date).getTime())[0];

    /**
     * CHỈ khai dự án nào còn dịch vụ cha còn sống.
     *
     * Đường dẫn dự án là /service/<dịch-vụ>/<dự-án>, nên dịch vụ bị xoá là cả
     * đường dẫn hỏng theo. Khai một địa chỉ trả về 404 cho máy tìm kiếm còn hại
     * hơn là không khai — nó làm giảm độ tin của cả sitemap. Lọc trước cho chắc,
     * không đoán.
     */
    const liveServices = new Set(services.map((s) => String(s._id)));
    const projectEntries = (
      projects as { _id: unknown; slug?: string; service?: unknown; updatedAt?: Date }[]
    ).flatMap((p) => {
      const serviceId = p.service ? String(p.service) : "";
      if (!liveServices.has(serviceId)) return [];
      // Chưa có tên đường dẫn thì bỏ qua thay vì khai địa chỉ mã cũ: mã cũ giờ
      // chỉ còn là lối chuyển hướng, khai nó ra là mời máy tìm kiếm đi đường vòng.
      if (!p.slug) return [];
      return [
        {
          loc: `/du-an/${p.slug}`,
          // Dự án đã đăng thì gần như không sửa nữa — khai đúng để máy tìm kiếm
          // dồn lượt quét vào những trang thật sự hay đổi.
          changefreq: "yearly",
          // Thấp hơn trang dịch vụ (0.8): dự án là dẫn chứng, dịch vụ mới là
          // trang khách tìm kiếm để đặt hàng.
          priority: "0.6",
          lastmod: day(p.updatedAt),
        },
      ];
    });

    const entries: Entry[] = [
      ...STATIC.map((e) => {
        if (e.loc === "/portfolio") return { ...e, lastmod: day(latestProject as Date) };
        if (e.loc === "/") {
          const duAn = day(latestProject as Date);
          return { ...e, lastmod: duAn && duAn > NGAY_SUA_TRANG_CHU ? duAn : NGAY_SUA_TRANG_CHU };
        }
        return e;
      }).flatMap((e) => (TINH_CO_BAN_ANH.has(e.loc) ? haiBan(e) : [e])),
      // Ưu tiên tên đường dẫn; mã cũ chỉ dùng khi chưa kịp điền tên, để sitemap
      // không bao giờ rỗng dù việc điền tên có trục trặc.
      ...services.flatMap((s) =>
        haiBan({
          loc: `/service/${(s as { slug?: string }).slug || String(s._id)}`,
          changefreq: "monthly",
          priority: "0.8",
          lastmod: day((s as { updatedAt?: Date }).updatedAt),
        }),
      ),
      ...projectEntries.flatMap(haiBan),
      // Mục bài viết chỉ khai khi đã có bài — khai một trang danh sách rỗng là
      // mời Google lập chỉ mục một trang mỏng.
      ...(baiVietChiViet.length
        ? [
            {
              loc: "/bai-viet",
              changefreq: "weekly",
              priority: "0.6",
              lastmod: day((baiVietChiViet[0] as { updatedAt?: Date }).updatedAt),
            },
            ...baiVietChiViet.map((b) => ({
              loc: `/bai-viet/${(b as { slug: string }).slug}`,
              changefreq: "monthly",
              priority: "0.6",
              lastmod: day((b as { updatedAt?: Date }).updatedAt),
              cap: capBai((b as { slug: string }).slug),
            })),
          ]
        : []),
      ...baiAnh.map((b) => ({
        loc: `/en/articles/${(b as { slug: string }).slug}`,
        changefreq: "monthly",
        priority: "0.6",
        lastmod: day((b as { updatedAt?: Date }).updatedAt),
        cap: capBai(Object.keys(CAP_BAI_VIET).find((k) => CAP_BAI_VIET[k] === (b as { slug: string }).slug)),
      })),
    ];

    res.type("application/xml");
    // Cho phép lưu tạm 1 giờ: sitemap không cần tươi từng phút, mà cũng tránh
    // để máy tìm kiếm gọi liên tục vào cơ sở dữ liệu.
    res.set("Cache-Control", "public, max-age=3600");
    res.send(toXml(entries));
  } catch (e) {
    next(e);
  }
});

export default router;
