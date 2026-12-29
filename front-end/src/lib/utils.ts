import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Độ trễ hiện dần cho phần tử thứ `i` trong một dãy (đợt AP, 30/12/2026, mục G5).
 * Trước đây `i * 60` không trần: thẻ thứ 20 chờ 1,14 s + 0,8 s chuyển động, khách
 * cuộn nhanh xuống cuối lưới gặp khoảng đen trống gần 1 giây (đo 9/9 thẻ còn mờ sau
 * 600 ms). Giữ nhịp lần lượt cho vài phần tử đầu, từ phần tử thứ 5 trở đi bằng nhau.
 */
export function treTheoHang(i: number, buoc = 60, tran = 4): number {
  return Math.min(i, tran) * buoc
}

/**
 * Bỏ dấu tiếng Việt + hạ chữ thường, để tìm kiếm gõ không dấu vẫn ra kết quả
 * ("hoan" → khớp "Hoàn"). NFD tách được hầu hết dấu, nhưng đ/Đ là ký tự riêng
 * chứ không phải chữ có dấu nên phải thay tay.
 */
export function normalizeVi(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}
