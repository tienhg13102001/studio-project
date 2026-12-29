import Seo from "#components/Seo";
import BaiVietLienQuan from "#components/organisms/BaiVietLienQuan";
import LoiTaiNoiDung from "#components/molecules/LoiTaiNoiDung";
import CTASection from "#components/organisms/CTASection";
import { apiFetchThuLai, laKhongTimThay, resolveAssetUrl, srcSetAnh } from "#lib/api";
import { layDungSan } from "#lib/dungSan";
import { useDuLieuMoi } from "#hooks/useDuLieuMoi";
import type { ApiBaiViet } from "#lib/apiTypes";
import { hoiDapTuMarkdown, markdownSangHtml, mucLuc, ngayAnh, ngayCapNhat, ngayViet, phutDoc } from "#lib/baiViet";
import { ngonNguTuDuongDan } from "#i18n";
import CAP_BAI_VIET from "../data/cap-bai-viet.json";
import { nhanMang } from "#lib/seoTrangTinh";
import { SITE_URL, TAC_GIA, breadcrumbSchema, faqSchema } from "#lib/structuredData";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { useEffect, useState, type MouseEvent } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import NotFoundPage from "./NotFoundPage";

/**
 * Một bài viết — /bai-viet/<tên> (tiếng Việt) hoặc /en/articles/<tên> (bài CHỈ
 * có tiếng Anh, đợt AC 07/12/2026). Mỗi bài chỉ sống ở địa chỉ đúng ngôn ngữ của
 * nó; mở nhầm địa chỉ kia thì chuyển sang (nginx cũng trả 404 cho địa chỉ sai).
 *
 * Tiêu đề, mô tả, dữ liệu máy đọc PHẢI khớp bản dựng sẵn ở
 * scripts/prerender-meta.mjs (loai "bai-viet").
 */
const BaiVietPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  // Ngôn ngữ lấy từ ĐỊA CHỈ trang này đang vẽ, KHÔNG lấy useLanguage(): bấm đổi
  // ngôn ngữ thì router chuyển trang trong một transition (trang đích lazy chưa tải
  // xong thì React giữ trang cũ trên màn), còn LanguageContext đổi NGAY. Trang bài
  // Anh cũ thấy "vi" rồi tự <Navigate> về /en/articles, kéo khách ngược lại — đo
  // 07/12: bấm VI ở bài Anh đứng yên tại chỗ.
  const { pathname } = useLocation();
  const lang = ngonNguTuDuongDan(pathname);
  const en = lang === "en";
  // Kết quả gắn kèm slug nó thuộc về: đổi sang bài khác thì kết quả cũ tự
  // không khớp nữa, khỏi phải xoá trạng thái trong effect.
  // `hong`: "khong-co" = máy chủ trả 404 (noindex), "mang" = tải hỏng (không noindex).
  // Bài ghi sẵn trong HTML (lib/dungSan.ts) thì vẽ ngay lần đầu, không chờ API.
  const [kq, setKq] = useState<{ slug: string; bai: ApiBaiViet | null; hong?: "khong-co" | "mang" } | null>(() => {
    const b = slug ? layDungSan<ApiBaiViet>(`/api/bai-viet/${encodeURIComponent(slug)}`) : undefined;
    return slug && b ? { slug, bai: b } : null;
  });

  const duongBai = slug ? `/api/bai-viet/${encodeURIComponent(slug)}` : null;
  // Bản ghi sẵn hoá ra cũ (sửa / gỡ bài trong Portal sau lần dựng web): vẽ lại
  // bằng bản mới, hoặc "Không tìm thấy" nếu bài không còn.
  useDuLieuMoi(duongBai, () => {
    if (!slug || !duongBai) return;
    apiFetchThuLai<ApiBaiViet>(duongBai)
      .then((b) => setKq({ slug, bai: b }))
      .catch((e: unknown) => { if (laKhongTimThay(e)) setKq({ slug, bai: null, hong: "khong-co" }); });
  });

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
  // Bài ở sai địa chỉ ngôn ngữ (link nội bộ gõ nhầm) → về đúng địa chỉ của nó.
  if (bai && (bai.ngonNgu === "en") !== en) {
    return <Navigate to={bai.ngonNgu === "en" ? `/en/articles/${bai.slug}` : `/bai-viet/${bai.slug}`} replace />;
  }
  if (!bai) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="border-primary h-10 w-10 animate-spin rounded-full border-4 border-t-transparent" />
      </div>
    );
  }

  const duongDan = en ? `/en/articles/${bai.slug}` : `/bai-viet/${bai.slug}`;
  // Cặp Việt ↔ Anh cùng nội dung (đợt AP, W8) — xem src/data/cap-bai-viet.json.
  const capBai = (() => {
    const cap = CAP_BAI_VIET.cap as Record<string, string>;
    const viSlug = en ? Object.keys(cap).find((k) => cap[k] === bai.slug) : cap[bai.slug] ? bai.slug : undefined;
    return viSlug ? { vi: `/bai-viet/${viSlug}`, en: `/en/articles/${cap[viSlug]}` } : undefined;
  })();
  const anh = bai.anhBia ? resolveAssetUrl(bai.anhBia) : "";
  const capNhat = ngayCapNhat(bai.ngayDang, bai.updatedAt, en);
  const faqLd = faqSchema(hoiDapTuMarkdown(bai.noiDung ?? ""));
  const nhan = nhanMang(bai.dichVu, lang);

  return (
    <div className="min-h-screen">
      <Seo
        // Có tiêu đề riêng cho Google thì dùng nguyên văn (đã tự ghi "| Bee Z"),
        // không thì tiêu đề bài + đuôi. PHẢI khớp routeBaiViet trong prerender-meta.mjs.
        title={bai.tieuDeSeo?.trim() || bai.tieuDe}
        titleTemplate={!bai.tieuDeSeo?.trim()}
        description={bai.moTa}
        path={duongDan}
        cap={capBai}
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
            inLanguage: lang,
            // Người đứng tên bài (đợt AH) — khớp routeBaiViet trong prerender-meta.mjs
            // và dòng tên dưới tiêu đề.
            author: TAC_GIA,
            publisher: { "@id": `${SITE_URL}/#organization` },
          },
          // Bài tiếng Anh không có trang danh sách riêng: Home → bài.
          breadcrumbSchema(
            en
              ? [
                  { name: "Home", path: "/en" },
                  { name: bai.tieuDe, path: duongDan },
                ]
              : [
                  { name: "Trang chủ", path: "/" },
                  { name: "Bài viết", path: "/bai-viet" },
                  { name: bai.tieuDe, path: duongDan },
                ],
          ),
          // Mục "Câu hỏi thường gặp" của bài thành dữ liệu máy đọc (đợt N). Bản
          // dựng sẵn cho bot cũng khai y hệt, rồi bị gỡ khi React chạy — nên ở
          // đây phải khai lại, không thì Google đọc bản đã chạy JS sẽ thiếu.
          ...(faqLd ? [faqLd] : []),
        ]}
      />

      <article className="mx-auto max-w-3xl px-6 pt-28 pb-16">
        <nav
          aria-label={en ? "Breadcrumb" : "Đường dẫn"}
          className="text-muted-foreground mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm"
        >
          {/* Vùng bấm cao 44px mà nhìn không đổi (-my-3 bù py-3), như link quay về ở trang sự kiện (AC2-07). */}
          {en ? (
            <Link to="/en" className="hover:text-primary -my-3 inline-flex min-h-11 items-center py-3 transition-colors">Home</Link>
          ) : (
            <>
              <Link to="/" className="hover:text-primary -my-3 inline-flex min-h-11 items-center py-3 transition-colors">Trang chủ</Link>
              <span aria-hidden="true">/</span>
              <Link to="/bai-viet" className="hover:text-primary -my-3 inline-flex min-h-11 items-center py-3 transition-colors">Bài viết</Link>
            </>
          )}
        </nav>

        <header className="mb-10">
          <h1 className="text-foreground text-3xl leading-tight font-bold text-balance md:text-[2.75rem]">
            {bai.tieuDe}
          </h1>
          <p className="text-muted-foreground mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {bai.ngayDang && <time dateTime={bai.ngayDang}>{en ? ngayAnh(bai.ngayDang) : ngayViet(bai.ngayDang)}</time>}
            {capNhat && <time dateTime={bai.updatedAt}>{capNhat}</time>}
            <span>{phutDoc(bai.noiDung ?? "")} {en ? "min read" : "phút đọc"}</span>
            {/* Tên người viết phải khớp `author` trong JSON-LD ở trên (Google đối
                chiếu tác giả khai báo với tác giả hiện trên trang). Bản Việt dẫn
                sang trang Về Bee Z, nơi kể về Hoàn; bài tiếng Anh không có trang đó. */}
            <span>
              {en ? (
                "Nguyễn Hoàn"
              ) : (
                <Link to="/ve-bee-z" className="hover:text-primary transition-colors">
                  Nguyễn Hoàn
                </Link>
              )}
              , Bee Z Production
            </span>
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
          <nav aria-label={en ? "In this article" : "Trong bài này"} className="border-border mb-10 border-l-2 pl-5">
            <p className="text-muted-foreground mb-3 text-xs font-semibold tracking-wider uppercase">{en ? "In this article" : "Trong bài này"}</p>
            <ol className="flex flex-col">
              {muc.map((m) => (
                <li key={m.id}>
                  <a
                    href={`#${m.id}`}
                    className="text-foreground/80 hover:text-primary block py-2.5 text-[15px] leading-snug transition-colors"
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
            to={en ? `/en/service/${bai.dichVu}` : `/service/${bai.dichVu}`}
            className="border-border hover:border-primary/50 group bg-card mt-14 flex items-center justify-between gap-4 rounded-2xl border p-6 transition-colors"
          >
            <span>
              <span className="text-muted-foreground block text-xs">{en ? "Related service" : "Dịch vụ liên quan"}</span>
              <span className="text-foreground mt-1 block text-lg font-semibold">
                {nhan || (en ? "View service" : "Xem dịch vụ")}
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
