import { Link } from "react-router-dom";
import { ArrowRightIcon } from "@phosphor-icons/react";
import Reveal from "#components/Reveal";
import { useBaiViet } from "#hooks/useBaiViet";
import { useLanguage } from "#i18n";
import { ngayAnh, ngayViet } from "#lib/baiViet";

/**
 * Khối "Bài viết liên quan" cuối trang dịch vụ (đợt K, 27/11/2026).
 *
 * VÌ SAO: Search Console báo cả 9 bài viết "không có trang giới thiệu", tức là
 * không trang nào trên web trỏ tới. Trang dịch vụ là trang Google đã lập chỉ mục
 * và ghé nhiều nhất, nên trỏ từ đây sang đúng bài cùng mảng là đường ngắn nhất
 * để Google tìm và hiểu bài nào nói về cái gì. Khách đọc tới cuối trang mà còn
 * phân vân về giá hay quy trình thì cũng có chỗ đọc tiếp.
 *
 * Bài nào hiện ở đâu do ô "Dịch vụ liên quan" của bài trong Portal quyết định.
 * Không có bài nào cho mảng này thì khối tự ẩn.
 *
 * Bản Việt liệt kê bài tiếng Việt; bản Anh liệt kê bài CHỈ có tiếng Anh (đợt AC,
 * 07/12/2026), không có link "tất cả bài" vì bản Anh không có trang danh sách.
 * Khối dựng sẵn cho bot trong scripts/lien-ket-noi-bo.mjs liệt kê đúng cùng
 * danh sách này.
 */
type Props = {
  slugDichVu: string;
  /** Bỏ bài này khỏi danh sách — dùng ở cuối một bài viết (đợt V, mục C11). */
  boQua?: string;
  /** Số bài tối đa. */
  toiDa?: number;
};

const BaiVietLienQuan = ({ slugDichVu, boQua, toiDa }: Props) => {
  const { lang } = useLanguage();
  const en = lang === "en";
  const { data } = useBaiViet(false, lang);
  const ds = (data ?? [])
    .filter((b) => b.dichVu && b.dichVu === slugDichVu && b.slug !== boQua)
    .slice(0, toiDa ?? Infinity);
  if (!slugDichVu || ds.length === 0) return null;

  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <Reveal>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-foreground text-2xl font-bold md:text-3xl">{en ? "Related articles" : "Bài viết liên quan"}</h2>
          {!en && <Link
            to="/bai-viet"
            // Vùng chạm cao 44px mà chữ không xê dịch (đợt V, mục B10): đệm trong bù
            // bằng lề âm.
            className="text-muted-foreground hover:text-primary -my-3 inline-flex min-h-11 items-center gap-1.5 py-3 text-sm transition-colors"
          >
            Tất cả bài viết
            <ArrowRightIcon size={14} />
          </Link>}
        </div>
      </Reveal>
      <div className="grid gap-4 md:grid-cols-2">
        {ds.map((b, i) => (
          <Reveal key={b.id} delay={i * 70} className="h-full">
            <Link
              to={en ? `/en/articles/${b.slug}` : `/bai-viet/${b.slug}`}
              className="group border-border bg-card hover:border-primary/50 flex h-full flex-col gap-2 rounded-2xl border p-6 transition-colors"
            >
              {b.ngayDang && (
                <time dateTime={b.ngayDang} className="text-muted-foreground text-xs tracking-wide">
                  {en ? ngayAnh(b.ngayDang) : ngayViet(b.ngayDang)}
                </time>
              )}
              <h3 className="text-foreground group-hover:text-primary text-base leading-snug font-semibold text-balance transition-colors">
                {b.tieuDe}
              </h3>
              {b.moTa && <p className="text-muted-foreground line-clamp-2 text-sm leading-relaxed">{b.moTa}</p>}
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
};

export default BaiVietLienQuan;
