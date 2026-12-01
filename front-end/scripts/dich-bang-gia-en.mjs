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

  const phan = htmlVi.split(TACH);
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

  // Chip đổi ngôn ngữ (hàng chip dưới giá khởi điểm): bản Việt trỏ English,
  // bản Anh trỏ Tiếng Việt. Chạy SAU bước đổi link ở trên.
  html = html.replace(
    /<a class="lang-chip" href="[^"]*" hreflang="en" lang="en">English<\/a>/,
    `<a class="lang-chip" href="${SITE}/bang-gia" hreflang="vi" lang="vi">Tiếng Việt</a>`,
  );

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
