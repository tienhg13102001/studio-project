import mongoose, { Schema, type Document } from "mongoose";
import { softDeletePlugin, type SoftDeleteModel } from "../lib/softDelete.ts";

/** Ba máy quay khách chọn được trong phần giả lập. */
export const CAC_MAY = ["c1", "g2", "g3"] as const;
export type MaMay = (typeof CAC_MAY)[number];

/** cho = chờ Bee Z xem · duyet = nhận, áp vào kịch bản · khong = không áp dụng. */
export const CAC_TRANG_THAI = ["cho", "duyet", "khong"] as const;
export type TrangThaiGopY = (typeof CAC_TRANG_THAI)[number];

/**
 * Một góp ý của khách trên trang trình phương án.
 *
 * CỐ Ý không có cột email hay IP: trang này ai có link cũng đọc được danh sách góp
 * ý, nên thứ không cần hiện ra thì không lưu — không lưu thì không bao giờ lộ.
 */
export interface IGopY extends Document {
  trang: string;
  ten: string;
  noiDung: string;
  /** Giờ trong chương trình, tính bằng giây từ 0 giờ (18:45:20 = 67520). */
  t: number | null;
  c: MaMay | null;
  /** Góc máy khách lưu lại, nguyên văn chuỗi JSON do trang gửi lên. */
  j: string | null;
  tt: TrangThaiGopY;
  traLoi: string;
  /** Đã nằm trong một thư báo gửi cho Bee Z chưa (xem lib/bao-gop-y.ts). */
  daBao: boolean;
  createdAt: Date;
}

const gopYSchema = new Schema<IGopY>(
  {
    trang: { type: String, required: true },
    ten: { type: String, required: true },
    noiDung: { type: String, required: true },
    t: { type: Number, default: null },
    c: { type: String, enum: [...CAC_MAY, null], default: null },
    j: { type: String, default: null },
    tt: { type: String, enum: CAC_TRANG_THAI, default: "cho" },
    traLoi: { type: String, default: "" },
    daBao: { type: Boolean, default: false },
  },
  // Ghi rõ tên collection: để mongoose tự đặt thì nó thêm "s" kiểu tiếng Anh ("gopies").
  { timestamps: true, collection: "gop_y" },
);

// Mọi lần đọc đều lọc theo trang và xếp mới nhất trước.
gopYSchema.index({ trang: 1, createdAt: -1 });

// Xoá là đánh dấu, tự dọn hẳn sau 30 ngày — cùng luật với dữ liệu khác trong Portal.
gopYSchema.plugin(softDeletePlugin);

export const GopY = mongoose.model<IGopY>("GopY", gopYSchema) as mongoose.Model<IGopY> &
  SoftDeleteModel<IGopY>;
