import { access } from "node:fs/promises";
import path from "node:path";
import { Router, type RequestHandler } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { layIpKhach } from "../lib/ip-khach.ts";
import { escapeHtml, LEAD_NOTIFY_TO, sendMail } from "../lib/mailer.ts";
import { sendError, sendSuccess } from "../lib/response.ts";
import { CAC_MAY, CAC_TRANG_THAI, GopY, type IGopY, type MaMay } from "../models/GopY.ts";

/**
 * Góp ý của khách trên trang trình phương án (trang tĩnh, chỉ ai có link mới vào).
 *
 * GET và POST mở cho khách. PATCH và DELETE bị chốt đăng nhập ở `routes/index.ts`
 * (mọi thao tác ghi đều khoá theo mặc định), nên ở đây không kiểm lại.
 */
const router = Router();

/**
 * Trang nào đang nhận góp ý: trang đó có thư mục trong TRANG_RIENG hay không.
 *
 * Thư mục này nằm trên máy chủ, NGOÀI git (docker-compose gắn vào, chỉ đọc), vì repo
 * này công khai còn trang phương án là của riêng từng khách. Chép thư mục lên là mở,
 * đổi tên hoặc xoá thư mục là đóng cả trang lẫn góp ý, không phải dựng lại web. Góp ý
 * cũ vẫn nằm trong cơ sở dữ liệu.
 */
const TRANG_RIENG = process.env.TRANG_RIENG_DIR ?? "/app/trang-rieng";

/** Chặt đúng khuôn tên thư mục: `:trang` là chữ khách gõ, lọt "../" là đọc ra ngoài. */
const KHUON_TRANG = /^phuong-an-ghi-hinh-[a-z0-9]{4,20}$/;

async function trangDangMo(trang: string): Promise<boolean> {
  if (!KHUON_TRANG.test(trang)) return false;
  return access(path.join(TRANG_RIENG, trang, "index.html")).then(
    () => true,
    () => false,
  );
}

const SITE = "https://www.beezvn.com";
const TOI_DA_TRA_VE = 300;

const TEN_MAY: Record<MaMay, string> = {
  c1: "Cam 1",
  g2: "Gimbal 2",
  g3: "Gimbal 3",
};

// ─── Kiểm dữ liệu gửi lên ────────────────────────────────────────────────────

/** Chỉ kiểm chuỗi có đọc được thành JSON không; nội dung bên trong do trang tự hiểu. */
function laJson(chuoi: string): boolean {
  try {
    const giaTri: unknown = JSON.parse(chuoi);
    return typeof giaTri === "object" && giaTri !== null;
  } catch {
    return false;
  }
}

const LOI_TEN = "Vui lòng nhập tên, tối đa 60 ký tự.";
const LOI_NOI_DUNG = "Vui lòng nhập nội dung góp ý, tối đa 1500 ký tự.";
const LOI_GIO = "Mốc giờ trong chương trình không hợp lệ.";
const LOI_MAY = "Máy quay không hợp lệ.";
const LOI_GOC = "Góc máy gửi kèm không đọc được. Vui lòng lưu lại góc máy rồi gửi lần nữa.";
const LOI_TT = "Trạng thái không hợp lệ.";
const LOI_TRA_LOI = "Câu trả lời tối đa 500 ký tự.";

const gopYMoi = z.object({
  // Tên đi vào tiêu đề mail nên gộp mọi dấu xuống dòng thành khoảng trắng.
  ten: z
    .string({ message: LOI_TEN })
    .transform((s) => s.replace(/\s+/g, " ").trim())
    .pipe(z.string().min(1, LOI_TEN).max(60, LOI_TEN)),
  noiDung: z.string({ message: LOI_NOI_DUNG }).trim().min(1, LOI_NOI_DUNG).max(1500, LOI_NOI_DUNG),
  t: z.number({ message: LOI_GIO }).min(0, LOI_GIO).max(86400, LOI_GIO).nullish(),
  c: z.enum(CAC_MAY, { message: LOI_MAY }).nullish(),
  j: z.string({ message: LOI_GOC }).max(4000, LOI_GOC).refine(laJson, LOI_GOC).nullish(),
  // Ô bẫy: người dùng thật không nhìn thấy, bot điền hết mọi ô nó gặp.
  web: z.string().nullish(),
});

const capNhat = z
  .object({
    tt: z.enum(CAC_TRANG_THAI, { message: LOI_TT }).optional(),
    traLoi: z.string({ message: LOI_TRA_LOI }).trim().max(500, LOI_TRA_LOI).optional(),
  })
  .refine((v) => v.tt !== undefined || v.traLoi !== undefined, "Chưa có gì để cập nhật.");

const cauLoi = (loi: z.ZodError): string =>
  loi.issues[0]?.message ?? "Dữ liệu gửi lên không hợp lệ.";

// ─── Giới hạn số lần gửi ─────────────────────────────────────────────────────

/**
 * Bộ đếm RIÊNG, không dùng chung `checkRate` của form liên hệ: khách góp ý liền vài
 * cái mà chung bộ đếm thì bị khoá luôn cả form liên hệ.
 */
const TOI_DA_GUI = 10;
const CUA_SO_MS = 10 * 60 * 1000;
const luotGui = new Map<string, { dem: number; tu: number }>();

const donDep = setInterval(() => {
  const gio = Date.now();
  for (const [ip, l] of luotGui) if (gio - l.tu > CUA_SO_MS) luotGui.delete(ip);
}, CUA_SO_MS);
// Không giữ tiến trình sống chỉ vì bộ đếm này.
donDep.unref();

function quaNhieu(ip: string): boolean {
  const gio = Date.now();
  const l = luotGui.get(ip);
  if (!l || gio - l.tu > CUA_SO_MS) {
    luotGui.set(ip, { dem: 1, tu: gio });
    return false;
  }
  l.dem += 1;
  return l.dem > TOI_DA_GUI;
}

// ─── Dữ liệu trả về và mail báo ──────────────────────────────────────────────

type DuLieuGopY = Pick<IGopY, "ten" | "noiDung" | "t" | "c" | "j" | "tt" | "traLoi" | "createdAt">;

/** Liệt kê tay từng trường được phép ra ngoài, để sau này thêm cột vào bảng cũng không tự lộ. */
const raNgoai = (id: string, g: DuLieuGopY) => ({
  id,
  ten: g.ten,
  noiDung: g.noiDung,
  t: g.t,
  c: g.c,
  j: g.j,
  luc: g.createdAt.toISOString(),
  tt: g.tt,
  traLoi: g.traLoi,
});

/** 67520 → "18:45:20". */
function gioChuongTrinh(t: number): string {
  const s = Math.floor(t);
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

async function baoMail(trang: string, id: string, g: DuLieuGopY): Promise<void> {
  const link = `${SITE}/${trang}/#gy-${id}`;
  const dong = (nhan: string, giaTri: string) =>
    `<tr><td style="padding:6px 12px 6px 0;color:#666">${nhan}</td><td style="padding:6px 0"><b>${escapeHtml(giaTri)}</b></td></tr>`;

  await sendMail({
    to: LEAD_NOTIFY_TO,
    subject: `[Góp ý phương án ghi hình] ${g.ten}`,
    html: `
      <h2 style="margin:0 0 12px">Khách vừa góp ý phương án ghi hình</h2>
      <table style="border-collapse:collapse;font:14px/1.6 Arial,sans-serif">
        ${dong("Người gửi", g.ten)}
        ${dong("Giờ trong chương trình", g.t === null ? "Góp ý chung" : gioChuongTrinh(g.t))}
        ${dong("Máy", g.c === null ? "Không chọn máy" : TEN_MAY[g.c])}
        ${dong("Góc máy gửi kèm", g.j === null ? "Không" : "Có, mở link để xem")}
      </table>
      <div style="font:14px/1.6 Arial,sans-serif;white-space:pre-wrap;border-left:3px solid #f0c034;padding:8px 12px;margin:16px 0;background:#fafafa">${escapeHtml(g.noiDung)}</div>
      <p style="font:14px/1.6 Arial,sans-serif"><a href="${link}">Mở góp ý này trên trang</a></p>
    `,
  });
}

// ─── Đường dẫn ───────────────────────────────────────────────────────────────

const chiTrangMo: RequestHandler<{ trang: string }> = (req, res, next) => {
  void trangDangMo(req.params.trang).then((mo) => {
    if (mo) next();
    else sendError(res, "Không tìm thấy trang này.", 404);
  }, next);
};
router.use("/:trang", chiTrangMo);

/** GET /api/gop-y/:trang — góp ý của một trang, mới nhất trước. */
router.get("/:trang", async (req, res, next) => {
  try {
    const ds = await GopY.find({ trang: req.params.trang })
      .sort({ createdAt: -1, _id: -1 })
      .limit(TOI_DA_TRA_VE);
    // Khách vừa gửi xong tải lại trang là phải thấy ngay góp ý của mình.
    res.set("Cache-Control", "no-store");
    sendSuccess(res, { items: ds.map((g) => raNgoai(g.id as string, g)) });
  } catch (e) {
    next(e);
  }
});

/** POST /api/gop-y/:trang — khách gửi một góp ý. */
router.post("/:trang", async (req, res, next) => {
  try {
    const kq = gopYMoi.safeParse(req.body ?? {});
    if (!kq.success) {
      sendError(res, cauLoi(kq.error), 400);
      return;
    }
    const { ten, noiDung, t = null, c = null, j = null, web } = kq.data;

    if (web?.trim()) {
      // Trả lời y như thật: báo lỗi thì bot biết đường lách.
      const gia = { ten, noiDung, t, c, j, tt: "cho" as const, traLoi: "", createdAt: new Date() };
      sendSuccess(res, raNgoai(new mongoose.Types.ObjectId().toString(), gia), 201);
      return;
    }

    if (quaNhieu(layIpKhach(req))) {
      sendError(res, "Bạn vừa gửi khá nhiều góp ý. Vui lòng đợi khoảng 10 phút rồi gửi tiếp.", 429);
      return;
    }

    const trang = req.params.trang;
    const g = await GopY.create({ trang, ten, noiDung, t, c, j });
    sendSuccess(res, raNgoai(g.id as string, g), 201);

    // Gửi mail SAU khi đã trả lời khách: mail chậm hay hỏng thì góp ý vẫn lưu xong.
    void baoMail(trang, g.id as string, g).catch((e: unknown) =>
      console.error("[gop-y] Không gửi được mail báo góp ý:", e),
    );
  } catch (e) {
    next(e);
  }
});

/** PATCH /api/gop-y/:trang/:id — Bee Z duyệt hoặc trả lời (phải đăng nhập Portal). */
router.patch("/:trang/:id", async (req, res, next) => {
  try {
    const kq = capNhat.safeParse(req.body ?? {});
    if (!kq.success) {
      sendError(res, cauLoi(kq.error), 400);
      return;
    }
    const { trang, id } = req.params;
    const g = mongoose.isObjectIdOrHexString(id)
      ? await GopY.findOneAndUpdate({ _id: id, trang }, kq.data, { returnDocument: "after" })
      : null;
    if (!g) {
      sendError(res, "Không tìm thấy góp ý này.", 404);
      return;
    }
    sendSuccess(res, raNgoai(g.id as string, g));
  } catch (e) {
    next(e);
  }
});

/** DELETE /api/gop-y/:trang/:id — xoá một góp ý (phải là quản trị Portal). */
router.delete("/:trang/:id", async (req, res, next) => {
  try {
    const { trang, id } = req.params;
    const co = mongoose.isObjectIdOrHexString(id) && (await GopY.exists({ _id: id, trang }));
    if (!co) {
      sendError(res, "Không tìm thấy góp ý này.", 404);
      return;
    }
    await GopY.softDeleteById(id);
    sendSuccess(res, { deleted: true });
  } catch (e) {
    next(e);
  }
});

export default router;
