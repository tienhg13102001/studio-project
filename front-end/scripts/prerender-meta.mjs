import fs from "node:fs";
import path from "node:path";

/**
 * Sinh sẵn thẻ mô tả riêng cho từng trang, ghi ra `dist/<đường-dẫn>/index.html`.
 *
 * VÌ SAO CẦN: web dựng bằng JavaScript nên thẻ tiêu đề/mô tả chỉ được đặt SAU
 * khi trình duyệt chạy xong mã. Máy tìm kiếm và trình quét link của Facebook/Zalo
 * không chờ điều đó, nên trước đây mọi đường dẫn đều trả về đúng một bản HTML của
 * trang chủ — tệ nhất là thẻ `canonical` trỏ hết về trang chủ, tức là tự khai báo
 * rằng /service, /portfolio, /contact chỉ là bản trùng lặp và không đáng xếp hạng.
 *
 * nginx đã có `try_files $uri $uri/ /index.html`, nên chỉ cần tồn tại
 * `dist/service/index.html` là nó tự phục vụ file đó — không phải sửa cấu hình.
 *
 * Đây KHÔNG phải dựng sẵn toàn bộ nội dung (thân trang vẫn rỗng cho tới khi mã
 * chạy). Nó chỉ sửa dứt điểm phần thẻ mô tả — bước tiếp theo nếu muốn máy đọc
 * được cả nội dung là chuyển sang dựng tĩnh khi xuất bản.
 */

import { Marked } from "marked";
import { chanTrang, khoiLienKet, khoiNoiDung, khoiTrang } from "./lien-ket-noi-bo.mjs";
import { dienChuBangGiaPsc } from "./dien-chu-bang-gia-psc.mjs";
import { dungBangGiaEn } from "./dich-bang-gia-en.mjs";

/**
 * Dòng vàng dưới tên dịch vụ — PHẢI KHỚP `service.heroAccentByTag` trong
 * src/i18n/locales/vi.ts. Trang thật vẽ H1 = tên + dòng vàng, nên bản dựng sẵn
 * cho bot cũng phải có đủ cả hai, không thì Google thấy một H1, khách thấy H1 khác.
 */
// Phải khớp từng ký tự với heroAccentByTag trong vi.ts (kể cả dấu cách không ngắt \u00a0).
const DONG_VANG = {
  TVC: "Phim quảng cáo tại Hà\u00a0Nội & TP.HCM",
  "F&B": "Chụp món ăn, video sản phẩm tại Hà\u00a0Nội & TP.HCM",
  LOOKBOOK: "Lookbook, campaign tại Hà\u00a0Nội & TP.HCM",
  SHORT: "Video TikTok, Reels tại Hà\u00a0Nội & TP.HCM",
  EVENT: "Hội nghị, ra\u00a0mắt, concert tại Hà\u00a0Nội & TP.HCM",
  WEDDING: "Phóng sự cưới, pre-wedding tại Hà\u00a0Nội & TP.HCM",
};
// Bản Anh — PHẢI KHỚP `service.heroAccentByTag` trong src/i18n/locales/en.ts.
const DONG_VANG_EN = {
  TVC: "Brand commercials in Hanoi\u00a0& HCMC",
  "F&B": "Food & product on camera in Hanoi\u00a0& HCMC",
  LOOKBOOK: "Fashion lookbooks & campaigns in Hanoi\u00a0& HCMC",
  SHORT: "Short-form for social in Hanoi\u00a0& HCMC",
  EVENT: "Events & concerts in Hanoi\u00a0& HCMC",
  WEDDING: "Wedding photos and film in Hanoi\u00a0& HCMC",
};


const SITE = "https://www.beezvn.com";
const DIST = path.resolve(process.cwd(), "dist");
const SUFFIX = " — Bee Z Production";

/**
 * Dữ liệu 5 trang /su-kien (src/data/trang-su-kien.json). Đọc ở đầu tệp vì trang
 * dịch vụ Sự kiện (detailRoutes, chạy trước khối dựng /su-kien) cũng dùng câu số
 * liệu chung `_uyTin` / `_uyTinEn` (đợt AJ, 14/12/2026).
 */
const DU_LIEU_SU_KIEN = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), "src/data/trang-su-kien.json"), "utf8"),
);
// Bản Anh của 5 trang /su-kien (đợt AK, 15/12/2026): chỉ phần chữ, cùng khoá.
const DU_LIEU_SU_KIEN_EN = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), "src/data/trang-su-kien-en.json"), "utf8"),
);
const SLUG_DICH_VU_SU_KIEN = "quay-phim-chup-anh-su-kien";

/**
 * Ô số liệu của dịch vụ thành một câu chữ: "200+ Sự kiện đã ghi hình · 2h Ảnh nóng…".
 * Trên trang, các ô này là số đếm dần (CountUp) — bot AI không chạy JS nên không
 * đọc được như một câu (đợt AJ, đề xuất B1). Bản Anh đổi đơn vị như ServicePage.tsx.
 */
function soLieuChu(stats, L) {
  const o = (stats ?? [])
    .map((x) => {
      const v = String(x.value ?? "").trim();
      const so = L === "en" ? v.replace(/\s*tỷ/gi, "B").replace(/\s*triệu/gi, "M").replace(/\s*nghìn/gi, "K") : v;
      return [so, (x.label?.[L] || x.label?.vi || "").trim()].filter(Boolean).join(" ");
    })
    .filter(Boolean);
  return o.length ? o.join(" · ") + "." : "";
}

/**
 * Dòng "Cập nhật …" của bài viết (đợt AJ, đề xuất B3). GIỐNG HỆT ngayCapNhat trong
 * src/lib/baiViet.ts — sửa một chỗ thì sửa cả hai. Tính theo giờ VN: máy dựng chạy
 * giờ UTC, bài sửa lúc 23h giờ VN mà tính theo UTC là lùi một ngày.
 */
const THANG_ANH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function ngayGioVn(iso) {
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return null;
  const p = {};
  for (const x of new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(t))
    p[x.type] = x.value;
  return { y: Number(p.year), m: Number(p.month), d: Number(p.day) };
}
function ngayCapNhat(ngayDang, ngaySua, en) {
  const sua = ngaySua ? ngayGioVn(ngaySua) : null;
  if (!sua) return "";
  const dang = ngayDang ? ngayGioVn(ngayDang) : null;
  const so = (x) => x.y * 10000 + x.m * 100 + x.d;
  if (dang && so(sua) <= so(dang)) return "";
  return en ? `Updated ${sua.d} ${THANG_ANH[sua.m - 1]} ${sua.y}` : `Cập nhật ${sua.d} tháng ${sua.m}, ${sua.y}`;
}

/**
 * BẢN TIẾNG ANH Ở /en (đợt J, 25/11/2026).
 *
 * Mỗi trang có bản Anh được dựng thêm một tệp ở dist/en/<đường-dẫn>/index.html,
 * mang <html lang="en">, chữ Anh, canonical về chính nó, và cả hai bản cùng khai
 * cặp hreflang vi ↔ en (+ x-default = Việt). Bài viết chỉ có tiếng Việt nên không
 * có bản Anh. /bang-gia (tệp tĩnh) có bản Anh dựng riêng ở cuối tệp này bằng
 * dich-bang-gia-en.mjs (đợt Q, 02/12/2026). Cách khai PHẢI khớp src/components/Seo.tsx.
 */
const TU = {
  vi: { home: "Trang chủ", dichVu: "Dịch vụ", locale: "vi_VN", khac: "en_US" },
  en: { home: "Home", dichVu: "Services", locale: "en_US", khac: "vi_VN" },
};
const sangEn = (p) => (p === "/" ? "/en" : `/en${p}`);
/** Ba thẻ hreflang cho một cặp trang. */
const theHreflang = (vi, en) =>
  `    <link rel="alternate" hreflang="vi" href="${SITE}${vi}" />\n` +
  `    <link rel="alternate" hreflang="en" href="${SITE}${en}" />\n` +
  `    <link rel="alternate" hreflang="x-default" href="${SITE}${vi}" />\n`;

/**
 * Nguồn dữ liệu cho các trang chi tiết (dịch vụ, dự án).
 *
 * Gọi thẳng API đang chạy thật: lúc dựng ảnh Docker không có cơ sở dữ liệu,
 * nhưng có mạng. Đổi được qua biến môi trường để chạy thử với máy chủ khác.
 */
const API = process.env.PRERENDER_API_URL ?? `${SITE}/api`;
/** Chờ tối đa ngần này rồi bỏ cuộc — không để bản dựng treo vì API chậm. */
const API_TIMEOUT_MS = Number(process.env.PRERENDER_TIMEOUT_MS ?? 20000);

/**
 * Tiêu đề + mô tả các trang tĩnh lấy từ src/data/seo-trang-tinh.json — cùng tệp
 * mà component Seo dùng lúc chạy JavaScript, nên hai bản không còn lệch nhau.
 */
const SEO_TINH = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), "src/data/seo-trang-tinh.json"), "utf8"),
);
const TRANG_TINH = ["/service", "/portfolio", "/team", "/contact", "/chinh-sach-bao-mat"];
const ROUTES = TRANG_TINH.map((p) => ({
  path: p,
  title: SEO_TINH[p].title,
  description: SEO_TINH[p].description,
  loai: "tinh",
  lang: "vi",
  cap: { vi: p, en: sangEn(p) },
}));
const ROUTES_EN = TRANG_TINH.map((p) => ({
  path: sangEn(p),
  title: SEO_TINH.en[p].title,
  description: SEO_TINH.en[p].description,
  loai: "tinh",
  lang: "en",
  cap: { vi: p, en: sangEn(p) },
}));

/** Thoát ký tự đặc biệt để nội dung không phá cấu trúc HTML. */
const esc = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

let warnings = 0;

/**
 * Markdown → HTML cho bài viết. GIỐNG HỆT src/lib/baiViet.ts (chặn HTML thô,
 * bỏ link javascript:, bỏ chú thích <!-- -->). Sửa một chỗ thì sửa cả hai.
 */
// Đợt V (04/12/2026): mục ## có id (mục lục, link "#…"), ô bảng mang tên cột
// (data-label, để điện thoại xếp thành thẻ), số di động thành link gọi.
const tenNeo = (chu) =>
  chu
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "muc";
let neoDaDung = new Map();
const neoMoi = (chu) => {
  const goc = tenNeo(chu);
  const n = (neoDaDung.get(goc) ?? 0) + 1;
  neoDaDung.set(goc, n);
  return n === 1 ? goc : `${goc}-${n}`;
};
const chuONhan = (s) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "").trim();
const SO_DI_DONG = /(?<!\d|\d[.,])0[35789]\d(?:[ .]?\d){7}(?!\d|[.,]\d)/g;
// Link gọi kèm mã nước +84 (đợt AP, K3) — khớp lienKetGoi trong src/lib/soDienThoai.ts.
const lienKetGoi = (so) => {
  const tron = so.replace(/\D/g, "");
  return /^0\d{9}$/.test(tron) ? `tel:+84${tron.slice(1)}` : `tel:${tron}`;
};
const soThanhLinkGoi = (html) =>
  html
    .split(/(<a\b[\s\S]*?<\/a>|<[^>]+>)/)
    .map((manh, i) => (i % 2 === 1 ? manh : manh.replace(SO_DI_DONG, (so) => `<a href="${lienKetGoi(so)}">${so}</a>`)))
    .join("");

const md = new Marked({
  gfm: true,
  renderer: {
    html({ text }) {
      return esc(text);
    },
    heading({ tokens, depth, text }) {
      const chu = this.parser.parseInline(tokens);
      return depth === 2 ? `<h2 id="${neoMoi(chuONhan(text))}">${chu}</h2>\n` : `<h${depth}>${chu}</h${depth}>\n`;
    },
    table({ header, rows }) {
      const nhan = header.map((o) => chuONhan(o.text));
      const canh = (a) => (a ? ` style="text-align:${a}"` : "");
      const dau = header.map((o) => `<th${canh(o.align)}>${this.parser.parseInline(o.tokens)}</th>`).join("");
      const than = rows
        .map((hang) => `<tr>${hang.map((o, i) => `<td data-label="${esc(nhan[i] ?? "")}"${canh(o.align)}>${this.parser.parseInline(o.tokens)}</td>`).join("")}</tr>`)
        .join("");
      return `<table><thead><tr>${dau}</tr></thead>${than ? `<tbody>${than}</tbody>` : ""}</table>\n`;
    },
    link({ href, title, tokens }) {
      const chu = this.parser.parseInline(tokens);
      if (!/^(https?:|mailto:|tel:|\/|#)/i.test(href)) return chu;
      const ngoai = /^https?:/i.test(href) && !/^https?:\/\/(www\.)?beezvn\.com/i.test(href);
      return `<a href="${esc(href)}"${title ? ` title="${esc(title)}"` : ""}${ngoai ? ' target="_blank" rel="noopener"' : ""}>${chu}</a>`;
    },
  },
});
const markdownSangHtml = (s) => {
  neoDaDung = new Map();
  return soThanhLinkGoi(md.parse(String(s ?? "").replace(/<!--[\s\S]*?-->/g, ""), { async: false }));
};

/**
 * Thay giá trị của một thẻ meta.
 *
 * CỐ Ý chỉ cảnh báo chứ không dừng: script này chạy trong bước dựng ảnh Docker,
 * nên nếu nó dừng vì không khớp mẫu thì cả lần triển khai bị chặn — hỏng nặng
 * hơn nhiều so với việc một trang thiếu thẻ mô tả. Mẫu cũng viết linh hoạt để
 * không phụ thuộc thứ tự thuộc tính (công cụ dựng có thể sắp lại khi rút gọn).
 */
function replaceMeta(html, attr, name, value, label) {
  const re = new RegExp(`(<meta\\b[^>]*\\b${attr}="${name}"[^>]*\\bcontent=")[^"]*(")`, "i");
  // Thay bằng HÀM, không bằng chuỗi: chuỗi thay thế hiểu "$1", "$&"… là lệnh chèn, nên mô tả có
  // "US$190" thành "US" + nhóm 1 + "90" và vỡ thẻ (bắt được ở đợt AL, 23/12/2026: bài tiếng Anh
  // có giá đô trong mô tả). Mọi chỗ chèn chữ động trong tệp này đều dùng hàm vì lý do đó.
  if (re.test(html)) return html.replace(re, (_, dau, cuoi) => `${dau}${esc(value)}${cuoi}`);

  // Trường hợp `content` đứng trước `name`/`property`.
  const reSwapped = new RegExp(`<meta\\b[^>]*\\bcontent="[^"]*"[^>]*\\b${attr}="${name}"[^>]*>`, "i");
  const m = html.match(reSwapped);
  if (m) return html.replace(m[0], () => m[0].replace(/content="[^"]*"/i, () => `content="${esc(value)}"`));

  console.warn(`  ! Bỏ qua ${label}: không tìm thấy trong dist/index.html`);
  warnings++;
  return html;
}

const indexPath = path.join(DIST, "index.html");
if (!fs.existsSync(indexPath)) {
  console.error("Chưa có dist/index.html — cần chạy `vite build` trước.");
  process.exit(1);
}
// Gỡ thẻ dữ liệu ghi sẵn (nếu có) khỏi bản gốc: lần chạy trước đã ghi dữ liệu
// TRANG CHỦ vào chính index.html, để sót thì mọi trang khác — kể cả _khung.html
// mà nginx trả cho Portal — mang theo dữ liệu trang chủ.
const base = boDuLieuSan(fs.readFileSync(indexPath, "utf8"));

/** Đưa đường dẫn ảnh đã lưu về dạng tuyệt đối — thẻ chia sẻ không nhận đường dẫn tương đối. */
function absUrl(value) {
  if (!value) return null;
  // Gom về đúng một tên miền: ảnh lưu trong cơ sở dữ liệu dùng bản không có
  // www, mà mọi khai báo khác của web đều là bản www. Để lệch thì trình quét
  // link phải đi thêm một chặng chuyển hướng mới lấy được ảnh.
  if (/^https?:\/\//i.test(value)) return value.replace(/^https?:\/\/(www\.)?beezvn\.com/i, SITE);
  return SITE + (value.startsWith("/api") ? value : `/api/public${value}`);
}

/**
 * Thẻ tải trước ảnh lớn đầu trang (đợt Z, mục Z5, Hoàn bấm "Làm" 07/12/2026).
 *
 * VÌ SAO: Lighthouse giả lập điện thoại trên web thật 07/12 — ở trang dịch vụ,
 * bài viết, dự án, ảnh lớn nhất màn đầu (LCP) chỉ được trình duyệt biết tới sau
 * khi tải xong JS rồi gọi API xong, trễ 2,1–2,4 giây. Dữ liệu ảnh ta có sẵn lúc
 * dựng, nên ghi luôn `<link rel="preload">` vào HTML để trình duyệt tải ảnh ngay.
 *
 * PHẢI KHỚP TỪNG CHỮ với thẻ <img> React vẽ (src, srcset, sizes), lệch là tải hai
 * lần — tệ hơn không làm:
 *   dich-vu  → ServicePage ảnh nền màn đầu: srcSetAnh(ảnh dịch vụ), sizes "100vw"
 *   du-an    → ProjectPage ảnh bìa / ảnh chờ của MediaPlayer: sizes "100vw"
 *   su-kien  → LoaiSuKienPage ảnh nền: sizes "100vw"
 *   bai-viet → BaiVietPage ảnh bìa: sizes "(min-width: 768px) 720px, 100vw"
 * `CO_ANH` và `srcSetAnh` chép từ src/lib/api.ts — đổi bên đó thì đổi cả ở đây.
 */
const CO_ANH = [320, 640, 960, 1280];
function srcSetAnh(url) {
  const m = url?.match(/\/api\/public\/uploads\/([^/?#]+\.(?:webp|jpe?g|png))$/i);
  return m ? CO_ANH.map((w) => `/api/anh/${w}/${m[1]} ${w}w`).join(", ") : "";
}
const CO_HIEN_ANH = {
  "dich-vu": "100vw",
  "du-an": "100vw",
  "su-kien": "100vw",
  "bai-viet": "(min-width: 768px) 720px, 100vw",
};
function theTaiTruocAnh(route) {
  const sizes = CO_HIEN_ANH[route.loai];
  const anh = absUrl(route.image);
  if (!sizes || !anh) return "";
  const ss = srcSetAnh(anh);
  const theoCo = ss ? ` imagesrcset="${esc(ss)}" imagesizes="${sizes}"` : "";
  return `<link rel="preload" as="image" href="${esc(anh)}"${theoCo} fetchpriority="high" />`;
}

/** Link tới trang một dự án, cho khối link nội bộ. `tien` = "" (Việt) hoặc "/en". */
function linkDuAn(p, tien) {
  return { path: `${tien}/du-an/${p.slug}`, title: (p.title || "").trim() };
}

/** Cắt mô tả cho vừa ô hiển thị của máy tìm kiếm, cắt ở ranh giới từ cho đỡ cụt. */
function trim(text, max = 158) {
  const s = String(text ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

/**
 * Dựng khối dữ liệu có cấu trúc cho từng trang và nhét thẳng vào HTML thô.
 *
 * VÌ SAO CẦN: trước đây HTML thô chỉ có khối `Organization` của cả web. Khối
 * `FAQPage` (12 câu hỏi trang TVC), `Service` và `BreadcrumbList` do React sinh
 * ra, tức là CHỈ CÓ SAU KHI CHẠY JAVASCRIPT. Google có chạy JS nhưng đó là lượt
 * quét thứ hai, chậm và không chắc — mà đây lại đúng là khối đáng giá nhất, cái
 * làm câu hỏi nở ra ngay trong kết quả tìm kiếm.
 *
 * Gắn `data-tra-truoc` để lúc React chạy còn biết đường gỡ bản này ra, tránh
 * một trang có hai khối giống hệt nhau (xem `src/components/Seo.tsx`).
 */
const SITE_NAME_LD = "Bee Z Production";

// Nơi nhận việc + người đứng tên bài (đợt AH, 13/12/2026). PHẢI giống hệt
// VUNG_PHUC_VU / TAC_GIA trong src/lib/structuredData.ts và areaServed / founder
// của khối doanh nghiệp trong index.html.
const VUNG_PHUC_VU = [
  { "@type": "City", name: "Hà Nội" },
  { "@type": "City", name: "Thành phố Hồ Chí Minh" },
  { "@type": "Country", name: "Việt Nam" },
];
// Giá thấp nhất của mảng sự kiện, khai `offers` cho trang /su-kien và trang dịch
// vụ Sự kiện (đợt AP, 30/12/2026, mục W3). PHẢI giống hệt GIA_TU_SU_KIEN và
// giaTuSchema trong src/lib/structuredData.ts — React thay khối này bằng khối của nó.
const GIA_TU_SU_KIEN = 5000000;
const giaTuSchema = (giaTu) => ({
  "@type": "AggregateOffer",
  priceCurrency: "VND",
  lowPrice: giaTu,
  priceSpecification: { "@type": "UnitPriceSpecification", valueAddedTaxIncluded: false },
});
const TAC_GIA = {
  "@type": "Person",
  "@id": `${SITE}/#nguyen-hoan`,
  name: "Nguyễn Hoàn",
  jobTitle: "Founder",
  url: `${SITE}/ve-bee-z`,
  worksFor: { "@id": `${SITE}/#organization` },
};

function duLieuCoCauTruc(route) {
  const khoi = [];
  const L = route.lang ?? "vi";
  const T = TU[L];
  const goc = L === "en" ? SITE + "/en" : SITE + "/";
  // Trang bản sao phải khai địa chỉ CHÍNH TẮC, không khai địa chỉ của chính nó
  // — nếu không thì mỗi bản sao lại tự nhận mình là một tác phẩm riêng.
  const url = SITE + (route.canonicalTo ?? route.path);

  if (route.loai === "dich-vu") {
    khoi.push({
      "@context": "https://schema.org",
      "@type": "Service",
      // Tên thật của dịch vụ, KHÔNG dùng tiêu đề SEO: khối này khai "Bee Z bán
      // dịch vụ gì", tên phải sạch chứ không phải một dòng nhồi từ khoá.
      name: route.tenThat ?? route.title,
      description: route.description,
      url,
      ...(absUrl(route.image) ? { image: absUrl(route.image) } : {}),
      provider: { "@id": `${SITE}/#organization` },
      areaServed: VUNG_PHUC_VU,
      ...(route.path.endsWith(`/service/${SLUG_DICH_VU_SU_KIEN}`) ? { offers: giaTuSchema(GIA_TU_SU_KIEN) } : {}),
    });
    khoi.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: T.home, item: goc },
        { "@type": "ListItem", position: 2, name: T.dichVu, item: SITE + (L === "en" ? "/en/service" : "/service") },
        { "@type": "ListItem", position: 3, name: route.title, item: url },
      ],
    });
    const faqs = (route.faqs ?? [])
      .map((f) => ({
        // Bản nào hỏi–đáp nấy, KHÔNG lùi sang ngôn ngữ kia: khối FAQ trộn hai
        // thứ tiếng thì không khớp chữ trên trang.
        q: (f.question?.[L] || "").trim(),
        a: (f.answer?.[L] || "").trim(),
      }))
      .filter((f) => f.q && f.a);
    if (faqs.length) {
      khoi.push({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      });
    }
  }

  if (route.loai === "du-an") {
    khoi.push({
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      name: route.tenThat ?? route.title,
      description: route.description,
      url,
      ...(absUrl(route.image) ? { image: absUrl(route.image) } : {}),
      creator: { "@id": `${SITE}/#organization` },
      inLanguage: L,
      // Bài case study đưa luôn vào dữ liệu có cấu trúc. Khối này sinh ra để
      // máy đọc nên không có chuyện bị coi là chữ giấu, và nó đứng được kể cả
      // khi Google chưa kịp chạy JavaScript.
      ...(route.caseStudy?.challenge?.[L]?.trim()
        ? { abstract: route.caseStudy.challenge[L].trim() }
        : {}),
    });
    khoi.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: T.home, item: goc },
        // Cấp 2 là MẢNG của dự án (khớp đường dẫn hiện trên ProjectPage).
        route.tenMang
          ? { "@type": "ListItem", position: 2, name: route.tenMang, item: SITE + route.dichVuPath }
          : { "@type": "ListItem", position: 2, name: "Portfolio", item: SITE + (L === "en" ? "/en/portfolio" : "/portfolio") },
        { "@type": "ListItem", position: 3, name: route.tenThat ?? route.title, item: url },
      ],
    });
    /*
     * Khai video cho Google (mục Video, kết quả có ảnh video). Ngày đăng đọc từ
     * TÊN TỆP (máy chủ đặt tên theo lúc tải lên: …-20260612_111328.mp4), chỉ
     * lấy ngày. Không đọc được thì không khai — không bịa ngày. Giống hệt
     * ngayDangVideo() trong src/lib/seoTrangTinh.ts.
     */
    const ngay = String(route.video ?? "").match(/(20\d{2})(\d{2})(\d{2})_\d{6}/);
    if (route.video && ngay) {
      khoi.push({
        "@context": "https://schema.org",
        "@type": "VideoObject",
        name: route.tenThat ?? route.title,
        description: route.description,
        ...(absUrl(route.image) ? { thumbnailUrl: absUrl(route.image) } : {}),
        uploadDate: `${ngay[1]}-${ngay[2]}-${ngay[3]}`,
        contentUrl: absUrl(route.video),
        url,
        publisher: { "@id": `${SITE}/#organization` },
      });
    }
  }

  if (route.loai === "bai-viet") {
    khoi.push({
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      // Tên bài (H1), không phải tiêu đề cho Google — giống BaiVietPage.tsx.
      headline: route.tieuDeBai || route.title,
      description: route.description,
      url,
      mainEntityOfPage: url,
      ...(absUrl(route.image) ? { image: absUrl(route.image) } : {}),
      ...(route.ngayDang ? { datePublished: route.ngayDang } : {}),
      ...(route.ngaySua ? { dateModified: route.ngaySua } : {}),
      inLanguage: route.lang ?? "vi",
      author: TAC_GIA,
      publisher: { "@id": `${SITE}/#organization` },
    });
    // Bài tiếng Anh không có trang danh sách: Home → bài (khớp BaiVietPage.tsx).
    khoi.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement:
        route.lang === "en"
          ? [
              { "@type": "ListItem", position: 1, name: "Home", item: SITE + "/en" },
              { "@type": "ListItem", position: 2, name: route.tieuDeBai || route.title, item: url },
            ]
          : [
              { "@type": "ListItem", position: 1, name: "Trang chủ", item: SITE + "/" },
              { "@type": "ListItem", position: 2, name: "Bài viết", item: SITE + "/bai-viet" },
              { "@type": "ListItem", position: 3, name: route.tieuDeBai || route.title, item: url },
            ],
    });
    // Mục "Câu hỏi thường gặp" của bài (đợt N, 01/12/2026) — y hệt BaiVietPage.tsx.
    if (route.hoiDap?.length) {
      khoi.push({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: route.hoiDap.map((x) => ({
          "@type": "Question",
          name: x.question,
          acceptedAnswer: { "@type": "Answer", text: x.answer },
        })),
      });
    }
  }

  // Trang theo loại sự kiện (đợt X, 06/12/2026) — y hệt khối LoaiSuKienPage.tsx
  // dựng lúc chạy JS (serviceSchema + breadcrumbSchema + faqSchema).
  if (route.loai === "su-kien") {
    khoi.push({
      "@context": "https://schema.org",
      "@type": "Service",
      name: route.tenThat,
      description: route.description,
      url,
      ...(absUrl(route.image) ? { image: absUrl(route.image) } : {}),
      provider: { "@id": `${SITE}/#organization` },
      areaServed: VUNG_PHUC_VU,
      offers: giaTuSchema(GIA_TU_SU_KIEN),
    });
    khoi.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      // Nấc đường dẫn theo ngôn ngữ (bản Anh từ đợt AK) — khớp LoaiSuKienPage.tsx.
      itemListElement: route.vetBanh.map((x, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: x.name,
        item: SITE + x.path,
      })),
    });
    if (route.hoiDap?.length) {
      khoi.push({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: route.hoiDap.map((x) => ({
          "@type": "Question",
          name: x.question,
          acceptedAnswer: { "@type": "Answer", text: x.answer },
        })),
      });
    }
  }

  // Trang Về Bee Z (đợt Y, 06/12/2026) — y hệt VeBeeZPage.tsx.
  if (route.loai === "ve-bee-z") {
    khoi.push({
      "@context": "https://schema.org",
      "@type": "AboutPage",
      name: route.tenThat,
      url,
      inLanguage: "vi",
      mainEntity: { "@id": `${SITE}/#organization` },
    });
    khoi.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Trang chủ", item: SITE + "/" },
        { "@type": "ListItem", position: 2, name: route.tenThat, item: url },
      ],
    });
    khoi.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: route.hoiDap.map((x) => ({
        "@type": "Question",
        name: x.question,
        acceptedAnswer: { "@type": "Answer", text: x.answer },
      })),
    });
  }

  if (route.loai === "tinh") {
    khoi.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: T.home, item: goc },
        { "@type": "ListItem", position: 2, name: route.title, item: url },
      ],
    });
  }

  return khoi;
}

/** Nhét các khối JSON-LD vào ngay trước </head>. */
function nhetJsonLd(html, khoi) {
  if (!khoi.length) return html;
  const the = khoi
    .map(
      (k) =>
        `    <script type="application/ld+json" data-tra-truoc="1">${JSON.stringify(k).replace(/</g, "\u003c")}</script>`,
    )
    .join("\n");
  if (!/<\/head>/i.test(html)) {
    console.warn("  ! Bỏ qua JSON-LD: không tìm thấy </head>");
    warnings++;
    return html;
  }
  return html.replace(/<\/head>/i, () => `${the}
  </head>`);
}

/*
 * DỮ LIỆU GHI SẴN (đợt AC, 07/12/2026) — xem front-end/src/lib/dungSan.ts.
 *
 * Ghi đúng phản hồi API mà trang sẽ gọi lúc mở, để React vẽ được ngay lần đầu
 * thay vì chờ JavaScript → API (trang dự án còn chờ HAI lượt API nối nhau).
 * Khoá là ĐÚNG chuỗi đường dẫn giao diện truyền vào apiFetch — lệch một ký tự là
 * giao diện không nhận ra và lại đi gọi API (chậm như cũ, không sai).
 *
 * Không ghi /api/projects (1,1 MB) hay danh sách dịch vụ cho thanh menu: không
 * phải thứ quyết định chữ/ảnh đầu trang, ghi vào thì HTML nặng mà không nhanh hơn.
 */
// Hàm khai báo (được kéo lên đầu) và regex viết ngay trong hàm: `base` gọi hàm
// này từ trên đầu tệp, trước mọi dòng `const` ở đây.
function boDuLieuSan(html) {
  return html.replace(/\s*<script type="application\/json" id="du-lieu-dung-san">[\s\S]*?<\/script>/gi, "");
}

/** Đường API giao diện gọi khi mở trang này (cùng chuỗi với code giao diện). */
function duongApiTheoTrang(p) {
  const d = p.replace(/^\/en(?=\/|$)/, "") || "/";
  let m;
  // Trang chủ (và /en) KHÔNG ghi sẵn. Đo Lighthouse điện thoại 07/12, 5 lần mỗi bên:
  // chữ to nhất là dòng hero, vốn không chờ API, nên LCP không nhanh hơn (3,31 →
  // 3,43 s); còn TBT tăng 109 → 286 ms, điểm 84 → 75, vì cả trang chủ (dải marquee,
  // lưới nổi bật…) bị vẽ dồn vào cùng nhịp khởi động app, có lần thành 1 tác vụ 655 ms.
  // Thêm nữa, index.html cũng là khung của Portal: không ghi gì là chắc nhất.
  if (d === "/") return { api: [] };
  if (d === "/bai-viet") return { api: ["/api/bai-viet"] }; // hooks/useBaiViet.ts
  if ((m = d.match(/^\/bai-viet\/([^/]+)$/))) return { api: [`/api/bai-viet/${m[1]}`] }; // pages/BaiVietPage.tsx
  // Bài tiếng Anh /en/articles/<tên> (đã bỏ /en ở trên) — cùng BaiVietPage.tsx.
  if ((m = d.match(/^\/articles\/([^/]+)$/))) return { api: [`/api/bai-viet/${m[1]}`] };
  // pages/ServicePage.tsx: /service/<khoá> và /service/<khoá>/<mã dự án> đều gọi /api/services/<khoá>.
  if ((m = d.match(/^\/service\/([^/]+)(?:\/[^/]+)?$/))) return { api: [`/api/services/${m[1]}`] };
  // pages/ProjectPage.tsx — /du-an/<tên>: hỏi dự án thuộc dịch vụ nào, rồi lấy dịch vụ đó (+ khổ video).
  if ((m = d.match(/^\/du-an\/([^/]+)$/))) return { api: [], duAn: m[1] };
  return { api: [] };
}

const boNhoApiSan = new Map();
function layApiSan(duongApi) {
  if (!boNhoApiSan.has(duongApi)) {
    boNhoApiSan.set(
      duongApi,
      fetchJson(API + duongApi.replace(/^\/api/, "")).catch((e) => {
        console.warn(`  ! Không ghi sẵn được ${duongApi} (${e.message}) — trang đó gọi API như cũ`);
        warnings++;
        return undefined;
      }),
    );
  }
  return boNhoApiSan.get(duongApi);
}

/*
 * Khổ video của trang dự án — bản Node của front-end/src/lib/kichThuocVideo.ts
 * (đọc hộp `tkhd` trong 16 KB đầu tệp). Trang dự án chờ biết khổ video rồi mới
 * vẽ khung (tối đa 1,2 s); ghi sẵn thì khỏi chờ. Khoá trong gói: "kho-video:" +
 * đường video GỐC trong dữ liệu dự án (chưa qua resolveAssetUrl).
 */
const KHOA_KHO_VIDEO = "kho-video:";
// Ảnh nền màn đầu trang /su-kien/<loai> (đợt AP, mục W10): ghi đường ảnh GỐC để
// LoaiSuKienPage vẽ ảnh ngay, không chờ /api/projects. Giống hệt KHOA_ANH_NEN_SU_KIEN
// trong src/lib/dungSan.ts.
const KHOA_ANH_NEN_SU_KIEN = "anh-nen-su-kien:";
function docTkhd(b) {
  for (let i = 4; i + 4 <= b.length; i++) {
    if (b[i] !== 0x74 || b[i + 1] !== 0x6b || b[i + 2] !== 0x68 || b[i + 3] !== 0x64) continue;
    const dau = i - 4;
    const maTran = dau + 8 + 4 + (b[i + 4] === 1 ? 32 : 20) + 8 + 8;
    const viTriRong = maTran + 36;
    if (viTriRong + 8 > b.length) return null;
    const w = b.readUInt32BE(viTriRong) / 65536;
    const h = b.readUInt32BE(viTriRong + 4) / 65536;
    if (w > 0 && h > 0) {
      const a = b.readInt32BE(maTran);
      const bb = b.readInt32BE(maTran + 4);
      return a === 0 && Math.abs(bb) === 65536 ? { w: h, h: w } : { w, h };
    }
  }
  return null;
}
const boNhoKhoVideo = new Map();
function layKhoVideo(goc) {
  if (!boNhoKhoVideo.has(goc)) {
    // Cùng cách tính địa chỉ với resolveAssetUrl (front-end/src/lib/api.ts).
    const url = goc.startsWith("http")
      ? goc.replace(/^https?:\/\/(www\.)?beezvn\.com/i, SITE)
      : SITE + (goc.startsWith("/api") ? goc : `/api/public${goc}`);
    boNhoKhoVideo.set(
      goc,
      fetch(url, { headers: { Range: "bytes=0-16383" }, signal: AbortSignal.timeout(20000) })
        .then(async (r) => {
          // Không phải 206 thì trình duyệt cũng đọc ra null — ghi null cho khớp.
          if (r.status !== 206) {
            await r.body?.cancel();
            return null;
          }
          return docTkhd(Buffer.from(await r.arrayBuffer()));
        })
        // Hỏng mạng lúc dựng: không ghi gì, trình duyệt tự đọc như cũ.
        .catch(() => undefined),
    );
  }
  return boNhoKhoVideo.get(goc);
}

/*
 * Gói dịch vụ đầy đủ ~80 KB, mà phần case study của các dự án (~37 KB) chỉ trang
 * của CHÍNH dự án đó vẽ ra. Ghi nguyên cả gói thì HTML nặng thêm, trình duyệt
 * vẽ chữ đầu tiên chậm đi (Lighthouse đợt AC: +0,17 s ở trang dịch vụ). Nên chỉ
 * ghi phần trang vẽ ngay: trang dịch vụ bỏ case study mọi dự án; trang dự án bỏ
 * case study của dự án khác và bỏ FAQ / điểm nổi bật (trang dự án không vẽ).
 * Bản rút gọn ≠ bản API, nên sau khi trang tải xong lượt hỏi lại sẽ thay bằng bản
 * đầy đủ (lib/api.ts) — sang dự án cùng mảng trong web vẫn có đủ case study.
 * Tạo bản sao, KHÔNG sửa vật trong boNhoApiSan (trang khác còn dùng chung).
 */
function rutGonDichVu(sv, giuDuAn) {
  if (!sv || !Array.isArray(sv.projects)) return sv;
  const projects = sv.projects.map((p) => {
    if (p.slug === giuDuAn || !("caseStudy" in p)) return p;
    const { caseStudy: _bo, ...gon } = p;
    return gon;
  });
  return giuDuAn ? { ...sv, faqs: [], highlights: [], projects } : { ...sv, projects };
}

/**
 * Khối "Dự án <mảng> khác": 6 dự án ĐỨNG SAU dự án đang xem, hết danh sách thì
 * vòng lại đầu (đợt AD, mục S1). Trước đây lấy 6 dự án đầu mảng nên 29/71 dự án
 * không được trang dự án nào trỏ tới. Giữ y hệt `duAnCungMang` trong
 * src/pages/ProjectPage.tsx (giao diện sau JavaScript phải ra cùng danh sách).
 * @template {{id: string, slug?: string}} T
 * @param {T[]} ds
 * @param {string} idHienTai
 * @param {number} [n]
 * @returns {T[]}
 */
function duAnCungMang(ds, idHienTai, n = 6) {
  const coTen = ds.filter((x) => x.slug);
  const viTri = coTen.findIndex((x) => x.id === idHienTai);
  if (viTri < 0) return coTen.slice(0, n);
  const ra = [];
  for (let i = 1; i < coTen.length && ra.length < n; i++) ra.push(coTen[(viTri + i) % coTen.length]);
  return ra;
}

async function ganDuLieuSan(route) {
  const { api, duAn } = duongApiTheoTrang(route.path);
  const duLieu = {};
  if (duAn) {
    const khoaDuAn = `/api/projects/by-slug/${duAn}`;
    const r = await layApiSan(khoaDuAn);
    if (r) {
      duLieu[khoaDuAn] = r;
      const khoaDichVu = `/api/services/${r.serviceSlug || r.serviceId}`;
      const sv = await layApiSan(khoaDichVu);
      const video = sv?.projects?.find((p) => p.slug === duAn)?.video;
      if (video) {
        const kho = await layKhoVideo(video);
        if (kho !== undefined) duLieu[KHOA_KHO_VIDEO + video] = kho;
      }
      if (sv !== undefined) duLieu[khoaDichVu] = rutGonDichVu(sv, duAn);
    }
  }
  for (const k of api) {
    const v = await layApiSan(k);
    if (v !== undefined) duLieu[k] = k.startsWith("/api/services/") ? rutGonDichVu(v, null) : v;
  }
  if (Object.keys(duLieu).length) route.duLieuSan = { trang: route.path, duLieu };
}

/** Ghi sẵn cho cả danh sách, 6 lượt gọi API cùng lúc (máy chủ dựng gọi chính nó). */
async function ganDuLieuSanCho(ds) {
  const hang = [...ds];
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (hang.length) await ganDuLieuSan(hang.shift());
    }),
  );
}

/** Thẻ dữ liệu ghi sẵn, an toàn khi nằm trong HTML (không để lọt `</script>`). */
function theDuLieuSan(goi) {
  const json = JSON.stringify(goi)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  return `<script type="application/json" id="du-lieu-dung-san">${json}</script>`;
}

function nhetDuLieuSan(html, goi) {
  const sach = boDuLieuSan(html);
  if (!goi) return sach;
  if (!sach.includes("</body>")) {
    console.warn("  ! Bỏ qua dữ liệu ghi sẵn: không tìm thấy </body>");
    warnings++;
    return sach;
  }
  return sach.replace("</body>", () => `  ${theDuLieuSan(goi)}\n  </body>`);
}

function renderPage(route, dsDichVu = [], dsDuAn = []) {
  /**
   * HAI ĐỊA CHỈ, ĐỪNG LẪN:
   *   route.path        — nơi ĐẶT tệp html
   *   route.canonicalTo — địa chỉ THẬT mà máy tìm kiếm nên tính điểm cho
   *
   * Chúng chỉ khác nhau ở trang bản sao. Xem chú thích chỗ dựng danh sách
   * dịch vụ để biết vì sao có bản sao.
   */
  const url = SITE + (route.canonicalTo ?? route.path);
  const fullTitle = route.khongThemDuoi ? route.title : route.title + SUFFIX;
  const L = route.lang ?? "vi";
  let html = base;

  // Bản Anh: đổi ngôn ngữ khai báo của cả trang và của thẻ chia sẻ.
  if (L === "en") {
    if (html.includes('<html lang="vi">')) html = html.replace('<html lang="vi">', '<html lang="en">');
    else {
      console.warn('  ! Bỏ qua <html lang>: không tìm thấy <html lang="vi">');
      warnings++;
    }
    html = replaceMeta(html, "property", "og:locale", TU.en.locale, "og:locale");
    html = replaceMeta(html, "property", "og:locale:alternate", TU.en.khac, "og:locale:alternate");
  }
  // Cặp hreflang cho mọi trang có hai bản (không khai ở trang bản sao mã máy).
  if (route.cap && !route.canonicalTo) html = html.replace("</head>", () => `${theHreflang(route.cap.vi, route.cap.en)}  </head>`);

  // <title>
  if (/<title>[^<]*<\/title>/i.test(html)) {
    html = html.replace(/<title>[^<]*<\/title>/i, () => `<title>${esc(fullTitle)}</title>`);
  } else {
    console.warn("  ! Bỏ qua <title>: không tìm thấy");
    warnings++;
  }

  html = replaceMeta(html, "name", "description", route.description, "meta description");
  html = replaceMeta(html, "property", "og:title", fullTitle, "og:title");
  html = replaceMeta(html, "property", "og:description", route.description, "og:description");
  html = replaceMeta(html, "property", "og:url", url, "og:url");
  html = replaceMeta(html, "name", "twitter:title", fullTitle, "twitter:title");
  html = replaceMeta(html, "name", "twitter:description", route.description, "twitter:description");

  // canonical — đây chính là thẻ đang trỏ nhầm về trang chủ ở mọi đường dẫn
  const canonRe = /(<link\b[^>]*\brel="canonical"[^>]*\bhref=")[^"]*(")/i;
  if (canonRe.test(html)) {
    html = html.replace(canonRe, `$1${url}$2`);
  } else {
    console.warn("  ! Bỏ qua canonical: không tìm thấy");
    warnings++;
  }

  // Ảnh chia sẻ riêng của trang. Thiếu thì giữ ảnh mặc định của cả web.
  const image = absUrl(route.image);
  if (image) {
    html = replaceMeta(html, "property", "og:image", image, "og:image");
    html = replaceMeta(html, "name", "twitter:image", image, "twitter:image");
  }

  // Trang danh sách bài viết khi chưa có bài: không cho Google lập chỉ mục
  // một trang trống (bản chạy JS cũng đặt noindex y như vậy).
  if (route.noindex) html = replaceMeta(html, "name", "robots", "noindex, follow", "robots");
  if (route.loai === "bai-viet") html = replaceMeta(html, "property", "og:type", "article", "og:type");

  html = nhetJsonLd(html, duLieuCoCauTruc(route));

  // Tải trước ảnh đầu trang: đặt ngay sau thẻ viewport, TRƯỚC JS và CSS, để trình
  // duyệt xếp nó vào hàng tải sớm nhất (xem theTaiTruocAnh).
  const taiTruoc = theTaiTruocAnh(route);
  if (taiTruoc) {
    const vp = /(<meta name="viewport"[^>]*>)/i;
    if (vp.test(html)) html = html.replace(vp, `$1\n    ${taiTruoc}`);
    else {
      console.warn("  ! Bỏ qua tải trước ảnh: không tìm thấy thẻ viewport");
      warnings++;
    }
  }

  /**
   * Nhét link nội bộ vào trong `#root`.
   *
   * React thay thế nguyên khối này ngay khi khởi động, nên người dùng không
   * thấy. Nhưng lượt quét ĐẦU TIÊN của Google chạy trước khi có JavaScript —
   * và trước hôm nay nó nhận về một `#root` rỗng, KHÔNG MỘT THẺ <a> NÀO.
   */
  const lienKet = khoiLienKet({
    dichVu: dsDichVu,
    duAn: dsDuAn,
    duongDanHienTai: route.path,
    loai: route.loai ?? "tinh",
    lang: L,
    coBaiViet: dsBai.length > 0,
    // Bản Việt liệt kê bài Việt, bản Anh liệt kê bài CHỈ có tiếng Anh (đợt AC) —
    // khớp BaiVietLienQuan.tsx của giao diện.
    baiLienQuan:
      route.loai === "dich-vu" && route.slugDichVu
        ? L === "vi"
          ? dsBai.filter((b) => b.dichVu === route.slugDichVu)
          : dsBaiAnh.filter((b) => b.dichVu === route.slugDichVu).map((b) => ({ ...b, duong: `/en/articles/${b.slug}` }))
        : [],
    nhomDuAn: route.nhomDuAn ?? [],
    // Chỉ trang dự án mới có bài để nhét. Trang dịch vụ đã có mô tả dài sẵn
    // trong thẻ meta, trang tĩnh thì nội dung nằm trong mã nguồn giao diện.
    noiDung:
      route.noiDungDayDu
        ? route.noiDungDayDu
        : route.noiDungHtml
        ? route.noiDungHtml + chanTrang(L)
        : route.loai === "du-an"
        ? khoiNoiDung({ ten: route.tenThat ?? route.title, caseStudy: route.caseStudy, lang: L }) + chanTrang(L)
        : route.loai === "dich-vu"
          ? khoiTrang({
              h1: `${route.tenThat}: ${route.dongVang}`,
              doan: [route.moTaDay, ...(route.doanThem ?? [])],
              muc: route.noiBat,
              hoiDap: (route.faqs ?? []).map((f) => ({ q: f.question?.[L], a: f.answer?.[L] })),
              loiKhach: loiKhachCho({ idDichVu: route.idDichVu }, L),
              lang: L,
            })
          : khoiTrangTinh(route.path, dsDichVu, L),
  });
  if (lienKet) {
    // Khớp cả khi #root ĐÃ có link — bước trang chủ ghi đè lên chính file gốc,
    // nên chạy script hai lần mà không dựng lại thì lần hai không thấy #root
    // rỗng nữa và bỏ qua toàn bộ 77 trang. Khớp lỏng thì chạy lại bao nhiêu lần
    // cũng ra kết quả như nhau. (Khối chèn vào không chứa <div> nên dấu </div>
    // đầu tiên luôn là dấu đóng của chính #root.)
    const reRoot = /<div id="root">[\s\S]*?<\/div>/i;
    if (reRoot.test(html)) {
      html = html.replace(reRoot, () => `<div id="root">${lienKet}</div>`);
    } else {
      console.warn("  ! Bỏ qua link nội bộ: không tìm thấy #root rỗng");
      warnings++;
    }
  }


  const outDir = path.join(DIST, route.path.replace(/^\//, ""));
  fs.mkdirSync(outDir, { recursive: true });
  html = nhetDuLieuSan(html, route.duLieuSan);
  fs.writeFileSync(path.join(outDir, "index.html"), html);
  return fullTitle;
}

// ─── Trang chi tiết: dịch vụ và dự án ────────────────────────────────────────
/**
 * VÌ SAO PHẢI GỌI API: sitemap khai báo 6 trang dịch vụ để máy tìm kiếm lập chỉ
 * mục, nhưng HTML thô của cả 6 lại là bản sao trang chủ — kể cả thẻ `canonical`,
 * tức là mỗi trang tự khai "tôi chính là trang chủ". Hai tín hiệu ngược nhau nên
 * không trang nào được xếp hạng, và mọi link dịch vụ chia sẻ lên Facebook/Zalo
 * đều hiện tiêu đề trang chủ.
 *
 * Danh sách dịch vụ nằm trong cơ sở dữ liệu, mà lúc dựng ảnh Docker không có
 * cơ sở dữ liệu — nên lấy qua API đang chạy thật.
 *
 * MỌI LỖI Ở ĐÂY CHỈ CẢNH BÁO: API chậm hay tắt thì bản dựng vẫn phải ra, chỉ là
 * các trang chi tiết tạm thời quay về thẻ mặc định như trước.
 */
async function fetchJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(API_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`${url} trả về ${res.status}`);
  const body = await res.json();
  if (!body?.success) throw new Error(`${url} báo lỗi: ${body?.error ?? "không rõ"}`);
  return body.data;
}

async function detailRoutes() {
  const [services, projectsRaw] = await Promise.all([
    fetchJson(`${API}/services?limit=100`),
    fetchJson(`${API}/projects`),
  ]);

  const routes = [];

  // Địa chỉ phải khớp TỪNG KÝ TỰ với thứ mà thẻ canonical và sitemap khai, nếu
  // không thì thẻ mô tả dựng sẵn nằm ở một đường dẫn còn máy tìm kiếm lại đi
  // đường khác — công dựng thành vô ích. Lùi về mã máy khi chưa có tên đường
  // dẫn, đúng như `front-end/src/lib/urls.ts` làm.
  for (const s of services.items ?? []) {
    routes.push({
      path: `/service/${s.slug || s.id}`,
      // Ưu tiên chữ soạn riêng cho máy tìm kiếm (Portal → Dịch vụ → "Chỉ dành
      // cho Google & Zalo"). Chưa điền thì lùi về tên và mô tả hiện trên trang.
      title: s.seoTitle?.vi?.trim() || s.title?.vi || s.title?.en || "Dịch vụ",
      // Tiêu đề SEO đã tự mang tên thương hiệu nên không thêm đuôi nữa.
      khongThemDuoi: Boolean(s.seoTitle?.vi?.trim()),
      description: trim(s.seoDescription?.vi?.trim() || s.description?.vi || s.description?.en),
      image: s.thumbnailImage,
      loai: "dich-vu",
      tenThat: s.title?.vi || s.title?.en || "Dịch vụ",
      dongVang: DONG_VANG[s.tag] ?? "Sản xuất video",
      faqs: s.faqs ?? [],
      // Cho khối chữ thật trong HTML thô (khoiTrang): đúng chữ trang hiện ra.
      moTaDay: s.description?.vi || "",
      noiBat: (s.highlights ?? []).map((h) => ({ h: h.title?.vi || "", p: h.desc?.vi || "" })),
      // Đợt AJ (B1): riêng dịch vụ Sự kiện, ô số liệu + câu tên khách thành chữ thật —
      // đúng hai thứ ServicePage.tsx hiện ở khối số liệu. Dịch vụ khác chưa có câu đã soát.
      doanThem: s.slug === SLUG_DICH_VU_SU_KIEN ? [soLieuChu(s.stats, "vi"), DU_LIEU_SU_KIEN._uyTin] : [],
      lang: "vi",
      cap: { vi: `/service/${s.slug || s.id}`, en: `/en/service/${s.slug || s.id}` },
      // Khớp ô "dịch vụ liên quan" của bài viết → khối Bài viết liên quan (đợt K).
      slugDichVu: s.slug || "",
      // Khớp lời khách gắn với dịch vụ này (đợt N).
      idDichVu: s.id,
    });
    const banViet = routes[routes.length - 1];

    /**
     * BẢN SAO Ở ĐỊA CHỈ MÃ MÁY — khai canonical trỏ về địa chỉ tên thật.
     *
     * Hồi web còn dùng mã máy, mỗi dịch vụ nằm ở /service/6a1ea4f100... Đổi
     * sang tên đọc được rồi thì địa chỉ cũ VẪN SỐNG: giao diện nhận cả hai
     * (`service/:id`), nên máy chủ trả 200 với nội dung y hệt.
     *
     * Đo log Googlebot ngày 05/09/2026: cả tuần Google chỉ bò được 96 lượt vào
     * beezvn.com, trong đó 8 lượt vào trang dịch vụ mà 3 lượt rơi vào mấy địa
     * chỉ mã máy này. Tệ hơn, chúng không có tệp dựng sẵn nên nhận file mặc
     * định — tức là khai canonical trỏ về TRANG CHỦ, một lời khai sai.
     *
     * Ngân sách bò của web nhỏ như beezvn.com rất hẹp (4 trang dự án mỗi tuần).
     * Mỗi lượt tiêu vào bản sao là một lượt không tiêu vào trang chưa ai đọc.
     *
     * KHÔNG chuyển hướng 301: giao diện đang phục vụ địa chỉ đó thật, và nếu
     * còn chỗ nào trong app hay trong tin nhắn cũ trỏ tới thì chuyển hướng có
     * thể làm hỏng. Khai canonical đạt đúng mục đích mà không đụng gì.
     */
    if (s.slug && s.id && s.slug !== s.id) {
      routes.push({
        ...banViet,
        path: `/service/${s.id}`,
        canonicalTo: `/service/${s.slug}`,
      });
    }

    // Bản Anh (đợt J). Chỉ dựng ở địa chỉ tên thật, không dựng bản sao mã máy:
    // chưa từng có link /en/service/<mã> nào ngoài kia.
    routes.push({
      path: `/en/service/${s.slug || s.id}`,
      title: s.seoTitle?.en?.trim() || s.title?.en || s.title?.vi || "Service",
      khongThemDuoi: Boolean(s.seoTitle?.en?.trim()),
      description: trim(s.seoDescription?.en?.trim() || s.description?.en || s.description?.vi),
      image: s.thumbnailImage,
      loai: "dich-vu",
      tenThat: s.title?.en || s.title?.vi || "Service",
      dongVang: DONG_VANG_EN[s.tag] ?? "Video production",
      faqs: s.faqs ?? [],
      moTaDay: s.description?.en || "",
      noiBat: (s.highlights ?? []).map((h) => ({ h: h.title?.en || "", p: h.desc?.en || "" })),
      doanThem: s.slug === SLUG_DICH_VU_SU_KIEN ? [soLieuChu(s.stats, "en"), DU_LIEU_SU_KIEN._uyTinEn] : [],
      // Khối "Related articles" bản Anh lọc bài CHỈ có tiếng Anh theo ô này (đợt AC).
      slugDichVu: s.slug || "",
      idDichVu: s.id,
      lang: "en",
      cap: banViet.cap,
    });
  }

  const projects = [...(projectsRaw.verticalCards ?? []), ...(projectsRaw.horizontalCards ?? [])];

  /**
   * ĐƯỜNG DẪN VỪA SỬA (30/11/2026, phiếu K mục E2). Máy chủ tự đổi tên lúc khởi
   * động (back-end/src/server.ts, doiSlugSai), nhưng bước dựng này chạy TRƯỚC
   * khi máy chủ mới lên và hỏi API cũ — vẫn trả tên sai. Không đổi ở đây thì
   * trang dựng sẵn nằm ở đường cũ (đã bị nginx chuyển 301 đi), còn đường mới
   * không có tệp dựng sẵn suốt một lượt deploy. Đi cặp với nginx.conf.
   */
  const DOI_SLUG_DU_AN = { "techcombank-nvestment-summit-2026": "techcombank-investment-summit-2026" };
  for (const p of projects) if (p.slug && DOI_SLUG_DU_AN[p.slug]) p.slug = DOI_SLUG_DU_AN[p.slug];

  /**
   * DỰ ÁN CỦA TỪNG MẢNG, ĐÚNG THỨ TỰ trang dự án hiện khối "Dự án <mảng> khác"
   * (đợt R, 03/12/2026). ProjectPage.tsx lấy `service.projects` từ
   * /api/services/<tên> (đã bỏ dự án trong thùng rác); ở đây danh sách mảng chỉ
   * có MÃ dự án theo đúng thứ tự đó, nên tra mã sang dự án còn sống. Đã đối chiếu
   * 03/12 trên web thật: khớp thứ tự cả 6 mảng.
   */
  const theoMa = new Map(projects.map((p) => [p.id, p]));
  const duAnCuaMang = new Map(
    (services.items ?? []).map((s) => [
      s.id,
      (s.projects ?? []).map((x) => theoMa.get(typeof x === "string" ? x : x?.id)).filter(Boolean),
    ]),
  );

  // Dải "Nổi bật" ở trang chủ (FeatureSection.tsx): 12 thẻ dọc rồi 12 thẻ ngang,
  // đúng thứ tự /api/projects trả về. Chỉ thẻ có tên đường dẫn mới là link.
  duAnNoiBat = [...(projectsRaw.verticalCards ?? []).slice(0, 12), ...(projectsRaw.horizontalCards ?? []).slice(0, 12)]
    .filter((p) => p.slug);

  /**
   * CẢNH BÁO KHI API CHẠY CŨ HƠN BẢN ĐANG DỰNG.
   *
   * Thẻ mô tả được sinh lúc đóng gói, mà lúc đó nó hỏi API ĐANG CHẠY — tức là
   * bản trước, chưa có thứ vừa thêm. Lần đổi sang địa chỉ đọc được đã vấp đúng
   * chỗ này: sitemap khai /du-an/<tên> trong khi trang dựng sẵn nằm ở địa chỉ
   * mã máy, nên chia sẻ lên Facebook/Zalo hiện tiêu đề chung suốt một lượt deploy
   * mà không có gì báo.
   *
   * Nay nó nói thẳng ra, kèm cách chữa. Vẫn chỉ là cảnh báo — bản dựng phải ra
   * được trong mọi hoàn cảnh.
   */
  const thieuTen = [
    ...(services.items ?? []).filter((s) => !s.slug),
    ...projects.filter((p) => !p.slug),
  ].length;
  if (thieuTen > 0) {
    console.warn(
      `\n! ${thieuTen} mục từ ${API} chưa có tên đường dẫn.\n` +
        `  Nhiều khả năng API đang chạy là bản CŨ hơn mã nguồn này. Thẻ mô tả sẽ\n` +
        `  được dựng ở địa chỉ mã máy, lệch với địa chỉ sitemap khai.\n` +
        `  CÁCH CHỮA: đợi backend lên xong rồi dựng lại giao diện một lần nữa.`,
    );
    warnings++;
  }

  /**
   * TÊN DỰ ÁN BỊ TRÙNG — phải tách ra, nếu không hai trang khác nhau có chung
   * một thẻ <title> và máy tìm kiếm không phân biệt được.
   *
   * Đo ngày 21/08/2026: OWEN ×2, Cardina ×2, FPT Camera ×2. Đây là dự án làm
   * nhiều đợt cho cùng một khách, tên trên trang giữ nguyên là đúng — chỉ thẻ
   * tiêu đề cần phân biệt, và phân biệt bằng DỮ LIỆU CÓ SẴN (tháng/năm quay)
   * chứ không bịa thêm chữ.
   *
   * 03/12/2026: chỉ tách thẻ tiêu đề KHÔNG đủ — <h1> và chữ trên trang vẫn trùng,
   * Search Console xếp fpt-camera-2 vào "trùng lặp, Google chọn trang chính tắc
   * khác". Hoàn duyệt đổi hẳn tên 3 cặp trong Portal (vd "FPT Camera — TVC ngoài
   * trời" / "FPT Camera — 12 video tính năng"). Đoạn dưới vẫn giữ để đỡ cho lần
   * sau có tên trùng.
   */
  const demTen = new Map();
  for (const p of projects) {
    const k = (p.title || "").trim().toLowerCase();
    demTen.set(k, (demTen.get(k) ?? 0) + 1);
  }

  /** "tháng 5/2026" — chỉ dùng khi thật sự có ngày quay. */
  const thangNam = (d) => {
    if (!d) return null;
    const x = new Date(d);
    return Number.isNaN(x.getTime()) ? null : `tháng ${x.getMonth() + 1}/${x.getFullYear()}`;
  };
  /** "May 2026" — bản Anh của thangNam. */
  const thangNamEn = (d) => {
    if (!d) return null;
    const x = new Date(d);
    return Number.isNaN(x.getTime()) ? null : x.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  };
  /** "22/05/2026" — dùng khi hai đợt rơi vào cùng một tháng. */
  const ngayDayDu = (d) => {
    if (!d) return null;
    const x = new Date(d);
    if (Number.isNaN(x.getTime())) return null;
    const hai = (n) => String(n).padStart(2, "0");
    return `${hai(x.getDate())}/${hai(x.getMonth() + 1)}/${x.getFullYear()}`;
  };

  /**
   * Tháng/năm chưa chắc tách được: FPT Camera quay hai đợt 08/05 và 22/05, cùng
   * tháng 5/2026, nên gắn tháng vào vẫn ra hai tiêu đề y hệt. Đếm lại lần nữa
   * trên tiêu đề ĐÃ gắn tháng; chỗ nào vẫn đụng thì xuống tới ngày.
   */
  const demSauThang = new Map();
  for (const p of projects) {
    const ten = (p.title || "Dự án").trim();
    const k = demTen.get(ten.toLowerCase()) > 1 && thangNam(p.shootDate)
      ? `${ten} — ${thangNam(p.shootDate)}`
      : ten;
    demSauThang.set(k.toLowerCase(), (demSauThang.get(k.toLowerCase()) ?? 0) + 1);
  }

  for (const p of projects) {
    const serviceId = typeof p.service === "string" ? p.service : p.service?.id;
    const serviceSlug = typeof p.service === "string" ? null : p.service?.slug;
    if (!serviceId) continue; // dự án mồ côi thì bỏ qua, không đoán
    const tenMang = typeof p.service === "string" ? null : p.service?.title?.vi;
    const khi = thangNam(p.shootDate);
    const noi = (p.shootLocation ?? "").trim();

    // `.trim()`: dữ liệu có tên thừa dấu cách ("OWEN "), để nguyên thì ra
    // "OWEN  — tháng 12/2025" với hai dấu cách giữa.
    const tenGoc = (p.title || "Dự án").trim();
    const bitrung = demTen.get(tenGoc.toLowerCase()) > 1;
    const theoThang = bitrung && khi ? `${tenGoc} — ${khi}` : tenGoc;
    const tieuDe =
      bitrung && demSauThang.get(theoThang.toLowerCase()) > 1 && ngayDayDu(p.shootDate)
        ? `${tenGoc} — ${ngayDayDu(p.shootDate)}`
        : theoThang;

    /**
     * PHỤ ĐỀ TRỐNG THÌ DỰNG MÔ TẢ TỪ DỮ LIỆU THẬT.
     *
     * 11 dự án có phụ đề rỗng hoặc chỉ lặp lại đúng cái tên, nên thẻ mô tả của
     * chúng cũng chỉ là cái tên — Google gọi đó là nội dung mỏng và bỏ qua.
     * Ghép từ mảng, địa điểm và tháng quay: toàn thứ có sẵn trong dữ liệu,
     * không bịa một chữ nào.
     */
    const phuDe = (p.subtitle?.vi || p.subtitle?.en || "").trim();
    const phuDeThat = phuDe && phuDe.toLowerCase() !== tenGoc.trim().toLowerCase() ? phuDe : "";
    const moTaGhep = [
      `Dự án ${tenGoc} do Bee Z Production thực hiện`,
      tenMang ? ` — ${tenMang.toLowerCase()}` : "",
      noi ? `, quay tại ${noi}` : "",
      khi ? `, ${khi}` : "",
      ". Xem phim, hình ảnh và thông tin dự án tại beezvn.com.",
    ].join("");

    // Nhãn mảng gắn vào tiêu đề ("MSI · Quay chụp sự kiện") — cùng nguồn với
    // ProjectPage.tsx (src/data/seo-trang-tinh.json, khoá _nhanMang).
    const nhan = SEO_TINH._nhanMang?.[serviceSlug] ?? "";

    // Khối "Dự án <mảng> khác": giống hệt `cungMang` của ProjectPage.tsx.
    const cungMang = duAnCungMang(duAnCuaMang.get(serviceId) ?? [], p.id);
    routes.push({
      path: p.slug ? `/du-an/${p.slug}` : `/service/${serviceSlug || serviceId}/${p.id}`,
      title: nhan ? `${tieuDe} · ${nhan}` : tieuDe,
      tenMang,
      video: p.video,
      // Tên thật (chưa gắn tháng) dùng cho JSON-LD và cho khối link nội bộ.
      tenThat: tenGoc,
      description: trim(phuDeThat || moTaGhep),
      image: p.thumbnailImage,
      loai: "du-an",
      // Bài case study — nhét thẳng vào HTML tĩnh chứ không để JavaScript vẽ.
      caseStudy: p.caseStudy,
      // Để khối link nội bộ biết dự án này treo dưới mảng nào.
      dichVuPath: `/service/${serviceSlug || serviceId}`,
      lang: "vi",
      cap: p.slug ? { vi: `/du-an/${p.slug}`, en: `/en/du-an/${p.slug}` } : undefined,
      // Chữ tiêu đề khối khớp ProjectPage.tsx: `Dự án ${tenMang.toLocaleLowerCase()} khác`.
      nhomDuAn: tenMang
        ? [{ nhan: `Dự án ${tenMang.toLocaleLowerCase("vi")} khác`, ds: cungMang.map((x) => linkDuAn(x, "")) }]
        : [],
    });

    /*
     * Bản Anh (đợt J) — chỉ cho dự án đã có tên đường dẫn. Tên dự án giữ nguyên
     * (là tên riêng). Phụ đề tiếng Anh trống thì dựng câu Anh từ dữ liệu thật,
     * KHÔNG lấy phụ đề tiếng Việt (trang Anh mà mô tả tiếng Việt là lệch).
     */
    if (p.slug) {
      const tenMangEn = typeof p.service === "string" ? null : p.service?.title?.en || p.service?.title?.vi;
      const khiEn = thangNamEn(p.shootDate);
      const theoThangEn = bitrung && khiEn ? `${tenGoc} — ${khiEn}` : tenGoc;
      const tieuDeEn =
        bitrung && demSauThang.get(theoThang.toLowerCase()) > 1 && ngayDayDu(p.shootDate)
          ? `${tenGoc} — ${ngayDayDu(p.shootDate)}`
          : theoThangEn;
      const phuDeEn = (p.subtitle?.en || "").trim();
      const phuDeEnThat = phuDeEn && phuDeEn.toLowerCase() !== tenGoc.toLowerCase() ? phuDeEn : "";
      const moTaGhepEn = [
        `${tenGoc}: ${tenMangEn ? tenMangEn.toLowerCase() + " " : ""}project by Bee Z Production`,
        noi ? `, shot in ${noi}` : "",
        khiEn ? `, ${khiEn}` : "",
        ". Watch the film, photos and project details at beezvn.com.",
      ].join("");
      const nhanEn = SEO_TINH._nhanMangEn?.[serviceSlug] ?? "";
      routes.push({
        path: `/en/du-an/${p.slug}`,
        title: nhanEn ? `${tieuDeEn} · ${nhanEn}` : tieuDeEn,
        tenMang: tenMangEn,
        video: p.video,
        tenThat: tenGoc,
        description: trim(phuDeEnThat || moTaGhepEn),
        image: p.thumbnailImage,
        loai: "du-an",
        caseStudy: p.caseStudy,
        dichVuPath: `/en/service/${serviceSlug || serviceId}`,
        lang: "en",
        cap: { vi: `/du-an/${p.slug}`, en: `/en/du-an/${p.slug}` },
        // Khớp ProjectPage.tsx bản Anh: `More ${tenMang} projects`.
        nhomDuAn: tenMangEn ? [{ nhan: `More ${tenMangEn} projects`, ds: cungMang.map((x) => linkDuAn(x, "/en")) }] : [],
      });
    }
  }

  return routes;
}

// Dòng chữ màn đầu trang chủ (Portal → Trang chủ) cho khối chữ thật của trang chủ.
let landing = null;
try {
  landing = await fetchJson(`${API}/landing?lang=vi`);
} catch (e) {
  console.warn(`  ! Không lấy được /landing (${e.message}) — trang chủ chỉ có link + chân trang.`);
}

// Dải "Nổi bật" ở trang chủ — detailRoutes() điền vào (cần danh sách dự án từ API).
let duAnNoiBat = [];
const nhomNoiBat = (L) =>
  duAnNoiBat.length
    ? [{ nhan: L === "en" ? "Featured" : "Nổi bật", ds: duAnNoiBat.map((p) => linkDuAn(p, L === "en" ? "/en" : "")) }]
    : [];

let details = [];
try {
  details = await detailRoutes();
} catch (e) {
  console.warn(
    `\n! Không lấy được dữ liệu từ ${API} (${e.message}).\n` +
      `  Bỏ qua các trang chi tiết — bản dựng vẫn chạy bình thường.`,
  );
  warnings++;
}

/**
 * DỰNG SAU KHI ĐÃ CÓ DANH SÁCH, KHÔNG DỰNG TRƯỚC.
 *
 * Khối link nội bộ cần biết đủ 6 mảng và 66 dự án mới dựng được, mà danh sách
 * đó nằm sau lời gọi API. Giữ thứ tự cũ thì chính trang portfolio — trang đáng
 * ra phải trỏ tới cả 66 dự án — lại là trang duy nhất không có link nào.
 *
 * API hỏng thì `details` rỗng: trang tĩnh vẫn dựng, chỉ là không có link dự án.
 */
const dsDichVuTheo = (L) =>
  details
    // Bỏ các bản trùng theo mã máy (/service/6a1e…): chúng có `canonicalTo` trỏ về
    // địa chỉ tên thật. Thiếu điều kiện này thì 85/86 trang mang 12 link dịch vụ
    // thay vì 6 — một nửa trỏ vào địa chỉ mã máy (đo 23/11/2026).
    .filter((r) => r.loai === "dich-vu" && !r.canonicalTo && (r.lang ?? "vi") === L)
    .map((r) => ({ path: r.path, title: r.tenThat ?? r.title, moTa: r.moTaDay }));
const dsDichVu = dsDichVuTheo("vi");
const dsDichVuEn = dsDichVuTheo("en");

/**
 * Chữ thật cho các trang tĩnh trong HTML thô — chỉ thứ trang thật hiện ra:
 * tiêu đề lớn, dòng phụ, danh sách mảng (trang /service hiện thẻ có mô tả), và
 * chân trang. (Mục N2, 24/11/2026.)
 */
function khoiTrangTinh(duong, dsDV, L = "vi") {
  // Bản Anh: H1 + dòng phụ PHẢI KHỚP src/i18n/locales/en.ts (services.pageTitle,
  // portfolio.pageTitle, team.heroLine1+2, contact.pageTitle/intro) và PrivacyPage.
  if (L === "en") {
    if (duong === "/en/service")
      return khoiTrang({
        h1: "Video production and photography in Hanoi",
        doan: ["From broadcast TVCs to short-form for social"],
        muc: dsDV.map((d) => ({ h: d.title, p: d.moTa })),
        lang: "en",
      });
    if (duong === "/en/portfolio")
      return khoiTrang({ h1: "TVC, event and photo projects by Bee Z", doan: ["A few projects and images worth showing."], lang: "en" });
    if (duong === "/en/team") return khoiTrang({ h1: "The Minds Behind Bee Z Production", lang: "en" });
    if (duong === "/en/contact")
      return khoiTrang({
        h1: "Contact Bee Z Production in Hanoi",
        doan: ["Office in Hanoi, with a crew in Ho Chi Minh City (Saigon). Tell us about your project and Bee Z will get back to you.", "Questions about services, pricing or anything else — just write. Bee Z will answer."],
        lang: "en",
      });
    if (duong === "/en/chinh-sach-bao-mat") return khoiTrang({ h1: "Privacy Policy", lang: "en" });
    return chanTrang("en");
  }
  if (duong === "/service")
    return khoiTrang({
      h1: "Dịch vụ sản xuất video và chụp ảnh tại Hà Nội",
      doan: ["Từ TVC truyền hình đến video ngắn cho mạng xã hội"],
      muc: dsDV.map((d) => ({ h: d.title, p: d.moTa })),
    });
  if (duong === "/portfolio") return khoiTrang({ h1: "Dự án TVC, sự kiện và hình ảnh Bee Z đã thực hiện", doan: ["Vài dự án và hình ảnh tiêu biểu."] });
  if (duong === "/team") return khoiTrang({ h1: "Đội ngũ sản xuất phim của Bee Z Production" });
  if (duong === "/contact")
    return khoiTrang({ h1: "Liên hệ Bee Z Production tại Hà Nội", doan: ["Văn phòng ở Hà Nội, có ekip tại TP. Hồ Chí Minh (Sài Gòn). Kể về dự án của bạn, Bee Z sẽ liên hệ lại.", "Cần hỏi về dịch vụ, báo giá hay bất cứ điều gì, cứ nhắn. Bee Z trả lời."] });
  if (duong === "/chinh-sach-bao-mat") return khoiTrang({ h1: "Chính sách bảo mật" });
  return chanTrang("vi");
}
const dsDuAnTheo = (L) =>
  details
    .filter((r) => r.loai === "du-an" && (r.lang ?? "vi") === L)
    .map((r) => ({ path: r.path, title: r.tenThat ?? r.title, dichVuPath: r.dichVuPath }));
const dsDuAn = dsDuAnTheo("vi");
const dsDuAnEn = dsDuAnTheo("en");

/**
 * BÀI VIẾT (/bai-viet). Lấy danh sách bài đã đăng rồi từng bài một. API chưa có
 * đường này (máy chủ cũ) hay lỗi thì coi như chưa có bài, bản dựng vẫn chạy.
 *
 * LƯU Ý: bài đăng SAU lần dựng này chỉ có bản dựng sẵn ở lần đẩy kế tiếp. Trong
 * lúc chờ, trang vẫn chạy bằng JavaScript (Google đọc được, chỉ chậm hơn).
 */
let dsBai = [];
try {
  const ds = await fetchJson(`${API}/bai-viet`);
  for (const b of Array.isArray(ds) ? ds : []) {
    try {
      dsBai.push(await fetchJson(`${API}/bai-viet/${encodeURIComponent(b.slug)}`));
    } catch (e) {
      console.warn(`  ! Bỏ qua bài ${b.slug}: ${e.message}`);
      warnings++;
    }
  }
} catch (e) {
  console.log(`  (chưa lấy được bài viết: ${e.message} — coi như chưa có bài)`);
}
// Máy chủ cũ (chưa có ô ngôn ngữ) không lọc — giữ chắc ở đây.
dsBai = dsBai.filter((b) => b.ngonNgu !== "en");

/*
 * BÀI CHỈ CÓ TIẾNG ANH (/en/articles/<slug>) — đợt AC, 07/12/2026. Viết riêng
 * cho khách nước ngoài, không phải bản dịch, nên không khai cặp hreflang.
 */
let dsBaiAnh = [];
try {
  const ds = await fetchJson(`${API}/bai-viet?ngonNgu=en`);
  for (const b of Array.isArray(ds) ? ds : []) {
    // Máy chủ cũ bỏ qua `?ngonNgu=en` và trả bài Việt: chỉ nhận bài khai rõ "en".
    if (b.ngonNgu !== "en") continue;
    try {
      dsBaiAnh.push(await fetchJson(`${API}/bai-viet/${encodeURIComponent(b.slug)}`));
    } catch (e) {
      console.warn(`  ! Bỏ qua bài tiếng Anh ${b.slug}: ${e.message}`);
      warnings++;
    }
  }
} catch (e) {
  console.log(`  (chưa lấy được bài tiếng Anh: ${e.message} — coi như chưa có)`);
}
const ngayAnh = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
};
const ngayVi = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : `${d.getDate()} tháng ${d.getMonth() + 1}, ${d.getFullYear()}`;
};

/**
 * Tách cặp hỏi–đáp trong mục "## Câu hỏi thường gặp" của bài (mỗi câu là một
 * "### …") để khai FAQPage. GIỐNG HỆT hoiDapTuMarkdown trong src/lib/baiViet.ts —
 * sửa một chỗ thì sửa cả hai, không thì bot đọc một bộ, Google đọc một bộ.
 */
const chuTron = (s) =>
  s
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(?:[-+]|\d+\.)\s+/gm, "")
    .replace(/[*`>#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
function hoiDapTuMarkdown(noiDung) {
  const dong = String(noiDung ?? "").replace(/<!--[\s\S]*?-->/g, "").replace(/\r\n/g, "\n").split("\n");
  const ra = [];
  let trong = false;
  let hoi = "";
  let dap = [];
  const chot = () => {
    const tl = chuTron(dap.join("\n"));
    if (hoi && tl) ra.push({ question: hoi, answer: tl });
    hoi = "";
    dap = [];
  };
  for (const d of dong) {
    const h2 = /^##\s+(.+)/.exec(d);
    if (h2) {
      chot();
      // Bài tiếng Anh (đợt AC) đặt mục "Frequently asked questions".
      trong = /câu hỏi (thường|hay) gặp|frequently asked questions|^faqs?\b/i.test(h2[1]);
      continue;
    }
    if (!trong) continue;
    const h3 = /^###\s+(.+)/.exec(d);
    if (h3) {
      chot();
      hoi = chuTron(h3[1]);
      continue;
    }
    if (hoi) dap.push(d);
  }
  chot();
  return ra;
}

/**
 * LỜI KHÁCH NHẬN XÉT (đợt N, 01/12/2026) — cho khối chữ dựng sẵn. Lọc y như
 * TestimonialSection.tsx: trang dịch vụ lấy lời gắn với dịch vụ đó, trang chủ
 * lấy lời "nổi bật". Bản Anh chỉ lấy lời có chữ tiếng Anh (không trộn hai thứ
 * tiếng trong HTML cho bot). Lỗi API thì coi như chưa có lời nào.
 */
let dsLoiKhach = [];
try {
  const ds = await fetchJson(`${API}/testimonials`);
  dsLoiKhach = (Array.isArray(ds) ? ds : []).filter((x) => x.active !== false);
} catch (e) {
  console.log(`  (chưa lấy được lời khách: ${e.message} — bỏ qua khối lời khách)`);
}
const loiKhachCho = ({ idDichVu, noiBat }, lang) =>
  dsLoiKhach
    .filter((x) => (idDichVu ? x.service === idDichVu : noiBat ? x.featured : false))
    .map((x) => ({ loi: x.quote?.[lang] ?? "", ten: x.authorName, chucDanh: x.authorTitle }))
    .filter((x) => x.loi.trim());
// Cặp bài Việt ↔ Anh cùng nội dung (đợt AP, W8): chỉ khai khi CẢ HAI bài đang đăng —
// cặp trỏ sang trang 404 thì Google bỏ cả cặp. Khớp BaiVietPage.tsx và sitemap.ts.
const CAP_BAI = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), "src/data/cap-bai-viet.json"), "utf8")).cap;
const capBai = (viSlug) => {
  const enSlug = viSlug && CAP_BAI[viSlug];
  return enSlug && dsBai.some((b) => b.slug === viSlug) && dsBaiAnh.some((b) => b.slug === enSlug)
    ? { vi: `/bai-viet/${viSlug}`, en: `/en/articles/${enSlug}` }
    : undefined;
};
const routeBaiViet = dsBai.map((b) => ({
  path: `/bai-viet/${b.slug}`,
  cap: capBai(b.slug),
  // Tiêu đề riêng cho Google (Portal → Bài viết, đợt AB 07/12/2026) dùng nguyên văn,
  // không thêm đuôi. Khớp BaiVietPage.tsx; H1 trong noiDungHtml vẫn là tieuDe.
  title: b.tieuDeSeo?.trim() || b.tieuDe,
  khongThemDuoi: Boolean(b.tieuDeSeo?.trim()),
  tieuDeBai: b.tieuDe,
  description: trim(b.moTa || b.tieuDe),
  image: b.anhBia || undefined,
  loai: "bai-viet",
  ngayDang: b.ngayDang || undefined,
  ngaySua: b.updatedAt || undefined,
  hoiDap: hoiDapTuMarkdown(b.noiDung),
  noiDungHtml:
    `<article><h1>${esc(b.tieuDe)}</h1>` +
    (b.ngayDang
      ? `<p>${[ngayVi(b.ngayDang), ngayCapNhat(b.ngayDang, b.updatedAt, false), "Nguyễn Hoàn, Bee Z Production"].filter(Boolean).map(esc).join(" · ")}</p>`
      : "") +
    markdownSangHtml(b.noiDung) +
    `</article>`,
}));
const routeBaiAnh = dsBaiAnh.map((b) => ({
  path: `/en/articles/${b.slug}`,
  lang: "en",
  cap: capBai(Object.keys(CAP_BAI).find((k) => CAP_BAI[k] === b.slug)),
  title: b.tieuDeSeo?.trim() || b.tieuDe,
  khongThemDuoi: Boolean(b.tieuDeSeo?.trim()),
  tieuDeBai: b.tieuDe,
  description: trim(b.moTa || b.tieuDe),
  image: b.anhBia || undefined,
  loai: "bai-viet",
  ngayDang: b.ngayDang || undefined,
  ngaySua: b.updatedAt || undefined,
  hoiDap: hoiDapTuMarkdown(b.noiDung),
  noiDungHtml:
    `<article><h1>${esc(b.tieuDe)}</h1>` +
    (b.ngayDang
      ? `<p>${[ngayAnh(b.ngayDang), ngayCapNhat(b.ngayDang, b.updatedAt, true), "Nguyễn Hoàn, Bee Z Production"].filter(Boolean).map(esc).join(" · ")}</p>`
      : "") +
    markdownSangHtml(b.noiDung) +
    `</article>`,
}));
ROUTES.push({
  path: "/bai-viet",
  title: SEO_TINH["/bai-viet"].title,
  description: SEO_TINH["/bai-viet"].description,
  loai: "tinh",
  noindex: dsBai.length === 0,
  noiDungHtml:
    `<article><h1>Sản xuất video, nói bằng số thật</h1>` +
    `<p>Chi phí, quy trình và cách chọn ekip, viết từ bảng giá và những dự án Bee Z đã làm.</p>` +
    dsBai
      .map((b) => `<h2><a href="/bai-viet/${esc(b.slug)}">${esc(b.tieuDe)}</a></h2>${b.moTa ? `<p>${esc(b.moTa)}</p>` : ""}`)
      .join("") +
    `</article>`,
});

// Dữ liệu ghi sẵn cho mọi trang dựng sẵn (xem ganDuLieuSan). Trang tĩnh không gọi
// API nào cho phần đầu trang thì duongApiTheoTrang trả rỗng, không ghi gì.
await ganDuLieuSanCho([...ROUTES, ...ROUTES_EN, ...routeBaiViet, ...routeBaiAnh, ...details]);
const soTrangGhiSan = [...ROUTES, ...ROUTES_EN, ...routeBaiViet, ...routeBaiAnh, ...details].filter((r) => r.duLieuSan).length;
console.log(`✓ dữ liệu ghi sẵn: ${soTrangGhiSan} trang, ${boNhoApiSan.size} đường API`);

for (const route of ROUTES) {
  console.log(`✓ dist${route.path}/index.html — "${renderPage(route, dsDichVu, dsDuAn)}"`);
}
for (const route of ROUTES_EN) {
  console.log(`✓ dist${route.path}/index.html — "${renderPage(route, dsDichVuEn, dsDuAnEn)}"`);
}

/*
 * TRANG CHỦ TIẾNG ANH — dist/en/index.html. Dựng từ `base` (bản gốc chưa nhét
 * link) như mọi trang khác. Không có breadcrumb (trang chủ không có cấp trên).
 * H1 = hai dòng chữ màn đầu tiếng Anh trong Portal (Portal → Trang chủ).
 */
const routeTrangChuEn = {
  path: "/en",
  title: SEO_TINH.en["/"].title,
  khongThemDuoi: true,
  description: SEO_TINH.en["/"].description,
  loai: "trang-chu",
  lang: "en",
  cap: { vi: "/", en: "/en" },
  nhomDuAn: nhomNoiBat("en"),
  noiDungDayDu: khoiTrang({
    h1: [landing?.heroLine1?.en, landing?.heroLine2?.en].filter(Boolean).join(" ") || "Bee Z Production",
    // Câu định nghĩa (đợt AP, W5) — đúng chữ ServiceSection.tsx hiện dưới khối dịch vụ.
    doan: [landing?.subheading?.en, SEO_TINH._dinhNghia.en],
    muc: dsDichVuEn.map((d) => ({ h: d.title, p: d.moTa })),
    loiKhach: loiKhachCho({ noiBat: true }, "en"),
    lang: "en",
  }),
};
await ganDuLieuSan(routeTrangChuEn);
console.log(`✓ dist/en/index.html — "${renderPage(routeTrangChuEn, dsDichVuEn, dsDuAnEn)}"`);
for (const route of routeBaiViet) {
  console.log(`✓ dist${route.path}/index.html — "${renderPage(route, dsDichVu, dsDuAn)}"`);
}
for (const route of routeBaiAnh) {
  console.log(`✓ dist${route.path}/index.html — "${renderPage(route, dsDichVuEn, dsDuAnEn)}"`);
}

/*
 * TRANG THEO LOẠI SỰ KIỆN (/su-kien/<loai>) — đợt X, 06/12/2026, phiếu M mục S1.
 * Chữ lấy từ src/data/trang-su-kien.json, cùng tệp LoaiSuKienPage.tsx đọc, nên
 * bot thấy đúng chữ khách thấy. Dự án và bài viết đã xoá thì tự rơi khỏi danh
 * sách link, như trên giao diện.
 * Bản Anh /en/su-kien/<loai> từ đợt AK (15/12/2026): chữ ở trang-su-kien-en.json,
 * dự án lấy chung với bản Việt (trỏ /en/du-an/…); bài viết theo khoá `baiViet`
 * RIÊNG của tệp Anh, là bài CHỈ tiếng Anh ở /en/articles/… (đợt AL, 23/12/2026),
 * khớp LoaiSuKienPage.tsx. Hai bản khai cặp hreflang qua `cap`.
 * (DU_LIEU_SU_KIEN đọc ở đầu tệp — trang dịch vụ Sự kiện cũng dùng.)
 */
const LOAI_SU_KIEN = Object.keys(DU_LIEU_SU_KIEN).filter((k) => !k.startsWith("_"));
const tenLoai = (t) => `${t.h1}, ${t.dongVang}`;
const dungTrangSuKien = (loai, lang) => {
  const en = lang === "en";
  const tien = en ? "/en" : "";
  const D = en ? DU_LIEU_SU_KIEN_EN : DU_LIEU_SU_KIEN;
  const N = D._nhan;
  const goc = DU_LIEU_SU_KIEN[loai]; // ảnh, dự án, bài viết: chung cho hai bản
  const t = D[loai];
  const duAnCua1 = (s) => details.find((r) => r.loai === "du-an" && (r.lang ?? "vi") === lang && r.path === `${tien}/du-an/${s}`);
  const duAnCua = goc.duAn.map(duAnCua1).filter(Boolean);
  const bai = en
    ? (t.baiViet ?? []).map((s) => dsBaiAnh.find((b) => b.slug === s)).filter(Boolean)
    : goc.baiViet.map((s) => dsBai.find((b) => b.slug === s)).filter(Boolean);
  const duongBai = en ? "/en/articles/" : "/bai-viet/";
  const duongDv = `${tien}/service/${SLUG_DICH_VU_SU_KIEN}`;
  const docThem = [
    ...bai.map((b) => `<li><a href="${duongBai}${esc(b.slug)}">${esc(b.tieuDe)}</a></li>`),
    ...LOAI_SU_KIEN.filter((k) => k !== loai && D[k]).map(
      (k) => `<li><a href="${tien}/su-kien/${k}">${esc(tenLoai(D[k]))}</a></li>`,
    ),
    `<li><a href="${duongDv}">${esc(N.tenDichVu)}</a></li>`,
  ].join("");
  const duong = `${tien}/su-kien/${loai}`;
  const anhNen = (duAnCua1(goc.anhDuAn) ?? details.find((r) => r.loai === "du-an" && r.path === `/du-an/${goc.anhDuAn}`))?.image;
  return {
    path: duong,
    title: t.tieuDeSeo,
    khongThemDuoi: true,
    description: t.moTaSeo,
    image: anhNen,
    ...(anhNen ? { duLieuSan: { trang: duong, duLieu: { [KHOA_ANH_NEN_SU_KIEN]: anhNen } } } : {}),
    loai: "su-kien",
    tenThat: t.h1,
    vetBanh: [
      { name: en ? "Home" : "Trang chủ", path: en ? "/en" : "/" },
      { name: en ? "Services" : "Dịch vụ", path: `${tien}/service` },
      { name: N.tenDichVu, path: duongDv },
      { name: t.h1, path: duong },
    ],
    hoiDap: t.hoiDap.map((x) => ({ question: x.q, answer: x.a })),
    nhomDuAn: [{ nhan: N.duAnDaLam, ds: duAnCua.map((r) => ({ path: r.path, title: r.tenThat ?? r.title })) }],
    ...(en ? { lang: "en" } : {}),
    // Cặp hreflang chỉ khi có bản Anh — không khai cặp trỏ sang trang 404.
    ...(DU_LIEU_SU_KIEN_EN[loai] ? { cap: { vi: `/su-kien/${loai}`, en: `/en/su-kien/${loai}` } } : {}),
    noiDungDayDu:
      khoiTrang({
        h1: tenLoai(t),
        // Câu số liệu chung (đợt AJ, B1) — trên trang nằm dưới tiêu đề "Dự án Bee Z đã làm".
        doan: [t.moDau, en ? DU_LIEU_SU_KIEN._uyTinEn : DU_LIEU_SU_KIEN._uyTin],
        muc: [
          { h: N.giaThamKhao, p: [...t.gia.dong.map((d) => `${d.ten}: ${d.gia}.`), t.gia.ghiChu].join("\n\n") },
          ...t.muc.map((m) => ({ h: m.h, p: [...(m.p ?? []), ...(m.y ?? []).map((y) => `${y.t} ${y.d}`)].join("\n\n") })),
        ],
        hoiDap: t.hoiDap,
        lang,
      }) + `<nav aria-label="${esc(N.docThem)}"><h2>${esc(N.docThem)}</h2><ul>${docThem}</ul></nav>`,
  };
};
const routeSuKien = LOAI_SU_KIEN.map((loai) => dungTrangSuKien(loai, "vi"));
// Loại nào chưa có bản dịch thì không dựng /en (giao diện cũng trả 404 cho loại đó).
const routeSuKienEn = LOAI_SU_KIEN.filter((loai) => DU_LIEU_SU_KIEN_EN[loai]).map((loai) => dungTrangSuKien(loai, "en"));
for (const route of routeSuKien) {
  console.log(`✓ dist${route.path}/index.html — "${renderPage(route, dsDichVu, dsDuAn)}"`);
}
for (const route of routeSuKienEn) {
  console.log(`✓ dist${route.path}/index.html — "${renderPage(route, dsDichVuEn, dsDuAnEn)}"`);
}

/*
 * TRANG VỀ BEE Z (/ve-bee-z) — đợt Y, 06/12/2026. Chữ từ src/data/ve-bee-z.json,
 * cùng tệp VeBeeZPage.tsx đọc. Chỉ tiếng Việt.
 */
const VE_BEE_Z = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), "src/data/ve-bee-z.json"), "utf8"));
const routeVeBeeZ = {
  path: "/ve-bee-z",
  title: VE_BEE_Z.tieuDeSeo,
  khongThemDuoi: true,
  description: VE_BEE_Z.moTaSeo,
  loai: "ve-bee-z",
  tenThat: VE_BEE_Z.h1,
  hoiDap: VE_BEE_Z.hoiDap.map((x) => ({ question: x.q, answer: x.a })),
  noiDungDayDu:
    khoiTrang({
      h1: `${VE_BEE_Z.h1}, ${VE_BEE_Z.dongVang}`,
      doan: [VE_BEE_Z.moDau],
      muc: [
        { h: "Thông tin doanh nghiệp", p: VE_BEE_Z.thongTin.map((x) => `${x.k}: ${x.v}.`).join("\n\n") },
        ...VE_BEE_Z.muc.map((m) => ({ h: m.h, p: [...(m.p ?? []), ...(m.y ?? []).map((y) => `${y.t} ${y.d}`)].join("\n\n") })),
        {
          h: "Khách hàng đã làm",
          p: `${VE_BEE_Z.khach.thuongHieu.join(", ")}.\n\nAgency và đơn vị tổ chức đã thuê Bee Z: ${VE_BEE_Z.khach.doiTac.join(", ")}.`,
        },
      ],
      hoiDap: VE_BEE_Z.hoiDap,
      lang: "vi",
    }) + `<nav aria-label="Xem thêm"><ul><li><a href="/team">Đội ngũ</a></li><li><a href="/portfolio">Portfolio</a></li><li><a href="/contact">Liên hệ</a></li></ul></nav>`,
};
console.log(`✓ dist/ve-bee-z/index.html — "${renderPage(routeVeBeeZ, dsDichVu, dsDuAn)}"`);

try {
  for (const route of details) {
    if (route.lang === "en") renderPage(route, dsDichVuEn, dsDuAnEn);
    else renderPage(route, dsDichVu, dsDuAn);
  }
  // Đếm theo tiền tố chứ không theo số dấu gạch: từ khi dự án có địa chỉ phẳng
  // (/du-an/…) thì hai loại có cùng số đoạn, đếm kiểu cũ sẽ ra số sai.
  const dem = (re) => details.filter((r) => re.test(r.path)).length;
  console.log(
    `✓ ${dem(/^\/service\//)} trang dịch vụ + ${dem(/^\/du-an\//)} trang dự án (Việt); ` +
      `${dem(/^\/en\/service\//)} + ${dem(/^\/en\/du-an\//)} (Anh)`,
  );
} catch (e) {
  console.warn(`\n! Lỗi khi dựng trang chi tiết: ${e.message}`);
  warnings++;
}

/**
 * TRANG CHỦ CŨNG PHẢI CÓ LINK — nó là trang duy nhất bị sót.
 *
 * `dist/index.html` chính là file gốc mà mọi trang khác chép ra, nên nó không
 * nằm trong danh sách dựng và lần đầu chạy chỉ có 2 thẻ <a> trong khi các trang
 * khác có 13-79. Trớ trêu: trang được Google ghé nhiều nhất lại là trang không
 * dẫn đi đâu.
 *
 * Ghi ĐÈ sau cùng, khi `base` đã nằm sẵn trong bộ nhớ, nên không ảnh hưởng các
 * trang vừa dựng.
 */
const lienKetTrangChu = khoiLienKet({
  dichVu: dsDichVu,
  duAn: dsDuAn,
  duongDanHienTai: "/",
  loai: "tinh",
  coBaiViet: dsBai.length > 0,
  nhomDuAn: nhomNoiBat("vi"),
  noiDung: khoiTrang({
    h1: [landing?.heroLine1?.vi, landing?.heroLine2?.vi].filter(Boolean).join(" ") || "Bee Z Production",
    // Câu định nghĩa (đợt AP, W5) — đúng chữ ServiceSection.tsx hiện dưới khối dịch vụ.
    doan: [landing?.subheading?.vi, SEO_TINH._dinhNghia.vi],
    muc: dsDichVu.map((d) => ({ h: d.title, p: d.moTa })),
    loiKhach: loiKhachCho({ noiBat: true }, "vi"),
  }),
});
if (lienKetTrangChu) {
  const goc = fs.readFileSync(indexPath, "utf8");
  // Khớp cả khi #root ĐÃ có link — bước trang chủ ghi đè lên chính file gốc,
    // nên chạy script hai lần mà không dựng lại thì lần hai không thấy #root
    // rỗng nữa và bỏ qua toàn bộ 77 trang. Khớp lỏng thì chạy lại bao nhiêu lần
    // cũng ra kết quả như nhau. (Khối chèn vào không chứa <div> nên dấu </div>
    // đầu tiên luôn là dấu đóng của chính #root.)
    const reRoot = /<div id="root">[\s\S]*?<\/div>/i;
  if (reRoot.test(goc)) {
    let moi = goc.replace(reRoot, () => `<div id="root">${lienKetTrangChu}</div>`);
    // Cặp hreflang của trang chủ (chạy lại nhiều lần không nhân đôi).
    if (!moi.includes('hreflang="en"')) moi = moi.replace("</head>", () => `${theHreflang("/", "/en")}  </head>`);
    fs.writeFileSync(indexPath, moi);
    console.log("✓ dist/index.html — đã thêm link nội bộ cho trang chủ");
  } else {
    console.warn("  ! Trang chủ: không tìm thấy #root rỗng, bỏ qua link nội bộ");
    warnings++;
  }
}

// Dữ liệu ghi sẵn cho trang chủ — làm riêng vì trang chủ không đi qua renderPage.
// Hiện duongApiTheoTrang("/") trả rỗng (trang chủ không ghi sẵn, xem lý do ở đó),
// nên khối này chỉ gỡ thẻ cũ nếu có; nhetDuLieuSan gỡ trước khi chèn, chạy lại không nhân đôi.
{
  const routeTrangChuVi = { path: "/" };
  await ganDuLieuSan(routeTrangChuVi);
  const goc = fs.readFileSync(indexPath, "utf8");
  fs.writeFileSync(indexPath, nhetDuLieuSan(goc, routeTrangChuVi.duLieuSan));
  if (routeTrangChuVi.duLieuSan) console.log("✓ dist/index.html — đã ghi sẵn dữ liệu trang chủ");
}

/**
 * KHUNG TRUNG TÍNH cho đường chưa có trang dựng sẵn (đợt N, 01/12/2026).
 *
 * Trước đây nginx trả dist/index.html — tức HTML của TRANG CHỦ — cho mọi đường
 * của ứng dụng chưa được dựng sẵn: bài viết vừa đăng, dự án vừa thêm, trong lúc
 * chờ lần đẩy sau. Bot nhận về tiêu đề trang chủ và canonical trỏ về trang chủ,
 * nên Google có thể coi bài mới là bản sao trang chủ. Lộ ra ngày 01/12 khi đăng
 * 4 bài Lookbook / TikTok.
 *
 * Khung này là `base` (bản gốc, #root rỗng) bỏ hết thứ riêng của trang chủ:
 * canonical, og:url, cặp hreflang, tiêu đề / mô tả trang chủ. Không khai canonical
 * thì Google lấy chính địa chỉ đang đọc; React chạy lên tự gắn tiêu đề, mô tả,
 * canonical đúng của trang (main.tsx vốn đã gỡ thẻ tĩnh trước khi React vẽ).
 * nginx (khối @spa) trả tệp này thay cho index.html.
 */
try {
  let khung = base
    .replace(/\s*<link rel="canonical"[^>]*>/gi, "")
    .replace(/\s*<link rel="alternate" hreflang=[^>]*>/gi, "")
    .replace(/\s*<meta property="og:url"[^>]*>/gi, "")
    // Mô tả / og:title mặc định nói chung về Bee Z nên để nguyên; chỉ tiêu đề
    // trang chủ (có "Sản xuất TVC…") là dễ khiến bài mới bị đọc nhầm thành trang chủ.
    .replace(/<title>[\s\S]*?<\/title>/i, "<title>Bee Z Production</title>");
  if (/rel="canonical"|og:url|hreflang/i.test(khung)) throw new Error("vẫn còn canonical / og:url / hreflang");
  fs.writeFileSync(path.join(DIST, "_khung.html"), khung);
  console.log("✓ dist/_khung.html — khung trung tính cho đường chưa dựng sẵn");
} catch (e) {
  console.warn(`  ! Không dựng được _khung.html: ${e.message}`);
  warnings++;
}

// Bảng giá cưới: điền chữ thật + hỏi–đáp máy đọc vào HTML, và dựng bản tiếng Anh
// /en/bang-gia-psc/ (xem dien-chu-bang-gia-psc.mjs).
try {
  const { dien, faq, en } = dienChuBangGiaPsc(DIST);
  console.log(`✓ dist/bang-gia-psc/ — điền ${dien} chỗ chữ/giá, ${faq} cặp hỏi–đáp máy đọc`);
  console.log(`✓ dist/en/bang-gia-psc/ — ${en.trang} trang tiếng Anh, điền ${en.dien} chỗ chữ/giá, ${en.faq} cặp hỏi–đáp`);
} catch (e) {
  console.warn(`  ! Bỏ qua điền chữ /bang-gia-psc/: ${e.message}`);
  warnings++;
}

// Bảng giá bản tiếng Anh: dựng từ dist/bang-gia/index.html (xem dich-bang-gia-en.mjs).
try {
  const { thieu } = dungBangGiaEn(DIST);
  console.log("✓ dist/en/bang-gia/index.html — bảng giá bản tiếng Anh");
  if (thieu.length) {
    console.warn(`  ! ${thieu.length} đoạn chữ /bang-gia chưa có câu dịch (giữ tiếng Việt): ${thieu.slice(0, 5).join(" | ")}`);
    warnings++;
  }
} catch (e) {
  console.warn(`  ! Không dựng được /en/bang-gia: ${e.message}`);
  warnings++;
}

console.log(`\nĐã sinh ${ROUTES.length + ROUTES_EN.length + 1 + routeBaiViet.length + routeBaiAnh.length + routeSuKien.length + routeSuKienEn.length + 1 + details.length} trang có thẻ mô tả riêng.`);
if (warnings > 0) {
  // Dòng này KHÔNG được đoán nguyên nhân. Trước đây nó khẳng định luôn "mẫu HTML
  // đã đổi", mà giờ cảnh báo còn đến từ chỗ khác (API chạy cũ hơn) — đoán sai
  // nguyên nhân còn hại hơn không đoán, vì nó dẫn người đọc đi sai hướng.
  console.warn(
    `\n! ${warnings} cảnh báo ở trên — đọc kỹ từng cái, mỗi cái có cách chữa riêng.\n` +
      `  Bản dựng vẫn chạy bình thường.`,
  );
}
