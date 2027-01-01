/**
 * Cổng "khách đã thao tác": chỉ khi người dùng chạm, cuộn bằng tay (bánh xe, kéo
 * thanh cuộn), di chuột hoặc gõ phím thì các lệnh đếm khách / lượt xem mới được gửi.
 *
 * VÌ SAO (01/2027): soi log ngày 31/12/2026, bộ đếm ghi 50 khách nhưng chỉ ~11 là
 * người. ~29 là máy quét giả danh Chrome (chùm 7 lượt cùng một phút, mỗi lượt một
 * dải mạng, vào đúng 1 trang, gần như không tải ảnh), 10 là công cụ kiểm tra URL của
 * Google. Chúng chạy JavaScript thật nên qua cả hai lớp lọc ở máy chủ, nhưng không
 * thao tác như người. Lúc mở trang vẫn gửi một lệnh "mở trang" riêng để so.
 *
 * KHÔNG nghe sự kiện `scroll`: máy quét hay tự cuộn bằng script để tải ảnh lười, mà
 * sự kiện đó trình duyệt phát ra như thật. Người cuộn bằng tay luôn kèm `wheel`,
 * `touchstart`, `keydown` hoặc `pointerdown` (kéo thanh cuộn).
 *
 * `isTrusted`: sự kiện do script tự bắn ra không tính.
 *
 * Nhớ theo THẺ (sessionStorage): đã thao tác một lần thì đổi trang hay tải lại trong
 * cùng thẻ không bắt thao tác lại. Máy chủ vẫn tự chống trùng theo IP + ngày.
 */

const KHOA = "beez_da_thao_tac";
const SU_KIEN = ["pointerdown", "keydown", "touchstart", "wheel", "mousemove"] as const;

let daThaoTac = false;
try {
  daThaoTac = sessionStorage.getItem(KHOA) === "1";
} catch {
  /* trình duyệt chặn sessionStorage (chế độ riêng tư cũ) ⇒ coi như chưa thao tác */
}

const hangCho: (() => void)[] = [];
let dangNghe = false;

function nghe(e: Event) {
  if (!e.isTrusted || daThaoTac) return;
  daThaoTac = true;
  try {
    sessionStorage.setItem(KHOA, "1");
  } catch {
    /* không nhớ được qua lần tải lại thì thôi */
  }
  for (const ten of SU_KIEN) window.removeEventListener(ten, nghe, true);
  for (const viec of hangCho.splice(0)) {
    try {
      viec();
    } catch {
      /* việc đếm hỏng không được làm hỏng trang */
    }
  }
}

/** Chạy `viec` ngay nếu khách đã thao tác, không thì chờ tới thao tác đầu tiên. */
export function khiThaoTac(viec: () => void): void {
  if (daThaoTac) {
    viec();
    return;
  }
  hangCho.push(viec);
  if (dangNghe) return;
  dangNghe = true;
  for (const ten of SU_KIEN) window.addEventListener(ten, nghe, { capture: true, passive: true });
}
