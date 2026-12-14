/**
 * "Máy nội bộ": máy của Hoàn và team. Đánh dấu thì bộ đếm khách, đếm lượt xem trang
 * và đếm hành động liên hệ đều BỎ QUA máy này (đợt C, 14/12/2026).
 *
 * VÌ SAO: team mở web để soát bài, gửi link cho khách, thử giao diện… Mỗi lần như thế
 * là một "khách Trực tiếp" giả. Với vài chục khách một ngày, vài lượt của nhà mình đủ
 * làm lệch cả biểu đồ lẫn tỉ lệ nguồn.
 *
 * Ba cách đánh dấu:
 *   1. Mở Portal (đã đăng nhập) trên máy đó: tự đánh dấu (PortalLayout).
 *   2. Mở bất kỳ trang nào với `?noi-bo=1` — dùng cho điện thoại của team. `?noi-bo=0` để bỏ.
 *   3. Nút trên trang Analytics.
 *
 * Chỉ lưu trong trình duyệt (localStorage), không gửi gì lên máy chủ. Xoá dữ liệu
 * trình duyệt hoặc mở cửa sổ ẩn danh là máy lại được đếm như khách.
 */
const KHOA = "beez_may_noi_bo";

function doc(): boolean {
  try {
    return localStorage.getItem(KHOA) === "1";
  } catch {
    return false; // trình duyệt chặn lưu trữ ⇒ coi như khách bình thường
  }
}

/** Ghi "1" (không đếm) hoặc "0" (đếm như khách). "0" là lựa chọn có chủ ý, không bị Portal ghi đè. */
export function datMayNoiBo(bat: boolean): void {
  try {
    localStorage.setItem(KHOA, bat ? "1" : "0");
  } catch {
    /* trình duyệt chặn lưu trữ: không làm gì được, bỏ qua */
  }
}

/**
 * Portal gọi mỗi lần mở: đánh dấu máy nội bộ NẾU máy này chưa từng được chọn. Ai đã
 * bấm "Đếm lại máy này" trên trang Analytics thì giữ nguyên lựa chọn đó.
 */
export function danhDauMayNoiBoLanDau(): void {
  try {
    if (localStorage.getItem(KHOA) === null) localStorage.setItem(KHOA, "1");
  } catch {
    /* bỏ qua */
  }
}

/**
 * Máy này có phải máy nội bộ không. Đọc cả tham số `?noi-bo=` trên địa chỉ (và ghi nhớ
 * luôn), nên gọi ở bất kỳ bộ đếm nào cũng đúng, không phụ thuộc thứ tự chạy.
 */
export function laMayNoiBo(): boolean {
  if (typeof window === "undefined") return false;
  const thamSo = new URLSearchParams(window.location.search).get("noi-bo");
  if (thamSo === "1") datMayNoiBo(true);
  else if (thamSo === "0") datMayNoiBo(false);
  return doc();
}
