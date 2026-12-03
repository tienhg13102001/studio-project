/**
 * Dựng HTML có chữ THẬT cho bảng giá cưới /bang-gia-psc/ lúc dựng web:
 *   - đợt N (01/12/2026, phiếu M mục C1): điền chữ tiếng Việt vào trang đầu;
 *   - đợt U (03/12/2026): thêm bản tiếng Anh ở địa chỉ riêng /en/bang-gia-psc/
 *     (3 trang), và điền chữ cho cả trang tính giá bao-gia.html.
 *
 * VÌ SAO: trang này là web tĩnh riêng (Bee Z Wedding Film), mọi chữ và giá nằm
 * trong assets/js/data.js rồi được JavaScript đổ vào các thẻ `data-i18n` lúc mở
 * trang. HTML thô vì thế gần như trống: đo 01/12 chỉ ~124 chữ, thẻ H1 rỗng, không
 * có dữ liệu máy đọc nào. Google chạy JavaScript thì vẫn thấy (chậm), còn bot của
 * ChatGPT, Claude, Perplexity thì thấy một trang giá cưới trắng trơn. Bản tiếng Anh
 * thì trước đợt U chỉ là nút EN đổi chữ tại chỗ, cùng một địa chỉ — Google không
 * bao giờ thấy, nên khách nước ngoài tìm "wedding videographer Hanoi" không ra.
 *
 * CÁCH LÀM: chạy đúng data.js + common.js của trang trong một hộp cát Node, lấy
 * chữ qua chính hàm BZ.t / BZ.fmt / BZ.fromPrice mà trình duyệt dùng, rồi điền vào
 * các thẻ còn RỖNG. Khi trang chạy, JavaScript vẫn ghi đè đúng chữ đó, nên khách
 * không thấy khác gì. Tệp nguồn trong public/ KHÔNG bị sửa: Hằng sửa giá hay câu
 * chữ (Việt lẫn Anh) trong data.js thì lần dựng sau tự theo, không bao giờ lệch.
 *
 * Bản Anh: chép index/bao-gia/xac-nhan sang dist/en/bang-gia-psc/, đổi <head>
 * (lang, canonical, tiêu đề, mô tả, og), gắn data-lang-trang="en" để common.js mở
 * thẳng tiếng Anh. Ảnh/CSS/JS KHÔNG chép: nginx chuyển /en/bang-gia-psc/assets/
 * về /bang-gia-psc/assets/ (một bản duy nhất, trình duyệt dùng chung bộ nhớ đệm).
 *
 * THỨ TỰ: bản Anh phải dựng từ HTML gốc (thẻ còn rỗng), nên chạy TRƯỚC bước điền
 * chữ tiếng Việt — cả hai nằm trong dienChuBangGiaPsc() dưới đây cho khỏi đảo nhầm.
 *
 * Hỏng ở đâu cũng chỉ ném lỗi để bước dựng ghi cảnh báo — trang Việt vẫn chạy như cũ.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const SITE = "https://www.beezvn.com";

const esc = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Câu cho <head> bản Anh. data.js chỉ có `seo.title`, không có câu mô tả, nên câu
 * mô tả và tiêu đề khi chia sẻ link viết ở đây (dịch sát câu Việt đang có trong
 * <head> từng trang, dùng đúng chữ Hằng đã dịch: "bundle", "estimate"...).
 * Tiêu đề tab KHÔNG viết ở đây: lấy qua BZ.t(data-title) như trình duyệt làm.
 */
const HEAD_EN = {
  "index.html": {
    moTa: "Estimate your wedding photo and film costs with Bee Z Wedding Film in Hanoi. Pick your schedule and bundle, and see clear prices.",
    ogTieuDe: "Bee Z Wedding Film — Wedding photo and film prices in Hanoi",
  },
  "bao-gia.html": {
    moTa: "Choose your schedule, bundle and add-ons to see an estimated wedding photo and film cost right on the page.",
    ogTieuDe: "Build your wedding estimate — Bee Z Wedding Film",
  },
  "xac-nhan.html": { moTa: null, ogTieuDe: null },
};
/** Trang nào được điền chữ + được Google lập chỉ mục (xac-nhan.html là trang cảm ơn, noindex). */
const TRANG = ["index.html", "bao-gia.html", "xac-nhan.html"];
const DIEN_CHU = new Set(["index.html", "bao-gia.html"]);

/** Nạp data.js + common.js vào hộp cát, trả về đối tượng BZ ở ngôn ngữ `lang`. */
function napBZ(thuMucJs, lang = "vi") {
  const noop = () => {};
  const phanTu = () => ({
    setAttribute: noop, getAttribute: () => null, addEventListener: noop, appendChild: noop,
    dispatchEvent: noop, classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    style: {}, querySelectorAll: () => [], querySelector: () => null,
  });
  const ctx = {
    document: { ...phanTu(), documentElement: phanTu(), body: phanTu(), readyState: "loading", createElement: phanTu, getElementById: () => null },
    localStorage: { getItem: () => null, setItem: noop },
    navigator: { language: lang },
    location: { search: "", href: "", pathname: "", hash: "" },
    matchMedia: () => ({ matches: false, addEventListener: noop }),
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    setTimeout, console,
  };
  ctx.window = ctx;
  ctx.self = ctx;
  vm.createContext(ctx);
  for (const f of ["data.js", "common.js"]) {
    vm.runInContext(fs.readFileSync(path.join(thuMucJs, f), "utf8"), ctx, { filename: f, timeout: 2000 });
  }
  if (!ctx.BZ?.t || !ctx.BZ?.fmt) throw new Error("data.js/common.js không còn hàm BZ.t / BZ.fmt");
  if (lang !== "vi") {
    if (typeof ctx.BZ.setLang !== "function") throw new Error("common.js không còn hàm BZ.setLang");
    ctx.BZ.setLang(lang);
    if (ctx.BZ.lang?.() !== lang) throw new Error(`BZ.setLang("${lang}") không đổi được ngôn ngữ`);
  }
  return ctx.BZ;
}

/** Điền chữ vào các thẻ còn rỗng + khối FAQPage. Trả về HTML mới và số đếm. */
function dienHtml(html, BZ) {
  const coKhoa = (k) => Object.prototype.hasOwnProperty.call(BZ.T || {}, k);
  let dien = 0;
  // Chỉ điền thẻ còn RỖNG (mở xong đóng ngay): <h1 data-i18n="hero.h1"></h1>.
  // Thẻ đã có chữ hoặc có thẻ con thì để nguyên, không đoán.
  html = html.replace(/(<([a-z][a-z0-9]*)\b[^>]*\sdata-i18n="([^"]+)"[^>]*>)(<\/\2>)/gi, (m, mo, _the, khoa, dong) => {
    if (!coKhoa(khoa)) return m;
    const chu = String(BZ.t(khoa)).replace(/\s*\n\s*/g, " ").trim();
    if (!chu) return m;
    dien++;
    return mo + esc(chu) + dong;
  });
  // Giá "Từ …" của ba lịch quay chụp (home.js điền bằng BZ.fromPrice).
  if (typeof BZ.fromPrice === "function") {
    html = html.replace(/(<([a-z][a-z0-9]*)\b[^>]*\sdata-from="([^"]+)"[^>]*>)(<\/\2>)/gi, (m, mo, _the, k, dong) => {
      const n = Number(BZ.fromPrice(k));
      if (!Number.isFinite(n) || n <= 0) return m;
      dien++;
      return mo + esc(BZ.fmt(n)) + dong;
    });
  }

  // FAQPage từ đúng các câu hỏi–đáp có mặt trên trang, theo thứ tự trên trang.
  const khoaHoi = [...html.matchAll(/data-i18n="(faq\.\d+)\.q"/g)].map((x) => x[1]);
  const cap = [...new Set(khoaHoi)]
    .filter((k) => coKhoa(k + ".q") && coKhoa(k + ".a"))
    .map((k) => ({
      q: String(BZ.t(k + ".q")).replace(/\s+/g, " ").trim(),
      a: String(BZ.t(k + ".a")).replace(/\s+/g, " ").trim(),
    }))
    .filter((x) => x.q && x.a);
  // Gỡ khối cũ (chạy lại bước dựng không nhân đôi).
  html = html.replace(/\s*<script type="application\/ld\+json" data-bang-gia-psc="1">[\s\S]*?<\/script>/g, "");
  if (cap.length) {
    const ld = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: cap.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })),
    };
    const the = `<script type="application/ld+json" data-bang-gia-psc="1">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`;
    if (!/<\/head>/i.test(html)) throw new Error("không thấy </head>");
    html = html.replace(/<\/head>/i, `${the}\n</head>`);
  }
  return { html, dien, faq: cap.length };
}

/** Thay nội dung một thẻ <meta> / <link> đã có; không thấy thì ném lỗi (mẫu HTML đã đổi). */
function thayThe(html, mau, moi, ten) {
  if (!mau.test(html)) throw new Error(`không thấy ${ten}`);
  return html.replace(mau, moi);
}

/** Đổi <head> + thẻ <html> của một trang sang bản Anh. */
function doiHeadSangAnh(html, trang, BZ) {
  const duongVi = `${SITE}/bang-gia-psc/${trang === "index.html" ? "" : trang}`;
  const duongEn = `${SITE}/en/bang-gia-psc/${trang === "index.html" ? "" : trang}`;
  html = thayThe(html, /<html lang="vi" data-lang-trang="vi"/, '<html lang="en" data-lang-trang="en"', "<html lang=vi data-lang-trang=vi>");
  // Tiêu đề tab: đúng công thức common.js dùng (BZ.t(data-title) + " · Bee Z Wedding Film").
  // BZ.t chèn dấu cách không ngắt để chữ trên trang không đứt dòng; tiêu đề thì bỏ đi.
  const khoaTieuDe = /<html[^>]*\sdata-title="([^"]+)"/.exec(html)?.[1];
  if (!khoaTieuDe) throw new Error("thiếu data-title trên <html>");
  const tieuDe = `${String(BZ.t(khoaTieuDe)).replace(/\u00A0/g, " ").trim()} · Bee Z Wedding Film`;
  html = thayThe(html, /<title>[\s\S]*?<\/title>/, `<title>${esc(tieuDe)}</title>`, "<title>");
  // canonical + og:url trỏ chính nó; hreflang (cặp vi/en/x-default) giữ nguyên, giống hệt bản Việt.
  if (/rel="canonical"/.test(html)) {
    html = thayThe(html, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${duongEn}">`, "canonical");
    if (!html.includes(`hreflang="en" href="${duongEn}"`)) throw new Error(`hreflang en không trỏ ${duongEn}`);
    if (!html.includes(`hreflang="vi" href="${duongVi}"`)) throw new Error(`hreflang vi không trỏ ${duongVi}`);
  }
  if (/property="og:url"/.test(html)) html = thayThe(html, /<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${duongEn}">`, "og:url");
  if (/property="og:locale"/.test(html)) html = thayThe(html, /<meta property="og:locale" content="vi_VN">/, '<meta property="og:locale" content="en_US">', "og:locale");
  const { moTa, ogTieuDe } = HEAD_EN[trang];
  if (moTa) {
    html = thayThe(html, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(moTa)}">`, "description");
    if (/property="og:description"/.test(html))
      html = thayThe(html, /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(moTa)}">`, "og:description");
  }
  if (ogTieuDe && /property="og:title"/.test(html))
    html = thayThe(html, /<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(ogTieuDe)}">`, "og:title");
  return html;
}

/**
 * @param {string} dist  thư mục dist của web
 * @returns {{dien:number, faq:number, en:{dien:number, faq:number, trang:number}}}
 *   số thẻ đã điền / số cặp hỏi–đáp ở trang đầu bản Việt, và tổng của bản Anh
 */
export function dienChuBangGiaPsc(dist) {
  const goc = path.join(dist, "bang-gia-psc");
  const js = path.join(goc, "assets", "js");

  // 1) Bản Anh — từ HTML gốc, TRƯỚC khi bản Việt được điền chữ.
  const BZen = napBZ(js, "en");
  const raEn = path.join(dist, "en", "bang-gia-psc");
  fs.mkdirSync(raEn, { recursive: true });
  const en = { dien: 0, faq: 0, trang: 0 };
  for (const trang of TRANG) {
    let html = fs.readFileSync(path.join(goc, trang), "utf8");
    if (/data-bang-gia-psc="1"/.test(html)) throw new Error(`${trang} đã bị điền chữ trước khi dựng bản Anh`);
    html = doiHeadSangAnh(html, trang, BZen);
    if (DIEN_CHU.has(trang)) {
      const r = dienHtml(html, BZen);
      if (r.dien === 0) throw new Error(`bản Anh ${trang}: không điền được thẻ nào`);
      html = r.html;
      en.dien += r.dien;
      en.faq += r.faq;
    }
    fs.writeFileSync(path.join(raEn, trang), html);
    en.trang++;
  }

  // 2) Bản Việt — điền tại chỗ.
  const BZvi = napBZ(js, "vi");
  let dien = 0;
  let faq = 0;
  for (const trang of DIEN_CHU) {
    const tep = path.join(goc, trang);
    const r = dienHtml(fs.readFileSync(tep, "utf8"), BZvi);
    fs.writeFileSync(tep, r.html);
    dien += r.dien;
    faq += r.faq;
  }
  return { dien, faq, en };
}
