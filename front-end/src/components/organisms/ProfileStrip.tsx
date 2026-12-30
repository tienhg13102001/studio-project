import { useCallback, useEffect, useRef, useState } from "react";
import { CaretLeftIcon, CaretRightIcon, DownloadSimpleIcon, XIcon } from "@phosphor-icons/react";
import { useTranslation } from "#i18n";
import { resolveAssetUrl } from "#lib/api";
import type { ApiPortfolioItem } from "#lib/apiTypes";

/**
 * Hồ sơ năng lực dạng dải phim chạy ngang.
 *
 * CHÍN TẤM NÀY LÀ GÌ: chúng không phải ảnh trang trí mà là chín trang hồ sơ
 * năng lực của Bee Z — mỗi trang một chương có tiêu đề, mô tả dịch vụ và bộ ảnh
 * riêng. Trước đây trang Portfolio xếp dọc chín tấm này thành một bức tường cao
 * hơn 13.000px, khách phải cuộn khoảng mười lăm màn hình mà không bấm được vào
 * đâu, cũng không xem được một giây video nào.
 *
 * VÌ SAO CHẠY NGANG CHỨ KHÔNG XẾP DỌC: chín trang có tỉ lệ khác nhau hẳn (0,73
 * tới 1,49) vì mỗi trang cắt theo lượng nội dung của nó. Xếp dọc toàn khung thì
 * trang nào cũng chiếm trọn bề ngang và đẩy phần dự án — thứ khách thật sự tới
 * để xem — xuống tận đáy. Cho chúng chạy ngang với CHIỀU CAO CỐ ĐỊNH, bề ngang
 * tự co theo tỉ lệ gốc, thì cả chín trang gói gọn trong một màn hình, không
 * trang nào bị cắt cúp, và thứ tự đọc vẫn giữ nguyên.
 *
 * Ở kích thước dải, chữ trong trang chưa đọc được — nên bấm vào là mở khung đọc
 * to hết cỡ. Dải chỉ làm nhiệm vụ cho thấy có gì và dẫn vào.
 */
type Props = {
  items: ApiPortfolioItem[];
  /** Đang tải: vẽ sẵn phần tiêu đề + khung slide giữ chỗ cùng cỡ (xem dưới). */
  dangTai?: boolean;
};

const ProfileStrip = ({ items, dangTai = false }: Props) => {
  const t = useTranslation();
  const [dangDoc, setDangDoc] = useState<number | null>(null);
  const cham = useRef<{ x: number; y: number } | null>(null);

  const dong = useCallback(() => setDangDoc(null), []);
  const chuyen = useCallback(
    (buoc: number) =>
      setDangDoc((i) => (i === null ? null : (i + buoc + items.length) % items.length)),
    [items.length],
  );

  // Phím mũi tên để lật trang, Escape để đóng — khung đọc chiếm cả màn hình nên
  // bắt buộc phải có đường thoát bằng bàn phím.
  useEffect(() => {
    if (dangDoc === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dong();
      if (e.key === "ArrowRight") chuyen(1);
      if (e.key === "ArrowLeft") chuyen(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dangDoc, dong, chuyen]);

  // Khoá cuộn nền khi đang đọc, nếu không thì cuộn trong khung sẽ kéo cả trang.
  useEffect(() => {
    if (dangDoc === null) return;
    const cu = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = cu;
    };
  }, [dangDoc]);

  /*
   * Đang tải vẫn vẽ phần tiêu đề (chữ tĩnh, biết trước) và khung slide giữ chỗ
   * đúng chiều cao. Trước 24/11/2026 khung chờ nằm ngoài component và THIẾU phần
   * tiêu đề, nên lúc dữ liệu về cả trang bị đẩy xuống — Lighthouse đo Portfolio
   * giật bố cục 0,196 (ngưỡng tốt 0,1).
   */
  if (items.length === 0 && !dangTai) return null;

  return (
    <section className="py-4">
      <div className="mx-auto mb-5 flex max-w-7xl flex-col gap-4 px-6 sm:flex-row sm:items-end sm:justify-between md:px-12">
        <div>
          <h2 className="text-foreground text-2xl font-semibold tracking-tight md:text-3xl">
            {t.portfolio.profileHeading}
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">{t.portfolio.profileHint}</p>
        </div>

        {/*
          Khách doanh nghiệp và agency gần như luôn xin file hồ sơ năng lực để
          gửi lại cho cấp trên duyệt — không có nút này thì họ phải nhắn xin, và
          phần lớn sẽ không nhắn.

          GHI RÕ DUNG LƯỢNG ngay trên nút: người dùng 4G quyết định bấm hay không
          dựa vào con số đó, giấu đi chỉ khiến họ bấm rồi huỷ giữa chừng.

          `download` để trình duyệt tải thẳng về máy thay vì mở trong tab — người
          xin hồ sơ là để lưu lại, không phải để đọc ngay tại chỗ (muốn đọc ngay
          thì đã có dải ảnh bên dưới).
        */}
        <a
          href="/ho-so-nang-luc-beez-production.pdf"
          download
          className="border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 focus-visible:outline-primary inline-flex min-h-11 w-fit shrink-0 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <DownloadSimpleIcon size={17} />
          {t.portfolio.downloadProfile}
          <span className="text-primary/60 font-normal tabular-nums">PDF · 1,2MB</span>
        </a>
      </div>

      {/*
        Tràn ra sát mép màn hình có chủ ý: dải bị cắt ở mép là tín hiệu quen thuộc
        cho biết "còn nữa, kéo tiếp đi" — bo gọn trong khung thì trông như đã hết.
        `snap-x` để mỗi lần kéo dừng đúng đầu một trang thay vì dừng lưng chừng.
      */}
      <div className="dai-ngang flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-4">
        {dangTai &&
          Array.from({ length: 4 }).map((_, i) => (
            <div
              key={`cho-${i}`}
              aria-hidden="true"
              className="border-border/60 bg-foreground/5 h-[300px] w-[220px] shrink-0 animate-pulse rounded-xl border md:h-[420px] md:w-[320px]"
            />
          ))}
        {items.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setDangDoc(i)}
            aria-label={`${t.portfolio.profilePage} ${i + 1}${p.title ? ` — ${p.title}` : ""}`}
            // Biết trước tỉ lệ ảnh thì giữ đúng bề ngang ngay từ đầu — slide không
            // nở ra lúc ảnh về, cả dải không bị đẩy (giật bố cục ~0,19 trước đây).
            style={p.rong && p.cao ? { aspectRatio: `${p.rong} / ${p.cao}` } : undefined}
            className="border-border/60 bg-card group relative h-[300px] shrink-0 snap-start overflow-hidden rounded-xl border transition-transform duration-200 hover:-translate-y-1 md:h-[420px]"
          >
            {/*
              Ảnh để `h-full w-auto`: chiều cao khoá cứng, bề ngang tự co theo tỉ
              lệ gốc. Đây là chỗ duy nhất giữ được cả chín trang không bị cắt cúp
              dù tỉ lệ chênh nhau gấp đôi.
            */}
            <img
              src={resolveAssetUrl(p.image)}
              alt={p.title || `${t.portfolio.profileHeading} — ${t.portfolio.profilePage} ${i + 1}`}
              loading={i < 2 ? "eager" : "lazy"}
              decoding="async"
              className="h-full w-auto max-w-none object-contain"
            />
            <span className="bg-background/80 text-foreground absolute top-2 left-2 rounded-md px-2 py-0.5 text-[11px] font-semibold tabular-nums backdrop-blur-sm">
              {String(i + 1).padStart(2, "0")}
            </span>
          </button>
        ))}
      </div>

      {/* ── Khung đọc ──────────────────────────────────────────────────────── */}
      {dangDoc !== null && items[dangDoc] && (
        <div
          // Kính mờ thật (đợt V, mục B7): nền 95% không mờ để lộ bóng chữ "Chat
          // Zalo / Gọi điện" của thanh đáy ngay dưới nút lật trang.
          className="bg-background/75 animate-in fade-in fixed inset-0 z-[70] flex flex-col backdrop-blur-xl backdrop-saturate-150 duration-200"
          role="dialog"
          aria-modal="true"
          aria-label={`${t.portfolio.profilePage} ${dangDoc + 1}`}
        >
          <div className="flex items-center justify-between px-4 py-3">
            <span className="text-muted-foreground text-sm tabular-nums">
              {t.portfolio.profilePage} {dangDoc + 1}/{items.length}
            </span>
            <button
              type="button"
              onClick={dong}
              aria-label={t.portfolio.closeReader}
              className="bg-foreground/10 text-foreground hover:bg-foreground/20 flex h-11 w-11 items-center justify-center rounded-xl transition-colors"
            >
              <XIcon size={18} />
            </button>
          </div>

          {/* Cuộn dọc được: trang cao gấp rưỡi màn hình thì vẫn đọc hết. Vuốt ngang
              một ngón để lật trang (đợt V, mục B7); véo hai ngón vẫn là phóng to,
              và đang phóng to thì vuốt là để xem quanh ảnh, không lật trang. */}
          <div
            className="flex-1 overflow-auto px-4 pb-4"
            onTouchStart={(e) => {
              cham.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
            }}
            onTouchEnd={(e) => {
              const dau = cham.current;
              cham.current = null;
              if (!dau || e.changedTouches.length !== 1 || (window.visualViewport?.scale ?? 1) > 1.05) return;
              const dx = e.changedTouches[0].clientX - dau.x;
              const dy = e.changedTouches[0].clientY - dau.y;
              if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) chuyen(dx < 0 ? 1 : -1);
            }}
          >
            <img
              src={resolveAssetUrl(items[dangDoc].image)}
              alt={items[dangDoc].title || `${t.portfolio.profilePage} ${dangDoc + 1}`}
              className="mx-auto w-full max-w-4xl rounded-lg"
            />
          </div>

          <div className="flex items-center justify-center gap-3 px-4 py-3">
            <button
              type="button"
              onClick={() => chuyen(-1)}
              aria-label={t.portfolio.prevPage}
              className="bg-foreground/10 text-foreground hover:bg-foreground/20 flex h-11 w-11 items-center justify-center rounded-xl transition-colors"
            >
              <CaretLeftIcon size={18} />
            </button>
            <button
              type="button"
              onClick={() => chuyen(1)}
              aria-label={t.portfolio.nextPage}
              className="bg-foreground/10 text-foreground hover:bg-foreground/20 flex h-11 w-11 items-center justify-center rounded-xl transition-colors"
            >
              <CaretRightIcon size={18} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

export default ProfileStrip;
