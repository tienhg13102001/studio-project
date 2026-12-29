import Reveal from "#components/Reveal";
import SectionHeader from "#components/molecules/SectionHeader";
import ServiceCard from "#components/molecules/ServiceCard";
import { useServices } from "#hooks/useServices";
import { useLanguage, useTranslation } from "#i18n";
import { dinhNghiaBeeZ } from "#lib/seoTrangTinh";
import type { FC } from "react";

type Props = {};

const ServiceSection: FC<Props> = () => {
  const { lang } = useLanguage();
  const t = useTranslation();
  const { data: services } = useServices(lang);

  return (
    <section id="services" className="min-h-screen px-4 py-24 font-sans sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <Reveal>
          <SectionHeader title={t.services.sectionTitle} subtitle={t.services.sectionSubtitle} />
          {/* Bee Z là ai, ở đâu, giá từ bao nhiêu — bằng chữ thường, không phải khẩu
              hiệu (đợt AP, W5). Đặt ở đây chứ không ở màn đầu: màn đầu chỉ một điểm
              nhấn là video (Hoàn chốt 24/11). Bản cho bot có đúng câu này. */}
          <p className="text-muted-foreground mx-auto -mt-8 mb-12 max-w-3xl text-center text-base leading-relaxed text-pretty">
            {dinhNghiaBeeZ(lang)}
          </p>
        </Reveal>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {services?.map((service, i) => (
            <Reveal key={service.id} delay={i * 80} className="h-full">
              <ServiceCard service={service} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ServiceSection;
