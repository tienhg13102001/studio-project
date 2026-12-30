import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRightIcon, PlusIcon, RocketLaunchIcon } from "@phosphor-icons/react";
import Reveal from "#components/Reveal";
import Seo from "#components/Seo";
import { Button } from "#components/ui/button";
import CTASection from "#components/organisms/CTASection";
import DoanMoDauGap from "#components/molecules/DoanMoDauGap";
import { useTranslation } from "#i18n";
import { breadcrumbSchema, faqSchema, SITE_URL } from "#lib/structuredData";
import { giuLienCum } from "#lib/hienThiChu";
import duLieu from "../data/ve-bee-z.json";

/**
 * Trang "Về Bee Z" (/ve-bee-z, đợt Y, 06/12/2026 — phiếu K mục E7, Hoàn ghi ở
 * phiếu X: "viết thêm thông tin về tao và Bee Z").
 *
 * VÌ SAO: người ta hỏi AI "Bee Z Production là ai, ai sáng lập, có uy tín không"
 * thì AI cần MỘT chỗ ghi sự thật rõ ràng để dẫn. Trước trang này, năm thành lập,
 * người sáng lập, quy mô ekip, thiết bị và danh sách khách nằm rải rác hoặc không
 * có ở đâu. Chữ nằm trong src/data/ve-bee-z.json, cùng tệp mà
 * scripts/prerender-meta.mjs đọc để dựng sẵn HTML cho bot. Trang không gọi API
 * nên không bao giờ thành "không tìm thấy" khi máy chủ chập.
 *
 * CHỈ TIẾNG VIỆT (xem CHI_TIENG_VIET trong i18n/duongDan.ts).
 */
type Muc = { h: string; p?: string[]; y?: { t: string; d: string }[] };
type DuLieu = {
  tieuDeSeo: string;
  moTaSeo: string;
  h1: string;
  dongVang: string;
  moDau: string;
  thongTin: { k: string; v: string }[];
  muc: Muc[];
  khach: { thuongHieu: string[]; doiTac: string[] };
  hoiDap: { q: string; a: string }[];
};
const D = duLieu as unknown as DuLieu;
const DUONG = "/ve-bee-z";

const VeBeeZPage = () => {
  const t = useTranslation();
  const navigate = useNavigate();
  const [moHoi, setMoHoi] = useState<number | null>(0);
  const faqLd = faqSchema(D.hoiDap.map((x) => ({ question: x.q, answer: x.a })));

  return (
    <div className="min-h-screen">
      <Seo
        title={D.tieuDeSeo}
        titleTemplate={false}
        description={D.moTaSeo}
        path={DUONG}
        jsonLd={[
          // Trang giới thiệu của chính tổ chức: trỏ về khối Organization ở trang chủ
          // (index.html, @id #organization) chứ không khai một tổ chức thứ hai.
          {
            "@context": "https://schema.org",
            "@type": "AboutPage",
            name: D.h1,
            url: `${SITE_URL}${DUONG}`,
            inLanguage: "vi",
            mainEntity: { "@id": `${SITE_URL}/#organization` },
          },
          breadcrumbSchema([
            { name: t.nav.home, path: "/" },
            { name: D.h1, path: DUONG },
          ]),
          ...(faqLd ? [faqLd] : []),
        ]}
      />

      <section className="relative overflow-hidden px-6 pt-36 pb-14 text-center md:pb-20">
        <div className="from-primary/15 via-background pointer-events-none absolute inset-0 bg-linear-to-b to-transparent" />
        <div className="animate-glow bg-primary/35 pointer-events-none absolute -top-24 left-1/2 h-80 w-80 rounded-full blur-3xl" />
        <div className="relative mx-auto max-w-4xl">
          <h1 className="text-foreground text-4xl font-bold tracking-tight text-balance md:text-6xl">
            {/* Dấu cách không ngắt giữa "Bee" và "Z": điện thoại 390px từng ngắt thành
                "Về Bee / Z Production" — tên thương hiệu bị bẻ đôi. */}
            {D.h1.replace("Bee Z", "Bee Z")}
            {/* Dấu phẩy ẩn để chữ H1 máy đọc khớp bản dựng sẵn ("…, production house…"). */}
            <span className="sr-only">, </span>
            <span className="from-primary via-chart-2 to-chart-4 mt-1 block bg-linear-to-r bg-clip-text text-3xl text-transparent text-balance md:text-5xl">
              {D.dongVang}
            </span>
          </h1>
          {/* Điện thoại gập 3 dòng KÈM nút "Xem thêm" (đợt AQ, mục T2): trước đây cắt cứng "…"
              giữa câu mà không mở được. Dùng chung khối với trang dịch vụ và /su-kien. */}
          <DoanMoDauGap>{D.moDau}</DoanMoDauGap>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Button
              onClick={() => navigate("/contact")}
              className="bg-primary text-primary-foreground hover:bg-primary/90 h-auto min-h-11 gap-2 rounded-xl px-6 py-3 text-sm font-semibold"
            >
              <RocketLaunchIcon size={18} weight="fill" />
              {t.service.startProject}
            </Button>
            <Button variant="outline" asChild className="h-auto min-h-11 gap-2 rounded-xl px-6 py-3 text-sm font-semibold">
              <Link to="/portfolio">
                Xem dự án
                <ArrowRightIcon size={16} />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ── Thông tin doanh nghiệp: dạng bảng hai cột cho người đọc lướt và cho máy trích ── */}
      <section className="mx-auto max-w-3xl px-6 py-8">
        <Reveal>
          <h2 className="text-foreground mb-6 text-2xl font-bold text-balance md:text-3xl">Thông tin doanh nghiệp</h2>
          <dl className="border-border bg-card divide-border divide-y rounded-2xl border">
            {D.thongTin.map((x) => (
              <div key={x.k} className="grid gap-1 px-5 py-3.5 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)] sm:gap-6">
                <dt className="text-muted-foreground text-sm">{x.k}</dt>
                <dd className="text-foreground text-[15px] font-semibold sm:text-sm">{x.v}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </section>

      {D.muc.map((m) => (
        <section key={m.h} className="mx-auto max-w-3xl px-6 py-8">
          <Reveal>
            <h2 className="text-foreground mb-4 text-2xl font-bold text-balance md:text-3xl">{m.h}</h2>
            {/* ~70 ký tự/dòng trên máy tính (AC2-10); tiêu đề giữ bề ngang cũ. */}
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
              {m.h === "Ekip" && (
                <Link to="/team" className="hover:text-primary inline-flex min-h-11 items-center gap-1.5 self-start text-sm underline underline-offset-4 transition-colors">
                  Xem trang Đội ngũ
                  <ArrowRightIcon size={14} />
                </Link>
              )}
            </div>
          </Reveal>
        </section>
      ))}

      {/* ── Khách đã làm: chữ thường, không viên thuốc (đợt V, P1 bỏ viên thuốc) ── */}
      <section className="mx-auto max-w-3xl px-6 py-8">
        <Reveal>
          <h2 className="text-foreground mb-4 text-2xl font-bold text-balance md:text-3xl">Khách hàng đã làm</h2>
          <ul className="text-foreground columns-2 gap-6 text-[15px] leading-7 sm:columns-3 sm:text-sm">
            {D.khach.thuongHieu.map((k) => (
              <li key={k} className="break-inside-avoid">{k}</li>
            ))}
          </ul>
          <p className="text-muted-foreground mt-5 text-sm leading-relaxed">
            Agency và đơn vị tổ chức đã thuê Bee Z: {D.khach.doiTac.join(", ")}.{" "}
            <Link to="/portfolio" className="hover:text-primary underline underline-offset-4">
              Xem dự án
            </Link>
          </p>
        </Reveal>
      </section>

      <section className="mx-auto max-w-3xl px-6 py-16">
        <Reveal>
          <h2 className="text-foreground mb-10 text-center text-2xl font-bold text-balance md:text-3xl">{t.service.faqTitle}</h2>
        </Reveal>
        <div className="flex flex-col gap-3">
          {D.hoiDap.map((x, i) => (
            <Reveal key={x.q} delay={i * 60}>
              <div className="border-border bg-card overflow-hidden rounded-2xl border">
                <button
                  type="button"
                  aria-expanded={moHoi === i}
                  onClick={() => setMoHoi(moHoi === i ? null : i)}
                  className="text-foreground hover:bg-muted/50 flex min-h-11 w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-medium transition-colors"
                >
                  <span>{x.q}</span>
                  <PlusIcon size={18} className={`text-primary shrink-0 transition-transform duration-300 ${moHoi === i ? "rotate-45" : ""}`} />
                </button>
                <div className={`grid transition-all duration-300 ${moHoi === i ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                  <div className="overflow-hidden">
                    <p className="border-border text-muted-foreground border-t px-6 py-4 text-sm leading-relaxed">{giuLienCum(x.a)}</p>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <CTASection />
    </div>
  );
};

export default VeBeeZPage;
