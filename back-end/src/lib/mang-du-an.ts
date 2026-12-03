import { Project } from "../models/Project.ts";
import { Service } from "../models/Service.ts";

/**
 * Giữ cho dự án nằm đúng DANH SÁCH của mảng ghi trên chính nó (03/12/2026).
 *
 * Mỗi dự án có hai chỗ nói nó thuộc mảng nào: ô `service` trên dự án, và mảng
 * `projects` trên dịch vụ. Trang dịch vụ đọc danh sách; trang dự án hỏi ô
 * `service` rồi TÌM dự án trong danh sách của mảng đó (ProjectPage.tsx).
 *
 * LỖI ĐÃ GẶP: tạo dự án thì có thêm vào danh sách, nhưng SỬA dự án đổi sang mảng
 * khác thì chỉ đổi ô `service`. Fresh Garden đổi TVC → F&B: trang TVC vẫn hiện
 * thẻ, bấm vào ra "Lạc khỏi khung hình" (404, noindex) vì danh sách F&B không có
 * nó — Search Console xếp vào "đã phát hiện, chưa lập chỉ mục". Xem
 * G:/Claude Code/Bug/Bug_20261203_1146_du-an-doi-mang-thanh-404.md (ngoài repo).
 */

/** Chuyển dự án sang danh sách của mảng mới (thêm vào CUỐI), gỡ khỏi mọi mảng khác. */
export async function xepDungMang(projectId: string, mangMoi: string): Promise<void> {
  await Service.updateMany(
    { _id: { $ne: mangMoi }, projects: projectId },
    { $pull: { projects: projectId } },
  );
  await Service.updateOne({ _id: mangMoi }, { $addToSet: { projects: projectId } });
}

/**
 * Lúc máy chủ lên: dò mọi dự án còn sống, cái nào lệch thì xếp lại cho đúng.
 * Chạy lại bao nhiêu lần cũng ra một kết quả; không lệch thì không ghi gì.
 * Dự án trong thùng rác KHÔNG đụng tới — routes/projects.ts cố ý giữ chúng trong
 * danh sách để lúc khôi phục quay về đúng chỗ cũ. Hỏng thì ghi log rồi đi tiếp,
 * không được chặn máy chủ khởi động.
 */
export async function donMangLech(): Promise<void> {
  try {
    const duAn = await Project.find().select("_id service title").lean();
    const dichVu = await Service.find().select("_id projects").lean();
    const chua = new Map<string, Set<string>>();
    for (const s of dichVu) chua.set(String(s._id), new Set((s.projects ?? []).map(String)));

    let sua = 0;
    for (const p of duAn) {
      if (!p.service) continue;
      const cua = String(p.service);
      const nam = [...chua].filter(([, ds]) => ds.has(String(p._id))).map(([id]) => id);
      if (nam.length === 1 && nam[0] === cua) continue;
      // Mảng ghi trên dự án đã vào thùng rác thì không có gì để xếp vào.
      if (!chua.has(cua)) continue;
      await xepDungMang(String(p._id), cua);
      sua++;
      console.log(`[mang] Xếp lại dự án "${p.title}" vào đúng mảng (${nam.length ? "đang nằm ở mảng khác" : "chưa nằm ở mảng nào"}).`);
    }
    if (sua) console.log(`[mang] Đã xếp lại ${sua} dự án.`);
  } catch (e) {
    console.error("[mang] Không dò được dự án lệch mảng:", e);
  }
}
