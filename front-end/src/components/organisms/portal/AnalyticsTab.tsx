import { useMemo, useState } from "react";
import { EyeIcon, CalendarBlankIcon, TrendUpIcon, StackIcon } from "@phosphor-icons/react";
import { useVisitorTotal } from "#hooks/useVisitorTotal";
import { useVisitorDaily, type DailyPoint } from "#hooks/useVisitorDaily";
import { useNgayBatDau, useVisitorBreakdown } from "#hooks/useVisitorBreakdown";
import { fmt, nhanDuongDan } from "./analyticsNhan";
import { LienHeCard, MayNoiBoCard, NguonCard, VaoTrangCard } from "./AnalyticsChiTiet";
import { TuanTheoNguonCard } from "./AnalyticsTuan";

/** Vân chéo cho phần "mở trang, chưa thao tác" — cùng kiểu với thẻ theo tuần. */
const VAN_CHEO = {
  backgroundImage: "repeating-linear-gradient(135deg, currentColor 0 2px, transparent 2px 6px)",
} as const;

const RANGES = [7, 30, 90] as const;

const DEVICE_LABELS: Record<string, string> = {
  mobile: "Điện thoại",
  desktop: "Máy tính",
  tablet: "Máy tính bảng",
  unknown: "Không rõ",
};

const dayLabel = (iso: string) => {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
};

/**
 * Máy chủ ghi ngày theo giờ Việt Nam (UTC+7, không đổi giờ mùa hè) — xem `homNayVN`
 * trong back-end/src/routes/visitors.ts. Ở đây phải tính y hệt, nếu không thì từ 0h
 * tới 7h sáng cột "hôm nay" sẽ trống và ô "Hôm nay" hiện số của hôm qua.
 */
const LECH_GIO_VN_MS = 7 * 3_600_000;

/** Lấp các ngày không có lượt (backend chỉ trả ngày > 0) thành 0 để biểu đồ liền mạch. */
function fillDays(data: DailyPoint[] | null, days: number): DailyPoint[] {
  const map = new Map((data ?? []).map((d) => [d.day, d]));
  const out: DailyPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const iso = new Date(Date.now() + LECH_GIO_VN_MS - i * 86_400_000).toISOString().slice(0, 10);
    const d = map.get(iso);
    out.push(
      d?.mo !== undefined
        ? { day: iso, count: d.count, mo: d.mo }
        : { day: iso, count: d?.count ?? 0 },
    );
  }
  return out;
}

/** Lượt mở trang mà không thao tác trong ngày (null = ngày chưa có số mở trang). */
const chuaThaoTac = (pt: DailyPoint) =>
  pt.mo === undefined ? null : Math.max(0, pt.mo - pt.count);

export default function AnalyticsTab() {
  const [days, setDays] = useState<number>(30);
  const { total } = useVisitorTotal();
  const { data: daily, loading } = useVisitorDaily(days);
  const { data: sources } = useVisitorBreakdown("source", days);
  const { data: devices } = useVisitorBreakdown("device", days);
  const { data: paths } = useVisitorBreakdown("path", days);
  // Đợt C (14/12/2026): trang vào đầu tiên theo nguồn + khách liên hệ.
  const { data: vaoTrang } = useVisitorBreakdown("vao-trang", days);
  const { data: hanhDong } = useVisitorBreakdown("hanh-dong", days);
  const batDauVao = useNgayBatDau("vao-trang");
  const batDauHanhDong = useNgayBatDau("hanh-dong");

  const series = useMemo(() => fillDays(daily, days), [daily, days]);
  const sumRange = series.reduce((a, b) => a + b.count, 0);
  const todayCount = series.length ? series[series.length - 1].count : 0;
  const avg = Math.round(sumRange / days);
  const niceMax = Math.max(
    4,
    Math.ceil(Math.max(...series.map((s) => s.count + (chuaThaoTac(s) ?? 0)), 1) / 4) * 4,
  );
  // Ngày đầu tiên có số "mở trang" = ngày bộ đếm chuyển sang đếm theo thao tác.
  const mocDoi = series.findIndex((s) => s.mo !== undefined);
  const hasData = sumRange > 0;

  const tiles = [
    { label: "Hôm nay", value: todayCount, icon: <EyeIcon size={20} weight="duotone" /> },
    {
      label: `${days} ngày`,
      value: sumRange,
      icon: <CalendarBlankIcon size={20} weight="duotone" />,
    },
    { label: "Trung bình / ngày", value: avg, icon: <TrendUpIcon size={20} weight="duotone" /> },
    { label: "Tổng tích lũy", value: total ?? 0, icon: <StackIcon size={20} weight="duotone" /> },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Header + range selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-foreground text-lg font-bold">Analytics — Lượt truy cập</h1>
          <p className="text-foreground/40 text-xs">
            Khách duy nhất theo IP mỗi ngày (ngày tính từ 0h giờ Việt Nam), đã lọc bot. Từ khi đếm
            theo thao tác, chỉ tính khách có chạm, cuộn, di chuột hoặc gõ phím.
          </p>
        </div>
        <div className="border-foreground/10 flex gap-0.5 rounded-lg border p-0.5">
          {RANGES.map((r) => (
            <button
              key={r}
              onClick={() => setDays(r)}
              className={[
                "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                days === r
                  ? "bg-primary/15 text-primary"
                  : "text-foreground/50 hover:text-foreground",
              ].join(" ")}
            >
              {r} ngày
            </button>
          ))}
        </div>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <div
            key={t.label}
            className="border-foreground/8 bg-foreground/3 flex flex-col gap-3 rounded-xl border p-4"
          >
            <div className="text-primary">{t.icon}</div>
            <div>
              <p className="text-foreground text-2xl font-bold tabular-nums">{fmt(t.value)}</p>
              <p className="text-foreground/40 mt-0.5 text-xs">{t.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Daily chart */}
      <div className="border-foreground/8 bg-foreground/3 rounded-xl border p-5">
        <h2 className="text-foreground/80 mb-2 text-sm font-semibold">Lượt truy cập theo ngày</h2>
        {mocDoi >= 0 ? (
          <div className="text-foreground/60 mb-4 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <span className="flex items-center gap-1.5">
              <span className="bg-primary/85 size-2.5 rounded-sm" />
              Khách thật
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="text-foreground/40 border-foreground/30 size-3 rounded-sm border"
                style={VAN_CHEO}
              />
              Mở trang, chưa thao tác
            </span>
            {mocDoi > 0 && (
              <span className="flex items-center gap-1.5">
                <span className="border-foreground/50 h-3 border-l border-dashed" />
                Đổi cách đếm từ {dayLabel(series[mocDoi].day)}
              </span>
            )}
          </div>
        ) : (
          <div className="mb-2" />
        )}

        {loading ? (
          <div className="bg-foreground/5 h-52 animate-pulse rounded-lg" />
        ) : !hasData ? (
          <div className="text-foreground/40 flex h-52 flex-col items-center justify-center gap-1 text-center text-sm">
            <p>Chưa có dữ liệu trong khoảng này.</p>
            <p className="text-xs">Số liệu sẽ tích lũy dần từ khi tính năng được bật.</p>
          </div>
        ) : (
          <div className="relative h-52 pl-8">
            {/* Vạch kẻ và cột PHẢI chung một khung vẽ (chừa hàng ngày tháng ở dưới).
                Trước đây vạch kẻ trải cả hàng ngày tháng còn cột thì không, nên cột
                nào cũng trông cao hơn số thật — cột 13 lượt chạm đúng vạch "18". */}
            <div className="absolute top-0 right-0 bottom-5 left-8">
              {/* Gridlines + y labels */}
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="border-foreground/8 absolute inset-x-0 border-t"
                  style={{ top: `${i * 25}%` }}
                >
                  <span className="text-foreground/30 absolute -top-2 -left-8 w-7 pr-1.5 text-right text-[10px] tabular-nums">
                    {fmt(Math.round((niceMax / 4) * (4 - i)))}
                  </span>
                </div>
              ))}
              {/* Bars — mỗi cột là 1 flex-col cao hết khung (items-stretch) để chiều
                  cao % của thanh có mốc xác định; justify-end đẩy thanh xuống đáy. */}
              {/* Mốc đổi cách đếm (chỉ hiện khi khoảng đang xem có cả trước lẫn sau mốc).
                  Tên mốc ghi ở chú giải: nhãn đặt trong biểu đồ che mất đỉnh cột cạnh vạch. */}
              {mocDoi > 0 && (
                <div
                  className="border-foreground/40 absolute top-0 bottom-0 z-[1] border-l border-dashed"
                  style={{ left: `${(mocDoi / series.length) * 100}%` }}
                />
              )}
              <div className="absolute inset-0 flex items-stretch gap-[2px]">
                {series.map((pt) => (
                  <div key={pt.day} className="group/bar flex flex-1 flex-col justify-end">
                    {(chuaThaoTac(pt) ?? 0) > 0 && (
                      <div
                        className="text-foreground/35 mb-[2px] w-full rounded-t"
                        style={{
                          ...VAN_CHEO,
                          height: `${((chuaThaoTac(pt) ?? 0) / niceMax) * 100}%`,
                        }}
                      />
                    )}
                    <div
                      className={`bg-primary/85 hover:bg-primary relative min-h-[2px] w-full transition-colors ${(chuaThaoTac(pt) ?? 0) > 0 ? "" : "rounded-t"}`}
                      style={{ height: `${(pt.count / niceMax) * 100}%` }}
                    >
                      {/* Tooltip on hover — neo ngay trên đỉnh thanh */}
                      <div className="bg-card border-foreground/15 pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-md border px-2 py-1 text-center whitespace-nowrap shadow-lg group-hover/bar:block">
                        <span className="text-foreground/50 block text-[10px]">
                          {dayLabel(pt.day)}
                        </span>
                        <span className="text-primary text-xs font-semibold tabular-nums">
                          {fmt(pt.count)} {pt.mo === undefined ? "lượt" : "khách thật"}
                        </span>
                        {chuaThaoTac(pt) !== null && (
                          <span className="text-foreground/50 block text-[10px] tabular-nums">
                            {fmt(chuaThaoTac(pt) ?? 0)} chưa thao tác
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {/* X axis: đầu / giữa / cuối */}
            <div className="text-foreground/30 absolute right-0 bottom-0 left-8 flex justify-between text-[10px] tabular-nums">
              <span>{dayLabel(series[0].day)}</span>
              <span>{dayLabel(series[Math.floor(series.length / 2)].day)}</span>
              <span>{dayLabel(series[series.length - 1].day)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Theo tuần (01/2027): xu hướng đọc theo tuần, tách theo nhóm nguồn. */}
      <TuanTheoNguonCard />

      {/* Breakdowns */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <NguonCard rows={sources} batDau={batDauVao} />
        <BreakdownCard title="Thiết bị" rows={devices} labels={DEVICE_LABELS} />
      </div>

      {/* Khách liên hệ đứng ngay sau nguồn: đây là con số gần doanh thu nhất. */}
      <LienHeCard rows={hanhDong} batDau={batDauHanhDong ?? batDauVao} days={days} />
      <VaoTrangCard rows={vaoTrang} batDau={batDauVao} />

      {/*
        Để RIÊNG một hàng, không xếp cạnh hai thẻ trên — vì đây là loại số khác
        hẳn. Hai thẻ trên đếm KHÁCH (mỗi người một lần/ngày), thẻ này đếm LƯỢT XEM
        (một người xem mười trang là mười lượt). Xếp cạnh nhau thì người đọc sẽ tự
        động so sánh hai con số không so sánh được.
      */}
      <BreakdownCard
        title="Trang được xem nhiều nhất"
        subtitle="Tính theo lượt xem — một khách xem nhiều trang thì tính nhiều lượt"
        rows={paths}
        labels={{}}
        format={nhanDuongDan}
      />
      <MayNoiBoCard />
    </div>
  );
}

function BreakdownCard({
  title,
  subtitle,
  rows,
  labels,
  format,
}: {
  title: string;
  /** Dòng giải thích nhỏ dưới tiêu đề — dùng khi đơn vị đếm khác thẻ bên cạnh. */
  subtitle?: string;
  rows: { key: string; count: number }[] | null;
  labels: Record<string, string>;
  /** Đổi khoá thành nhãn khi không tra được bằng bảng cố định (VD: đường dẫn). */
  format?: (key: string) => string;
}) {
  const max = Math.max(1, ...(rows ?? []).map((r) => r.count));
  const totalRows = (rows ?? []).reduce((a, b) => a + b.count, 0);

  return (
    <div className="border-foreground/8 bg-foreground/3 rounded-xl border p-5">
      <h2 className="text-foreground/80 text-sm font-semibold">{title}</h2>
      {subtitle && <p className="text-foreground/40 mt-0.5 mb-3 text-xs">{subtitle}</p>}
      {!subtitle && <div className="mb-4" />}
      {!rows || rows.length === 0 ? (
        <p className="text-foreground/40 py-6 text-center text-sm">Chưa có dữ liệu.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {rows.map((r) => {
            const pct = totalRows ? Math.round((r.count / totalRows) * 100) : 0;
            return (
              <div key={r.key}>
                <div className="mb-1 flex justify-between gap-3 text-xs">
                  <span className="text-foreground truncate" title={r.key}>
                    {labels[r.key] ?? format?.(r.key) ?? r.key}
                  </span>
                  <span className="text-foreground/50 tabular-nums">
                    {fmt(r.count)} · {pct}%
                  </span>
                </div>
                <div className="bg-foreground/8 h-2 overflow-hidden rounded-full">
                  <div
                    className="bg-primary h-full rounded-full"
                    style={{ width: `${(r.count / max) * 100}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
