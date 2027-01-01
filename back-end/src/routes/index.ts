import { Router, type Request, type Response, type NextFunction } from "express";
import { sendSuccess, sendError } from "../lib/response.ts";
import requireAuth from "../middleware/requireAuth.ts";
import { User } from "../models/User.ts";
import { ghiNhanTaiTrang } from "../lib/dau-vet-tai-trang.ts";
import { layIpKhach } from "../lib/ip-khach.ts";

import authRouter from "./auth.ts";
import brandsRouter from "./brands.ts";
import contactRouter from "./contact.ts";
import landingRouter from "./landing.ts";
import portfolioRouter from "./portfolio.ts";
import projectsRouter from "./projects.ts";
import reorderRouter from "./reorder.ts";
import servicesRouter from "./services.ts";
import settingsRouter from "./settings.ts";
import sitemapRouter from "./sitemap.ts";
import teamContentRouter from "./team-content.ts";
import testimonialsRouter from "./testimonials.ts";
import trashRouter from "./trash.ts";
import uploadRouter from "./upload.ts";
import usersRouter from "./users.ts";
import visitorsRouter from "./visitors.ts";
import anhRouter from "./anh.ts";
import xemTruocRouter from "./xem-truoc.ts";
import baiVietRouter from "./bai-viet.ts";
import tonTaiRouter from "./ton-tai.ts";
import gopYRouter from "./gop-y.ts";

/**
 * Gom toàn bộ route của API vào một chỗ. `app.ts` chỉ việc mount router này
 * dưới tiền tố `/api`, nên thêm route mới chỉ phải sửa đúng file này.
 *
 * Đường dẫn ở đây là đường dẫn *tương đối* so với `/api` — ví dụ `/landing`
 * bên dưới chính là `/api/landing` khi chạy thật.
 */
const router = Router();

/**
 * Các nhánh API mà CHỈ giao diện web mới cần gọi. Chạm vào một trong số này
 * nghĩa là có một trang thật đang tải dữ liệu để dựng nội dung.
 *
 * KHÔNG CÓ `/settings`: nó dễ đoán như `/visitors`, và đo ngày 29/08/2026 thì
 * giao diện gọi nó SAU `/visitors` ở 6 trên 8 khách — lấy nó làm mốc là chặn
 * nhầm gần hết khách thật.
 */
const NHANH_NOI_DUNG = [
  "/landing",
  "/services",
  "/projects",
  "/portfolio",
  "/brands",
  "/team-content",
  "/testimonials",
  "/contact",
  "/bai-viet",
];

/**
 * Đánh dấu địa chỉ nào đã thật sự tải nội dung trang.
 *
 * Bộ đếm lượt truy cập dùng dấu vết này để loại bot gọi thẳng vào
 * `/api/visitors` mà chưa hề mở web. Xem `lib/dau-vet-tai-trang.ts`.
 *
 * DÙNG `router.use` CHỨ KHÔNG PHẢI `router.get([...])` — ĐÂY LÀ CHỖ ĐÃ SAI.
 *
 * Bản đầu viết `router.get(["/services", "/landing", "/contact"], ...)`.
 * `router.get` khớp CHÍNH XÁC đường dẫn, nên `/api/services` thì khớp còn
 * `/api/services/san-xuat-tvc` thì KHÔNG. Mà trang dự án lại chỉ gọi
 * `/api/projects/by-slug/<tên>` rồi `/api/services/<tên>` — không cái nào khớp.
 *
 * Hậu quả đo được ngày 11/09/2026: khách vào THẲNG một trang dự án không bao
 * giờ được ghi nhận, nên bộ đếm xếp họ vào "gọi mù chưa tải trang" và loại bỏ.
 * Tức là loại đúng toàn bộ khách đến từ Google và từ link chia sẻ — nhóm khách
 * mà cả tháng 8 và 9 đang dồn sức kéo về. Số khách mỗi ngày tụt từ 12-23 xuống
 * còn 1-9 ngay sau khi bộ lọc lên, và `goi-mu-chua-tai-trang` thành lý do chặn
 * nhiều nhất gần như mọi ngày.
 *
 * `router.use(path)` khớp cả đường dẫn đó LẪN mọi đường dẫn con của nó, nên
 * route mới thêm sau này cũng tự được phủ. Chỉ ghi nhận với phương thức GET:
 * POST vào `/contact` là gửi biểu mẫu, không phải tải nội dung.
 */
for (const nhanh of NHANH_NOI_DUNG) {
  router.use(nhanh, (req: Request, _res: Response, next: NextFunction) => {
    if (req.method === "GET") ghiNhanTaiTrang(layIpKhach(req));
    next();
  });
}

router.get("/health", (_req, res) => {
  sendSuccess(res, { status: "ok", timestamp: new Date().toISOString() });
});

// ─── Khoá mọi thao tác ghi ───────────────────────────────────────────────────
/**
 * Ba đường dẫn duy nhất cho phép ghi mà không cần đăng nhập. Đều là việc của
 * khách vãng lai: đăng nhập, gửi form liên hệ, và ghi nhận một lượt truy cập.
 *
 * So khớp chính xác cả chuỗi, không dùng tiền tố — để `/contact/inquiry` mở
 * không kéo theo `/contact/inquiries/<id>` (xoá liên hệ) cũng mở.
 */
const PUBLIC_WRITES = new Set([
  "/auth/login",
  "/contact/inquiry",
  "/visitors",
  // Ghi nhận lượt xem trang. So khớp là so CHÍNH XÁC cả đường dẫn, nên
  // "/visitors" ở trên KHÔNG tự mở cho "/visitors/page" — thiếu dòng này thì mọi
  // lượt xem của khách chưa đăng nhập đều bị chặn, tức là không đếm được gì.
  "/visitors/page",
  // Khách bấm Zalo / gọi / email / hồ sơ năng lực (đợt C, 14/12/2026). Cùng lý do
  // như dòng trên: thiếu dòng này thì mọi lượt bấm của khách đều bị chặn 401.
  "/visitors/hanh-dong",
  // Khách vừa mở trang, chưa thao tác (01/2027) — chỉ để so với khách thật.
  "/visitors/mo",
]);

/**
 * Khách gửi góp ý trên trang trình phương án: POST /gop-y/<mã trang>.
 *
 * Để riêng vì mã trang thay đổi theo dự án nên không so khớp cả chuỗi được. CHỈ mở
 * POST, và chỉ đúng một đoạn sau "/gop-y/": duyệt và xoá (/gop-y/<trang>/<id>) vẫn khoá.
 */
const laGuiGopY = (method: string, path: string): boolean =>
  method === "POST" && /^\/gop-y\/[^/]+$/.test(path);

const READ_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// ─── Phân quyền theo vai trò ─────────────────────────────────────────────────
/**
 * Hai mức: `admin` làm được mọi thứ, `member` (nhân viên) chỉ đăng và sửa dự án
 * cùng hồ sơ của chính mình.
 *
 * VÌ SAO CHẶN Ở MÁY CHỦ chứ không chỉ ẩn nút trong Portal: ẩn nút là giấu đường
 * đi, không phải khoá cửa. Mối lo không phải nhân viên cố tình phá — mà là tài
 * khoản bị dùng chung, hoặc còn sống sau khi người đó nghỉ việc. Thứ nằm sau
 * cánh cửa này là danh sách liên hệ khách: tên, số điện thoại, email của từng
 * người đã hỏi mua.
 */

/** Đọc dữ liệu nhạy cảm — chỉ quản trị. */
const ADMIN_ONLY_READS = [
  /^\/contact\/inquiries(\/|$)/, // liên hệ khách hàng
  /^\/visitors(\/|$)/, // số liệu truy cập
  /^\/trash(\/|$)/, // thùng rác
  // Danh sách nhận xét ĐẦY ĐỦ, gồm cả bản đã tắt. Bản bị tắt thường là bản
  // khách xin gỡ xuống — để lọt ra đường công khai thì tắt cũng như không.
  // Đường công khai `/testimonials` (chỉ bản đang bật) KHÔNG bị chặn.
  /^\/testimonials\/all$/,
  // Danh sách bài viết gồm cả bản NHÁP chưa đăng.
  /^\/bai-viet\/all$/,
];

/**
 * Nhân viên được ghi ở ĐÚNG những chỗ này, ngoài ra cấm hết.
 *
 * KHÔNG có DELETE nào trong danh sách — Hoàn chốt: nhân viên chỉ thêm và sửa,
 * xoá phải là người có thẩm quyền. Sửa nhầm còn cứu được, xoá nhầm thì không.
 */
const MEMBER_WRITES: { method: string; re: RegExp }[] = [
  { method: "POST", re: /^\/projects$/ }, // thêm dự án
  { method: "PUT", re: /^\/projects\/[^/]+$/ }, // sửa dự án (mọi dự án — Hoàn chốt)
  { method: "POST", re: /^\/upload(\/|$)/ }, // tải ảnh & video lên
  { method: "PUT", re: /^\/users\/[^/]+$/ }, // sửa hồ sơ — chỉ của mình, kiểm thêm ở dưới
  { method: "PUT", re: /^\/users\/[^/]+\/password$/ }, // đổi mật khẩu của chính mình
  { method: "PATCH", re: /^\/gop-y\/[^/]+\/[^/]+$/ }, // duyệt, trả lời góp ý của khách
];

/** Lấy id người dùng từ đường dẫn dạng /users/<id> hoặc /users/<id>/password. */
const idTrongDuongDan = (p: string): string | null =>
  /^\/users\/([^/]+)/.exec(p)?.[1] ?? null;

/**
 * Mặc định là KHOÁ: mọi POST/PUT/PATCH/DELETE đều phải kèm token đăng nhập.
 *
 * VÌ SAO đặt tập trung ở đây thay vì gắn `requireAuth` vào từng route: trước
 * đây 25 route ghi/xoá không hề kiểm gì, tức là bất kỳ ai trên mạng cũng xoá
 * được sạch dự án, dịch vụ, thương hiệu. Gắn tay từng chỗ thì chỉ cần sót một
 * route, hoặc người sau thêm route mới mà quên, là lỗ hổng quay lại. Cách này
 * an toàn theo mặc định: route mới tự động được bảo vệ, muốn mở phải cố ý ghi
 * tên vào danh sách trên và nhìn thấy ngay khi review.
 */
router.use((req, res, next) => {
  // Bỏ dấu gạch chéo cuối để "/visitors/" không lách qua được phép so khớp.
  const path = req.path.length > 1 ? req.path.replace(/\/+$/, "") : req.path;
  const laDoc = READ_METHODS.has(req.method);
  const docNhayCam = laDoc && ADMIN_ONLY_READS.some((re) => re.test(path));

  // Đọc dữ liệu công khai: đi thẳng, không tra cứu gì cho nhanh.
  if (laDoc && !docNhayCam) return next();
  if (!laDoc && (PUBLIC_WRITES.has(path) || laGuiGopY(req.method, path))) return next();

  requireAuth(req, res, () => {
    void kiemTraVaiTro(req, res, next, path, laDoc);
  });
});

/**
 * Kiểm vai trò, ĐỌC TỪ CƠ SỞ DỮ LIỆU chứ không đọc từ token.
 *
 * Token có sẵn `accountRole`, dùng nó thì nhanh hơn — nhưng nó được đóng dấu lúc
 * đăng nhập và sống 7 ngày. Nghĩa là hạ quyền một người xong họ vẫn giữ quyền cũ
 * suốt một tuần, và tài khoản đã xoá vẫn dùng được tới lúc token hết hạn. Với
 * một cánh cửa bảo mật thì như vậy là không chấp nhận được.
 *
 * Cái giá là một truy vấn nhỏ mỗi lần gọi — không đáng kể với một portal ba
 * người, và chỉ chạy cho thao tác ghi hoặc đọc dữ liệu nhạy cảm.
 */
async function kiemTraVaiTro(
  req: Request,
  res: Response,
  next: NextFunction,
  path: string,
  laDoc: boolean,
): Promise<void> {
  try {
    const nguoi = await User.findById(req.user?.sub).select("accountRole").lean();

    // Token hợp lệ nhưng người dùng đã bị xoá → cắt quyền ngay.
    if (!nguoi) {
      sendError(res, "Tài khoản không còn tồn tại", 401);
      return;
    }
    if (nguoi.accountRole === "admin") return next();

    if (laDoc) {
      sendError(res, "Bạn không có quyền xem mục này", 403);
      return;
    }

    const duocGhi = MEMBER_WRITES.some((r) => r.method === req.method && r.re.test(path));
    if (!duocGhi) {
      sendError(res, "Bạn không có quyền thực hiện thao tác này", 403);
      return;
    }

    // Sửa hồ sơ thì CHỈ được sửa của chính mình. Thiếu kiểm này thì nhân viên
    // sửa được hồ sơ người khác — kể cả tự nâng mình lên quản trị.
    if (path.startsWith("/users/")) {
      const id = idTrongDuongDan(path);
      if (!id || id !== req.user?.sub) {
        sendError(res, "Bạn chỉ sửa được hồ sơ của chính mình", 403);
        return;
      }
    }

    next();
  } catch (e) {
    next(e);
  }
}

router.use("/landing", landingRouter);
router.use("/services", servicesRouter);
router.use("/projects", projectsRouter);
router.use("/contact", contactRouter);
router.use("/users", usersRouter);
router.use("/brands", brandsRouter);
router.use("/portfolio", portfolioRouter);
router.use("/auth", authRouter);
router.use("/upload", uploadRouter);
// Ảnh thu nhỏ theo cỡ (chỉ GET, công khai) — xem routes/anh.ts.
router.use("/anh", anhRouter);
// Đoạn video xem trước khi rê chuột (chỉ GET, công khai) — xem routes/xem-truoc.ts.
router.use("/xem-truoc", xemTruocRouter);
router.use("/team-content", teamContentRouter);
router.use("/testimonials", testimonialsRouter);
router.use("/bai-viet", baiVietRouter);
router.use("/settings", settingsRouter);
router.use("/visitors", visitorsRouter);
router.use("/trash", trashRouter);
router.use("/reorder", reorderRouter);
// Góp ý của khách trên trang trình phương án — xem routes/gop-y.ts.
router.use("/gop-y", gopYRouter);
// Chỉ nginx gọi (nội bộ): đường dẫn trang chưa dựng sẵn có thật không — xem routes/ton-tai.ts.
// KHÔNG thêm vào NHANH_NOI_DUNG: đây không phải trình duyệt tải nội dung trang.
router.use("/ton-tai", tonTaiRouter);
// nginx trỏ /sitemap.xml về đây để sitemap luôn khớp dữ liệu thật.
router.use("/sitemap.xml", sitemapRouter);

export default router;
