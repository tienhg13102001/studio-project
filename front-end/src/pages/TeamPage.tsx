import Seo from "#components/Seo";
import { seoTrangTinh } from "#lib/seoTrangTinh";
import { giuLienCum } from "#lib/hienThiChu";
import PageHero from "#components/organisms/PageHero";
import WhoWeAre from "#components/organisms/WhoWeAre";
import MeetOurTeam from "#components/organisms/MeetOurTeam";
import { useLanguage, useTranslation } from "#i18n";

const TeamPage = () => {
  const t = useTranslation();
  const { lang } = useLanguage();

  return (
    <div className="min-h-screen">
      <Seo {...seoTrangTinh("/team", lang)} path="/team" />
      <PageHero
        title={
          <>
            {giuLienCum(t.team.heroLine1)}{" "}
            {/* 60px như /ve-bee-z (đợt AQ, mục M10): 72px to hơn mọi H1 khác trên web. */}
            <span className="text-primary mt-2 block text-4xl sm:text-5xl md:text-6xl">
              {t.team.heroLine2}
            </span>
          </>
        }
        subtitle={t.team.heroSubtitle}
      />
      <WhoWeAre />
      <MeetOurTeam />
    </div>
  );
};

export default TeamPage;

