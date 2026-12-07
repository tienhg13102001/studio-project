/**
 * Đọc khổ thật (rộng × cao) của một video MP4 mà KHÔNG tải video.
 *
 * VÌ SAO (đợt V, mục B1 + T1): trang dự án đặt khung dọc/ngang theo ô "dọc/ngang"
 * khai trong Portal. Ô đó còn quyết định thẻ nằm ở dải dọc hay ngang trên trang
 * chủ, nên 9 dự án có video NGANG bị nhét vào khung dọc — hình chỉ chiếm 24–32%
 * khung, còn lại là màu đen. Muốn khung theo đúng video thì phải biết khổ video.
 *
 * Trình duyệt chỉ biết khổ sau khi tải phần đầu video, mà `preload="metadata"`
 * thực tế vẫn tải 1,2–2,3 MB (đo 04/12/2026: Genfest 1.453 KB, Fresh Garden
 * 2.136 KB) — đúng thứ mục T1 muốn bỏ. Nên ở đây chỉ xin 16 KB đầu tệp: video
 * trên web đều để hộp `moov` ở đầu (đã kiểm: `tkhd` nằm ở byte 160), trong đó
 * hộp `tkhd` của từng track ghi sẵn rộng × cao.
 *
 * Không đọc được (tệp để `moov` ở cuối, máy chủ không cho đọc từng đoạn…) thì
 * trả null — bên gọi giữ khung theo ô dọc/ngang như cũ.
 */
const DOC_TOI_DA = 16 * 1024;

const daDoc = new Map<string, Promise<{ w: number; h: number } | null>>();

function docTkhd(buf: ArrayBuffer): { w: number; h: number } | null {
  const v = new DataView(buf);
  const b = new Uint8Array(buf);
  for (let i = 4; i + 4 <= b.length; i++) {
    // "tkhd"
    if (b[i] !== 0x74 || b[i + 1] !== 0x6b || b[i + 2] !== 0x68 || b[i + 3] !== 0x64) continue;
    const dau = i - 4; // đầu hộp (4 byte kích thước đứng trước tên)
    const phienBan = b[i + 4];
    // Sau tên hộp: 4 byte phiên bản/cờ, rồi các mốc thời gian (v0: 20 byte, v1: 32),
    // 8 byte để trống, 8 byte lớp/âm lượng, 36 byte ma trận, rồi rộng, cao (16.16).
    const maTran = dau + 8 + 4 + (phienBan === 1 ? 32 : 20) + 8 + 8;
    const viTriRong = maTran + 36;
    if (viTriRong + 8 > b.length) return null;
    const w = v.getUint32(viTriRong) / 65536;
    const h = v.getUint32(viTriRong + 4) / 65536;
    if (w > 0 && h > 0) {
      // Video quay điện thoại có thể lưu nằm ngang kèm lệnh xoay 90°: ma trận có
      // a = 0 và b = ±1. Khi đó khổ hiển thị là cao × rộng.
      const a = v.getInt32(maTran);
      const bb = v.getInt32(maTran + 4);
      return a === 0 && Math.abs(bb) === 65536 ? { w: h, h: w } : { w, h };
    }
    // Track tiếng có rộng/cao = 0 — tìm tiếp track hình.
  }
  return null;
}

/** Khổ đã đọc sẵn lúc dựng web (lib/dungSan.ts): khỏi xin 16 KB đầu tệp lần nữa. */
export function ghiSanKichThuocVideo(url: string, kho: { w: number; h: number } | null): void {
  if (!daDoc.has(url)) daDoc.set(url, Promise.resolve(kho));
}

export function kichThuocVideo(url: string): Promise<{ w: number; h: number } | null> {
  let p = daDoc.get(url);
  if (!p) {
    p = fetch(url, { headers: { Range: `bytes=0-${DOC_TOI_DA - 1}` } })
      .then((r) => {
        // 200 = máy chủ bỏ qua Range và gửi cả tệp: huỷ ngay, không đọc tiếp.
        if (r.status !== 206) {
          void r.body?.cancel();
          return null;
        }
        return r.arrayBuffer().then(docTkhd);
      })
      .catch(() => null);
    daDoc.set(url, p);
  }
  return p;
}
