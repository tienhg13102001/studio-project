import "dotenv/config";
import { connectDB } from "./lib/db.ts";
import app from "./app.ts";
import { backfillSlugs, doiSlugSai } from "./lib/slug.ts";
import { donMangLech } from "./lib/mang-du-an.ts";
import { batBaoGopY } from "./lib/bao-gop-y.ts";
import { Service } from "./models/Service.ts";
import { Project } from "./models/Project.ts";

const PORT = Number(process.env.PORT) || 5002;

/**
 * Điền tên đường dẫn cho dữ liệu tạo từ trước khi có tính năng này.
 *
 * Chạy TRƯỚC khi mở cổng, để không có khoảnh khắc nào máy chủ nhận yêu cầu mà
 * dự án chưa có địa chỉ. Chỉ vài chục bản ghi nên rất nhanh, và lần khởi động
 * sau sẽ không còn gì để làm nên tự bỏ qua. Hàm tự nuốt lỗi bên trong: hỏng thì
 * ghi log rồi đi tiếp, không được phép chặn máy chủ khởi động.
 */
async function dienTenDuongDan(): Promise<void> {
  await backfillSlugs(
    Service,
    (d) => {
      const t = (d as { title?: { vi?: string; en?: string } }).title;
      return t?.vi || t?.en || "";
    },
    "dịch vụ",
  );
  await backfillSlugs(Project, (d) => (d as { title?: string }).title ?? "", "dự án");

  // Đường dẫn gõ sai chính tả (thiếu chữ "i" trong "investment"). Đi cặp với
  // dòng 301 trong front-end/nginx.conf và DOI_SLUG_DU_AN trong
  // front-end/scripts/prerender-meta.mjs — sửa thì sửa cả ba.
  await doiSlugSai(Project, "techcombank-nvestment-summit-2026", "techcombank-investment-summit-2026", "dự án");

  // Dự án nằm lệch danh sách mảng (đổi mảng trong Portal trước 03/12/2026) → xếp lại.
  await donMangLech();
}

connectDB()
  .then(dienTenDuongDan)
  .then(() => {
    batBaoGopY();
    app.listen(PORT, () => {
      console.log(`🚀 Bee Z API running on http://localhost:${PORT}`);
      console.log(`   GET /api/health`);
      console.log(`   GET /api/landing`);
      console.log(`   GET /api/services`);
      console.log(`   GET /api/projects`);
    });
  });
