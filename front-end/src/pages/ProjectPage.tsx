import Seo from "#components/Seo";
import Reveal from "#components/Reveal";
import CaseStudyBlock from "#components/molecules/CaseStudyBlock";
import KhungXemAnh from "#components/molecules/KhungXemAnh";
import LoiTaiNoiDung from "#components/molecules/LoiTaiNoiDung";
import MediaPlayer from "#components/molecules/MediaPlayer";
import CTASection from "#components/organisms/CTASection";
import { useLanguage, useTranslation } from "#i18n";
import { apiFetchThuLai, laKhongTimThay, resolveAssetUrl, srcSetAnh } from "#lib/api";
import type { ApiProject, ApiService } from "#lib/apiTypes";
import { KHOA_KHO_VIDEO, layDungSan } from "#lib/dungSan";
import { useDuLieuMoi } from "#hooks/useDuLieuMoi";
import { mapCaseStudy } from "#hooks/useProjects";
import { ghiSanKichThuocVideo, kichThuocVideo } from "#lib/kichThuocVideo";
import { chuThuongGiuVietTat, localized } from "#lib/localized";
import { phuDeLapTen } from "#lib/hienThiChu";
import { ngayDangVideo, nhanMang } from "#lib/seoTrangTinh";
import { SITE_URL, breadcrumbSchema } from "#lib/structuredData";
import { duongDanDichVu, duongDanDuAn } from "#lib/urls";
import { CalendarBlankIcon, MapPinIcon, PlayIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import NotFoundPage from "./NotFoundPage";

/**
 * TRANG DỰ ÁN RIÊNG — /du-an/<tên> (Hoàn duyệt 24/11/2026, mục N1).
 *
 * VÌ SAO: trước đây địa chỉ này dựng NGUYÊN trang dịch vụ rồi bật hộp nổi lên
 * trên. Google chạy JavaScript xong thấy 74 trang dự án gần như trùng hệt trang
 * dịch vụ (trang VF9 giống trang TVC 9.430/10.212 ký tự, đo 23/11/2026), dữ liệu
 * máy đọc còn bị thay bằng hỏi-đáp của TVC — khớp với cảnh hàng loạt trang "đã
 * phát hiện, chưa lập chỉ mục". Giờ mỗi dự án là một trang thật, chỉ nói về nó.
 *
 * Tiêu đề, mô tả, dữ liệu máy đọc PHẢI khớp với bản dựng sẵn ở
 * scripts/prerender-meta.mjs (cùng nhãn mảng, cùng cách lấy ngày đăng video).
 */

function formatNgay(iso: string | undefined, lang: "vi" | "en"): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return lang === "en"
    ? d.toLocaleDateString("en-US", { month: "long", year: "numeric" })
    : `tháng ${d.getMonth() + 1}/${d.getFullYear()}`;
}

type KhoVideo = { src: string; kho: { w: number; h: number } | null };

/**
 * Dữ liệu ghi sẵn trong HTML cho đúng trang đang mở (lib/dungSan.ts): dự án thuộc
 * mảng nào, dữ liệu mảng đó, và khổ video — đủ để vẽ ngay lần đầu, không chờ hai
 * lượt API nối nhau rồi 16 KB đầu video.
 */
function duAnGhiSan(projectSlug?: string): { service: ApiService | null; khoVideo: KhoVideo | null; duongDichVu: string | null } {
  const rong = { service: null, khoVideo: null, duongDichVu: null };
  if (!projectSlug) return rong;
  const r = layDungSan<{ serviceSlug: string | null; serviceId: string }>(
    `/api/projects/by-slug/${encodeURIComponent(projectSlug)}`,
  );
  if (!r) return rong;
  const duongDichVu = `/api/services/${encodeURIComponent(r.serviceSlug || r.serviceId)}`;
  const service = layDungSan<ApiService>(duongDichVu) ?? null;
  const goc = service?.projects.find((p) => p.slug === projectSlug)?.video;
  const kho = goc ? layDungSan<{ w: number; h: number } | null>(KHOA_KHO_VIDEO + goc) : undefined;
  if (!goc || kho === undefined) return { service, khoVideo: null, duongDichVu };
  const src = resolveAssetUrl(goc);
  ghiSanKichThuocVideo(src, kho);
  return { service, khoVideo: { src, kho }, duongDichVu };
}

/**
 * 6 dự án cùng mảng ĐỨNG SAU dự án đang xem, hết danh sách thì vòng lại đầu
 * (đợt AD, mục S1). Trước đây mọi trang đều lấy 6 dự án đầu mảng, nên 29/71 dự
 * án (L'Officiel, Parasola, VinFast…) không được trang dự án nào trỏ tới. Xoay
 * vòng thì dự án nào có tên đường dẫn cũng nhận link từ tới 6 dự án khác.
 * Giữ y hệt hàm cùng tên trong scripts/prerender-meta.mjs (HTML dựng sẵn).
 */
function duAnCungMang<T extends { id: string; slug?: string }>(ds: T[], idHienTai: string, n = 6): T[] {
  const coTen = ds.filter((x) => x.slug);
  const viTri = coTen.findIndex((x) => x.id === idHienTai);
  if (viTri < 0) return coTen.slice(0, n);
  const ra: T[] = [];
  for (let i = 1; i < coTen.length && ra.length < n; i++) ra.push(coTen[(viTri + i) % coTen.length]);
  return ra;
}

const ProjectPage = () => {
  const { projectSlug } = useParams<{ projectSlug: string }>();
  const { lang, dd } = useLanguage();
  const en = lang === "en";
  const t = useTranslation();
  // Chỉ đọc bản ghi sẵn một lần lúc mở trang; sang dự án khác trong web thì gọi API như cũ.
  const [san] = useState(() => duAnGhiSan(projectSlug));
  const [service, setService] = useState<ApiService | null>(san.service);
  const [khongCo, setKhongCo] = useState(false);
  // Tải hỏng vì mạng / máy chủ (không phải 404): báo thử lại, KHÔNG noindex.
  const [taiHong, setTaiHong] = useState(false);
  // Khổ thật của video (B1). undefined = đang đọc, null = không đọc được → khung
  // theo ô dọc/ngang trong Portal như cũ.
  const [khoVideo, setKhoVideo] = useState<KhoVideo | null>(san.khoVideo);
  const [anhDangXem, setAnhDangXem] = useState<number | null>(null);

  // Bản ghi sẵn hoá ra cũ (Portal sửa / xoá sau lần dựng web): tải lại cả chuỗi,
  // hoặc hiện "Không tìm thấy" nếu dự án không còn.
  const taiLaiSauKhiDoi = () => {
    if (!projectSlug) return;
    apiFetchThuLai<{ serviceSlug: string | null; serviceId: string }>(
      `/api/projects/by-slug/${encodeURIComponent(projectSlug)}`,
    )
      .then((r) => apiFetchThuLai<ApiService>(`/api/services/${encodeURIComponent(r.serviceSlug || r.serviceId)}`))
      .then(setService)
      .catch((e: unknown) => { if (laKhongTimThay(e)) setKhongCo(true); });
  };
  useDuLieuMoi(projectSlug ? `/api/projects/by-slug/${encodeURIComponent(projectSlug)}` : null, taiLaiSauKhiDoi);
  useDuLieuMoi(san.duongDichVu, taiLaiSauKhiDoi);

  useEffect(() => {
    if (!projectSlug) return;
    let huy = false;
    // Đang giữ đúng mảng có dự án này (bản ghi sẵn, hoặc dự án cùng mảng vừa xem)
    // thì cứ vẽ tiếp, đừng bật vòng chờ chỉ để vẽ lại y hệt. Bấm sang dự án khác
    // trước khi bản ghi sẵn (rút gọn, không có case study dự án khác) được thay
    // bằng bản đầy đủ thì case study hiện sau một nhịp, ở dưới video.
    setService((cu) => (cu?.projects.some((p) => p.slug === projectSlug) ? cu : null));
    setKhongCo(false);
    setTaiHong(false);
    // Hỏi dự án thuộc mảng nào, rồi lấy cả mảng: dữ liệu dự án nằm trong đó, và
    // phần "dự án cùng mảng" cũng cần nó.
    apiFetchThuLai<{ serviceSlug: string | null; serviceId: string }>(
      `/api/projects/by-slug/${encodeURIComponent(projectSlug)}`,
    )
      .then((r) => apiFetchThuLai<ApiService>(`/api/services/${encodeURIComponent(r.serviceSlug || r.serviceId)}`))
      .then((s) => { if (!huy) setService(s); })
      .catch((e: unknown) => {
        if (huy) return;
        if (laKhongTimThay(e)) setKhongCo(true);
        else setTaiHong(true);
      });
    return () => { huy = true; };
  }, [projectSlug]);

  const duAn: ApiProject | undefined = service?.projects.find((p) => p.slug === projectSlug);
  const video = duAn?.video ? resolveAssetUrl(duAn.video) : undefined;

  // Đọc khổ thật của video từ 16 KB đầu tệp (lib/kichThuocVideo.ts). Chờ tối đa
  // 1,2 giây rồi thôi — để trang không phải dựng khung theo Portal rồi nhảy sang
  // khung đúng (bố cục giật), mà cũng không treo nếu mạng chậm.
  useEffect(() => {
    if (!video) return;
    let huy = false;
    const xong = (kho: { w: number; h: number } | null) => {
      if (!huy) setKhoVideo((cu) => (cu?.src === video ? cu : { src: video, kho }));
    };
    const hen = window.setTimeout(() => xong(null), 1200);
    void kichThuocVideo(video).then((kho) => {
      window.clearTimeout(hen);
      xong(kho);
    });
    return () => {
      huy = true;
      window.clearTimeout(hen);
    };
  }, [video]);

  // Không có dự án này (đổi tên, đã xoá): trang "Không tìm thấy" có noindex.
  if (khongCo || (service && !duAn)) return <NotFoundPage />;
  if (taiHong) return <LoiTaiNoiDung />;

  if (!service || !duAn || (video && khoVideo?.src !== video)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="border-primary h-10 w-10 animate-spin rounded-full border-4 border-t-transparent" />
      </div>
    );
  }

  const tenMang = localized(service.title, lang);
  const nhan = nhanMang(service.slug, lang);
  const phuDe = localized(duAn.subtitle, lang).trim();
  // Phụ đề chỉ lặp lại tên dự án (5/73 dự án: Mani Thái, TVC 2026…) thì không in —
  // màn đầu từng in tên hai lần liền (đợt AQ, mục T6).
  const hienPhuDe = phuDe && !phuDeLapTen(duAn.title, phuDe) ? phuDe : "";
  const anhBia = resolveAssetUrl(duAn.thumbnailImage);
  const caseStudy = mapCaseStudy(duAn.caseStudy, lang);
  const duongDan = duongDanDuAn(duAn, service);
  const ngayQuay = formatNgay(duAn.shootDate, lang);
  const moTa = (phuDe && phuDe.toLowerCase() !== duAn.title.trim().toLowerCase()
    ? phuDe
    : en
      ? `${duAn.title.trim()}: a ${tenMang} project by Bee Z Production.`
      : `Dự án ${duAn.title.trim()} do Bee Z Production thực hiện — ${tenMang.toLocaleLowerCase(lang)}.`
  ).slice(0, 160);
  const ngayDang = ngayDangVideo(video);
  const cungMang = duAnCungMang(service.projects, duAn.id);
  // Khung theo khổ THẬT của video (đợt V, mục B1): 9 dự án khai "dọc" trong Portal
  // nhưng video ngang (Genfest, Hải & Hằng…), Sync Fest thì ngược lại. Không sửa
  // ô Portal vì nó còn xếp thẻ vào dải dọc/ngang ở trang chủ. Chưa có video hoặc
  // không đọc được khổ thì vẫn theo ô Portal.
  const kho = video ? khoVideo?.kho ?? null : null;
  const doc = kho ? kho.h > kho.w : duAn.layout === "vertical";
  const tiLe = kho ? kho.w / kho.h : doc ? 9 / 16 : 16 / 9;
  const anhDuAn = (duAn.photos ?? []).map((p) => resolveAssetUrl(p));

  const jsonLd: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      name: duAn.title.trim(),
      description: moTa,
      url: SITE_URL + dd(duongDan),
      image: anhBia,
      creator: { "@id": `${SITE_URL}/#organization` },
      inLanguage: lang,
      ...(caseStudy?.challenge ? { abstract: caseStudy.challenge } : {}),
    },
    breadcrumbSchema([
      { name: en ? "Home" : "Trang chủ", path: dd("/") },
      { name: tenMang, path: dd(duongDanDichVu(service)) },
      { name: duAn.title.trim(), path: dd(duongDan) },
    ]),
  ];
  // Khai video cho Google chỉ khi có đủ ngày đăng thật (đọc từ tên tệp).
  if (video && ngayDang) {
    jsonLd.push({
      "@context": "https://schema.org",
      "@type": "VideoObject",
      name: duAn.title.trim(),
      description: moTa,
      thumbnailUrl: anhBia,
      uploadDate: ngayDang,
      contentUrl: video,
      url: SITE_URL + dd(duongDan),
      publisher: { "@id": `${SITE_URL}/#organization` },
    });
  }

  return (
    <div className="min-h-screen">
      <Seo
        title={nhan ? `${duAn.title.trim()} · ${nhan}` : duAn.title.trim()}
        description={moTa}
        path={duongDan}
        image={anhBia}
        type="article"
        jsonLd={jsonLd}
      />

      <article className="mx-auto max-w-7xl px-6 pt-28 pb-16 md:px-12">
        {/* Link đường dẫn cao 44px để dễ chạm (đợt V, mục B10); đệm dọc bù bằng
            lề âm nên chữ không xê dịch. */}
        <nav aria-label={en ? "Breadcrumb" : "Đường dẫn"} className="text-muted-foreground mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <Link to={dd("/")} className="hover:text-primary -my-3 inline-flex min-h-11 items-center transition-colors">{en ? "Home" : "Trang chủ"}</Link>
          <span aria-hidden="true">/</span>
          <Link to={dd(duongDanDichVu(service))} className="hover:text-primary -my-3 inline-flex min-h-11 items-center transition-colors">{tenMang}</Link>
          <span aria-hidden="true">/</span>
          <span className="text-foreground line-clamp-1">{duAn.title.trim()}</span>
        </nav>

        {/*
          Đợt AQ (30/12/2026, mục M4a, Hoàn chọn "tràn ảnh + phụ đề xuống dưới"): trên điện
          thoại ảnh/video đầu chỉ 340×190 ở y=472, khách đọc qua 4 dòng phụ đề mới tới ảnh.
          Giờ điện thoại: tên → ảnh tràn hết bề ngang → phụ đề → địa điểm (đổi thứ tự bằng
          `order`, một bản chữ duy nhất trong trang). Từ md trở lên giữ thứ tự cũ.
        */}
        <div className="flex flex-col">
          <header className="max-w-3xl">
            <p className="text-primary mb-3 text-xs font-semibold tracking-[0.2em] uppercase">{nhan || tenMang}</p>
            <h1 className="text-foreground text-3xl leading-tight font-bold md:text-5xl">{duAn.title.trim()}</h1>
          </header>
          {(hienPhuDe || duAn.shootLocation || ngayQuay) && (
            <div className="order-last max-w-3xl md:order-none">
              {hienPhuDe && <p className="text-muted-foreground mt-4 text-base leading-relaxed md:text-lg">{hienPhuDe}</p>}
              {/* Máy tính lớn: địa điểm + thời gian đã nằm trong khối thông tin cột phải (M4b). */}
              {(duAn.shootLocation || ngayQuay) && (
                <p className="text-muted-foreground mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm lg:hidden">
                  {duAn.shootLocation && (
                    <span className="inline-flex items-center gap-1.5"><MapPinIcon size={15} /> {duAn.shootLocation}</span>
                  )}
                  {ngayQuay && (
                    <span className="inline-flex items-center gap-1.5"><CalendarBlankIcon size={15} /> {ngayQuay}</span>
                  )}
                </p>
              )}
            </div>
          )}

        {/* Video (hoặc ảnh bìa nếu dự án chưa có video). Video dọc thì khung dọc,
            giới hạn chiều cao để không phải cuộn mới xem hết. Tỉ lệ khung = tỉ lệ
            video (xem `kho` ở trên). Khung ngang tràn hết bề ngang trên điện thoại (M4a). */}
        <div
          className={`bg-card border-border mt-8 overflow-hidden border ${
            doc
              ? "rounded-anh mx-auto max-h-[80vh] w-full"
              : "-mx-6 w-[calc(100%+3rem)] rounded-none border-x-0 sm:mx-0 sm:w-full sm:rounded-anh sm:border-x"
          }`}
          style={{
            aspectRatio: String(tiLe),
            ...(doc ? { maxWidth: `min(100%, calc(80vh * ${tiLe.toFixed(4)}))` } : {}),
          }}
        >
          {video ? (
            <MediaPlayer src={video} poster={anhBia} alt={duAn.title.trim()} className="h-full w-full" videoClassName="object-contain" />
          ) : (
            // srcSet/sizes khớp thẻ tải trước trong prerender-meta.mjs (theTaiTruocAnh).
            <img src={anhBia} srcSet={srcSetAnh(anhBia)} sizes="100vw" alt={duAn.title.trim()} className="h-full w-full object-cover" fetchPriority="high" />
          )}
        </div>
        </div>

        <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="min-w-0">
            {caseStudy ? (
              <CaseStudyBlock caseStudy={caseStudy} capTieuDe={2} dauCot />
            ) : (
              hienPhuDe && <p className="text-muted-foreground leading-relaxed">{hienPhuDe}</p>
            )}
          </div>

          {/*
            Cột phải máy tính (đợt AQ, mục M4b): trước chỉ có nút báo giá, trống ~570px cạnh
            câu chuyện dự án. Giờ là khối thông tin dính theo khi cuộn, CHỈ từ dữ liệu đã có:
            không ghi "Khách hàng" (chưa có trường này), không ghi "Bàn giao N ảnh" (số ảnh
            trên trang không phải số ảnh giao khách). Dòng trống thì ẩn.
          */}
          <aside className="space-y-8 lg:sticky lg:top-24 lg:self-start">
            <dl className="hidden lg:block">
              {[
                { k: en ? "Service" : "Mảng", v: <Link to={dd(duongDanDichVu(service))} className="decoration-primary/60 hover:text-primary underline underline-offset-4 transition-colors">{tenMang}</Link> },
                { k: en ? "Location" : "Địa điểm", v: duAn.shootLocation },
                { k: en ? "Date" : "Thời gian", v: ngayQuay },
                {
                  k: en ? "On this page" : "Trên trang này",
                  v: [anhDuAn.length ? `${anhDuAn.length} ${en ? (anhDuAn.length === 1 ? "photo" : "photos") : "ảnh"}` : "", video ? "1 video" : ""].filter(Boolean).join(" · "),
                },
                { k: t.project.members, v: (duAn.members ?? []).map((m) => m.name).join(", ") },
              ]
                .filter((h) => h.v)
                .map((h) => (
                  <div key={h.k} className="border-border border-t py-3 first:border-t-0 first:pt-0">
                    <dt className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">{h.k}</dt>
                    <dd className="text-foreground mt-1 text-[15px]">{h.v}</dd>
                  </div>
                ))}
            </dl>
            {duAn.members && duAn.members.length > 0 && (
              <div className="lg:hidden">
                {/* Cùng kiểu nhãn với "Câu chuyện dự án" (12px xám in hoa) — trước 14px trắng (T6). */}
                <h2 className="text-muted-foreground mb-3 text-xs font-semibold tracking-wider uppercase">{t.project.members}</h2>
                <ul className="text-muted-foreground space-y-1.5 text-sm">
                  {duAn.members.map((m) => <li key={m.id}>{m.name}</li>)}
                </ul>
              </div>
            )}
            <div className="flex flex-col gap-2">
              <Link
                to={dd("/contact")}
                className="bg-primary text-primary-foreground hover:bg-primary/90 flex min-h-11 items-center justify-center rounded-xl px-6 py-3 text-center text-sm font-semibold transition-colors"
              >
                {t.service.startProject}
              </Link>
              {/* Link "Xem bảng giá" đã gỡ 03/12/2026 — bảng giá chỉ gửi riêng (NavLinks.tsx). */}
            </div>
          </aside>
        </div>

        {duAn.photos && duAn.photos.length > 0 && (
          <section className="mt-16">
            <h2 className="text-foreground mb-6 text-xl font-bold">{t.project.productImages}</h2>
            {/* Đợt V, mục B3: xếp theo cột, mỗi ảnh giữ đúng tỉ lệ gốc (trước bị
                ép 4:3 — 5/8 ảnh cưới là ảnh dọc, mỗi ảnh mất nửa, có ảnh mất đầu
                người). Bấm ảnh mở khung phóng to; khung mở ảnh gốc, lưới dùng
                bản thu nhỏ đúng cỡ ô. */}
            <div className="columns-2 gap-3 md:columns-3">
              {anhDuAn.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setAnhDangXem(i)}
                  aria-label={en ? `View photo ${i + 1}` : `Phóng to ảnh ${i + 1}`}
                  className="group border-border rounded-anh mb-3 block w-full cursor-zoom-in break-inside-avoid overflow-hidden border"
                >
                  <img
                    src={src}
                    srcSet={srcSetAnh(src)}
                    sizes="(min-width: 1152px) 360px, (min-width: 768px) 30vw, 46vw"
                    alt={`${duAn.title.trim()} — ${en ? "photo" : "ảnh"} ${i + 1}`}
                    loading="lazy"
                    decoding="async"
                    className="block h-auto w-full transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </button>
              ))}
            </div>
            <KhungXemAnh anh={anhDuAn} viTri={anhDangXem} doiViTri={setAnhDangXem} ten={duAn.title.trim()} en={en} />
          </section>
        )}

        {cungMang.length > 0 && (
          <section className="mt-16">
            <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-foreground text-xl font-bold">
                {en ? `More ${tenMang} projects` : `Dự án ${chuThuongGiuVietTat(tenMang, lang)} khác`}
              </h2>
              <Link to={dd(duongDanDichVu(service))} className="text-primary -my-3 inline-flex min-h-11 items-center text-sm hover:underline">{en ? "View all" : "Xem tất cả"}</Link>
            </div>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {cungMang.map((p, i) => (
                <Reveal key={p.id} delay={i * 60}>
                  {/* Thẻ trần như /portfolio (đợt AQ, mục M1): hết cảnh thẻ cao lệch nhau (T4)
                      và tên lộ nửa dòng thứ 3 "(The Era of" (T5). */}
                  <Link to={dd(duongDanDuAn(p, service))} className="group block">
                    <div className="rounded-anh relative aspect-video overflow-hidden outline-1 -outline-offset-1 outline-white/8">
                      <img
                        src={resolveAssetUrl(p.thumbnailImage)}
                        srcSet={srcSetAnh(resolveAssetUrl(p.thumbnailImage))}
                        sizes="(min-width: 768px) 33vw, 50vw"
                        // Tên dự án đã nằm ngay dưới ảnh trong cùng link: để alt rỗng cho trình
                        // đọc màn hình khỏi đọc tên hai lần (Lighthouse image-redundant-alt, Z6).
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      {p.video && (
                        <span className="bg-primary/90 text-primary-foreground absolute right-3 bottom-3 flex h-8 w-8 items-center justify-center rounded-full">
                          <PlayIcon size={14} weight="fill" />
                        </span>
                      )}
                    </div>
                    <p className="text-foreground pt-3 text-[15px] leading-snug font-medium">{p.title.trim()}</p>
                  </Link>
                </Reveal>
              ))}
            </div>
          </section>
        )}
      </article>

      <CTASection slug={service.slug ?? undefined} />
    </div>
  );
};

export default ProjectPage;
