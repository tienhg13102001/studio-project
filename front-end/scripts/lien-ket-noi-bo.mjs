/**
 * Dựng khối link nội bộ để nhét vào HTML tĩnh của từng trang.
 *
 * VÌ SAO CẦN — đây là nguyên nhân gốc khiến 48 trang không được lập chỉ mục:
 *
 * Web là một ứng dụng chạy bằng JavaScript, nên HTML thô mà Google nhận ở lượt
 * quét ĐẦU TIÊN có đúng `<div id="root"></div>` rỗng — KHÔNG MỘT THẺ <a> NÀO.
 * Đo ngày 21/08/2026: trang chủ 0 link, trang portfolio 0 link, trang dịch vụ
 * 0 link. Phải chạy JavaScript xong mới có 66 link tới dự án.
 *
 * Google biết 78 địa chỉ kia chỉ nhờ sitemap. Nhưng sitemap chỉ nói "mấy trang
 * này TỒN TẠI", còn link nội bộ mới nói "mấy trang này QUAN TRỌNG". Không trang
 * nào trỏ tới thì Google xếp vào diện chờ — đúng cái Search Console gọi là
 * "Đã phát hiện thấy – hiện chưa được lập chỉ mục", 48 trang, khớp chính xác
 * số địa chỉ trong sitemap chưa được lập chỉ mục (78 − 30).
 *
 * KHÔNG PHẢI LINK ẨN. Đây là đúng những link mà ứng dụng cũng dựng ra sau khi
 * chạy — trang portfolio thật sự có đủ 66 link này. Khối bên dưới nằm trong
 * `#root` nên React thay thế nó ngay khi khởi động; nó chỉ tồn tại cho lượt
 * quét đầu và cho ai tắt JavaScript.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const a = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`;

/**
 * @param {object} p
 * @param {{path:string,title:string}[]} p.dichVu    6 trang dịch vụ
 * @param {{path:string,title:string,dichVuPath?:string}[]} p.duAn  66 trang dự án
 * @param {string} p.duongDanHienTai  đường dẫn của chính trang đang dựng
 * @param {"tinh"|"dich-vu"|"du-an"} p.loai
 */
/**
 * Chữ cố định theo ngôn ngữ (đợt J, 25/11/2026). Bản /en dùng nhãn Anh và mọi
 * link giữ tiền tố /en — danh sách dịch vụ/dự án truyền vào đã mang sẵn đường
 * dẫn đúng ngôn ngữ.
 */
/** Mảng cưới — duy nhất có bảng giá công khai riêng (/bang-gia-psc/). */
const SLUG_DICH_VU_CUOI = "quay-phim-chup-anh-cuoi";

/**
 * Trang theo loại sự kiện (đợt X, 06/12/2026): trang dịch vụ Sự kiện bản Việt có
 * dòng "Xem riêng: Hội nghị · Concert, lễ hội" dưới hai nút đầu trang
 * (ServicePage.tsx). Đọc cùng tệp dữ liệu với giao diện để link bot thấy khớp.
 */
const SLUG_DICH_VU_SU_KIEN = "quay-phim-chup-anh-su-kien";
const docDuLieu = (ten) =>
  JSON.parse(fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src/data/" + ten), "utf8"));
// Bản Anh (đợt AK, 15/12/2026): chỉ phần chữ, cùng khoá với tệp Việt.
const TRANG_SU_KIEN = { vi: docDuLieu("trang-su-kien.json"), en: docDuLieu("trang-su-kien-en.json") };
const LOAI_SU_KIEN = Object.keys(TRANG_SU_KIEN.vi).filter((k) => !k.startsWith("_"));
/** Các loại có trang ở ngôn ngữ này (bản Anh thiếu loại nào thì bỏ loại đó — trang /en đó là 404). */
const loaiCo = (lang) => LOAI_SU_KIEN.filter((k) => TRANG_SU_KIEN[lang][k]);

const CHU = {
  vi: {
    tien: "",
    nav: ["Trang chủ", "Dịch vụ", "Portfolio", "Đội ngũ", "Liên hệ"],
    nhanNav: "Trang chính",
    nhanDv: "Các mảng dịch vụ",
    nhanDaLam: "Dự án đã thực hiện",
    nhanCuaMang: "Dự án thuộc mảng này",
    nhanXemThem: "Xem thêm",
    tatCaDuAn: "Xem tất cả dự án",
    thuThach: "Thử thách",
    cachLam: "Cách Bee Z làm",
    hoiDap: "Câu hỏi thường gặp",
    loiKhach: "Khách hàng nói gì",
    baiViet: "Bài viết",
    nhanBaiLienQuan: "Bài viết liên quan",
    giaCuoi: "Xem bảng giá cưới",
    nhanTheoLoai: "Theo loại sự kiện",
  },
  en: {
    tien: "/en",
    nav: ["Home", "Services", "Portfolio", "Team", "Contact"],
    nhanNav: "Main pages",
    nhanDv: "Services",
    nhanDaLam: "Completed projects",
    nhanCuaMang: "Projects in this service",
    nhanXemThem: "See more",
    tatCaDuAn: "View all projects",
    thuThach: "The challenge",
    cachLam: "How Bee Z did it",
    hoiDap: "Frequently asked questions",
    loiKhach: "What our clients say",
    // Bài viết chỉ có tiếng Việt: link giữ nguyên, không thêm /en.
    baiViet: "Blog",
    nhanBaiLienQuan: "Related articles",
    giaCuoi: "See wedding prices",
    nhanTheoLoai: "By event type",
  },
};

/**
 * @param {{nhan:string, ds:{path:string,title:string}[]}[]} [p.nhomDuAn]  nhóm dự án
 *   ĐANG HIỆN trên trang thật (đợt R, 03/12/2026): khối "Dự án <mảng> khác" cuối
 *   trang dự án (ProjectPage.tsx, 6 dự án) và dải "Nổi bật" ở trang chủ
 *   (FeatureSection.tsx, 12 thẻ dọc + 12 thẻ ngang). Truyền đúng danh sách, đúng
 *   thứ tự giao diện vẽ — không thêm, không bớt.
 */
export function khoiLienKet({ dichVu, duAn, duongDanHienTai, loai, noiDung, lang = "vi", coBaiViet = false, baiLienQuan = [], nhomDuAn = [] }) {
  const C = CHU[lang];
  const phan = [];

  // Chữ thật của trang đi TRƯỚC danh sách link — xem chú thích khoiNoiDung().
  if (noiDung) phan.push(noiDung);

  // Luôn có: đường về các trang chính. Đây là bộ khung mọi trang đều trỏ tới
  // nhau, thứ mà một web tĩnh bình thường có sẵn còn ứng dụng JavaScript thì
  // không.
  //
  // Bảng giá và Bài viết (đợt K, 27/11/2026): giao diện có cả hai (menu trên và
  // chân trang) nhưng trước hôm nay khối này thì không, nên bot không chạy
  // JavaScript — ChatGPT, Claude, Perplexity — không tìm ra 9 bài viết và bảng
  // giá, còn Search Console báo cả 9 bài "không có trang giới thiệu". Bài viết
  // chỉ có link khi đã có bài đăng, giống chân trang của giao diện.
  const chinh = ["/", "/service", "/portfolio", "/team", "/contact"].map((p, i) =>
    a(C.tien ? (p === "/" ? C.tien : C.tien + p) : p, C.nav[i]),
  );
  // KHÔNG còn link Bảng giá (03/12/2026): Hoàn ẩn bảng giá sản xuất khỏi web, chỉ
  // gửi link riêng cho khách — khớp menu và chân trang của giao diện.
  // Bản Anh trỏ bài giá tiếng Anh thay cho /bai-viet tiếng Việt (đợt AP, K3) — khớp Footer.tsx.
  if (lang === "en") chinh.push(a("/en/articles/event-videography-photography-prices-vietnam", "Event prices"));
  else if (coBaiViet) chinh.push(a("/bai-viet", C.baiViet));
  // Trang Về Bee Z (đợt Y, 06/12/2026): chân trang bản Việt có link này (Footer.tsx).
  if (lang === "vi") chinh.push(a("/ve-bee-z", "Về Bee Z"));
  phan.push(
    `<nav aria-label="${C.nhanNav}"><ul>` +
      chinh.map((x) => `<li>${x}</li>`).join("") +
      `</ul></nav>`,
  );
  // Các trang loại sự kiện ở chân trang (đợt AH, 13/12/2026; bản Anh từ đợt AK,
  // 15/12/2026) — khớp khối "Quay chụp sự kiện" trong Footer.tsx. Trang dịch vụ
  // Sự kiện có thêm danh sách đầy đủ tên + dòng vàng ở dưới (khối "Theo loại sự
  // kiện"), không lặp ở đây.
  if (!(loai === "dich-vu" && duongDanHienTai === C.tien + "/service/" + SLUG_DICH_VU_SU_KIEN)) {
    const nhan = esc(TRANG_SU_KIEN[lang]._nhan.chanTrang);
    const ds = loaiCo(lang)
      .filter((k) => duongDanHienTai !== C.tien + "/su-kien/" + k)
      .map((k) => `<li>${a(C.tien + "/su-kien/" + k, TRANG_SU_KIEN[lang][k].ten)}</li>`)
      .join("");
    phan.push(`<nav aria-label="${nhan}"><h2>${nhan}</h2><ul>${ds}</ul></nav>`);
  }

  // Sáu trang dịch vụ — có mặt ở mọi trang, đúng như một thanh menu thật.
  const dv = dichVu
    .filter((s) => s.path !== duongDanHienTai)
    .map((s) => `<li>${a(s.path, s.title)}</li>`)
    .join("");
  if (dv) phan.push(`<nav aria-label="${C.nhanDv}"><ul>${dv}</ul></nav>`);

  /**
   * Danh sách ĐỦ dự án CHỈ đặt ở trang portfolio và ở trang dịch vụ của chính nó.
   *
   * Nhét cả 66 link vào mọi trang thì mỗi link loãng đi và trông như nhồi link.
   * Đặt đúng chỗ mà người thật cũng bấm tới thì vừa đúng cấu trúc web, vừa dồn
   * được sức mạnh vào đường dẫn ngắn nhất: Trang chủ → Portfolio → Dự án.
   * (Nhóm nhỏ mà giao diện tự hiện ở trang chủ và cuối trang dự án đi qua
   * `nhomDuAn`, xem dưới.)
   */
  if (loai === "tinh" && duongDanHienTai === C.tien + "/portfolio") {
    const ds = duAn.map((p) => `<li>${a(p.path, p.title)}</li>`).join("");
    if (ds) phan.push(`<nav aria-label="${C.nhanDaLam}"><ul>${ds}</ul></nav>`);
  }

  if (loai === "dich-vu") {
    const cua = duAn.filter((p) => p.dichVuPath === duongDanHienTai);
    const ds = cua.map((p) => `<li>${a(p.path, p.title)}</li>`).join("");
    if (ds) phan.push(`<nav aria-label="${C.nhanCuaMang}"><ul>${ds}</ul></nav>`);

    // Bài viết gắn với đúng mảng này (ô "Dịch vụ liên quan" của bài trong
    // Portal) — cùng danh sách khối "Bài viết liên quan" của giao diện hiện ra.
    // `b.duong`: bài CHỈ có tiếng Anh nằm ở /en/articles/<slug> (đợt AC).
    const bai = baiLienQuan.map((b) => `<li>${a(b.duong ?? `/bai-viet/${b.slug}`, b.tieuDe)}</li>`).join("");
    if (bai) phan.push(`<nav aria-label="${C.nhanBaiLienQuan}"><ul>${bai}</ul></nav>`);

    // Riêng mảng cưới: link "Xem bảng giá cưới" mà giao diện hiện dưới hai nút đầu
    // trang (ServicePage.tsx, SLUG_DICH_VU_CUOI — đợt U, 03/12/2026). Bản Anh trỏ
    // /en/bang-gia-psc/. Sửa một chỗ thì sửa cả hai.
    if (duongDanHienTai === C.tien + "/service/" + SLUG_DICH_VU_CUOI) {
      phan.push(`<p>${a(C.tien + "/bang-gia-psc/", C.giaCuoi)}</p>`);
    }
    if (duongDanHienTai === C.tien + "/service/" + SLUG_DICH_VU_SU_KIEN) {
      const T = TRANG_SU_KIEN[lang];
      const ds = loaiCo(lang)
        .map((k) => `<li>${a(C.tien + "/su-kien/" + k, T[k].h1 + ", " + T[k].dongVang)}</li>`)
        .join("");
      phan.push(`<nav aria-label="${C.nhanTheoLoai}"><h2>${C.nhanTheoLoai}</h2><ul>${ds}</ul></nav>`);
    }
  }

  // Trang dự án: đường quay lên mảng cha và về portfolio, để Google hiểu thứ bậc
  // chứ không thấy 66 trang mồ côi nằm rời rạc.
  if (loai === "du-an") {
    const toi = duAn.find((p) => p.path === duongDanHienTai);
    const cha = toi?.dichVuPath ? dichVu.find((s) => s.path === toi.dichVuPath) : null;
    const ds = [a(C.tien + "/portfolio", C.tatCaDuAn)];
    if (cha) ds.push(a(cha.path, cha.title));
    phan.push(
      `<nav aria-label="${C.nhanXemThem}"><ul>${ds.map((x) => `<li>${x}</li>`).join("")}</ul></nav>`,
    );
  }

  /**
   * Nhóm dự án mà giao diện ĐANG HIỆN ở chính trang này (đợt R, 03/12/2026).
   *
   * Search Console (số liệu 27/11) báo 32 trang dự án "đã thu thập / đã phát hiện
   * nhưng chưa lập chỉ mục". Đo lại: mỗi dự án chỉ có 2 trang dẫn tới trong HTML
   * thô (/portfolio và trang mảng của nó); trang chủ dẫn tới 0 dự án, trang dự án
   * dẫn sang 0 dự án khác — dù giao diện thật có hiện cả hai khối. Có <h2> đúng chữ
   * tiêu đề khối trên trang để máy đọc hiểu đây là nhóm gì.
   */
  for (const nhom of nhomDuAn) {
    const ds = (nhom.ds ?? [])
      .filter((p) => p.path && p.path !== duongDanHienTai)
      .map((p) => `<li>${a(p.path, p.title)}</li>`)
      .join("");
    if (ds) phan.push(`<nav aria-label="${esc(nhom.nhan)}"><h2>${esc(nhom.nhan)}</h2><ul>${ds}</ul></nav>`);
  }

  if (!phan.length) return "";

  /**
   * BỌC TRONG KHỐI MẮT KHÔNG THẤY NHƯNG MÁY VẪN ĐỌC.
   *
   * Trước đây khối này để trần trong `#root`. Hồi còn màn hình chờ thì không ai
   * thấy vì lớp phủ che đúng khoảnh khắc đó. Bỏ màn hình chờ ngày 21/08 xong là
   * nó lộ ra: khách tải lại trang thấy nháy một nhịp danh sách chữ trắng trên
   * nền đen trước khi giao diện thật hiện lên. Hoàn báo đúng chỗ này.
   *
   * Dùng đúng cách mà trình đọc màn hình vẫn dùng để giấu chữ khỏi mắt mà không
   * giấu khỏi máy: thu về một điểm ảnh rồi cắt sạch phần tràn. KHÔNG dùng
   * `display:none` — cách đó giấu khỏi cả trình đọc màn hình, và máy tìm kiếm
   * cũng đánh giá thấp hơn.
   *
   * ĐÂY KHÔNG PHẢI LINK ẨN ĐỂ GIAN LẬN: đúng những link mà ứng dụng cũng dựng
   * ra sau khi chạy — trang portfolio thật sự có đủ 66 link này, chỉ là chúng
   * chỉ tồn tại sau khi có JavaScript. React thay thế nguyên khối này ngay khi
   * khởi động, nên nó chỉ sống được vài trăm mili giây.
   */
  const giau =
    "position:absolute;width:1px;height:1px;padding:0;margin:-1px;" +
    "overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0";
  return `<div style="${giau}">${phan.join("")}</div>`;
}

/**
 * Dựng phần chữ THẬT của trang dự án để nhét vào HTML tĩnh.
 *
 * VÌ SAO CẦN — đo ngày 04/09/2026 trên chính /du-an/masterise:
 *
 *   Bài case study trong cơ sở dữ liệu : 1.129 chữ
 *   Chữ có trong HTML thô              :     0
 *
 * Bài chỉ hiện ra sau khi trình duyệt chạy JavaScript. Google CÓ chạy JavaScript
 * nhưng ở hàng đợi thứ hai và tuỳ hứng — mà với trang nó đã xếp loại "mỏng,
 * không đáng lưu" thì nó ít có lý do quay lại lần hai. Nói cách khác: 21 bài đã
 * viết xong đang nằm sau một cánh cửa Google chưa chắc mở.
 *
 * Khối này cũng vá luôn một lỗ khác ít ai để ý: trước hôm nay HTML thô của trang
 * dự án KHÔNG CÓ MỘT THẺ <h1> NÀO. Máy tìm kiếm không có chỗ nào để đọc ra
 * "trang này nói về cái gì" ngoài thẻ <title>.
 *
 * ĐÂY KHÔNG PHẢI CHỮ ẨN ĐỂ GIAN LẬN — cùng một lập luận với khối link ở trên.
 * Đúng từng chữ mà ứng dụng cũng dựng ra sau khi chạy, và React thay thế nguyên
 * khối này ngay khi khởi động nên nó chỉ sống vài trăm mili giây. Giấu bằng
 * cách thu về một điểm ảnh (chứ không phải `display:none`) là để khách không
 * thấy nháy một nhịp chữ trắng trên nền đen — đúng lỗi Hoàn báo hôm 21/08.
 *
 * KHÔNG DÙNG <div>: hàm gọi thay `#root` bằng biểu thức dừng ở dấu `</div>`
 * đầu tiên, nên mọi thứ nhét vào trong phải tránh thẻ đó. Dùng <article>.
 *
 * @param {object} p
 * @param {string} p.ten        tên dự án, dựng thành <h1>
 * @param {object} [p.caseStudy]  { challenge:{vi}, approach:{vi} }
 */
export function khoiNoiDung({ ten, caseStudy, lang = "vi" }) {
  const C = CHU[lang];
  // Bài viết ngăn đoạn bằng dòng trắng. Giữ đúng cách ngăn đó thành <p> để máy
  // tìm kiếm đọc ra văn xuôi nhiều đoạn, không phải một khối chữ dính liền.
  const doan = (s) =>
    String(s ?? "")
      .split(/\n{2,}/)
      .map((x) => x.trim())
      .filter(Boolean)
      .map((x) => `<p>${esc(x)}</p>`)
      .join("");

  // Bản Anh KHÔNG lùi về chữ Việt: thiếu thì bỏ đoạn, không trộn hai thứ tiếng.
  const thuThach = doan(caseStudy?.challenge?.[lang]);
  const cachLam = doan(caseStudy?.approach?.[lang]);

  // Chưa có bài thì chỉ dựng mỗi <h1>. Vẫn hơn không có thẻ tiêu đề nào.
  if (!ten) return "";

  return (
    `<article><h1>${esc(ten)}</h1>` +
    (thuThach ? `<h2>${C.thuThach}</h2>${thuThach}` : "") +
    (cachLam ? `<h2>${C.cachLam}</h2>${cachLam}` : "") +
    `</article>`
  );
}

/**
 * Thông tin chân trang — CÓ HIỆN trên mọi trang (Footer.tsx), nên đưa vào HTML
 * thô là đúng chữ khách thấy. Trước 24/11/2026 bot không chạy JavaScript (ChatGPT,
 * Claude, Perplexity) đọc trang chủ và /contact mà KHÔNG thấy địa chỉ hay số điện
 * thoại nào, trong khi llms.txt lại bảo chúng vào /contact để lấy.
 * Đổi thông tin thì sửa cùng lúc ở: index.html (JSON-LD), public/llms.txt, đây.
 */
export const CHAN_TRANG_EN =
  "<footer>" +
  "<p>Bee Z Production · CÔNG TY TNHH TRUYỀN THÔNG BEE Z PRODUCTION · Tax code 0110989139</p>" +
  "<p>Address: No. 54, Lane 250 Khuong Trung, Khuong Dinh, Hanoi, Vietnam</p>" +
  "<p>Phone / Zalo: +84 967 33 55 77 · Email: BeeZ.fw@gmail.com</p>" +
  "<p>Working hours: Mon – Fri 9:00–18:00 · Sat 10:00–16:00 · Sun closed</p>" +
  "</footer>";

/** Chân trang đúng ngôn ngữ. */
export const chanTrang = (lang = "vi") => (lang === "en" ? CHAN_TRANG_EN : CHAN_TRANG);

export const CHAN_TRANG =
  "<footer>" +
  "<p>Bee Z Production · CÔNG TY TNHH TRUYỀN THÔNG BEE Z PRODUCTION · MST 0110989139</p>" +
  "<p>Địa chỉ: Số 54, Ngõ 250 Khương Trung, Khương Đình, Hà Nội</p>" +
  "<p>Điện thoại / Zalo: 0967 33 55 77 · Email: BeeZ.fw@gmail.com</p>" +
  "<p>Giờ làm việc: Thứ 2 – Thứ 6 9:00–18:00 · Thứ 7 10:00–16:00 · Chủ nhật nghỉ</p>" +
  "</footer>";

/**
 * Chữ THẬT của trang dịch vụ / trang chủ / trang tĩnh cho HTML thô (24/11/2026,
 * mục N2). Cùng lập luận với khoiNoiDung(): chỉ những chữ trang thật sự hiện ra
 * sau khi chạy (tên, mô tả, các điểm nổi bật, hỏi-đáp), React thay nguyên khối
 * ngay khi khởi động. Đo 23/11: bot không chạy JS thấy trang chủ 59 chữ trên
 * 2.619 (~2%), trang TVC 129 trên 2.176.
 *
 * KHÔNG dùng <div> (xem chú thích khoiNoiDung).
 *
 * @param {object} p
 * @param {string} p.h1
 * @param {string[]} [p.doan]    các đoạn mở đầu
 * @param {{h:string,p:string}[]} [p.muc]   các mục có tiêu đề nhỏ
 * @param {{q:string,a:string}[]} [p.hoiDap]
 * @param {{loi:string,ten?:string,chucDanh?:string}[]} [p.loiKhach]  lời khách nhận xét
 *   (đợt N, 01/12/2026): giao diện có khối "Khách hàng nói gì" nhưng chỉ hiện sau
 *   JavaScript, nên bot của ChatGPT, Claude, Perplexity không thấy lời khách nào trên
 *   cả web. Đặt TRƯỚC hỏi–đáp, đúng thứ tự trên trang thật. Truyền vào đúng những lời
 *   TestimonialSection.tsx đang hiện ở trang đó.
 */
export function khoiTrang({ h1, doan = [], muc = [], hoiDap = [], loiKhach = [], lang = "vi" }) {
  if (!h1) return chanTrang(lang);
  const ps = (s) =>
    String(s ?? "")
      .split(/\n{2,}/)
      .map((x) => x.trim())
      .filter(Boolean)
      .map((x) => `<p>${esc(x)}</p>`)
      .join("");
  const phanMuc = muc
    .filter((m) => m.h?.trim())
    .map((m) => `<h2>${esc(m.h.trim())}</h2>${ps(m.p)}`)
    .join("");
  const hd = hoiDap.filter((x) => x.q?.trim() && x.a?.trim());
  const phanHd = hd.length
    ? `<h2>${CHU[lang].hoiDap}</h2>` + hd.map((x) => `<h3>${esc(x.q.trim())}</h3>${ps(x.a)}`).join("")
    : "";
  const lk = loiKhach.filter((x) => x.loi?.trim());
  const phanLk = lk.length
    ? `<h2>${CHU[lang].loiKhach}</h2>` +
      lk
        .map((x) => {
          const ai = [x.ten?.trim(), x.chucDanh?.trim()].filter(Boolean).map(esc).join(" · ");
          return `<figure><blockquote>${esc(x.loi.trim())}</blockquote>${ai ? `<figcaption>${ai}</figcaption>` : ""}</figure>`;
        })
        .join("")
    : "";
  return `<article><h1>${esc(h1)}</h1>${doan.map(ps).join("")}${phanMuc}${phanLk}${phanHd}</article>${chanTrang(lang)}`;
}
