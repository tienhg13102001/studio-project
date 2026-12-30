import { useEffect, useState } from "react";
import { Link, useLocation, useParams, useNavigate, useSearchParams } from "react-router-dom";
import {
  LOAI_SU_KIEN,
  NHAN_SU_KIEN,
  SLUG_DICH_VU_SU_KIEN,
  UY_TIN_SU_KIEN,
  UY_TIN_SU_KIEN_EN,
  trangSuKienTheo,
} from "#lib/trangSuKien";
import {
  ArrowLeftIcon,
  PlayIcon,
  PlusIcon,
  RocketLaunchIcon,
  StarIcon,
} from "@phosphor-icons/react";
import { apiFetchThuLai, laKhongTimThay, resolveAssetUrl, sizesTheDoc, srcSetAnh } from "#lib/api";
import { layDungSan } from "#lib/dungSan";
import { useDuLieuMoi } from "#hooks/useDuLieuMoi";
import LoiTaiNoiDung from "#components/molecules/LoiTaiNoiDung";
import CountUp from "#components/molecules/CountUp";
import DoanMoDauGap from "#components/molecules/DoanMoDauGap";
import HighlightIcon from "#components/HighlightIcon";
import { useLanguage, useTranslation, type Lang } from "#i18n";
import { chuThuongGiuVietTat, localized, localizedOrFallback } from "#lib/localized";
import { GIA_TU_SU_KIEN, breadcrumbSchema, faqSchema, serviceSchema } from "#lib/structuredData";
import { treTheoHang } from "#lib/utils";
import Reveal from "#components/Reveal";
import Seo from "#components/Seo";
import { Button } from "#components/ui/button";
import ProjectDetail from "#components/organisms/ProjectDetail";
import type { ApiProject, ApiService } from "#lib/apiTypes";
import { duongDanDichVu, duongDanDuAn } from "#lib/urls";
import { phuDeLapTen } from "#lib/hienThiChu";
import { mapCaseStudy, type ProjectDisplay } from "#hooks/useProjects";
import CTASection from "#components/organisms/CTASection";
import BaiVietLienQuan from "#components/organisms/BaiVietLienQuan";
import TestimonialSection from "#components/organisms/TestimonialSection";

const PROJECT_PARAM = "project";
/** Mảng cưới — duy nhất có bảng giá công khai riêng (/bang-gia-psc/). Đường dẫn dịch vụ sinh một lần, không đổi. */
const SLUG_DICH_VU_CUOI = "quay-phim-chup-anh-cuoi";

/** Maps a populated API project into the shape ProjectDetail expects. */
function toProjectDisplay(f: ApiProject, lang: Lang): ProjectDisplay {
  return {
    id: f.id,
    tag: f.service?.tag ?? "",
    thumbnailImage: resolveAssetUrl(f.thumbnailImage),
    title: f.title,
    subtitle: localized(f.subtitle, lang),
    video: f.video ? resolveAssetUrl(f.video) : undefined,
    photos: f.photos?.map((p) => resolveAssetUrl(p)),
    shootDate: f.shootDate,
    shootLocation: f.shootLocation,
    members: f.members?.map((m) => m.name),
    caseStudy: mapCaseStudy(f.caseStudy, lang),
  };
}

/** Dịch vụ ghi sẵn trong HTML cho đúng địa chỉ đang mở (xem lib/dungSan.ts). */
function dichVuGhiSan(id?: string): ApiService | null {
  return id ? (layDungSan<ApiService>(`/api/services/${encodeURIComponent(id)}`) ?? null) : null;
}

const ServicePage: React.FC = () => {
  /**
   * Trang này phục vụ BA dạng địa chỉ cùng lúc:
   *   /service/<tên-hoặc-mã>                  — trang dịch vụ
   *   /du-an/<tên-dự-án>                      — địa chỉ chính thức của dự án
   *   /service/<mã>/<mã-dự-án>                — dạng cũ, chỉ còn để chuyển hướng
   *
   * Dạng cũ và tham số `?project=` không bị xoá: chúng đã nằm trong link khách
   * lưu và tin nhắn đã gửi. Chúng vẫn mở đúng dự án rồi tự đổi địa chỉ trên
   * thanh trình duyệt sang dạng mới, nên mỗi dự án chỉ còn MỘT địa chỉ chính
   * thức trong mắt máy tìm kiếm.
   */
  const {
    id,
    projectId: projectIdParam,
    projectSlug,
  } = useParams<{ id?: string; projectId?: string; projectSlug?: string }>();
  const navigate = useNavigate();
  const viTri = useLocation();
  const { lang, dd } = useLanguage();
  const t = useTranslation();
  const [searchParams] = useSearchParams();

  // Dữ liệu ghi sẵn trong HTML (lib/dungSan.ts): có thì vẽ ngay lần đầu, không
  // chờ API. Chỉ đọc một lần lúc mở trang; đổi trang trong web thì gọi API như cũ.
  const [san] = useState(() => dichVuGhiSan(id));
  const [service, setService] = useState<ApiService | null>(san);
  const [loading, setLoading] = useState(!san);
  // `error` = tải hỏng vì mạng / máy chủ (báo thử lại, KHÔNG noindex);
  // `khongCo` = máy chủ trả 404 thật (trang "Không tìm thấy", có noindex).
  const [error, setError] = useState<string | null>(null);
  const [khongCo, setKhongCo] = useState(false);
  // Mở sẵn câu hỏi đầu (thường là câu giá), như trang /su-kien (đợt AP, mục K4):
  // trước đây 13 câu đều đóng, khách vào từ menu phải cuộn ~10 màn mới thấy giá.
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  // Mount animation for the hero — flips on after first paint so the
  // staggered fade-up transitions actually play.
  const [heroIn, setHeroIn] = useState(false);

  /**
   * Mở một dự án = đổi địa chỉ sang `/du-an/<tên>`.
   *
   * Trước đây dự án chỉ là tham số `?project=` — chia sẻ lên Facebook hay Zalo
   * thì trình quét link không đọc tham số, nên mọi dự án đều hiện ra cùng một
   * tiêu đề và cùng một ảnh của trang dịch vụ.
   *
   * `replace` khi đóng để nút Quay lại của trình duyệt không kẹt lại ở chính
   * dự án vừa đóng.
   */
  const openProject = (project: ApiProject) => {
    if (!service) return;
    navigate(dd(duongDanDuAn(project, service)), { state: { tuTrongWeb: true } });
  };

  /**
   * Đóng dự án = QUAY LẠI ĐÚNG CHỖ KHÁCH VỪA ĐỨNG.
   *
   * Trước đây nút X luôn đi tới trang dịch vụ. Khách bấm một dự án ở TRANG CHỦ
   * để xem nhanh, đóng ra lại bị quăng sang trang dịch vụ — mất mạch, mất cả vị
   * trí đang cuộn, phải cuộn lại từ đầu.
   *
   * Cờ `tuTrongWeb` do chính chỗ mở dự án gắn vào, nên chỉ lùi khi biết chắc
   * trang trước đó là trang của mình. KHÔNG lùi mù theo lịch sử trình duyệt:
   * khách vào thẳng bằng link chia sẻ thì trang trước đó là Google hay Facebook,
   * lùi là đá khách ra khỏi web.
   */
  const closeProject = () => {
    if (viTri.state?.tuTrongWeb) {
      navigate(-1);
      return;
    }
    if (!service) return;
    navigate(dd(duongDanDichVu(service)), { replace: true });
  };

  /**
   * Vào bằng `/du-an/<tên>` thì chưa biết dự án thuộc dịch vụ nào — mà nội dung
   * trang lại dựng quanh dịch vụ. Hỏi máy chủ một câu để biết, rồi phần còn lại
   * chạy y như khi vào thẳng trang dịch vụ.
   */
  const [khoaDichVuTuDuAn, setKhoaDichVuTuDuAn] = useState<string | null>(null);
  useEffect(() => {
    if (!projectSlug) return;
    let huy = false;
    apiFetchThuLai<{ serviceSlug: string | null; serviceId: string }>(
      `/api/projects/by-slug/${encodeURIComponent(projectSlug)}`,
    )
      .then((r) => {
        if (!huy) setKhoaDichVuTuDuAn(r.serviceSlug || r.serviceId);
      })
      .catch((err: unknown) => {
        if (huy) return;
        if (laKhongTimThay(err)) setKhongCo(true);
        else setError(err instanceof Error ? err.message : "Không tải được");
        setLoading(false);
      });
    return () => { huy = true; };
  }, [projectSlug]);

  // Khoá dùng để gọi máy chủ: lấy từ địa chỉ, hoặc tra ra từ tên dự án.
  const khoaDichVu = id ?? khoaDichVuTuDuAn;

  // Link kiểu cũ `?project=<mã>` vẫn mở đúng dự án. Việc đổi sang địa chỉ mới
  // làm ở dưới, sau khi có dữ liệu để biết tên đường dẫn của dự án đó.
  const legacyProjectId = searchParams.get(PROJECT_PARAM);

  // Fire only once the hero is actually in the DOM (after the loading
  // spinner clears), otherwise the transition would settle while hidden.
  useEffect(() => {
    if (loading || !service) return;
    const raf = requestAnimationFrame(() => setHeroIn(true));
    return () => cancelAnimationFrame(raf);
  }, [loading, service]);

  const duongDichVu = khoaDichVu ? `/api/services/${encodeURIComponent(khoaDichVu)}` : null;
  // Bản ghi sẵn hoá ra cũ (Portal sửa / xoá sau lần dựng web): vẽ lại bằng bản
  // mới, hoặc hiện "Không tìm thấy" nếu máy chủ nói trang không còn.
  useDuLieuMoi(duongDichVu, () => {
    if (!duongDichVu) return;
    apiFetchThuLai<ApiService>(duongDichVu)
      .then(setService)
      .catch((err: unknown) => { if (laKhongTimThay(err)) setKhongCo(true); });
  });

  useEffect(() => {
    if (!duongDichVu) return;
    // Đang vẽ bản ghi sẵn rồi thì đừng bật vòng chờ chỉ để vẽ lại y hệt.
    if (layDungSan(duongDichVu) === undefined) setLoading(true);
    setError(null);
    setKhongCo(false);
    apiFetchThuLai<ApiService>(duongDichVu)
      .then(setService)
      .catch((err: unknown) => {
        if (laKhongTimThay(err)) setKhongCo(true);
        else setError(err instanceof Error ? err.message : "Không tải được");
      })
      .finally(() => setLoading(false));
  }, [duongDichVu]);

  /**
   * Đưa mọi địa chỉ cũ về đúng một địa chỉ chính thức.
   *
   * Phải chờ có dữ liệu mới làm được: từ mã dự án trong link cũ, phải tra ra
   * tên đường dẫn của nó thì mới biết đích đến. `replace` để nút Quay lại không
   * ném khách trở lại chính cái link cũ vừa rời đi.
   *
   * Dự án trong link cũ đã bị xoá thì bỏ luôn phần đó và về trang dịch vụ —
   * khách vẫn xem được các dự án khác thay vì gặp một trang trống.
   */
  const maDuAnCu = projectIdParam ?? legacyProjectId;
  useEffect(() => {
    if (!service || projectSlug) return; // đang ở địa chỉ mới rồi

    if (maDuAnCu) {
      const duAn = service.projects.find((f) => f.id === maDuAnCu);
      if (duAn?.slug) navigate(dd(`/du-an/${duAn.slug}`), { replace: true });
      else if (!duAn) navigate(dd(duongDanDichVu(service)), { replace: true });
      // Có dự án nhưng chưa kịp có tên đường dẫn: ở lại địa chỉ cũ, vẫn mở đúng.
      return;
    }

    if (id && service.slug && id !== service.slug) {
      navigate(dd(duongDanDichVu(service)), { replace: true });
    }
  }, [service, maDuAnCu, projectSlug, id, navigate, dd]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="border-primary h-10 w-10 animate-spin rounded-full border-4 border-t-transparent" />
      </div>
    );
  }

  // Tải hỏng (không phải 404): KHÔNG được rơi xuống nhánh noindex bên dưới —
  // Googlebot gặp đúng nhịp máy chủ chập là gỡ trang dịch vụ khỏi Google.
  if (error && !khongCo) return <LoiTaiNoiDung />;

  if (khongCo || !service) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        {/*
          KHAI noindex Ở ĐÂY LÀ BẮT BUỘC.

          Nhánh này chạy khi địa chỉ trỏ tới một dịch vụ hoặc dự án KHÔNG TỒN
          TẠI — hay gặp nhất là dự án đã đổi tên đường dẫn, còn Google thì vẫn
          nhớ tên cũ. Máy chủ trả HTTP 200 (ứng dụng chạy bằng JavaScript nên
          mọi địa chỉ đều 200), nội dung lại là một dòng báo lỗi.

          Thiếu dòng này thì trang giữ nguyên `index, follow` khai sẵn trong
          index.html — tức là địa chỉ chết nhưng vẫn mời máy tìm kiếm vào lập
          chỉ mục. Google gọi đúng tên: "Lỗi 404 mềm". Đo ngày 24/08/2026:
          9 địa chỉ đang nằm ở diện này trong Search Console, và
          /du-an/<tên-sai> là nguồn chính.

          So sánh: địa chỉ lạ hoàn toàn (/khong-co-that) rơi vào NotFoundPage
          và trang đó ĐÃ khai noindex từ trước — nên nó sạch. Chỉ riêng nhánh
          này bị bỏ sót.
        */}
        <Seo title="Không tìm thấy trang" description="Trang bạn tìm không tồn tại." noindex />
        <p className="text-muted-foreground">{error ?? "Service not found"}</p>
        <Button variant="outline" onClick={() => navigate(-1)}>
          <ArrowLeftIcon size={16} className="mr-2" />
          Go back
        </Button>
      </div>
    );
  }

  const title = localized(service.title, lang);
  /**
   * Chữ cho MÁY TÌM KIẾM, tách hẳn khỏi chữ khách đọc trên trang.
   *
   * `title` và `description` ở trên là thứ hiện thành H1 và đoạn mở đầu — cần
   * gọn. Hai cái dưới đây chỉ chui vào thẻ <title>, thẻ mô tả và thẻ chia sẻ
   * Zalo/Facebook — cần đủ từ khoá khách hay gõ và đủ dài. Chưa điền trong
   * Portal thì lùi về đúng hành vi cũ.
   */
  const tieuDeSeo = localizedOrFallback(service.seoTitle, lang);
  const moTaSeo = localizedOrFallback(service.seoDescription, lang);
  const description = localized(service.description, lang);
  // Hero accent line — sourced from the service document, falling back to the
  // localized default so services created before this field render something.
  const heroTagline =
    (service.heroTagline && localized(service.heroTagline, lang)) || t.service.heroTagline;
  const imageUrl = resolveAssetUrl(service.thumbnailImage);

  // Staggered fade-up: each hero element shares the same transition and only
  // differs by delay, so they cascade in after mount.
  const reveal = (delay: string) =>
    `transition-all duration-700 ease-out ${delay} ${
      heroIn ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
    }`;

  // Prominent projects float to the front of the showcase grid.
  const projects = [
    ...service.projects.filter((f) => f.prominent),
    ...service.projects.filter((f) => !f.prominent),
  ];

  // Địa chỉ mới tìm theo tên; hai dạng cũ vẫn tìm theo mã để link đã lỡ chia sẻ
  // không chết trong lúc chờ chuyển hướng ở trên chạy.
  const selectedProject = projectSlug
    ? (service.projects.find((f) => f.slug === projectSlug) ?? null)
    : maDuAnCu
      ? (service.projects.find((f) => f.id === maDuAnCu) ?? null)
      : null;

  // ── Supporting content — sourced from the service document, with a fall-back
  //    to the localized defaults so services created before these fields
  //    existed still render something sensible. ──
  const highlights: { title: string; desc: string; icon: string | undefined }[] =
    service.highlights.length > 0
      ? service.highlights.map((h) => ({
          title: localized(h.title, lang),
          desc: localized(h.desc, lang),
          icon: h.icon,
        }))
      : t.service.highlights.map((h) => ({ ...h, icon: undefined }));

  /**
   * Thẻ dùng cho tên mảng ở đầu trang: `h1` khi đang xem trang dịch vụ, `p` khi
   * đang mở một dự án. Xem ghi chú ngay tại chỗ dùng để biết vì sao.
   */
  const TieuDeMang = selectedProject ? "p" : "h1";

  const stats =
    service.stats.length > 0
      ? service.stats.map((s) => ({
          // Số nhập trong Portal không có ô tiếng Anh: bản Anh từng hiện "1 tỷ+"
          // (đợt V, mục B8). Đổi đơn vị tiếng Việt sang ký hiệu quốc tế.
          value: lang === "en" ? s.value.replace(/\s*tỷ/gi, "B").replace(/\s*triệu/gi, "M").replace(/\s*nghìn/gi, "K") : s.value,
          label: localized(s.label, lang),
        }))
      : t.service.stats;

  // Chỉ khai báo hỏi-đáp khi dịch vụ này thực sự có FAQ (hàm trả null nếu rỗng).
  const faqLd = faqSchema(
    service.faqs.map((faq) => ({
      question: localized(faq.question, lang),
      answer: localized(faq.answer, lang),
    })),
  );

  return (
    <div className="min-h-screen">
      {/*
        Đang mở một dự án thì thẻ mô tả nói về chính dự án đó, không phải về cả
        dịch vụ — chia sẻ link ra ngoài mới hiện đúng tên và đúng ảnh.
      */}
      <Seo
        /* Đang mở dự án thì tiêu đề là tên dự án. Ngược lại ưu tiên tiêu đề SEO
           đã soạn riêng trong Portal; chưa có thì lùi về tên dịch vụ. */
        title={selectedProject ? selectedProject.title : tieuDeSeo || title}
        /* Tiêu đề SEO đã tự mang tên thương hiệu nên bỏ phần đuôi tự thêm, tránh
           thành "… | Bee Z — Bee Z Production". */
        titleTemplate={!selectedProject && !!tieuDeSeo ? false : true}
        description={
          selectedProject
            ? localized(selectedProject.subtitle, lang).slice(0, 160)
            : (moTaSeo || description).slice(0, 165)
        }
        path={
          selectedProject ? duongDanDuAn(selectedProject, service) : duongDanDichVu(service)
        }
        image={selectedProject ? resolveAssetUrl(selectedProject.thumbnailImage) : imageUrl}
        // Khai báo dịch vụ + câu hỏi thường gặp cho máy đọc: Google có thể hiện
        // thẳng phần hỏi-đáp trong kết quả, và trợ lý AI hay trích đúng dạng này.
        jsonLd={[
          serviceSchema({
            name: title,
            description: description.slice(0, 300),
            // PHẢI dựng từ `service`, không phải từ tham số địa chỉ: vào bằng
            // /du-an/<tên> thì không có tham số dịch vụ nào cả, ghép chuỗi thẳng
            // sẽ khai ra ".../service/undefined" cho máy tìm kiếm.
            path: dd(duongDanDichVu(service)),
            image: imageUrl,
            // Giá chỉ khai ở trang mảng Sự kiện — trang duy nhất ghi giá (đợt AP, W3).
            giaTu: !selectedProject && service.slug === SLUG_DICH_VU_SU_KIEN ? GIA_TU_SU_KIEN : undefined,
          }),
          breadcrumbSchema([
            { name: t.nav.home, path: dd("/") },
            { name: t.nav.services, path: dd("/service") },
            { name: title, path: dd(duongDanDichVu(service)) },
            // Dự án nay có địa chỉ riêng nên nó là một nấc thật trong đường dẫn,
            // không còn là một trạng thái của trang dịch vụ.
            ...(selectedProject
              ? [
                  {
                    name: selectedProject.title,
                    path: dd(duongDanDuAn(selectedProject, service)),
                  },
                ]
              : []),
          ]),
          ...(faqLd ? [faqLd] : []),
        ]}
      />

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden px-6 pt-36 pb-20 text-center md:pb-28">
        {/* Ảnh của mảng làm nền màn đầu (24/11/2026, mục G10): trước đó màn đầu
            toàn chữ, trên điện thoại là 7 dòng chữ — trang TVC là trang ra tiền
            mà không có một khung hình nào. Ảnh mờ phía sau, phủ tối dần về đáy
            để chữ vẫn đọc rõ; cỡ ảnh theo màn hình qua srcset. */}
        {imageUrl && (
          <>
            <img
              src={imageUrl}
              srcSet={srcSetAnh(imageUrl)}
              sizes="100vw"
              alt=""
              aria-hidden="true"
              fetchPriority="high"
              className="man-dau-anh pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
            <div className="man-dau-phu pointer-events-none absolute inset-0" />
          </>
        )}
        {/* Base wash — fades to transparent at the bottom so the global page
            background flows continuously into the FAQ (no hard seam). */}
        <div
          className={`pointer-events-none absolute inset-0 ${imageUrl ? "man-dau-vang" : "from-primary/15 via-background bg-linear-to-b to-transparent"}`}
        />
        {/* Animated brand glow ("vùng loang vàng") — sways + breathes, plus a
            wider-travelling twin so the movement reads clearly. */}
        <div className="animate-glow bg-primary/35 pointer-events-none absolute -top-24 left-1/2 h-80 w-80 rounded-full blur-3xl" />
        <div className="animate-glow2 bg-primary/25 pointer-events-none absolute -top-8 left-1/4 h-64 w-64 rounded-full blur-3xl" />

        <div className="relative mx-auto max-w-4xl">
          {/* Không có badge kinh nghiệm phía trên tên mảng: Hoàn bỏ hẳn (phiếu Y,
              07/12/2026, "bỏ cái badge này đi"). Đừng gắn lại. */}
          {/*
            `text-balance` chia chữ đều giữa các dòng thay vì để dòng cuối trơ
            một hai từ — cần nhất trên điện thoại, nơi tên mảng dài như "Quay
            Phim & Chụp Ảnh Sự Kiện" phải xuống hai dòng.
          */}
          {/*
            ĐANG MỞ MỘT DỰ ÁN THÌ ĐÂY KHÔNG CÒN LÀ TIÊU ĐỀ CHÍNH.

            Địa chỉ lúc đó là `/du-an/<tên>` — trang của DỰ ÁN, và tiêu đề thật
            nằm trong khối dự án đè lên trên. Để nguyên `h1` ở đây thì 66 trang
            dự án đều có tiêu đề chính là TÊN DỊCH VỤ, giống hệt nhau từng nhóm,
            còn tên dự án thì tụt xuống hàng hai. Máy tìm kiếm đọc đúng cái sai.
          */}
          <TieuDeMang
            className={`text-foreground text-4xl leading-[1.12] font-bold tracking-tight text-balance md:text-6xl ${reveal("delay-100")}`}
          >
            {title}
            {/*
              Dòng vàng phải KHÁC NHAU giữa các mảng — xem `heroAccentByTag`
              trong i18n để biết vì sao. Mảng chưa khai thì lùi về câu chung.

              Nhỏ hơn tên mảng một bậc (4xl→3xl, 6xl→5xl) để rõ đâu là tên dịch
              vụ, đâu là câu mô tả — trước đây hai dòng bằng nhau nên đọc lướt
              không phân biệt được.
            */}
            <span className="from-primary via-chart-2 to-chart-4 mt-1 block bg-linear-to-r bg-clip-text text-3xl leading-[1.12] text-transparent text-balance md:text-5xl">
              {t.service.heroAccentByTag[service.tag] ?? t.service.heroAccent}
            </span>
          </TieuDeMang>

          {/* Điện thoại: gập 3 dòng + nút "Xem thêm" (phiếu AP, mục G3) — xem DoanMoDauGap. */}
          <DoanMoDauGap className={reveal("delay-200")}>{description}</DoanMoDauGap>
          <p
            className={`text-muted-foreground mx-auto mt-3 hidden max-w-2xl text-sm leading-relaxed md:block ${reveal("delay-300")}`}
          >
            {heroTagline}
          </p>

          <div
            className={`mt-9 flex flex-wrap items-center justify-center gap-3 ${reveal("delay-500")}`}
          >
            <Button
              onClick={() => navigate(dd(service.slug ? `/contact?dich-vu=${service.slug}` : "/contact"))}
              className="bg-primary text-primary-foreground hover:bg-primary/90 h-auto min-h-11 gap-2 rounded-xl px-6 py-3 text-sm font-semibold"
            >
              <RocketLaunchIcon size={18} weight="fill" />
              {t.service.startProject}
            </Button>
            <Button
              variant="outline"
              asChild
              className="h-auto min-h-11 gap-2 rounded-xl px-6 py-3 text-sm font-semibold"
            >
              {/* Cuộn xuống lưới nhưng KHÔNG để lại mốc "#showcase" trong lịch sử
                  (đợt V, mục B5): trước đây mở một dự án rồi Quay lại thì bị kéo
                  về đầu lưới (lệch ~1.300px), rời trang phải bấm Quay lại 2 lần. */}
              <a
                href="#showcase"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById("showcase")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                <PlayIcon size={16} weight="fill" />
                {t.service.viewWork}
              </a>
            </Button>
          </div>
          {/* Từng có link "Xem bảng giá công khai" (bảng giá SẢN XUẤT) ở đây cho mọi
              mảng (24/11–03/12/2026). Gỡ vì Hoàn ẩn bảng giá sản xuất khỏi web, chỉ gửi
              link riêng — xem NavLinks.tsx. Bảng giá cưới thì vẫn công khai, nên riêng
              mảng cưới có link sang /bang-gia-psc/ (bản Anh /en/bang-gia-psc/, đợt U).
              Thẻ <a> thường vì đó là web tĩnh ngoài React. Khối link cho bot trong
              scripts/prerender-meta.mjs có đúng link này — sửa một chỗ thì sửa cả hai. */}
          {/* Mảng sự kiện: lối sang trang riêng từng loại (đợt X, 06/12/2026; bản Anh
              trỏ sang /en/su-kien/<loai> từ đợt AK, 15/12/2026). Khối link cho bot
              trong scripts/lien-ket-noi-bo.mjs có đúng các link này. */}
          {service.slug === SLUG_DICH_VU_SU_KIEN && (
            <p className={`text-muted-foreground mt-2 flex flex-wrap items-center justify-center gap-x-4 text-sm ${reveal("delay-500")}`}>
              <span>{NHAN_SU_KIEN[lang].xemRieng}</span>
              {LOAI_SU_KIEN.map((k) => {
                const tr = trangSuKienTheo(k, lang);
                return tr ? (
                  <Link
                    key={k}
                    to={dd(`/su-kien/${k}`)}
                    className="hover:text-primary inline-flex min-h-11 items-center underline underline-offset-4 transition-colors"
                  >
                    {tr.ten}
                  </Link>
                ) : null;
              })}
            </p>
          )}
          {service.slug === SLUG_DICH_VU_CUOI && (
            <a
              href={dd("/bang-gia-psc/")}
              className={`text-muted-foreground hover:text-primary mt-2 inline-flex min-h-11 items-center text-sm underline underline-offset-4 transition-colors ${reveal("delay-500")}`}
            >
              {t.service.xemBangGiaCuoi}
            </a>
          )}
        </div>
      </section>

      {/* ── Video Showcase ───────────────────────────────────────────────── */}
      {projects.length > 0 && (
        <section id="showcase" className="mx-auto max-w-7xl scroll-mt-24 px-6 py-16 md:px-12">
          <Reveal>
            <div className="mb-10 text-center">
              <h2 className="text-foreground text-3xl font-bold">{t.service.showcaseTitle}</h2>
              <p className="text-muted-foreground mt-2 text-sm">
                {title
                  ? t.service.showcaseSubtitleOf.replace(
                      "{ten}",
                      // Viết thường để vào giữa câu, nhưng GIỮ chữ viết tắt
                      // ("Sản Xuất TVC" → "sản xuất TVC", không thành "tvc").
                      chuThuongGiuVietTat(title, lang),
                    )
                  : t.service.showcaseSubtitle}
              </p>
            </div>
          </Reveal>

          {/* Hàng cuối căn giữa (đợt V, mục B11): lưới cũ dồn thẻ lẻ sang trái —
              trang cưới 9 thẻ = 5+4 trống 250px bên phải, điện thoại có thẻ đứng
              một mình. Thẻ giữ nguyên kích thước (bề ngang tính theo số cột). */}
          <div className="flex flex-wrap justify-center gap-4">
            {projects.map((f, i) => (
              <Reveal
                key={f.id}
                delay={treTheoHang(i)}
                className="w-[calc((100%-1rem)/2)] sm:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-4rem)/5)]"
              >
                <button
                  type="button"
                  onClick={() => openProject(f)}
                  className="group border-border bg-muted relative aspect-3/4 w-full overflow-hidden rounded-anh border text-left"
                >
                  <img
                    src={resolveAssetUrl(f.thumbnailImage)}
                    srcSet={srcSetAnh(resolveAssetUrl(f.thumbnailImage))}
                    sizes={sizesTheDoc([5, 3, 2])}
                    alt={f.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  
                      /* Nằm dưới màn hình đầu nên tải lười. Trước đây cả 20 ảnh
                         tải ngay lúc mở trang dù khách chưa cuộn tới. */
                      loading="lazy"
                      decoding="async"
                    />
                  <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/15 to-transparent" />

                  {/* Nút play nhỏ ở góc (đợt AP, mục G4) — cùng kiểu thẻ "Dự án … khác"
                      ở trang dự án. Trước đây đĩa vàng 48px nằm đúng tâm thẻ, đè lên
                      mặt người, micro, logo; 20 thẻ là 20 chấm vàng lặp lại. Góc
                      trên phải vì góc dưới đã có tên dự án, góc trên trái là nhãn. */}
                  <span className="bg-primary/90 text-primary-foreground absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full shadow-lg transition-transform duration-300 group-hover:scale-110">
                    <PlayIcon size={14} weight="fill" />
                  </span>

                  {/* Featured badge */}
                  {/* Chỉ 4 dự án nổi bật đầu tiên mang nhãn: trong Portal gần như
                      dự án nào cũng được đánh dấu nổi bật, nhãn trên mọi thẻ thì
                      không còn nghĩa là "nổi bật" nữa. */}
                  {f.prominent && projects.filter((p) => p.prominent).indexOf(f) < 4 && (
                    <span className="bg-primary text-primary-foreground absolute top-3 left-3 flex items-center gap-1 rounded-sm px-2.5 py-1 text-[11px] font-semibold">
                      <StarIcon size={11} weight="fill" />
                      {t.service.featuredBadge}
                    </span>
                  )}

                  <div className="absolute right-0 bottom-0 left-0 p-3">
                    <p className="line-clamp-2 text-sm font-semibold text-white">{f.title}</p>
                    {/* Một dòng thôi: trên điện thoại mô tả dài từng phủ kín cả ảnh.
                        Phụ đề chỉ lặp lại tên thì bỏ (AC2-11). */}
                    {!phuDeLapTen(f.title, localized(f.subtitle, lang)) && (
                      <p className="line-clamp-1 text-xs text-white/70">{localized(f.subtitle, lang)}</p>
                    )}
                  </div>
                </button>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* ── Feature highlights ───────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-6 py-12 md:px-12">
        <div className="grid gap-6 md:grid-cols-3">
          {highlights.map((h, i) => (
            /* `h-full` ở CẢ HAI lớp: ô lưới tự kéo cao bằng hàng, nhưng thẻ bên
               trong không tự cao theo nếu không bảo nó. Thiếu một trong hai là
               thẻ chữ ngắn lùn hơn thẻ chữ dài, so le trông rất bẩn. */
            <Reveal key={h.title} delay={i * 100} className="h-full">
              <div className="border-border bg-card flex h-full flex-col gap-3 rounded-2xl border p-6">
                <div className="bg-primary/10 text-primary flex h-11 w-11 items-center justify-center rounded-xl">
                  <HighlightIcon icon={h.icon} index={i} size={22} weight="duotone" />
                </div>
                <h3 className="text-foreground text-base font-semibold">{h.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{h.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── Stats ────────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-6 py-16 md:px-12">
        <Reveal>
          <div className="border-border bg-card grid grid-cols-2 gap-8 rounded-3xl border px-6 py-10 md:grid-cols-4">
            {stats.map((s, i) => (
              <Reveal key={s.label} delay={i * 80}>
                <div className="flex flex-col items-center gap-1 text-center">
                  {/* Đếm dần khi cuộn tới, giống khối số ở trang chủ. Ô nào số nhỏ
                      hơn 10 hoặc không có số ("1 tỷ+", "Timeless") thì CountUp tự
                      hiện tĩnh — đếm 0→1 trông như hỏng chứ không ấn tượng. */}
                  <CountUp
                    value={s.value}
                    className="text-primary text-4xl font-bold md:text-5xl"
                  />
                  <span className="text-muted-foreground text-xs font-medium tracking-widest uppercase">
                    {s.label}
                  </span>
                </div>
              </Reveal>
            ))}
          </div>
          {/* Đợt AJ (B1): ô số đếm dần ở trên bot AI không đọc như một câu, nên
              trang Sự kiện nói thêm bằng chữ, kèm tên khách đã làm. Dịch vụ khác
              chưa có câu nào đã soát nên không hiện. */}
          {service.slug === SLUG_DICH_VU_SU_KIEN && (
            <p className="text-muted-foreground mx-auto mt-6 max-w-160 text-center text-base leading-relaxed text-pretty">
              {lang === "en" ? UY_TIN_SU_KIEN_EN : UY_TIN_SU_KIEN}
            </p>
          )}
        </Reveal>
      </section>

      {/* Nhận xét của khách ĐÃ TỪNG THUÊ ĐÚNG mảng này — không lấy chung của cả
          web. Khách đang đọc trang quay sự kiện thì lời của một khách quay cưới
          không nói lên điều gì với họ. Khối tự ẩn nếu mảng này chưa có nhận xét
          nào được gắn vào. */}
      <TestimonialSection serviceId={service.id} />

      {/* VÌ SAO CÂU HỎI NẰM DƯỚI CÙNG: trước đây khối này đứng ngay sau
         hero, trên cả video — khách vào trang phải lướt qua mười mấy dòng
         câu hỏi mới thấy sản phẩm. Người vào trang dịch vụ muốn xem làm
         được gì trước; câu hỏi là thứ đọc sau khi đã thích. */}
      {/* ── FAQ ──────────────────────────────────────────────────────────── */}
      {service.faqs.length > 0 && (
        <section className="mx-auto max-w-3xl px-6 py-16">
          <Reveal>
            <h2 className="text-foreground mb-10 text-center text-3xl font-bold">
              {t.service.faqTitle}
            </h2>
          </Reveal>
          <div className="flex flex-col gap-3">
            {service.faqs.map((faq, i) => (
              <Reveal key={i} delay={treTheoHang(i, 70)}>
                <div className="border-border bg-card overflow-hidden rounded-2xl border">
                  <button
                    type="button"
                    aria-expanded={openFaq === i}
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="text-foreground hover:bg-muted/50 flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-medium transition-colors"
                  >
                    <span>{localized(faq.question, lang)}</span>
                    <PlusIcon
                      size={18}
                      className={`text-primary shrink-0 transition-transform duration-300 ${openFaq === i ? "rotate-45" : ""}`}
                    />
                  </button>
                  <div
                    className={`grid transition-all duration-300 ${openFaq === i ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
                  >
                    <div className="overflow-hidden">
                      <p className="border-border text-muted-foreground border-t px-6 py-4 text-sm leading-relaxed">
                        {localized(faq.answer, lang)}
                      </p>
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Sau hỏi–đáp: ai còn phân vân về giá hay quy trình thì đọc tiếp bài
          cùng mảng, trước khi tới lời mời liên hệ. Tự ẩn ở bản Anh. */}
      <BaiVietLienQuan slugDichVu={service.slug ?? ""} />

      {/* ── CTA ──────────────────────────────────────────────────────────── */}
      <CTASection slug={service.slug ?? undefined} />

      {selectedProject && (
        <ProjectDetail project={toProjectDisplay(selectedProject, lang)} onClose={closeProject} />
      )}
    </div>
  );
};

export default ServicePage;
