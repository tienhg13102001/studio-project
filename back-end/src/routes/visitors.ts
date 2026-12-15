import { Router, type Request } from "express";
import { createHash } from "crypto";
import { VisitorStat, VisitLog, VisitorDaily, VisitorAgg } from "../models/Visitor.ts";
import { sendSuccess } from "../lib/response.ts";
import requireAuth from "../middleware/requireAuth.ts";
import { nhanDienBot } from "../lib/nhan-dien-bot.ts";
import { daTaiTrang, choDauVet } from "../lib/dau-vet-tai-trang.ts";
import { layIpKhach } from "../lib/ip-khach.ts";
import { parseSource, nhomNguon } from "../lib/nguon-khach.ts";

const router = Router();


/**
 * Ngày hiện tại THEO GIỜ VIỆT NAM, dạng YYYY-MM-DD — dùng thống nhất cho mọi bộ đếm.
 *
 * Trước 21/11/2026 dùng ngày quốc tế (UTC), tức một "ngày" chạy từ 7h sáng hôm đó
 * tới 7h sáng hôm sau giờ VN: khách vào lúc 6h sáng ngày 21 bị ghi vào cột ngày 20.
 * Việt Nam không đổi giờ mùa hè nên cộng cứng 7 tiếng là đúng quanh năm, khỏi phụ
 * thuộc bảng múi giờ cài trên máy chủ. Hôm đổi, hai cột quanh lúc đổi dài/ngắn lệch
 * vài tiếng; không lượt nào mất hay bị đếm hai lần.
 *
 * Trang Analytics (`AnalyticsTab.tsx`, hàm `fillDays`) tính ngày cùng kiểu — sửa
 * chỗ này thì sửa cả chỗ đó.
 */
const LECH_GIO_VN_MS = 7 * 3_600_000;
function homNayVN(): string {
  return new Date(Date.now() + LECH_GIO_VN_MS).toISOString().slice(0, 10);
}

/** Khoá chống trùng: hash(IP) + ngày → mỗi khách tính 1 lần/ngày. */
function visitKey(ip: string, day: string): string {
  const ipHash = createHash("sha256").update(ip).digest("hex").slice(0, 16);
  return `${ipHash}:${day}`;
}

/** Ngày hôm qua theo giờ VN — khách mở web trước 0h, bấm Zalo sau 0h vẫn tra được nguồn. */
function homQuaVN(): string {
  return new Date(Date.now() + LECH_GIO_VN_MS - 86_400_000).toISOString().slice(0, 10);
}

/**
 * Rút gọn địa chỉ trang về một khoá đếm được.
 *
 * VÌ SAO KHÔNG GHI THẲNG ĐỊA CHỈ: bất kỳ ai cũng gọi được vào đây, và mỗi địa
 * chỉ lạ sẽ đẻ ra một bản ghi mới. Gọi một triệu địa chỉ ngẫu nhiên là một triệu
 * bản ghi rác trong cơ sở dữ liệu. Chỉ nhận những dạng địa chỉ web thật sự có,
 * còn lại dồn hết vào một ô "khac" — số lượng khoá vì thế luôn bị chặn trên bởi
 * số dịch vụ + số dự án, không phụ thuộc kẻ gọi.
 *
 * BỎ QUA TRANG NỘI BỘ: /portal, /bao-gia, /hop-dong là công cụ của nhân viên.
 * Đếm chúng vào đây chỉ làm nhiễu số liệu về KHÁCH.
 */
export function parsePath(raw?: unknown): string | null {
  if (typeof raw !== "string" || !raw.startsWith("/")) return null;

  // Bỏ tham số, bỏ dấu / cuối, hạ chữ thường.
  const p = raw.split("?")[0]!.split("#")[0]!.replace(/\/+$/, "").toLowerCase() || "/";
  if (p.length > 120) return null;

  if (/^\/(portal|bao-gia|hop-dong)(\/|$)/.test(p)) return null; // công cụ nội bộ

  /**
   * BỎ QUA ĐỊA CHỈ KIỂU CŨ (có đoạn 24 ký tự mã máy).
   *
   * Link cũ như /service/6a1ea3851b490b84af4d27ed vẫn sống — mở lên là web tự
   * đổi sang /service/san-xuat-tvc. Nhưng bộ đếm chạy NGAY khi trang vừa mở,
   * tức là trước lúc đổi xong, nên MỘT lần xem bị ghi thành HAI lượt: một dòng
   * mã máy không ai đọc được, một dòng tên.
   *
   * Bỏ qua dạng cũ là xong cả hai: bảng thống kê sạch, và số lượt đúng — vì
   * địa chỉ đích vẫn được ghi một nhịp sau đó.
   */
  if (/\/[a-f0-9]{24}(\/|$)/.test(p)) return null;

  // Hai bảng giá là trang tĩnh nằm ngoài ứng dụng, tự báo về qua khối đếm chèn
  // trong chính file HTML. Không khai ở đây thì chúng rơi hết vào ô "khac".
  // Bảng giá cưới có 3 trang: trang đầu, trang tính giá, trang cảm ơn (khối đếm
  // tự bỏ đuôi .html) — tách riêng để thấy bao nhiêu người đi tới bước tính giá.
  if (
    [
      "/",
      "/service",
      "/portfolio",
      "/team",
      "/contact",
      "/bang-gia",
      "/en/bang-gia",
      "/bang-gia-psc",
      "/bang-gia-psc/bao-gia",
      "/bang-gia-psc/xac-nhan",
      // Bản tiếng Anh (đợt U, 03/12/2026): khối đếm trong HTML gửi đúng đường đang mở.
      "/en/bang-gia-psc",
      "/en/bang-gia-psc/bao-gia",
      "/en/bang-gia-psc/xac-nhan",
    ].includes(p)
  )
    return p;

  // Trang cố định ra đời sau bộ đếm (bài viết, Về Bee Z, bản tiếng Anh). 10/12/2026
  // tách khỏi ô "khac": trước đó cả bài viết, trang sự kiện lẫn mọi trang /en
  // dồn chung một ô nên không biết trang SEO nào có người đọc.
  if (
    [
      "/bai-viet",
      "/ve-bee-z",
      "/chinh-sach-bao-mat",
      "/en",
      "/en/service",
      "/en/portfolio",
      "/en/team",
      "/en/contact",
      "/en/chinh-sach-bao-mat",
    ].includes(p)
  )
    return p;

  // Dạng có tham số: giữ nguyên vì số lượng bị chặn bởi dữ liệu thật.
  if (/^\/(en\/)?service\/[a-z0-9][a-z0-9-]{0,80}$/.test(p)) return p;
  if (/^\/(en\/)?du-an\/[a-z0-9][a-z0-9-]{0,80}$/.test(p)) return p;
  if (/^\/bai-viet\/[a-z0-9][a-z0-9-]{0,80}$/.test(p)) return p;
  if (/^\/en\/articles\/[a-z0-9][a-z0-9-]{0,80}$/.test(p)) return p;
  // Bản Anh /en/su-kien/<loai> từ đợt AK (15/12/2026).
  if (/^\/(en\/)?su-kien\/[a-z0-9][a-z0-9-]{0,40}$/.test(p)) return p;

  // Còn lại chủ yếu là đường gõ sai (trang 404).
  return "khac";
}

/** Suy ra loại thiết bị từ User-Agent. */
function parseDevice(ua?: string): string {
  if (!ua) return "unknown";
  if (/ipad|tablet/i.test(ua)) return "tablet";
  if (/mobile|android|iphone|ipod/i.test(ua)) return "mobile";
  return "desktop";
}

async function getTotal(): Promise<number> {
  const stat = await VisitorStat.findOneAndUpdate(
    { key: "global" },
    {},
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );
  return stat?.total ?? 0;
}

/** Mốc YYYY-MM-DD (giờ VN) của `days` ngày trước (bao gồm hôm nay) để lọc theo khoảng. */
function cutoffDay(days: number): string {
  return new Date(Date.now() + LECH_GIO_VN_MS - (days - 1) * 86_400_000).toISOString().slice(0, 10);
}

/** Chuẩn hoá tham số ?days= về [1, 365], mặc định 30. */
function parseDays(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 30;
  return Math.min(Math.max(Math.trunc(n), 1), 365);
}

/** GET /api/visitors — trả về tổng số lượt truy cập hiện tại. */
router.get("/", requireAuth, async (_req, res, next) => {
  try {
    sendSuccess(res, { total: await getTotal() });
  } catch (e) {
    next(e);
  }
});

/** GET /api/visitors/daily?days=30 — lượt truy cập unique theo từng ngày. */
router.get("/daily", requireAuth, async (req, res, next) => {
  try {
    const days = parseDays(req.query.days);
    const rows = await VisitorDaily.find({ day: { $gte: cutoffDay(days) } })
      .sort({ day: 1 })
      .lean();
    sendSuccess(
      res,
      rows.map((r) => ({ day: r.day, count: r.count })),
    );
  } catch (e) {
    next(e);
  }
});

/**
 * Số dòng tối đa trả về cho mỗi chiều.
 *
 * Nguồn trả gần hết (không cắt 20 như trước): trang Analytics gộp theo nhóm, cắt
 * bớt dòng nhỏ thì tổng nhóm "Khác", "Mạng xã hội khác" sẽ thiếu. Hai chiều ghép
 * nguồn × trang cũng vậy — giao diện tự lọc và cộng. Số khoá của cả ba đều chặn
 * trên được (xem `nhomNguon`, `parsePath`).
 */
const SO_DONG: Record<string, number> = {
  source: 200,
  device: 20,
  path: 20,
  "vao-trang": 500,
  "hanh-dong": 500,
};

/** GET /api/visitors/breakdown?dim=source&days=30 — phân rã theo nguồn/thiết bị/trang/trang vào/hành động. */
router.get("/breakdown", requireAuth, async (req, res, next) => {
  try {
    const dim = String(req.query.dim) in SO_DONG ? String(req.query.dim) : "source";
    const days = parseDays(req.query.days);
    const rows = await VisitorAgg.aggregate<{ _id: string; count: number }>([
      { $match: { dim, day: { $gte: cutoffDay(days) } } },
      { $group: { _id: "$key", count: { $sum: "$count" } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: SO_DONG[dim]! },
    ]);
    sendSuccess(
      res,
      rows.map((r) =>
        // Nhóm tính ở máy chủ để giao diện không phải chép lại luật phân loại.
        dim === "source" ? { key: r._id, count: r.count, nhom: nhomNguon(r._id) } : { key: r._id, count: r.count },
      ),
    );
  } catch (e) {
    next(e);
  }
});

/**
 * GET /api/visitors/bat-dau?dim=vao-trang — ngày đầu tiên chiều đó có số.
 *
 * Trang vào đầu tiên và hành động liên hệ chỉ bắt đầu ghi từ đợt C (12/2026).
 * Chọn "90 ngày" mà không nói rõ điều này thì người đọc tưởng 90 ngày chỉ có chừng
 * ấy khách bấm Zalo.
 */
router.get("/bat-dau", requireAuth, async (req, res, next) => {
  try {
    const dim = String(req.query.dim) in SO_DONG ? String(req.query.dim) : "source";
    const dau = await VisitorAgg.findOne({ dim }).sort({ day: 1 }).select("day").lean();
    sendSuccess(res, { day: dau?.day ?? null });
  } catch (e) {
    next(e);
  }
});

/**
 * POST /api/visitors — ghi nhận một lượt truy cập.
 * Chỉ tăng khi (IP-hash + ngày) chưa từng được ghi (khách duy nhất/ngày). Khi đó
 * cộng dồn thêm: tổng, lượt-theo-ngày, và phân rã theo nguồn + thiết bị.
 */
router.post("/", async (req, res, next) => {
  try {
    const day = homNayVN();
    const ip = layIpKhach(req);

    /**
     * LỌC BOT TRƯỚC KHI ĐẾM.
     *
     * Ngày 28/08/2026 bộ đếm nhảy từ 17 lên 224 chỉ sau một đêm, mà 349/354
     * địa chỉ là máy chủ thuê ở nước ngoài. Một con số toàn bot thì không đo
     * được hiệu quả marketing.
     *
     * VẪN GHI LẠI, chỉ không cộng vào tổng: lượt bot vào chiều `bot` với khoá
     * là lý do bị bắt. Nhờ đó nhìn được hôm nay lọc ra bao nhiêu và bộ lọc
     * đang bắt cái gì — nếu nó bắt nhầm thì lộ ra ngay, chứ không im lặng ăn
     * mất khách thật.
     */
    /**
     * Hai lớp lọc, và lớp thứ hai mới là lớp thắng cuộc.
     *
     * `nhanDienBot` đoán qua tên trình duyệt và dải địa chỉ — chặn được nhiều
     * nhưng là cuộc đua không hồi kết: bot đổi tên, đổi dải là lọt.
     *
     * `daTaiTrang` không đoán bot là ai. Nó hỏi một câu mà bot gọi mù không
     * trả lời nổi: "mày đã tải nội dung trang chưa?". Đo ngày 29/08/2026 trên
     * dữ liệu thật: cho qua 8/8 khách thật, chặn 39/39 bot.
     */
    // Không phán ngay: yêu cầu đếm hay tới TRƯỚC yêu cầu nội dung vài phần giây
    // (bộ đếm ở Footer chạy trước các trang tải lười). Cho dấu vết một khoảng
    // để tới — đo 14/09/2026: thiếu bước này thì 5/13 khách thật bị vứt.
    const daTai = daTaiTrang(ip) || (await choDauVet(ip));
    const bot = !daTai
      ? { laBot: true, viSao: "goi-mu-chua-tai-trang" }
      : nhanDienBot(req.headers["user-agent"], ip);
    if (bot.laBot) {
      await VisitorAgg.updateOne(
        { day, dim: "bot", key: bot.viSao },
        { $inc: { count: 1 } },
        { upsert: true },
      );
      return sendSuccess(res, { total: await getTotal() });
    }

    const key = visitKey(ip, day);

    const body = (req.body ?? {}) as { referrer?: string; utm?: string; path?: unknown };
    const ua = req.headers["user-agent"];
    const source = parseSource(body.referrer, body.utm, ua);
    const nhom = nhomNguon(source);
    // Trang khách mở đầu tiên. Trình duyệt còn giữ bản web cũ (trước đợt C, chưa tải
    // lại) không gửi đường dẫn ở lệnh này ⇒ "khong-ro"; trang nội bộ (parsePath trả
    // null) cũng vậy.
    const vao = body.path === undefined ? "khong-ro" : (parsePath(body.path) ?? "khong-ro");

    try {
      await VisitLog.create({ key, nhom, vao });
      // Ghi mới thành công → khách chưa được tính hôm nay → cộng dồn mọi bộ đếm.
      const stat = await VisitorStat.findOneAndUpdate(
        { key: "global" },
        { $inc: { total: 1 } },
        { new: true, upsert: true, setDefaultsOnInsert: true },
      );

      const device = parseDevice(ua);

      await Promise.all([
        // Ghép nhóm nguồn với trang vào ĐẦU TIÊN (đợt C): biết khách Google, khách
        // AI vào trang nào. Hai chiều "source" và "path" riêng rẽ không trả lời được.
        VisitorAgg.updateOne(
          { day, dim: "vao-trang", key: `${nhom}|${vao}` },
          { $inc: { count: 1 } },
          { upsert: true },
        ),
        VisitorDaily.updateOne({ day }, { $inc: { count: 1 } }, { upsert: true }),
        VisitorAgg.updateOne(
          { day, dim: "source", key: source },
          { $inc: { count: 1 } },
          { upsert: true },
        ),
        VisitorAgg.updateOne(
          { day, dim: "device", key: device },
          { $inc: { count: 1 } },
          { upsert: true },
        ),
      ]);

      return sendSuccess(res, { total: stat?.total ?? 0 });
    } catch (err) {
      // Duplicate key (E11000) → khách đã được tính hôm nay → không tăng.
      if ((err as { code?: number }).code === 11000) {
        return sendSuccess(res, { total: await getTotal() });
      }
      throw err;
    }
  } catch (e) {
    next(e);
  }
});

/**
 * POST /api/visitors/page — ghi nhận một LƯỢT XEM TRANG.
 *
 * VÌ SAO TÁCH HẲN KHỎI `POST /api/visitors`: cái kia đếm KHÁCH DUY NHẤT, mỗi
 * người một lần trong ngày, và nó thoát ra ngay khi thấy trùng. Lượt xem trang
 * thì ngược lại — một khách xem mười trang là mười lượt. Nhét chung vào đó sẽ
 * phá con số khách duy nhất đang chạy đúng bấy lâu nay.
 *
 * ĐÂY LÀ "LƯỢT XEM", KHÔNG PHẢI "KHÁCH". Một người mở đi mở lại một dự án thì
 * tính nhiều lượt. Con số này trả lời câu "trang nào được xem nhiều", không trả
 * lời câu "bao nhiêu người".
 *
 * KHÔNG đụng tới tổng lượt truy cập, lượt-theo-ngày, nguồn hay thiết bị.
 */
router.post("/page", async (req, res, next) => {
  try {
    const body = (req.body ?? {}) as { path?: unknown };
    const path = parsePath(body.path);

    // Địa chỉ không hợp lệ hoặc là trang nội bộ → im lặng bỏ qua. Trả 200 chứ
    // không trả lỗi: đây là việc phụ, không đáng để hiện lỗi lên màn hình khách.
    if (!path) return sendSuccess(res, { recorded: false });

    // Bỏ qua trình thu thập dữ liệu tự động — chúng không phải khách, mà lại là
    // thứ dễ thổi phồng con số nhất.
    const ua = String(req.headers["user-agent"] ?? "");
    if (/bot|crawl|spider|slurp|headless|preview|monitor/i.test(ua)) {
      return sendSuccess(res, { recorded: false });
    }

    await VisitorAgg.updateOne(
      { day: homNayVN(), dim: "path", key: path },
      { $inc: { count: 1 } },
      { upsert: true },
    );
    sendSuccess(res, { recorded: true });
  } catch (e) {
    next(e);
  }
});

/**
 * Hành động liên hệ đếm được (đợt C, 14/12/2026). "form" chỉ do máy chủ tự ghi khi
 * form liên hệ lưu thành công (routes/contact.ts), giao diện không gửi được.
 */
const HANH_DONG_TU_TRANG = ["zalo", "goi", "email", "ho-so"] as const;
export type HanhDong = (typeof HANH_DONG_TU_TRANG)[number] | "form";

/**
 * Ghi một hành động liên hệ: khách bấm Zalo, gọi điện, gửi email, tải hồ sơ năng
 * lực, gửi form.
 *
 * VÌ SAO: đếm khách chỉ trả lời "có bao nhiêu người vào", không trả lời "bao nhiêu
 * người hỏi việc, và họ tới từ đâu". Đây là con số gần với doanh thu nhất.
 *
 * NGUỒN LẤY TỪ PHÍA MÁY CHỦ, không tin giao diện gửi lên: tra bản ghi khách của
 * hôm nay (hoặc hôm qua, nếu khách mở web trước 0h) đã lưu nhóm nguồn và trang
 * vào đầu tiên. Không tìm thấy nghĩa là địa chỉ này chưa từng được đếm là khách
 * thật — lọt qua hai lớp lọc bot rồi mới tới đây — nên KHÔNG ghi, chỉ đếm vào
 * chiều "bot" để còn nhìn thấy nếu lọc nhầm.
 *
 * MỖI KHÁCH MỘT LẦN / NGÀY / HÀNH ĐỘNG: bấm Zalo ba lần vẫn là một khách bấm Zalo.
 * Con số vì thế đọc được là "số khách", so được với số khách trong ngày.
 */
export async function ghiHanhDong(req: Request, hanhDong: HanhDong, trangRaw: unknown): Promise<boolean> {
  const ip = layIpKhach(req);
  const day = homNayVN();
  const khach =
    (await VisitLog.findOne({ key: visitKey(ip, day) }).lean()) ??
    (await VisitLog.findOne({ key: visitKey(ip, homQuaVN()) }).lean());
  if (!khach) {
    await VisitorAgg.updateOne(
      { day, dim: "bot", key: "hanh-dong-khong-thay-khach" },
      { $inc: { count: 1 } },
      { upsert: true },
    );
    return false;
  }

  const ipHash = visitKey(ip, day).split(":")[0];
  try {
    await VisitLog.create({ key: `hd:${ipHash}:${day}:${hanhDong}` });
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return false; // đã ghi hành động này hôm nay
    throw err;
  }

  // Bản ghi khách cũ (trước đợt C) không có nhóm/trang vào → "khong-ro".
  const nhom = khach.nhom ?? "khong-ro";
  const vao = khach.vao ?? "khong-ro";
  const trang = parsePath(trangRaw) ?? "khong-ro";
  await VisitorAgg.updateOne(
    { day, dim: "hanh-dong", key: `${hanhDong}|${nhom}|${vao}|${trang}` },
    { $inc: { count: 1 } },
    { upsert: true },
  );
  return true;
}

/** POST /api/visitors/hanh-dong — { hanhDong: "zalo"|"goi"|"email"|"ho-so", path } */
router.post("/hanh-dong", async (req, res, next) => {
  try {
    const body = (req.body ?? {}) as { hanhDong?: unknown; path?: unknown };
    const hanhDong = HANH_DONG_TU_TRANG.find((h) => h === body.hanhDong);
    if (!hanhDong) return sendSuccess(res, { recorded: false });

    const ua = String(req.headers["user-agent"] ?? "");
    if (/bot|crawl|spider|slurp|headless|preview|monitor/i.test(ua)) {
      return sendSuccess(res, { recorded: false });
    }

    sendSuccess(res, { recorded: await ghiHanhDong(req, hanhDong, body.path) });
  } catch (e) {
    next(e);
  }
});

export default router;
