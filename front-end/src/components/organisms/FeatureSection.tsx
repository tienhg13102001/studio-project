import Reveal from "#components/Reveal";
import { default as FeatureCard } from "#components/molecules/FeatureCard";
import MarqueeRow from "#components/molecules/MarqueeRow";
import SectionHeader from "#components/molecules/SectionHeader";
import { useProjects, type ProjectDisplay } from "#hooks/useProjects";
import { useLanguage, useTranslation } from "#i18n";
import type { FC } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { duongDanDuAn } from "#lib/urls";
import ProjectDetail from "./ProjectDetail";

const PROJECT_PARAM = "project";
// Số card tối đa render trong mỗi hàng marquee. Marquee lặp vô hạn nên không cần
// nhiều hơn; giữ con số này có chủ đích để phần tử không quá rộng làm vỡ render iOS.
// (24/11/2026 thử cho đứng yên, Hoàn chấm: giữ tự trôi như cũ.)
const MARQUEE_MAX = 12;
// Cờ cho ServicePage biết khách mở dự án từ trong web (nút quay lại lùi được).
const TU_TRONG_WEB = { tuTrongWeb: true };

type Props = {};

const FeatureSection: FC<Props> = () => {
  const t = useTranslation();
  const { lang, dd } = useLanguage();
  const { verticalCards, horizontalCards } = useProjects(lang);
  const [searchParams, setSearchParams] = useSearchParams();

  const top = verticalCards || [];
  const bottom = horizontalCards || [];

  // VẪN ĐỌC `?project=`: link kiểu cũ đã nằm trong tin nhắn khách gửi nhau và
  // trong lịch sử trình duyệt — bỏ đi là những link đó chết.
  const projectId = searchParams.get(PROJECT_PARAM);
  const selectedProject: ProjectDisplay | null = projectId
    ? [...top, ...bottom].find((p) => p.id === projectId) || null
    : null;

  /**
   * Bấm một dự án ở trang chủ = ĐỔI ĐỊA CHỈ sang `/du-an/<tên>`.
   *
   * Trước đây nó chỉ gắn thêm `?project=<mã>` vào địa chỉ trang chủ. Ba cái hại:
   * dán link lên Facebook/Zalo thì trình quét không đọc tham số nên mọi dự án
   * hiện ra cùng một tiêu đề và cùng một ảnh của trang chủ; máy tìm kiếm không
   * coi đó là một trang riêng; và cùng một dự án có tới hai địa chỉ khác nhau
   * tuỳ khách bấm từ trang chủ hay từ trang dịch vụ.
   *
   * Dự án chưa kịp có tên đường dẫn thì vẫn mở kiểu cũ ngay tại trang chủ —
   * thà mở đúng dự án bằng địa chỉ xấu còn hơn đưa khách tới trang gãy.
   *
   * Đợt R (03/12/2026): dự án có tên đường dẫn thì thẻ là LINK THẬT (`to`), không
   * đi qua hàm này nữa — xem FeatureCard. Hàm chỉ còn lo trường hợp chưa có tên.
   */
  const duongDan = (card: ProjectDisplay) => (card.slug ? dd(duongDanDuAn(card, { id: "" })) : undefined);
  const openProject = (card: ProjectDisplay) => {
    setSearchParams(
      (prev) => {
        prev.set(PROJECT_PARAM, card.id);
        return prev;
      },
      { replace: false },
    );
  };

  const closeProject = () => {
    setSearchParams(
      (prev) => {
        prev.delete(PROJECT_PARAM);
        return prev;
      },
      { replace: false },
    );
  };

  return (
    <>
      <section className="flex min-h-screen flex-col justify-center overflow-hidden py-16 font-sans">
        <div className="mx-auto mb-10 w-full max-w-7xl px-6 md:px-12">
          <Reveal>
            {/* Dải "Nổi bật" mở được từng dự án nhưng trước không có đường sang /portfolio (đợt AQ, mục M3). */}
            <SectionHeader
              title={t.featured.sectionTitle}
              subtitle=""
              trai
              phai={
                <Link to={dd("/portfolio")} className="text-primary inline-flex min-h-11 items-center text-sm whitespace-nowrap hover:underline">
                  {lang === "en" ? "View all projects →" : "Xem tất cả dự án →"}
                </Link>
              }
            />
          </Reveal>
        </div>

        <div className="flex flex-col gap-6 md:gap-8">
          <Reveal direction="up" duration={900}>
            <MarqueeRow direction="left">
              {top.slice(0, MARQUEE_MAX).map((card) => (
                <FeatureCard
                  key={card.id}
                  card={card}
                  variant="vertical"
                  to={duongDan(card)}
                  state={TU_TRONG_WEB}
                  onClick={() => openProject(card)}
                />
              ))}
            </MarqueeRow>
          </Reveal>

          <Reveal direction="up" duration={900}>
            <MarqueeRow direction="right">
              {bottom.slice(0, MARQUEE_MAX).map((card) => (
                <FeatureCard
                  key={card.id}
                  card={card}
                  variant="horizontal"
                  to={duongDan(card)}
                  state={TU_TRONG_WEB}
                  onClick={() => openProject(card)}
                />
              ))}
            </MarqueeRow>
          </Reveal>
        </div>
      </section>

      {selectedProject && <ProjectDetail project={selectedProject} onClose={closeProject} />}
    </>
  );
};

export default FeatureSection;
