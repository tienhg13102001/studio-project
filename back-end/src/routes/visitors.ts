import { Router, type Request } from "express";
import { createHash } from "crypto";
import { VisitorStat, VisitLog, VisitorDaily, VisitorAgg } from "../models/Visitor.ts";
import { sendSuccess } from "../lib/response.ts";
import requireAuth from "../middleware/requireAuth.ts";
import { nhanDienBot, tuKhaiLaBot } from "../lib/nhan-dien-bot.ts";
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
    const tu = cutoffDay(days);
    const [rows, mo] = await Promise.all([
      VisitorDaily.find({ day: { $gte: tu } }).sort({ day: 1 }).lean(),
      VisitorAgg.aggregate<{ _id: string; count: number }>([
        { $match: { dim: "mo", day: { $gte: tu } } },
        { $group: { _id: "$day", count: { $sum: "$count" } } },
      ]),
    ]);
    // `mo` = khách MỞ trang trong ngày (kể cả chưa thao tác), chỉ có từ khi bộ đếm
    // chuyển sang đếm theo thao tác. Ngày trước đó không có trường này.
    const moTheoNgay = new Map(mo.map((m) => [m._id, m.count]));
    const ngay = new Set([...rows.map((r) => r.day), ...moTheoNgay.keys()]);
    const dem = new Map(rows.map((r) => [r.day, r.count]));
    sendSuccess(
      res,
      [...ngay].sort().map((day) =>
        moTheoNgay.has(day)
          ? { day, count: dem.get(day) ?? 0, mo: moTheoNgay.get(day)! }
          : { day, count: dem.get(day) ?? 0 },
      ),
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
  // Khách MỞ trang (chưa chắc đã thao tác), khoá "nhóm nguồn|thiết bị" — từ 01/2027.
  mo: 100,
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
 * Hai lớp lọc bot, dùng chung cho lệnh "mở trang" và lệnh đếm khách thật.
 * Lượt bị loại vẫn ghi vào chiều `bot` (khoá = lý do) để nhìn được bộ lọc bắt gì.
 * Trả `true` nếu là bot.
 */
async function laBotVaGhiLai(req: Request, ip: string, day: string, daMoTrang = false): Promise<boolean> {
  /**
   * LỌC BOT TRƯỚC KHI ĐẾM.
   *
   * Ngày 28/08/2026 bộ đếm nhảy từ 17 lên 224 chỉ sau một đêm, mà 349/354
   * địa chỉ là máy chủ thuê ở nước ngoài. Một con số toàn bot thì không đo
   * được hiệu quả marketing.
   *
   * `nhanDienBot` đoán qua tên trình duyệt và dải địa chỉ — chặn được nhiều
   * nhưng là cuộc đua không hồi kết: bot đổi tên, đổi dải là lọt.
   *
   * `daTaiTrang` không đoán bot là ai. Nó hỏi một câu mà bot gọi mù không
   * trả lời nổi: "mày đã tải nội dung trang chưa?". Đo ngày 29/08/2026 trên
   * dữ liệu thật: cho qua 8/8 khách thật, chặn 39/39 bot.
   *
   * Không phán ngay: yêu cầu đếm hay tới TRƯỚC yêu cầu nội dung vài phần giây
   * (bộ đếm ở Footer chạy trước các trang tải lười). Cho dấu vết một khoảng
   * để tới — đo 14/09/2026: thiếu bước này thì 5/13 khách thật bị vứt.
   */
  const daTai = daMoTrang || daTaiTrang(ip) || (await choDauVet(ip));
  const bot = !daTai
    ? { laBot: true, viSao: "goi-mu-chua-tai-trang" }
    : nhanDienBot(req.headers["user-agent"], ip);
  if (!bot.laBot) return false;
  await VisitorAgg.updateOne({ day, dim: "bot", key: bot.viSao }, { $inc: { count: 1 } }, { upsert: true });
  return true;
}

/**
 * POST /api/visitors/mo — khách vừa MỞ trang, chưa biết là người hay máy.
 *
 * VÌ SAO CÓ LỆNH NÀY (01/01/2027): soi log ngày 31/12/2026, bộ đếm ghi 50 khách
 * nhưng chỉ ~11 là người — ~29 là máy quét giả danh Chrome (chùm 7 lượt cùng một
 * phút, mỗi lượt một dải mạng, vào đúng 1 trang, không tải ảnh), chạy JavaScript
 * thật nên qua cả hai lớp lọc. Thứ chúng không làm là THAO TÁC: chạm, cuộn bằng
 * tay, di chuột, gõ phím. Nên từ nay giao diện chỉ gọi `POST /api/visitors`
 * (đếm khách thật) sau thao tác đầu tiên, còn lúc mở trang thì gọi lệnh này.
 *
 * Lệnh này chỉ để SO: "mở trang" trừ "khách thật" = số lượt chưa thao tác — gồm
 * máy quét lọt lưới và người mở ra rồi đi ngay. Ghi theo "nhóm nguồn|thiết bị" để
 * nhìn ra nhóm nào toàn mở mà không thao tác (vd "direct|desktop" = máy quét).
 * KHÔNG cộng vào tổng, lượt theo ngày, nguồn, thiết bị hay trang vào.
 */
router.post("/mo", async (req, res, next) => {
  try {
    const day = homNayVN();
    const ip = layIpKhach(req);
    if (await laBotVaGhiLai(req, ip, day)) return sendSuccess(res, { recorded: false });

    const body = (req.body ?? {}) as { referrer?: string; utm?: string };
    const ua = req.headers["user-agent"];
    const nhom = nhomNguon(parseSource(body.referrer, body.utm, ua));
    try {
      await VisitLog.create({ key: `mo:${visitKey(ip, day)}` });
    } catch (err) {
      if ((err as { code?: number }).code === 11000) return sendSuccess(res, { recorded: false });
      throw err;
    }
    await VisitorAgg.updateOne(
      { day, dim: "mo", key: `${nhom}|${parseDevice(ua)}` },
      { $inc: { count: 1 } },
      { upsert: true },
    );
    sendSuccess(res, { recorded: true });
  } catch (e) {
    next(e);
  }
});

/**
 * POST /api/visitors — ghi nhận một KHÁCH THẬT.
 * Chỉ tăng khi (IP-hash + ngày) chưa từng được ghi (khách duy nhất/ngày). Khi đó
 * cộng dồn thêm: tổng, lượt-theo-ngày, và phân rã theo nguồn + thiết bị.
 *
 * Từ 01/2027 giao diện chỉ gọi lệnh này SAU thao tác đầu tiên của khách (xem
 * `front-end/src/lib/congThaoTac.ts` và `POST /mo` ở trên). Số trước đó là mọi
 * khách qua bộ lọc bot, nên biểu đồ tụt xuống từ ngày đổi — không phải web giảm khách.
 */
router.post("/", async (req, res, next) => {
  try {
    const day = homNayVN();
    const ip = layIpKhach(req);
    /**
     * Lượt mở trang đã qua lọc (bản ghi `mo:` hôm nay hoặc hôm qua) cũng là bằng chứng
     * đã tải trang. Dấu vết trong bộ nhớ chỉ sống 15 phút, mà khách có thể mở web ở tab
     * nền rồi nửa tiếng sau mới quay lại cuộn — thiếu bước này họ bị xếp vào "gọi mù".
     */
    const daMo = !!(await VisitLog.exists({
      key: { $in: [`mo:${visitKey(ip, day)}`, `mo:${visitKey(ip, homQuaVN())}`] },
    }));
    if (await laBotVaGhiLai(req, ip, day, daMo)) return sendSuccess(res, { total: await getTotal() });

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
    if (tuKhaiLaBot(req.headers["user-agent"])) {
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

/** Ngày (YYYY-MM-DD) cộng/trừ `n` ngày, tính thuần theo lịch, không dính múi giờ máy chủ. */
function congNgay(day: string, n: number): string {
  return new Date(Date.parse(day + "T00:00:00Z") + n * 86_400_000).toISOString().slice(0, 10);
}

/** Thứ Hai của tuần chứa `day` (tuần Việt Nam: thứ Hai → Chủ nhật). */
function dauTuan(day: string): string {
  const thu = new Date(day + "T00:00:00Z").getUTCDay(); // 0 = Chủ nhật
  return congNgay(day, -((thu + 6) % 7));
}

/**
 * GET /api/visitors/theo-tuan?tuan=12 — khách thật theo TUẦN, chia theo nhóm nguồn,
 * kèm số khách mở trang (để so lượt chưa thao tác).
 *
 * VÌ SAO (01/2027): trước đây muốn biết "khách Google tuần này so với tuần trước"
 * phải lấy hiệu của hai khoảng "N ngày gần nhất" bằng script. Một tuần là đơn vị
 * đọc xu hướng hợp lý cho web vài chục khách mỗi ngày — theo ngày thì nhiễu quá.
 *
 * Số "khách" là khách duy nhất MỖI NGÀY cộng lại trong tuần (một người vào 3 ngày
 * tính 3), cùng đơn vị với biểu đồ theo ngày. `mo` = null ở tuần chưa có số mở trang.
 * `thatCoMo` = khách thật chỉ tính trên những ngày có số mở trang — tuần đổi cách
 * đếm có số mở trang từ giữa tuần, trừ thẳng `mo − that` sẽ ra số âm vô nghĩa.
 */
router.get("/theo-tuan", requireAuth, async (req, res, next) => {
  try {
    const n = Math.min(Math.max(Math.trunc(Number(req.query.tuan)) || 12, 4), 26);
    const homNay = homNayVN();
    const tuanDau = congNgay(dauTuan(homNay), -7 * (n - 1));
    const rows = await VisitorAgg.find({ dim: { $in: ["source", "mo"] }, day: { $gte: tuanDau } })
      .select("day dim key count")
      .lean();

    type Tuan = {
      tuan: string;
      that: number;
      nhom: Record<string, number>;
      mo: number | null;
      moNhom: Record<string, number>;
      thatCoMo: number;
    };
    const ngayCoMo = new Set(rows.filter((r) => r.dim === "mo").map((r) => r.day));
    const theoTuan = new Map<string, Tuan>();
    for (let i = 0; i < n; i++) {
      const t = congNgay(tuanDau, 7 * i);
      theoTuan.set(t, { tuan: t, that: 0, nhom: {}, mo: null, moNhom: {}, thatCoMo: 0 });
    }
    for (const r of rows) {
      const t = theoTuan.get(dauTuan(r.day));
      if (!t) continue;
      if (r.dim === "source") {
        const nh = nhomNguon(r.key);
        t.nhom[nh] = (t.nhom[nh] ?? 0) + r.count;
        t.that += r.count;
        if (ngayCoMo.has(r.day)) t.thatCoMo += r.count;
      } else {
        const nh = r.key.split("|")[0] ?? "khac";
        t.moNhom[nh] = (t.moNhom[nh] ?? 0) + r.count;
        t.mo = (t.mo ?? 0) + r.count;
      }
    }
    sendSuccess(res, { homNay, tuan: [...theoTuan.values()] });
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
  const tim = async () =>
    (await VisitLog.findOne({ key: visitKey(ip, day) }).lean()) ??
    (await VisitLog.findOne({ key: visitKey(ip, homQuaVN()) }).lean());
  /**
   * CHỜ MỘT CHÚT RỒI MỚI KẾT LUẬN "không thấy khách" (01/2027).
   *
   * Từ khi chỉ đếm khách sau thao tác đầu tiên, cú bấm Zalo / gọi điện có thể CHÍNH
   * LÀ thao tác đầu tiên: lệnh đếm khách và lệnh ghi hành động rời trình duyệt gần
   * như cùng lúc, lệnh sau có khi tới trước. Không chờ thì khách liên hệ ngay từ cú
   * chạm đầu sẽ bị ghi nhầm là bot. Chỉ chờ khi chưa thấy, nên khách thường không
   * tốn thêm gì; form liên hệ gọi hàm này sau khi đã trả lời khách.
   */
  let khach = await tim();
  for (let lan = 0; !khach && lan < 8; lan++) {
    await new Promise((ok) => setTimeout(ok, 400));
    khach = await tim();
  }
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

    if (tuKhaiLaBot(req.headers["user-agent"])) {
      return sendSuccess(res, { recorded: false });
    }

    sendSuccess(res, { recorded: await ghiHanhDong(req, hanhDong, body.path) });
  } catch (e) {
    next(e);
  }
});

export default router;
