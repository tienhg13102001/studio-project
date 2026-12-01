/**
 * Điền chữ THẬT vào HTML của trang bảng giá cưới /bang-gia-psc/ lúc dựng web
 * (đợt N, 01/12/2026, phiếu M mục C1).
 *
 * VÌ SAO: trang này là web tĩnh riêng (Bee Z Wedding Film), mọi chữ và giá nằm
 * trong assets/js/data.js rồi được JavaScript đổ vào các thẻ `data-i18n` lúc mở
 * trang. HTML thô vì thế gần như trống: đo 01/12 chỉ ~124 chữ, thẻ H1 rỗng, không
 * có dữ liệu máy đọc nào. Google chạy JavaScript thì vẫn thấy (chậm), còn bot của
 * ChatGPT, Claude, Perplexity thì thấy một trang giá cưới trắng trơn.
 *
 * CÁCH LÀM: chạy đúng data.js + common.js của trang trong một hộp cát Node, lấy
 * chữ tiếng Việt qua chính hàm BZ.t / BZ.fmt / BZ.fromPrice mà trình duyệt dùng,
 * rồi điền vào các thẻ còn RỖNG trong dist/bang-gia-psc/index.html. Khi trang chạy,
 * JavaScript vẫn ghi đè đúng chữ đó (hoặc chữ tiếng Anh nếu khách chọn EN), nên
 * khách không thấy khác gì. Tệp nguồn trong public/ KHÔNG bị sửa: Hằng sửa giá hay
 * câu chữ trong data.js thì lần dựng sau chữ cho bot tự theo, không bao giờ lệch.
 *
 * Kèm khối dữ liệu máy đọc FAQPage lấy từ các câu hỏi–đáp đang có trên trang.
 *
 * Hỏng ở đâu cũng chỉ trả về lỗi để bước dựng ghi cảnh báo — trang vẫn chạy như cũ.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const esc = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Nạp data.js + common.js vào hộp cát, trả về đối tượng BZ (ngôn ngữ mặc định: vi). */
function napBZ(thuMucJs) {
  const noop = () => {};
  const phanTu = () => ({
    setAttribute: noop, getAttribute: () => null, addEventListener: noop, appendChild: noop,
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    style: {}, querySelectorAll: () => [], querySelector: () => null,
  });
  const ctx = {
    document: { ...phanTu(), documentElement: phanTu(), body: phanTu(), readyState: "loading", createElement: phanTu, getElementById: () => null },
    localStorage: { getItem: () => null, setItem: noop },
    navigator: { language: "vi" },
    location: { search: "", href: "" },
    matchMedia: () => ({ matches: false, addEventListener: noop }),
    setTimeout, console,
  };
  ctx.window = ctx;
  ctx.self = ctx;
  vm.createContext(ctx);
  for (const f of ["data.js", "common.js"]) {
    vm.runInContext(fs.readFileSync(path.join(thuMucJs, f), "utf8"), ctx, { filename: f, timeout: 2000 });
  }
  if (!ctx.BZ?.t || !ctx.BZ?.fmt) throw new Error("data.js/common.js không còn hàm BZ.t / BZ.fmt");
  return ctx.BZ;
}

/**
 * @param {string} dist  thư mục dist của web
 * @returns {{dien:number, faq:number}}  số thẻ đã điền, số cặp hỏi–đáp đã khai
 */
export function dienChuBangGiaPsc(dist) {
  const tep = path.join(dist, "bang-gia-psc", "index.html");
  let html = fs.readFileSync(tep, "utf8");
  const BZ = napBZ(path.join(dist, "bang-gia-psc", "assets", "js"));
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

  fs.writeFileSync(tep, html);
  return { dien, faq: cap.length };
}
