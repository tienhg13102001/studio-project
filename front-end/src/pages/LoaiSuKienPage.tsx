import { Fragment, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon, ArrowRightIcon, PlayIcon, PlusIcon, RocketLaunchIcon } from "@phosphor-icons/react";
import Reveal from "#components/Reveal";
import DoanMoDauGap from "#components/molecules/DoanMoDauGap";
import Seo from "#components/Seo";
import { Button } from "#components/ui/button";
import CTASection from "#components/organisms/CTASection";
import NotFoundPage from "./NotFoundPage";
import { useLanguage, useTranslation } from "#i18n";
import { useProjects } from "#hooks/useProjects";
import { useBaiViet } from "#hooks/useBaiViet";
import { resolveAssetUrl, sizesTheDoc, srcSetAnh } from "#lib/api";
import { localized } from "#lib/localized";
import { doanGia, giuLienCum, phuDeLapTen } from "#lib/hienThiChu";
import { GIA_TU_SU_KIEN, breadcrumbSchema, faqSchema, serviceSchema } from "#lib/structuredData";
import { KHOA_ANH_NEN_SU_KIEN, layDungSan } from "#lib/dungSan";
import { treTheoHang } from "#lib/utils";
import {
  LOAI_SU_KIEN,
  NHAN_SU_KIEN,
  SLUG_DICH_VU_SU_KIEN as SLUG_DICH_VU,
  UY_TIN_SU_KIEN,
  UY_TIN_SU_KIEN_EN,
  trangSuKienTheo,
} from "#lib/trangSuKien";

/**
 * Trang riêng cho từng LOẠI sự kiện: /su-kien/hoi-nghi, /su-kien/concert (đợt X,
 * 06/12/2026 — phiếu M mục S1).
 *
 * VÌ SAO: mảng sự kiện chỉ có một trang dịch vụ chung, trong khi khách gõ đúng
 * loại sự kiện ("quay phim hội nghị Hà Nội", "quay concert"). Mỗi trang ở đây có
 * chữ, giá, hỏi–đáp và dự án RIÊNG của loại đó — làm theo khuôn mà chữ na ná
 * nhau thì Google coi là trang trùng, nên chỉ làm loại nào đủ dự án thật.
 *
 * Nội dung nằm trong src/data/trang-su-kien.json, cùng tệp mà
 * scripts/prerender-meta.mjs đọc để dựng sẵn HTML cho bot. Trang KHÔNG phụ thuộc
 * API để tồn tại (chữ có sẵn trong mã), nên API hỏng chỉ làm thiếu lưới dự án và
 * khối bài viết, không bao giờ biến trang thành "không tìm thấy".
 *
 * Hai ngôn ngữ từ đợt AK (15/12/2026): /en/su-kien/<loai> dùng chữ trong
 * src/data/trang-su-kien-en.json, ảnh và dự án lấy chung với bản Việt. Từ đợt AL
 * (23/12/2026) bản Anh hiện bài CHỈ tiếng Anh (/en/articles/<slug>) theo khoá
 * `baiViet` của tệp Anh: khách ChatGPT đọc trang tiếng Anh là chính.
 */

const LoaiSuKienPage = () => {
  const { loai = "" } = useParams<{ loai: string }>();
  const { lang, dd } = useLanguage();
  const trang = trangSuKienTheo(loai, lang);
  const nhan = NHAN_SU_KIEN[lang];
  const t = useTranslation();
  const navigate = useNavigate();
  const { raw } = useProjects(lang);
  const { data: dsBai } = useBaiViet(false, lang);
  const [moHoi, setMoHoi] = useState<number | null>(0);

  if (!trang) return <NotFoundPage />;

  const duong = `/su-kien/${loai}`;
  const tatCaDuAn = raw ? [...raw.verticalCards, ...raw.horizontalCards] : [];
  // Giữ ĐÚNG thứ tự trong tệp dữ liệu (dự án tiêu biểu nhất đứng đầu); dự án nào
  // đã xoá trong Portal thì tự rơi khỏi danh sách.
  const duAn = trang.duAn
    .map((s) => tatCaDuAn.find((p) => p.slug === s))
    .filter((p): p is NonNullable<typeof p> => !!p);
  // Ảnh nền màn đầu (đợt AP, mục W10): trước đây chờ /api/projects (1,25 MB) tải
  // xong mới biết ảnh, nên trên 4G ảnh đã tải xong lúc 2,2 s mà 5,5 s mới hiện.
  // Bản dựng sẵn ghi đường ảnh vào HTML; có API rồi thì lấy theo API (ảnh mới nhất).
  const anhNen = (() => {
    const p = tatCaDuAn.find((x) => x.slug === trang.anhDuAn);
    if (p) return resolveAssetUrl(p.thumbnailImage);
    const san = layDungSan<string>(KHOA_ANH_NEN_SU_KIEN);
    return san ? resolveAssetUrl(san) : undefined;
  })();
  // Bản Anh đọc bài tiếng Anh (useBaiViet theo `lang`), không bao giờ gắn link sang bài Việt.
  // Bài chưa đăng hoặc đã xoá thì tự rơi khỏi danh sách.
  const bai = trang.baiViet
    .map((s) => (dsBai ?? []).find((b) => b.slug === s))
    .filter((b): b is NonNullable<typeof b> => !!b);
  const duongBai = (slug: string) => (lang === "en" ? `/en/articles/${slug}` : `/bai-viet/${slug}`);
  const loaiKhac = LOAI_SU_KIEN.filter((k) => k !== loai)
    .map((k) => ({ k, tr: trangSuKienTheo(k, lang) }))
    .filter((x): x is { k: string; tr: NonNullable<typeof x.tr> } => !!x.tr);
  const faqLd = faqSchema(trang.hoiDap.map((x) => ({ question: x.q, answer: x.a })));

  return (
    <div className="min-h-screen">
      <Seo
        title={trang.tieuDeSeo}
        titleTemplate={false}
        description={trang.moTaSeo}
        path={duong}
        image={anhNen}
        jsonLd={[
          serviceSchema({ name: trang.h1, description: trang.moTaSeo, path: dd(duong), image: anhNen, giaTu: GIA_TU_SU_KIEN }),
          breadcrumbSchema([
            { name: t.nav.home, path: dd("/") },
            { name: t.nav.services, path: dd("/service") },
            { name: nhan.tenDichVu, path: dd(`/service/${SLUG_DICH_VU}`) },
            { name: trang.h1, path: dd(duong) },
          ]),
          ...(faqLd ? [faqLd] : []),
        ]}
      />

      {/* ── Màn đầu: cùng ngôn ngữ hình với trang dịch vụ (ảnh dự án mờ phía sau) ── */}
      <section className="relative overflow-hidden px-6 pt-36 pb-16 text-center md:pb-24">
        {anhNen && (
          <>
            <img
              src={anhNen}
              srcSet={srcSetAnh(anhNen)}
              sizes="100vw"
              alt=""
              aria-hidden="true"
              fetchPriority="high"
              className="man-dau-anh pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
            <div className="man-dau-phu pointer-events-none absolute inset-0" />
          </>
        )}
        <div
          className={`pointer-events-none absolute inset-0 ${anhNen ? "man-dau-vang" : "from-primary/15 via-background bg-linear-to-b to-transparent"}`}
        />
        <div className="animate-glow bg-primary/35 pointer-events-none absolute -top-24 left-1/2 h-80 w-80 rounded-full blur-3xl" />

        <div className="relative mx-auto max-w-4xl">
          {/* Đường lên trang mảng cha: người vào thẳng từ Google còn lối sang các
              loại sự kiện khác và trang dịch vụ đầy đủ. */}
          <Link
            to={dd(`/service/${SLUG_DICH_VU}`)}
            className="text-foreground/85 hover:text-primary -my-3 mb-3 inline-flex min-h-11 items-center gap-1.5 py-3 text-sm transition-colors"
          >
            <ArrowLeftIcon size={14} />
            {nhan.tenDichVu}
          </Link>
          <h1 className="text-foreground text-4xl leading-[1.12] font-bold tracking-tight text-balance md:text-6xl">
            {giuLienCum(trang.h1)}
            {/* Dấu phẩy ẩn: chữ H1 máy đọc thành "…hội nghị, hội thảo…" — khớp từng chữ
                với H1 trong bản dựng sẵn (scripts/prerender-meta.mjs). */}
            <span className="sr-only">, </span>
            <span className="from-primary via-chart-2 to-chart-4 mt-1 block bg-linear-to-r bg-clip-text text-3xl leading-[1.12] text-transparent text-balance md:text-5xl">
              {giuLienCum(trang.dongVang)}
            </span>
          </h1>
          <DoanMoDauGap>{trang.moDau}</DoanMoDauGap>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Button
              onClick={() => navigate(dd(`/contact?dich-vu=${SLUG_DICH_VU}`))}
              className="bg-primary text-primary-foreground hover:bg-primary/90 h-auto min-h-11 gap-2 rounded-xl px-6 py-3 text-sm font-semibold"
            >
              <RocketLaunchIcon size={18} weight="fill" />
              {t.service.startProject}
            </Button>
            {/* Hiện ngay từ lần vẽ đầu theo danh sách cố định (không chờ /api/projects),
                để nút không bật ra muộn đẩy cả trang xuống 58px (mục AC2-06). */}
            {trang.duAn.length > 0 && (
              <Button variant="outline" asChild className="h-auto min-h-11 gap-2 rounded-xl px-6 py-3 text-sm font-semibold">
                {/* Cuộn mà không để lại mốc "#du-an" trong lịch sử — như nút ở trang dịch vụ (đợt V, B5). */}
                <a
                  href="#du-an"
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById("du-an")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                >
                  <PlayIcon size={16} weight="fill" />
                  {t.service.viewWork}
                </a>
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* ── Giá tham khảo ── */}
      <section className="mx-auto max-w-3xl px-6 py-10">
        <Reveal>
          <h2 className="text-foreground mb-6 text-2xl font-bold text-balance md:text-3xl">{nhan.giaThamKhao}</h2>
          <dl className="border-border bg-card divide-border divide-y rounded-2xl border">
            {trang.gia.dong.map((d) => (
              <div key={d.ten} className="grid gap-1 px-5 py-3.5 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)] sm:gap-6">
                <dt className="text-muted-foreground text-sm">{d.ten}</dt>
                <dd className="text-foreground text-[15px] font-semibold text-pretty tabular-nums sm:text-sm">
                  {/* Xuống dòng ở dấu "·"; đoạn dài mới được xuống dòng bên trong (xem doanGia). */}
                  {d.gia.split(" · ").map((g, i) => (
                    <Fragment key={i}>
                      {i > 0 && " · "}
                      {doanGia(g)}
                    </Fragment>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-muted-foreground mt-3 text-sm leading-relaxed">{trang.gia.ghiChu}</p>
        </Reveal>
      </section>

      {/* ── Nội dung riêng của loại sự kiện ── */}
      {trang.muc.map((m) => (
        <section key={m.h} className="mx-auto max-w-3xl px-6 py-8">
          <Reveal>
            <h2 className="text-foreground mb-4 text-2xl font-bold text-balance md:text-3xl">{m.h}</h2>
            <div className="text-muted-foreground flex max-w-[38rem] flex-col gap-4 text-base leading-relaxed">
              {m.p?.map((x) => <p key={x}>{x}</p>)}
              {m.y && (
                <ul className="flex flex-col gap-3">
                  {m.y.map((y) => (
                    <li key={y.t} className="border-primary/40 border-l-2 pl-4">
                      <strong className="text-foreground font-semibold">{y.t}</strong> {y.d}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Reveal>
        </section>
      ))}

      {/* ── Dự án đúng loại này ── */}
      {duAn.length > 0 && (
        <section id="du-an" className="mx-auto max-w-7xl scroll-mt-24 px-6 py-16 md:px-12">
          <Reveal>
            <h2 className="text-foreground mb-3 text-center text-2xl font-bold text-balance md:text-3xl">{nhan.duAnDaLam}</h2>
            <p className="text-muted-foreground mx-auto mb-10 max-w-160 text-center text-base leading-relaxed text-pretty">
              {lang === "en" ? UY_TIN_SU_KIEN_EN : UY_TIN_SU_KIEN}
            </p>
          </Reveal>
          <div className="flex flex-wrap justify-center gap-4">
            {duAn.map((p, i) => (
              <Reveal
                key={p.id}
                delay={treTheoHang(i)}
                className="w-[calc((100%-1rem)/2)] sm:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-5rem)/6)]"
              >
                <Link
                  to={dd(`/du-an/${p.slug}`)}
                  className="group border-border bg-muted relative block aspect-3/4 w-full overflow-hidden rounded-anh border"
                >
                  <img
                    src={resolveAssetUrl(p.thumbnailImage)}
                    srcSet={srcSetAnh(resolveAssetUrl(p.thumbnailImage))}
                    sizes={sizesTheDoc([6, 3, 2])}
                    alt={p.title}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/15 to-transparent" />
                  <div className="absolute right-0 bottom-0 left-0 p-3">
                    <p className="line-clamp-2 text-sm font-semibold text-white">{p.title.trim()}</p>
                    {!phuDeLapTen(p.title, localized(p.subtitle, lang)) && (
                      <p className="line-clamp-1 text-xs text-white/70">{localized(p.subtitle, lang)}</p>
                    )}
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* ── Hỏi–đáp: mở sẵn câu đầu (thường là câu giá) ── */}
      <section className="mx-auto max-w-3xl px-6 py-16">
        <Reveal>
          <h2 className="text-foreground mb-10 text-center text-2xl font-bold text-balance md:text-3xl">{t.service.faqTitle}</h2>
        </Reveal>
        <div className="flex flex-col gap-3">
          {trang.hoiDap.map((x, i) => (
            <Reveal key={x.q} delay={treTheoHang(i)}>
              <div className="border-border bg-card overflow-hidden rounded-2xl border">
                <button
                  type="button"
                  aria-expanded={moHoi === i}
                  onClick={() => setMoHoi(moHoi === i ? null : i)}
                  className="text-foreground hover:bg-muted/50 flex min-h-11 w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-medium transition-colors"
                >
                  <span>{x.q}</span>
                  <PlusIcon
                    size={18}
                    className={`text-primary shrink-0 transition-transform duration-300 ${moHoi === i ? "rotate-45" : ""}`}
                  />
                </button>
                <div className={`grid transition-all duration-300 ${moHoi === i ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                  <div className="overflow-hidden">
                    <p className="border-border text-muted-foreground border-t px-6 py-4 text-sm leading-relaxed">{x.a}</p>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── Đọc thêm: bài viết cùng chủ đề + loại sự kiện khác ── */}
      {(bai.length > 0 || loaiKhac.length > 0) && (
        <section className="mx-auto max-w-5xl px-6 py-12">
          <Reveal>
            <h2 className="text-foreground mb-8 text-2xl font-bold text-balance md:text-3xl">{nhan.docThem}</h2>
          </Reveal>
          <div className="grid gap-4 md:grid-cols-2">
            {bai.map((b, i) => (
              <Reveal key={b.id} delay={treTheoHang(i)} className="h-full">
                <Link
                  to={duongBai(b.slug)}
                  className="group border-border bg-card hover:border-primary/50 flex h-full flex-col gap-2 rounded-2xl border p-6 transition-colors"
                >
                  <span className="text-muted-foreground text-xs tracking-wide">{nhan.baiViet}</span>
                  <h3 className="text-foreground group-hover:text-primary text-base leading-snug font-semibold text-balance transition-colors">
                    {b.tieuDe}
                  </h3>
                  {b.moTa && <p className="text-muted-foreground line-clamp-2 text-sm leading-relaxed">{b.moTa}</p>}
                </Link>
              </Reveal>
            ))}
            {loaiKhac.map(({ k, tr }, i) => (
              <Reveal key={k} delay={treTheoHang(bai.length + i)} className="h-full">
                <Link
                  to={dd(`/su-kien/${k}`)}
                  className="group border-border bg-card hover:border-primary/50 flex h-full flex-col gap-2 rounded-2xl border p-6 transition-colors"
                >
                  <span className="text-muted-foreground text-xs tracking-wide">{nhan.loaiKhac}</span>
                  <h3 className="text-foreground group-hover:text-primary inline-flex items-center gap-2 text-base leading-snug font-semibold text-balance transition-colors">
                    {tr.h1}, {tr.dongVang}
                    <ArrowRightIcon size={14} className="shrink-0" />
                  </h3>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      <CTASection slug={SLUG_DICH_VU} />
    </div>
  );
};

export default LoaiSuKienPage;
