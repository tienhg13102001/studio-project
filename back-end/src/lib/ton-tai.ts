/**
 * Phân loại đường dẫn trang mà nginx hỏi "có thật không" (đợt R, 03/12/2026).
 *
 * VÌ SAO CẦN: web chạy bằng JavaScript nên trước đây mọi /du-an/<gì cũng được>
 * đều nhận khung trang kèm mã 200. Dự án đã xoá (/du-an/voc-american-roadstar),
 * bài gõ sai, dịch vụ đã đổi tên… vẫn "sống" với máy tìm kiếm — Search Console xếp
 * chúng vào "404 mềm" hoặc "bị loại trừ bởi noindex". Trang đã có tệp dựng sẵn thì
 * nginx phục vụ thẳng; chỉ đường KHÔNG có tệp dựng sẵn mới phải hỏi ở đây.
 *
 * Tách thành hàm thuần (không đụng cơ sở dữ liệu) để thử được từng trường hợp mà
 * không cần MongoDB.
 */

export type LoaiDuong = { loai: "du-an" | "bai-viet" | "bai-anh" | "dich-vu"; khoa: string };

/** Giải mã %xx; chuỗi % bậy thì trả rỗng — không trang thật nào mang khoá rỗng. */
function giaiMa(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return "";
  }
}

/**
 * `null` = không thuộc diện kiểm (trang tĩnh, đường lồng kiểu cũ…) → cho qua.
 *
 * Nhận ĐƯỜNG GỐC khách gõ (nginx gửi `$request_uri`: còn nguyên %xx và phần ?…),
 * nên bỏ phần hỏi, so khớp hình dạng trước rồi mới giải mã phần khoá.
 * Các mẫu phải khớp đúng các dòng giá trị 2 trong map $la_trang_spa (nginx.conf).
 */
export function phanLoaiDuong(duongGoc: string): LoaiDuong | null {
  const duong = duongGoc.split(/[?#]/, 1)[0] ?? "";

  const duAn = /^\/(?:en\/)?du-an\/([^/]+)$/.exec(duong);
  if (duAn) return { loai: "du-an", khoa: giaiMa(duAn[1] ?? "") };

  const dichVu = /^\/(?:en\/)?service\/([^/]+)$/.exec(duong);
  if (dichVu) return { loai: "dich-vu", khoa: giaiMa(dichVu[1] ?? "") };

  // Bài tiếng Việt (/en/bai-viet… được nginx chuyển về đây; bài tiếng Anh có đường riêng ở dưới).
  // Tên đường dẫn bài luôn chữ thường — routes/bai-viet.ts cũng hạ chữ khi tra.
  const bai = /^\/bai-viet\/([^/]+)$/.exec(duong);
  if (bai) return { loai: "bai-viet", khoa: giaiMa(bai[1] ?? "").toLowerCase() };

  // Bài CHỈ có tiếng Anh (đợt AC, 07/12/2026) ở /en/articles/<slug>.
  const baiAnh = /^\/en\/articles\/([^/]+)$/.exec(duong);
  if (baiAnh) return { loai: "bai-anh", khoa: giaiMa(baiAnh[1] ?? "").toLowerCase() };

  return null;
}
