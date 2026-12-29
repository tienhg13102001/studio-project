/**
 * Dựng bản tiếng Anh của bảng giá: dist/bang-gia/index.html → dist/en/bang-gia/index.html
 * (đợt Q, 02/12/2026).
 *
 * VÌ SAO DỰNG LÚC BUILD, KHÔNG CHÉP TAY MỘT TỆP THỨ HAI: bảng giá đổi số vài lần
 * một năm. Hai tệp chép tay thì sớm muộn bản Anh báo giá cũ. Ở đây bản Anh lấy
 * NGUYÊN khung, lớp, data-vnd và con số từ bản Việt, chỉ thay chữ theo từ điển
 * `bang-gia-en.json`, nên giá hai bản luôn trùng nhau.
 *
 * SỬA CHỮ Ở BẢN VIỆT thì thêm câu dịch tương ứng vào bang-gia-en.json (khoá là
 * đoạn chữ Việt, khoảng trắng gộp về một dấu cách). Thiếu câu dịch thì bước build
 * KHÔNG hỏng: đoạn đó giữ tiếng Việt và log liệt kê, bài thử thu-dot-q bắt được.
 *
 *   node scripts/dich-bang-gia-en.mjs --liet-ke   # in các đoạn chữ chưa có trong từ điển
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const SITE = "https://www.beezvn.com";

// Tách HTML thành thẻ / chữ. <script>, <style>, chú thích giữ nguyên cả khối.
const TACH = /(<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<[^>]+>)/i;
const gon = (s) => s.replace(/\s+/g, " ").trim();
const coChu = (s) => /[A-Za-zÀ-ỹĐđ]/.test(s);
// Thuộc tính người đọc / máy đọc thấy được.
const THUOC_TINH = /\s(aria-label|title|alt|placeholder)="([^"]*)"/g;

function docTuDien() {
  return JSON.parse(fs.readFileSync(path.join(DIR, "bang-gia-en.json"), "utf8"));
}

/** Đổi 1.500.000 → 1,500,000 (chỉ trong ô giá có data-vnd). */
const soAnh = (html) =>
  html.replace(
    /(<span class="v" data-vnd="(\d+)">)([\d.]+)(<\/span>)/g,
    (_, mo, vnd, hien, dong) => mo + Number(vnd).toLocaleString("en-US") + dong,
  );

export function dichBangGia(htmlVi, tuDien = docTuDien()) {
  const thieu = new Set();
  const dich = (raw) => {
    const k = gon(raw);
    if (!k || !coChu(k)) return raw;
    if (Object.prototype.hasOwnProperty.call(tuDien, k)) {
      const dau = raw.match(/^\s*/)[0];
      const cuoi = raw.match(/\s*$/)[0];
      return dau + tuDien[k] + cuoi;
    }
    thieu.add(k);
    return raw;
  };

  // Nút đổi ngôn ngữ trên thanh trên (03/12/2026): bản Anh thay CẢ thẻ (cờ, chữ,
  // địa chỉ đều khác) chứ không dịch từng chữ — cất ra chỗ đánh dấu, cuối hàm đặt lại.
  const NUT_NGON_NGU = /<a class="nav-lang"[^>]*>[\s\S]*?<\/a>/;
  const coNut = NUT_NGON_NGU.test(htmlVi);
  const phan = htmlVi.replace(NUT_NGON_NGU, "<!--NUT-NGON-NGU-->").split(TACH);
  let trongHead = true;
  const ra = phan.map((p) => {
    if (!p) return p;
    if (p.startsWith("<")) {
      if (/^<body\b/i.test(p)) trongHead = false;
      // Chữ nằm trong CSS (content:"…" của nhãn "phổ biến", "Bee Z đề xuất").
      if (/^<style/i.test(p)) {
        return Object.entries(tuDien.__css || {}).reduce((s, [vi, en]) => s.split(vi).join(en), p);
      }
      if (/^<(script|!--)/i.test(p)) return p;
      return p.replace(THUOC_TINH, (m, ten, gt) => (coChu(gt) ? ` ${ten}="${dich(gt)}"` : m));
    }
    // Chữ trong <head> (chỉ có <title>) xử lý riêng ở dưới.
    return trongHead ? p : dich(p);
  });
  let html = ra.join("");

  // ── <head>: ngôn ngữ, địa chỉ chính thức, cặp hreflang, thẻ chia sẻ ──
  const t = tuDien.__head;
  html = html
    .replace(/<html lang="vi">/, '<html lang="en">')
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${t.title}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${t.description}$2`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${SITE}/en/bang-gia$2`)
    .replace(/(<meta property="og:locale" content=")[^"]*(")/, "$1en_US$2")
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${SITE}/en/bang-gia$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${t.title}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${t.description}$2`)
    .replace(/(<meta property="og:image:alt" content=")[^"]*(")/, `$1${t.ogAlt}$2`)
    .replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${t.title}$2`)
    .replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${t.description}$2`);

  // JSON-LD: tên, mô tả, địa chỉ, ngôn ngữ của TRANG (doanh nghiệp giữ nguyên).
  html = html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/, (_, mo, json, dong) => {
    const d = JSON.parse(json);
    d.name = t.title;
    d.description = t.description;
    d.url = `${SITE}/en/bang-gia`;
    d.inLanguage = "en";
    return mo + "\n" + JSON.stringify(d) + "\n" + dong;
  });

  // Link sang trang khác (CHỈ thẻ <a>, không đụng cặp hreflang trong <head>):
  // trang có bản Anh thì trỏ sang bản Anh.
  html = html.replace(/<a[\s][^>]*>/g, (the) =>
    the
      .replace(/href="https:\/\/www\.beezvn\.com"/, `href="${SITE}/en"`)
      .replace(/href="https:\/\/www\.beezvn\.com\/(portfolio|service\/[a-z0-9-]+)"/, `href="${SITE}/en/$1"`)
      .replace(/href="https:\/\/www\.beezvn\.com\/bang-gia"/, `href="${SITE}/en/bang-gia"`),
  );

  // Số điện thoại bản Anh (đợt AP, 30/12/2026, câu H2): chữ "+84 967 33 55 77" và link
  // tel:+84… để khách nước ngoài gọi được. Chữ chỉ có chữ số không đi qua từ điển nên
  // thay riêng ở đây; link Zalo (zalo.me/0967335577) giữ nguyên.
  html = html.replace(/href="tel:0967335577"/g, 'href="tel:+84967335577"').replace(/>0967 33 55 77</g, ">+84 967 33 55 77<");

  // Chip đổi ngôn ngữ (hàng chip dưới giá khởi điểm): bản Việt trỏ English,
  // bản Anh trỏ Tiếng Việt. Chạy SAU bước đổi link ở trên.
  html = html.replace(
    /<a class="lang-chip" href="[^"]*" hreflang="en" lang="en">English<\/a>/,
    `<a class="lang-chip" href="${SITE}/bang-gia" hreflang="vi" lang="vi">Tiếng Việt</a>`,
  );

  // Nút trên thanh: bản Anh hiện cờ Anh + "EN", bấm về bản Việt — giống nút ở web
  // chính (hiện ngôn ngữ đang xem). Cờ lấy từ src/assets/icons/UKFlag.tsx.
  if (coNut) {
    const coAnh =
      '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 32 32">' +
      '<rect x="1" y="4" width="30" height="24" rx="4" ry="4" fill="#071b65"></rect>' +
      '<path d="M5.101,4h-.101c-1.981,0-3.615,1.444-3.933,3.334L26.899,28h.101c1.981,0,3.615-1.444,3.933-3.334L5.101,4Z" fill="#fff"></path>' +
      '<path d="M22.25,19h-2.5l9.934,7.947c.387-.353,.704-.777,.929-1.257l-8.363-6.691Z" fill="#b92932"></path>' +
      '<path d="M1.387,6.309l8.363,6.691h2.5L2.316,5.053c-.387,.353-.704,.777-.929,1.257Z" fill="#b92932"></path>' +
      '<path d="M5,28h.101L30.933,7.334c-.318-1.891-1.952-3.334-3.933-3.334h-.101L1.067,24.666c.318,1.891,1.952,3.334,3.933,3.334Z" fill="#fff"></path>' +
      '<rect x="13" y="4" width="6" height="24" fill="#fff"></rect><rect x="1" y="13" width="30" height="6" fill="#fff"></rect>' +
      '<rect x="14" y="4" width="4" height="24" fill="#b92932"></rect><rect x="1" y="14" width="30" height="4" fill="#b92932"></rect>' +
      '<path d="M28.222,4.21l-9.222,7.376v1.414h.75l9.943-7.94c-.419-.384-.918-.671-1.471-.85Z" fill="#b92932"></path>' +
      '<path d="M2.328,26.957c.414,.374,.904,.656,1.447,.832l9.225-7.38v-1.408h-.75L2.328,26.957Z" fill="#b92932"></path></svg>';
    html = html.replace(
      "<!--NUT-NGON-NGU-->",
      `<a class="nav-lang" href="${SITE}/bang-gia" hreflang="vi" lang="vi" aria-label="Chuyển sang tiếng Việt" title="Chuyển sang tiếng Việt">${coAnh}EN</a>`,
    );
  }

  return { html: soAnh(html), thieu: [...thieu] };
}

/** Gọi từ prerender-meta.mjs sau khi vite đã chép public/ sang dist/. */
export function dungBangGiaEn(distDir) {
  const vao = path.join(distDir, "bang-gia", "index.html");
  const { html, thieu } = dichBangGia(fs.readFileSync(vao, "utf8"));
  const raDir = path.join(distDir, "en", "bang-gia");
  fs.mkdirSync(raDir, { recursive: true });
  fs.writeFileSync(path.join(raDir, "index.html"), html);
  return { thieu };
}

if (process.argv.includes("--liet-ke")) {
  const vi = fs.readFileSync(path.join(DIR, "..", "public", "bang-gia", "index.html"), "utf8");
  let tuDien = { __head: { title: "", description: "", ogAlt: "" } };
  try {
    tuDien = docTuDien();
  } catch {
    /* chưa có từ điển: liệt kê hết */
  }
  const { thieu } = dichBangGia(vi, tuDien);
  console.log(JSON.stringify(thieu, null, 1));
  console.error(`${thieu.length} đoạn chưa có câu dịch`);
}
