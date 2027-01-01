import { GopY, type IGopY, type MaMay } from "../models/GopY.ts";
import { escapeHtml, LEAD_NOTIFY_TO, sendMail } from "./mailer.ts";

/**
 * Báo góp ý mới qua mail, GOM MỘT THƯ cho cả đợt.
 *
 * Khách thường gửi liền một loạt góc máy. Báo từng cái thì hộp thư ngập, nên chờ tới
 * khi khách ngừng gửi LANG_MS rồi mới báo một lần, liệt kê hết.
 *
 * Trạng thái "đã báo chưa" nằm trong cơ sở dữ liệu chứ không hẹn giờ trong bộ nhớ:
 * máy chủ dựng lại giữa chừng thì hẹn giờ mất, còn cách này mở lên là báo tiếp.
 */
const LANG_MS = 15 * 60 * 1000;
const NHIP_MS = 60 * 1000;
/** Thư dài quá thì hộp thư cắt bớt; phần còn lại xem trên trang. */
const TOI_DA_TRONG_THU = 50;

const SITE = "https://www.beezvn.com";

const TEN_MAY: Record<MaMay, string> = {
  c1: "Cam 1",
  g2: "Gimbal 2",
  g3: "Gimbal 3",
};

/** 67520 → "18:45:20". */
function gioChuongTrinh(t: number): string {
  const s = Math.floor(t);
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

type MucGopY = Pick<IGopY, "ten" | "noiDung" | "t" | "c" | "j"> & { id: string };

export function soanThu(trang: string, ds: MucGopY[]): { subject: string; html: string } {
  const nguoi = [...new Set(ds.map((g) => g.ten))];
  const ai = nguoi.slice(0, 3).join(", ") + (nguoi.length > 3 ? ` và ${nguoi.length - 3} người khác` : "");

  const muc = (g: MucGopY): string => {
    const cho = [
      g.t === null ? "Góp ý chung" : gioChuongTrinh(g.t),
      g.c === null ? "" : TEN_MAY[g.c],
      g.j === null ? "" : "kèm góc máy mới",
    ].filter(Boolean);
    return `
      <div style="border-left:3px solid #f0c034;padding:8px 12px;margin:0 0 12px;background:#fafafa">
        <div style="color:#666">${escapeHtml(g.ten)} · ${cho.join(" · ")}</div>
        <div style="white-space:pre-wrap;margin:4px 0">${escapeHtml(g.noiDung)}</div>
        <a href="${SITE}/${trang}/#gy-${g.id}">Mở góp ý này</a>
      </div>`;
  };

  const conLai = ds.length - TOI_DA_TRONG_THU;
  return {
    subject: `[Góp ý phương án ghi hình] ${ds.length} góp ý mới từ ${ai}`,
    html: `
      <div style="font:14px/1.6 Arial,sans-serif">
        <h2 style="margin:0 0 12px">Khách vừa gửi ${ds.length} góp ý phương án ghi hình</h2>
        ${ds.slice(0, TOI_DA_TRONG_THU).map(muc).join("")}
        ${conLai > 0 ? `<p>Còn ${conLai} góp ý nữa, xem trên trang.</p>` : ""}
        <p><a href="${SITE}/${trang}/#gopy">Mở tất cả góp ý</a></p>
      </div>
    `,
  };
}

/** Trang nào vừa gửi mail hỏng thì nghỉ một quãng, khỏi thử lại mỗi phút. */
const nghiToi = new Map<string, number>();

/** Một lượt quét. `bayGio` truyền vào được để thử mà không phải đợi thật. */
export async function quetGopY(bayGio = Date.now()): Promise<void> {
  const trangs = (await GopY.distinct("trang", { daBao: false })) as string[];
  for (const trang of trangs) {
    if ((nghiToi.get(trang) ?? 0) > bayGio) continue;

    const ds = await GopY.find({ trang, daBao: false }).sort({ createdAt: 1, _id: 1 });
    const cuoi = ds.at(-1);
    if (!cuoi || bayGio - cuoi.createdAt.getTime() < LANG_MS) continue;

    const thu = soanThu(trang, ds.map((g) => ({ id: g.id as string, ten: g.ten, noiDung: g.noiDung, t: g.t, c: g.c, j: g.j })));
    // Gửi được mới đánh dấu: thà lỡ báo hai lần còn hơn mất góp ý của khách.
    if (await sendMail({ to: LEAD_NOTIFY_TO, ...thu })) {
      await GopY.updateMany({ _id: { $in: ds.map((g) => g._id) } }, { daBao: true });
      nghiToi.delete(trang);
    } else {
      nghiToi.set(trang, bayGio + LANG_MS);
    }
  }
}

/** Gọi một lần sau khi đã nối cơ sở dữ liệu. */
export function batBaoGopY(): void {
  let dangQuet = false;
  setInterval(() => {
    if (dangQuet) return;
    dangQuet = true;
    quetGopY()
      .catch((e: unknown) => console.error("[gop-y] Không quét được góp ý mới:", e))
      .finally(() => {
        dangQuet = false;
      });
  }, NHIP_MS).unref();
}
