import { Marked } from "marked";
import { lienKetGoi } from "#lib/soDienThoai";

/**
 * Đổi thân bài (Markdown) sang HTML để hiện trên web.
 *
 * CHẶN HTML THÔ: Markdown cho phép gõ thẳng thẻ HTML, tức là ai sửa được bài
 * là chèn được <script> lên web. Ô soạn chỉ quản trị dùng, nhưng tài khoản có
 * thể bị lộ — nên mọi đoạn HTML thô bị hiện thành chữ thường chứ không chạy.
 * Link `javascript:` cũng bị bỏ.
 *
 * GIỐNG HỆT bản trong scripts/prerender-meta.mjs (bản dựng sẵn cho máy tìm kiếm).
 * Sửa một chỗ thì sửa cả hai, không thì Google đọc một bài, khách đọc một bài.
 */
const thoat = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Tên neo cho tiêu đề mục: "Giá combo 2026?" → "gia-combo-2026". Dùng cho mục
 * lục đầu bài (đợt V, mục C11) và để gửi link thẳng tới một mục ("#cau-hoi-thuong-gap").
 */
export function tenNeo(chu: string): string {
  return (
    chu
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "muc"
  );
}

/** Neo đã dùng trong lượt dựng hiện tại — hai mục trùng tên thì mục sau thêm "-2". */
let neoDaDung = new Map<string, number>();
function neoMoi(chu: string): string {
  const goc = tenNeo(chu);
  const n = (neoDaDung.get(goc) ?? 0) + 1;
  neoDaDung.set(goc, n);
  return n === 1 ? goc : `${goc}-${n}`;
}

/** Chữ trơn của một ô tiêu đề bảng (bỏ **, `, link) để làm nhãn cho thẻ trên điện thoại. */
const chuONhan = (s: string) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "").trim();

const md = new Marked({
  gfm: true,
  renderer: {
    html({ text }) {
      return thoat(text);
    },
    // Mục lớn (##) có id để mục lục và link "#…" nhảy tới được.
    heading({ tokens, depth, text }) {
      const chu = this.parser.parseInline(tokens);
      return depth === 2 ? `<h2 id="${neoMoi(chuONhan(text))}">${chu}</h2>\n` : `<h${depth}>${chu}</h${depth}>\n`;
    },
    // Mỗi ô mang tên cột (data-label): trên điện thoại bảng thành thẻ "nhãn — giá
    // trị" (đợt V, mục C1 — Hoàn chọn kiểu thẻ), khách thấy đủ cột giá không phải
    // kéo ngang. Máy tính vẫn là bảng như cũ. CSS ở index.css (.bai-viet table).
    table({ header, rows }) {
      const nhan = header.map((o) => chuONhan(o.text));
      const canh = (a: string | null) => (a ? ` style="text-align:${a}"` : "");
      const dau = header.map((o) => `<th${canh(o.align)}>${this.parser.parseInline(o.tokens)}</th>`).join("");
      const than = rows
        .map(
          (hang) =>
            `<tr>${hang
              .map((o, i) => `<td data-label="${thoat(nhan[i] ?? "")}"${canh(o.align)}>${this.parser.parseInline(o.tokens)}</td>`)
              .join("")}</tr>`,
        )
        .join("");
      return `<table><thead><tr>${dau}</tr></thead>${than ? `<tbody>${than}</tbody>` : ""}</table>\n`;
    },
    link({ href, title, tokens }) {
      const chu = this.parser.parseInline(tokens);
      if (!/^(https?:|mailto:|tel:|\/|#)/i.test(href)) return chu;
      // Link ra ngoài mở tab mới; link trong beezvn.com giữ nguyên tab.
      const ngoai = /^https?:/i.test(href) && !/^https?:\/\/(www\.)?beezvn\.com/i.test(href);
      return `<a href="${thoat(href)}"${title ? ` title="${thoat(title)}"` : ""}${
        ngoai ? ' target="_blank" rel="noopener"' : ""
      }>${chu}</a>`;
    },
  },
});

/**
 * Số di động viết trong bài ("0967 33 55 77", "0967.33.55.77") thành link bấm gọi
 * (đợt V, mục C10): trước đây là chữ trơn, khách đọc trên điện thoại phải chép
 * tay. Chỉ đổi chữ NẰM NGOÀI thẻ <a> và ngoài thuộc tính của thẻ. Số đứng cuối câu
 * ("…55 77.") vẫn nhận; không nhận khúc giữa một dãy số dài (giá "1.500.000").
 */
const SO_DI_DONG = /(?<!\d|\d[.,])0[35789]\d(?:[ .]?\d){7}(?!\d|[.,]\d)/g;
function soThanhLinkGoi(html: string): string {
  return html
    .split(/(<a\b[\s\S]*?<\/a>|<[^>]+>)/)
    .map((manh, i) =>
      i % 2 === 1
        ? manh
        : manh.replace(SO_DI_DONG, (so) => `<a href="${lienKetGoi(so)}">${so}</a>`),
    )
    .join("");
}

export function markdownSangHtml(noiDung: string): string {
  neoDaDung = new Map();
  // Bỏ chú thích <!-- ... --> (bản nháp ghi nguồn số liệu bằng chú thích):
  // để nguyên thì bộ chặn HTML thô ở trên biến chúng thành chữ hiện lên trang.
  return soThanhLinkGoi(md.parse(noiDung.replace(/<!--[\s\S]*?-->/g, ""), { async: false }) as string);
}

/**
 * Mục lục "Trong bài này" (đợt V, mục C11): các mục ## của bài, cùng tên neo với
 * id mà `markdownSangHtml` gắn vào tiêu đề. Bài dài 11–15 màn hình điện thoại
 * nên khách cần lối nhảy thẳng tới bảng giá hay phần hỏi–đáp.
 */
export function mucLuc(noiDung: string): { id: string; chu: string }[] {
  const daDung = new Map<string, number>();
  const ra: { id: string; chu: string }[] = [];
  let trongKhoiMa = false;
  for (const d of noiDung.replace(/<!--[\s\S]*?-->/g, "").replace(/\r\n/g, "\n").split("\n")) {
    if (/^\s*```/.test(d)) trongKhoiMa = !trongKhoiMa;
    if (trongKhoiMa) continue;
    const m = /^##\s+(.+?)\s*#*\s*$/.exec(d);
    if (!m) continue;
    const chu = chuONhan(m[1]);
    const goc = tenNeo(chu);
    const n = (daDung.get(goc) ?? 0) + 1;
    daDung.set(goc, n);
    ra.push({ id: n === 1 ? goc : `${goc}-${n}`, chu });
  }
  return ra;
}

/** Bỏ ký hiệu Markdown, còn chữ trơn để đưa vào dữ liệu máy đọc. */
const chuTron = (s: string) =>
  s
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(?:[-+]|\d+\.)\s+/gm, "")
    .replace(/[*`>#]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Tách các cặp hỏi–đáp trong mục "## Câu hỏi thường gặp" của bài (mỗi câu hỏi là
 * một "### …", câu trả lời là các dòng bên dưới) để khai dữ liệu máy đọc FAQPage
 * (đợt N, 01/12/2026). Google gần như không còn hiện ô hỏi–đáp cho web thường,
 * nhưng AI và Google đọc ra được cặp câu hỏi–trả lời rõ ràng để trích.
 *
 * GIỐNG HỆT bản trong scripts/prerender-meta.mjs. Sửa một chỗ thì sửa cả hai.
 */
export function hoiDapTuMarkdown(noiDung: string): { question: string; answer: string }[] {
  const dong = noiDung.replace(/<!--[\s\S]*?-->/g, "").replace(/\r\n/g, "\n").split("\n");
  const ra: { question: string; answer: string }[] = [];
  let trong = false;
  let hoi = "";
  let dap: string[] = [];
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

/** Số phút đọc, ước theo 200 chữ/phút. */
export function phutDoc(noiDung: string): number {
  const chu = noiDung.replace(/<!--[\s\S]*?-->/g, "").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(chu / 200));
}

/** "24 tháng 11, 2026" */
export function ngayViet(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : `${d.getDate()} tháng ${d.getMonth() + 1}, ${d.getFullYear()}`;
}

/** Ngày đăng cho bài tiếng Anh (đợt AC): "7 December 2026". */
export function ngayAnh(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

const THANG_ANH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Ngày theo giờ Việt Nam. Máy dựng sẵn HTML chạy giờ UTC: sửa lúc 23h giờ VN mà tính theo UTC là lùi một ngày. */
function ngayGioVn(iso: string): { y: number; m: number; d: number } | null {
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return null;
  const p: Record<string, string> = {};
  for (const x of new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(t))
    p[x.type] = x.value;
  return { y: Number(p.year), m: Number(p.month), d: Number(p.day) };
}

/**
 * Dòng "Cập nhật …" dưới tiêu đề bài (đợt AJ, đề xuất B3). Bot AI ưu tiên trang
 * có ngày sửa gần; JSON-LD đã khai `dateModified` nên ngày hiện trên trang phải
 * khớp ngày đó. Trả "" khi bài chưa sửa sang ngày khác ngày đăng — không hiện
 * hai ngày giống nhau. GIỐNG HỆT ngayCapNhat trong scripts/prerender-meta.mjs.
 */
export function ngayCapNhat(ngayDang: string | null | undefined, ngaySua: string | null | undefined, en: boolean): string {
  const sua = ngaySua ? ngayGioVn(ngaySua) : null;
  if (!sua) return "";
  const dang = ngayDang ? ngayGioVn(ngayDang) : null;
  const so = (x: { y: number; m: number; d: number }) => x.y * 10000 + x.m * 100 + x.d;
  if (dang && so(sua) <= so(dang)) return "";
  return en ? `Updated ${sua.d} ${THANG_ANH[sua.m - 1]} ${sua.y}` : `Cập nhật ${sua.d} tháng ${sua.m}, ${sua.y}`;
}
