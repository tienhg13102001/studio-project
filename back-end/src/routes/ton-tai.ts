import { Router } from "express";
import { isValidObjectId } from "mongoose";
import { BaiViet } from "../models/BaiViet.ts";
import { Project } from "../models/Project.ts";
import { Service } from "../models/Service.ts";
import { phanLoaiDuong, type LoaiDuong } from "../lib/ton-tai.ts";
import { daDang, theoNgonNgu } from "./bai-viet.ts";

/**
 * GET /api/ton-tai — nginx hỏi "đường dẫn khách vừa gõ có phải trang thật không"
 * (đợt R, 03/12/2026). Xem `location = /_khung-kiem` trong front-end/nginx.conf.
 *
 * Đường gốc nằm trong header `X-Duong-Goc` do nginx gắn. Ngoài đời không gọi được
 * đường này: nginx chặn `/api/ton-tai` từ bên ngoài, chỉ gọi nội bộ.
 *
 * Trả lời bằng MÃ, không có thân, theo đúng luật của `auth_request` trong nginx:
 *   204 = có thật (hoặc không thuộc diện kiểm) → nginx trả trang, mã 200
 *   403 = không có                           → nginx trả trang "Không tìm thấy", mã 404
 * Lỗi cơ sở dữ liệu để rơi xuống bộ xử lý lỗi (500): nginx coi là trục trặc và
 * VẪN trả trang 200 — máy chủ ốm không được phép biến mọi trang mới thành 404.
 *
 * Mỗi phép tra PHẢI khớp đúng cách trang thật tra, nếu không thì trang mở được
 * mà nginx báo 404 (hoặc ngược lại):
 *   dự án   — routes/projects.ts `/by-slug/:slug`: có dự án VÀ mảng cha còn sống
 *   bài viết — routes/bai-viet.ts `/:slug`: chỉ bài đã đăng (nháp = không có)
 *   dịch vụ — routes/services.ts `timDichVu`: theo tên đường dẫn, rồi theo mã
 */
const router = Router();

async function coThat(d: LoaiDuong): Promise<boolean> {
  if (!d.khoa) return false;
  if (d.loai === "du-an") {
    const p = await Project.findOne({ slug: d.khoa }).select("service").populate("service", "_id");
    return Boolean(p?.service);
  }
  // Mỗi bài chỉ sống ở địa chỉ đúng ngôn ngữ của nó: bài Anh gõ dưới /bai-viet
  // (hay ngược lại) là 404 thật, không thành hai địa chỉ cùng một bài.
  if (d.loai === "bai-viet" || d.loai === "bai-anh") {
    return Boolean(await BaiViet.exists({ slug: d.khoa, ...daDang(), ...theoNgonNgu(d.loai === "bai-anh" ? "en" : "vi") }));
  }
  if (await Service.exists({ slug: d.khoa })) return true;
  return isValidObjectId(d.khoa) && Boolean(await Service.exists({ _id: d.khoa }));
}

router.get("/", async (req, res, next) => {
  try {
    const d = phanLoaiDuong(String(req.get("x-duong-goc") ?? ""));
    res.status(!d || (await coThat(d)) ? 204 : 403).end();
  } catch (e) {
    next(e);
  }
});

export default router;
