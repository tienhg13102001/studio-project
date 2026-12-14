import PortalHeader from "#components/molecules/portal/PortalHeader";
import PortalSidebar from "#components/organisms/portal/PortalSidebar";
import { PortalToastProvider } from "#components/organisms/portal/PortalToast";
import { useInquiries } from "#hooks/useInquiries";
import { countUnseenInquiries, useInquiriesSeenAt } from "#hooks/useUnseenInquiries";
import { clearSession, getAuthToken } from "#lib/api";
import type { PortalUser } from "#lib/portal.types";
import { cn } from "#lib/utils";
import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { DUONG_DAN_CHI_QUAN_TRI } from "#hooks/useVaiTro";
import { danhDauMayNoiBoLanDau } from "#lib/mayNoiBo";

/**
 * Protected shell for all /portal/* routes (except /portal login itself).
 * Handles auth, then renders sidebar + header around the child route via <Outlet>.
 */
const PortalLayout = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [user, setUser] = useState<PortalUser | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Badge "Liên hệ": dùng chung cache của apiFetch với trang Liên hệ nên không
  // phát sinh request trùng.
  const { data: inquiries } = useInquiries();
  const { seenAt } = useInquiriesSeenAt();
  const unseenInquiries = countUnseenInquiries(inquiries, seenAt);

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    const raw = localStorage.getItem("portal_user");
    // Thiếu token thì mọi request đều bị API trả 401, nên chặn ngay tại đây.
    if (!raw || !getAuthToken()) {
      clearSession();
      navigate("/portal", { replace: true });
      return;
    }
    try {
      setUser(JSON.parse(raw) as PortalUser);
      // Máy đã vào Portal là máy của team ⇒ từ giờ bộ đếm khách bỏ qua máy này
      // (đợt C, lib/mayNoiBo.ts). Không bỏ đánh dấu khi đăng xuất: máy vẫn là máy nhà.
      // Chỉ lần đầu: ai đã chọn "Đếm lại máy này" ở trang Analytics thì giữ nguyên.
      danhDauMayNoiBoLanDau();
    } catch {
      clearSession();
      navigate("/portal", { replace: true });
    }
  }, [navigate]);

  /**
   * Nhân viên gõ thẳng địa chỉ một mục chỉ dành cho quản trị thì đưa về Dự án.
   *
   * Ẩn mục trong menu là chưa đủ — địa chỉ vẫn gõ tay được, và người dùng hay
   * lưu dấu trang. Không có bước này thì họ vào một trang trống báo lỗi 403 và
   * tưởng web hỏng. Máy chủ vẫn là chỗ chặn thật; đây chỉ là để không ai phải
   * nhìn màn hình lỗi.
   */
  useEffect(() => {
    if (!user || user.accountRole === "admin") return;
    if (DUONG_DAN_CHI_QUAN_TRI.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
      navigate("/portal/projects", { replace: true });
    }
  }, [user, pathname, navigate]);

  const handleLogout = () => {
    clearSession();
    navigate("/portal", { replace: true });
  };

  if (!user) return null;

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      {/* Backdrop — only when the mobile drawer is open */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden
        />
      )}

      {/* Sidebar: off-canvas drawer on mobile, static column on desktop */}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 transition-transform duration-300 ease-out lg:static lg:z-auto lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <PortalSidebar
          user={user}
          onLogout={handleLogout}
          onClose={() => setSidebarOpen(false)}
          inquiryBadge={unseenInquiries}
        />
      </div>

      <main className="flex-1 overflow-y-auto">
        <PortalHeader userName={user.name} onMenuClick={() => setSidebarOpen(true)} />
        <div className="flex flex-col gap-6 px-4 py-6 md:gap-8 md:px-8 md:py-8">
          {/* Bọc quanh Outlet là đủ: viewport toast dùng `fixed` nên không phụ
              thuộc vị trí trong DOM, và cách này không phải thụt lề lại cả shell. */}
          <PortalToastProvider>
            <Outlet />
          </PortalToastProvider>
        </div>
      </main>
    </div>
  );
};

export default PortalLayout;
