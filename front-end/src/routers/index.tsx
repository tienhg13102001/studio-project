import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import MainLayout from "../components/templates/MainLayout";
import PortalLayout from "../components/templates/portal/PortalLayout";

const LandingPage = lazy(() => import("../pages/LandingPage"));
const ServicesPage = lazy(() => import("../pages/ServicesPage"));
const ServicePage = lazy(() => import("../pages/ServicePage"));
const ContactPage = lazy(() => import("../pages/ContactPage"));
const TeamPage = lazy(() => import("../pages/TeamPage"));
const PortfolioPage = lazy(() => import("../pages/PortfolioPage"));
const NotFoundPage = lazy(() => import("../pages/NotFoundPage"));
const PrivacyPage = lazy(() => import("../pages/PrivacyPage"));
const BaiVietListPage = lazy(() => import("../pages/BaiVietListPage"));
const BaiVietPage = lazy(() => import("../pages/BaiVietPage"));
const ProjectPage = lazy(() => import("../pages/ProjectPage"));
const LoaiSuKienPage = lazy(() => import("../pages/LoaiSuKienPage"));
const VeBeeZPage = lazy(() => import("../pages/VeBeeZPage"));
const PortalPage = lazy(() => import("../pages/portal/PortalPage"));

const PortalOverviewPage = lazy(() => import("../pages/portal/OverviewPage"));
const PortalAnalyticsPage = lazy(() => import("../pages/portal/AnalyticsPage"));
const PortalTeamPage = lazy(() => import("../pages/portal/TeamPage"));
const PortalBrandsPage = lazy(() => import("../pages/portal/BrandsPage"));
const PortalServicesPage = lazy(() => import("../pages/portal/ServicesPage"));
const PortalProjectsPage = lazy(() => import("../pages/portal/ProjectsPage"));
const PortalInquiriesPage = lazy(() => import("../pages/portal/InquiriesPage"));
const PortalTestimonialsPage = lazy(() => import("../pages/portal/TestimonialsPage"));
const PortalSettingsPage = lazy(() => import("../pages/portal/SettingsPage"));
const PortalTrashPage = lazy(() => import("../pages/portal/TrashPage"));
const PortalBaiVietPage = lazy(() => import("../pages/portal/BaiVietPage"));

const PageFallback = () => (
  <div className="flex min-h-screen items-center justify-center">
    <div className="border-muted border-t-primary h-12 w-12 animate-spin rounded-full border-4" />
  </div>
);

const withSuspense = (Component: LazyExoticComponent<ComponentType>) => (
  <Suspense fallback={<PageFallback />}>
    <Component />
  </Suspense>
);

/**
 * Các trang khách có ở CẢ HAI ngôn ngữ: gắn ở "/" (tiếng Việt) và "/en" (tiếng
 * Anh) — đợt J, 25/11/2026. Ngôn ngữ đọc từ đường dẫn (xem i18n/duongDan.ts),
 * nên mọi trang dùng chung một mã. Thêm route mới thì PHẢI thêm vào map
 * $la_trang_spa trong nginx.conf (cả nhánh /en).
 */
const trangHaiNgonNgu = () => [
  { index: true, element: withSuspense(LandingPage) },
  { path: "service", element: withSuspense(ServicesPage) },
  { path: "service/:id", element: withSuspense(ServicePage) },
  // Địa chỉ chính thức của một dự án: phẳng và đọc được — /du-an/vf9-teaser.
  // Từ 24/11/2026 là TRANG RIÊNG (ProjectPage), không còn dựng trang dịch vụ
  // rồi bật hộp nổi lên trên — xem chú thích đầu ProjectPage.tsx.
  { path: "du-an/:projectSlug", element: withSuspense(ProjectPage) },
  // Dạng cũ theo mã máy. GIỮ LẠI vĩnh viễn: link đã chia sẻ ra ngoài không
  // được phép chết. Vào đây sẽ tự đổi sang địa chỉ mới ở trên.
  { path: "service/:id/:projectId", element: withSuspense(ServicePage) },
  { path: "contact", element: withSuspense(ContactPage) },
  { path: "team", element: withSuspense(TeamPage) },
  { path: "portfolio", element: withSuspense(PortfolioPage) },
  { path: "chinh-sach-bao-mat", element: withSuspense(PrivacyPage) },
];

export const router = createBrowserRouter([
  {
    path: "/",
    element: <MainLayout />,
    children: [
      ...trangHaiNgonNgu(),
      // Bài viết CHỈ có tiếng Việt, nên không có dưới /en (nginx chuyển
      // /en/bai-viet… về đây).
      { path: "bai-viet", element: withSuspense(BaiVietListPage) },
      { path: "bai-viet/:slug", element: withSuspense(BaiVietPage) },
      // Trang theo loại sự kiện (đợt X, 06/12/2026). Loại nào có trang do
      // src/data/trang-su-kien.json quyết; loại lạ ra trang 404. Có bản Anh từ
      // đợt AK (15/12/2026), gắn riêng dưới "/en" bên dưới.
      { path: "su-kien/:loai", element: withSuspense(LoaiSuKienPage) },
      // Trang Về Bee Z (đợt Y, 06/12/2026) — chỉ tiếng Việt.
      { path: "ve-bee-z", element: withSuspense(VeBeeZPage) },
      // Trang 404 nằm TRONG khung chung để có menu và chân trang: người lạc
      // đường còn lối đi tiếp. nginx trả kèm mã 404 thật cho đường dẫn lạ.
      { path: "*", element: withSuspense(NotFoundPage) },
    ],
  },
  {
    path: "/en",
    element: <MainLayout />,
    children: [
      ...trangHaiNgonNgu(),
      // Bài viết CHỈ có tiếng Anh, viết riêng cho khách nước ngoài (đợt AC,
      // 07/12/2026). Đường riêng "articles" để không đụng luật nginx chuyển
      // /en/bai-viet… về bản Việt.
      { path: "articles/:slug", element: withSuspense(BaiVietPage) },
      // Bản Anh của trang theo loại sự kiện (đợt AK, 15/12/2026): giữ slug Việt
      // như /en/service, /en/du-an. Chữ ở src/data/trang-su-kien-en.json.
      { path: "su-kien/:loai", element: withSuspense(LoaiSuKienPage) },
      { path: "*", element: withSuspense(NotFoundPage) },
    ],
  },
  // Public portal login
  {
    path: "/portal",
    element: withSuspense(PortalPage),
  },
  // Protected portal shell + nested tab routes
  {
    element: <PortalLayout />,
    children: [
      { path: "/portal/dashboard", element: withSuspense(PortalOverviewPage) },
      { path: "/portal/analytics", element: withSuspense(PortalAnalyticsPage) },
      { path: "/portal/team", element: withSuspense(PortalTeamPage) },
      { path: "/portal/brands", element: withSuspense(PortalBrandsPage) },
      { path: "/portal/services", element: withSuspense(PortalServicesPage) },
      { path: "/portal/projects", element: withSuspense(PortalProjectsPage) },
      { path: "/portal/inquiries", element: withSuspense(PortalInquiriesPage) },
      { path: "/portal/testimonials", element: withSuspense(PortalTestimonialsPage) },
      { path: "/portal/bai-viet", element: withSuspense(PortalBaiVietPage) },
      { path: "/portal/settings", element: withSuspense(PortalSettingsPage) },
      { path: "/portal/trash", element: withSuspense(PortalTrashPage) },
      // Any unknown /portal/* (other than /portal itself) → dashboard
      { path: "/portal/*", element: <Navigate to="/portal/dashboard" replace /> },
    ],
  },

  // Hai công cụ /bao-gia và /hop-dong đã gỡ hẳn theo yêu cầu của Hoàn — kèm
  // toàn bộ mã nguồn của chúng. Giờ hai đường đó rơi vào trang 404 bên dưới.
  // (Trang 404 đã chuyển vào trong MainLayout ở trên.)
]);
