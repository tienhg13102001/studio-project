import Seo from "#components/Seo";
import BaiVietLienQuan from "#components/organisms/BaiVietLienQuan";
import LoiTaiNoiDung from "#components/molecules/LoiTaiNoiDung";
import CTASection from "#components/organisms/CTASection";
import { apiFetchThuLai, laKhongTimThay, resolveAssetUrl, srcSetAnh } from "#lib/api";
import type { ApiBaiViet } from "#lib/apiTypes";
import { hoiDapTuMarkdown, markdownSangHtml, mucLuc, ngayViet, phutDoc } from "#lib/baiViet";
import { nhanMang } from "#lib/seoTrangTinh";
import { SITE_URL, breadcrumbSchema, faqSchema } from "#lib/structuredData";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { useEffect, useState, type MouseEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import NotFoundPage from "./NotFoundPage";

/**
 * Một bài viết — /bai-viet/<tên>.
 *
 * Tiêu đề, mô tả, dữ liệu máy đọc PHẢI khớp bản dựng sẵn ở
 * scripts/prerender-meta.mjs (loai "bai-viet").
 */
const BaiVietPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  // Kết quả gắn kèm slug nó thuộc về: đổi sang bài khác thì kết quả cũ tự
  // không khớp nữa, khỏi phải xoá trạng thái trong effect.
  // `hong`: "khong-co" = máy chủ trả 404 (noindex), "mang" = tải hỏng (không noindex).
  const [kq, setKq] = useState<{ slug: string; bai: ApiBaiViet | null; hong?: "khong-co" | "mang" } | null>(null);

  useEffect(() => {
    if (!slug) return;
    let huy = false;
    apiFetchThuLai<ApiBaiViet>(`/api/bai-viet/${encodeURIComponent(slug)}`)
      .then((b) => { if (!huy) setKq({ slug, bai: b }); })
      .catch((e: unknown) => { if (!huy) setKq({ slug, bai: null, hong: laKhongTimThay(e) ? "khong-co" : "mang" }); });
    return () => { huy = true; };
  }, [slug]);

  const khop = kq?.slug === slug ? kq : null;
  const bai = khop?.bai ?? null;
  const khongCo = khop?.hong === "khong-co";
  const html = bai?.noiDung ? markdownSangHtml(bai.noiDung) : "";
  const muc = bai?.noiDung ? mucLuc(bai.noiDung) : [];

  /**
   * Link trong thân bài trỏ tới trang khác của web thì chuyển ngay trong web
   * (đợt V, mục C10). Thân bài là HTML dựng từ Markdown nên không dùng <Link>
   * được; trước đây mỗi lần bấm là tải lại cả trang (đo 514ms so với 332ms).
   * Trang tĩnh ngoài React (bảng giá, tệp PDF…) vẫn để trình duyệt tự mở.
   */
  const bamLinkTrongBai = (e: MouseEvent<HTMLDivElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as HTMLElement).closest("a");
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
    const url = new URL(a.href, window.location.href);
    if (!/^(www\.)?beezvn\.com$/i.test(url.hostname) && url.origin !== window.location.origin) return;
    const duong = url.pathname;
    if (/^\/(en\/)?bang-gia/.test(duong) || /^\/(api|portal)\b/.test(duong) || /\.[a-z0-9]{2,5}$/i.test(duong)) return;
    // Link "#mục" trong cùng bài: để trình duyệt tự cuộn như thường.
    if (duong === window.location.pathname && url.hash) return;
    e.preventDefault();
    navigate(duong + url.search + url.hash);
  };

  if (khongCo) return <NotFoundPage />;
  if (khop?.hong === "mang") return <LoiTaiNoiDung />;
  if (!bai) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="border-primary h-10 w-10 animate-spin rounded-full border-4 border-t-transparent" />
      </div>
    );
  }

  const duongDan = `/bai-viet/${bai.slug}`;
  const anh = bai.anhBia ? resolveAssetUrl(bai.anhBia) : "";
  const faqLd = faqSchema(hoiDapTuMarkdown(bai.noiDung ?? ""));
  const nhan = nhanMang(bai.dichVu);

  return (
    <div className="min-h-screen">
      <Seo
        // Có tiêu đề riêng cho Google thì dùng nguyên văn (đã tự ghi "| Bee Z"),
        // không thì tiêu đề bài + đuôi. PHẢI khớp routeBaiViet trong prerender-meta.mjs.
        title={bai.tieuDeSeo?.trim() || bai.tieuDe}
        titleTemplate={!bai.tieuDeSeo?.trim()}
        description={bai.moTa}
        path={duongDan}
        image={anh || undefined}
        type="article"
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: bai.tieuDe,
            description: bai.moTa,
            url: SITE_URL + duongDan,
            mainEntityOfPage: SITE_URL + duongDan,
            ...(anh ? { image: anh } : {}),
            ...(bai.ngayDang ? { datePublished: bai.ngayDang } : {}),
            dateModified: bai.updatedAt,
            inLanguage: "vi",
            author: { "@id": `${SITE_URL}/#organization` },
            publisher: { "@id": `${SITE_URL}/#organization` },
          },
          breadcrumbSchema([
            { name: "Trang chủ", path: "/" },
            { name: "Bài viết", path: "/bai-viet" },
            { name: bai.tieuDe, path: duongDan },
          ]),
          // Mục "Câu hỏi thường gặp" của bài thành dữ liệu máy đọc (đợt N). Bản
          // dựng sẵn cho bot cũng khai y hệt, rồi bị gỡ khi React chạy — nên ở
          // đây phải khai lại, không thì Google đọc bản đã chạy JS sẽ thiếu.
          ...(faqLd ? [faqLd] : []),
        ]}
      />

      <article className="mx-auto max-w-3xl px-6 pt-28 pb-16">
        <nav
          aria-label="Đường dẫn"
          className="text-muted-foreground mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm"
        >
          <Link to="/" className="hover:text-primary transition-colors">Trang chủ</Link>
          <span aria-hidden="true">/</span>
          <Link to="/bai-viet" className="hover:text-primary transition-colors">Bài viết</Link>
        </nav>

        <header className="mb-10">
          <h1 className="text-foreground text-3xl leading-tight font-bold text-balance md:text-[2.75rem]">
            {bai.tieuDe}
          </h1>
          <p className="text-muted-foreground mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {bai.ngayDang && <time dateTime={bai.ngayDang}>{ngayViet(bai.ngayDang)}</time>}
            <span>{phutDoc(bai.noiDung ?? "")} phút đọc</span>
            <span>Bee Z Production</span>
          </p>
        </header>

        {anh && (
          <img
            src={anh}
            srcSet={srcSetAnh(anh)}
            sizes="(min-width: 768px) 720px, 100vw"
            alt=""
            fetchPriority="high"
            className="mb-10 aspect-[16/9] w-full rounded-xl object-cover"
          />
        )}

        {/* Mục lục (đợt V, mục C11): đứng yên dưới ảnh bìa, không dính theo khi
            cuộn — bài 11–15 màn hình điện thoại cần lối nhảy thẳng tới bảng giá,
            hỏi–đáp. Bài ít hơn 3 mục thì không cần. */}
        {muc.length >= 3 && (
          <nav aria-label="Trong bài này" className="border-border mb-10 border-l-2 pl-5">
            <p className="text-muted-foreground mb-3 text-xs font-semibold tracking-wider uppercase">Trong bài này</p>
            <ol className="flex flex-col">
              {muc.map((m) => (
                <li key={m.id}>
                  <a
                    href={`#${m.id}`}
                    className="text-foreground/80 hover:text-primary block py-1.5 text-[15px] leading-snug transition-colors"
                  >
                    {m.chu}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        {/* Thân bài: HTML sinh từ Markdown, HTML thô đã bị chặn (lib/baiViet.ts). */}
        <div className="bai-viet" onClick={bamLinkTrongBai} dangerouslySetInnerHTML={{ __html: html }} />

        {bai.dichVu && (
          <Link
            to={`/service/${bai.dichVu}`}
            className="border-border hover:border-primary/50 group mt-14 flex items-center justify-between gap-4 rounded-xl border p-5 transition-colors"
          >
            <span>
              <span className="text-muted-foreground block text-xs tracking-wide uppercase">Dịch vụ liên quan</span>
              <span className="text-foreground mt-1 block text-lg font-semibold">
                {nhan || "Xem dịch vụ"}
              </span>
            </span>
            <ArrowRightIcon size={20} className="text-primary transition-transform group-hover:translate-x-1" />
          </Link>
        )}
      </article>

      {/* Bài cùng mảng trước lời mời liên hệ (đợt V, mục C11) — khối có sẵn ở
          trang dịch vụ, ở đây bỏ chính bài đang đọc. */}
      {bai.dichVu && <BaiVietLienQuan slugDichVu={bai.dichVu} boQua={bai.slug} toiDa={4} />}

      <CTASection slug={bai.dichVu ?? undefined} />
    </div>
  );
};

export default BaiVietPage;
