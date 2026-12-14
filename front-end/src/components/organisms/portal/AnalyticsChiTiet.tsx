import { useMemo, useState } from "react";
import type { BreakdownRow } from "#hooks/useVisitorBreakdown";
import { datMayNoiBo, laMayNoiBo } from "#lib/mayNoiBo";
import { fmt, NHAN_HANH_DONG, NHAN_NHOM, nhanDuongDan, nhanNguon, ngayDayDu } from "./analyticsNhan";

/**
 * Các thẻ chi tiết của trang Analytics, đợt C (14/12/2026):
 *   - Nguồn khách gộp theo nhóm (C1 tách "Trực tiếp", C2 nhóm Trợ lý AI + thư chào)
 *   - Khách liên hệ (C4)
 *   - Khách vào trang nào đầu tiên (C3)
 *   - Máy nội bộ (C1): không đếm máy của team
 */

const KHUNG = "border-foreground/8 bg-foreground/3 rounded-xl border p-5";
const TIEU_DE = "text-foreground/80 text-sm font-semibold";
const PHU_DE = "text-foreground/40 mt-0.5 text-xs";

function Thanh({ giaTri, toiDa }: { giaTri: number; toiDa: number }) {
  return (
    <div className="bg-foreground/8 h-2 overflow-hidden rounded-full">
      <div className="bg-primary h-full rounded-full" style={{ width: `${(giaTri / Math.max(1, toiDa)) * 100}%` }} />
    </div>
  );
}

function Trong({ chu }: { chu: string }) {
  return <p className="text-foreground/40 py-6 text-center text-sm">{chu}</p>;
}

const congDon = <K,>(ds: { khoa: K; so: number }[]) => {
  const m = new Map<K, number>();
  for (const { khoa, so } of ds) m.set(khoa, (m.get(khoa) ?? 0) + so);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};

// ─── Nguồn khách theo nhóm ────────────────────────────────────────────────────

export function NguonCard({ rows, batDau }: { rows: BreakdownRow[] | null; batDau: string | null }) {
  const nhom = useMemo(() => {
    const m = new Map<string, { so: number; con: BreakdownRow[] }>();
    for (const r of rows ?? []) {
      const k = r.nhom ?? "khac";
      const g = m.get(k) ?? { so: 0, con: [] };
      g.so += r.count;
      g.con.push(r);
      m.set(k, g);
    }
    return [...m.entries()].sort((a, b) => b[1].so - a[1].so);
  }, [rows]);
  const tong = nhom.reduce((a, [, g]) => a + g.so, 0);
  const toiDa = Math.max(1, ...nhom.map(([, g]) => g.so));

  return (
    <div className={KHUNG}>
      <h2 className={TIEU_DE}>Nguồn traffic</h2>
      <p className={`${PHU_DE} mb-3`}>Gộp theo nhóm; dòng nhỏ là từng nguồn trong nhóm</p>
      {!nhom.length ? (
        <Trong chu="Chưa có dữ liệu." />
      ) : (
        <div className="flex flex-col gap-3">
          {nhom.map(([k, g]) => {
            const con = [...g.con].sort((a, b) => b.count - a.count);
            // Nhóm chỉ có đúng một nguồn cùng tên (Google, Trực tiếp) thì khỏi dòng chi tiết.
            const hienCon = con.length > 1 || (con[0] && nhanNguon(con[0].key) !== NHAN_NHOM[k]);
            return (
              <div key={k}>
                <div className="mb-1 flex justify-between gap-3 text-xs">
                  <span className="text-foreground truncate">{NHAN_NHOM[k] ?? k}</span>
                  <span className="text-foreground/50 tabular-nums">
                    {fmt(g.so)} · {tong ? Math.round((g.so / tong) * 100) : 0}%
                  </span>
                </div>
                <Thanh giaTri={g.so} toiDa={toiDa} />
                {hienCon && (
                  <p className="text-foreground/45 mt-1 text-[11px] leading-relaxed">
                    {con.map((r) => `${nhanNguon(r.key)}: ${fmt(r.count)}`).join(" · ")}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
      <p className="text-foreground/35 mt-4 text-[11px] leading-relaxed">
        Trực tiếp = gõ địa chỉ, lưu dấu trang, hoặc ứng dụng không báo nguồn.{" "}
        {batDau
          ? `Từ ${ngayDayDu(batDau)} khách bấm link trong Zalo, Facebook, Messenger được tách khỏi Trực tiếp và Gemini tách khỏi Google; số trước ngày đó vẫn nằm trong Trực tiếp và Google.`
          : "Sau bản cập nhật đợt C, khách bấm link trong Zalo, Facebook, Messenger được tách khỏi Trực tiếp và Gemini tách khỏi Google."}
      </p>
    </div>
  );
}

// ─── Khách liên hệ ────────────────────────────────────────────────────────────

const THU_TU_HANH_DONG = ["zalo", "goi", "form", "ho-so", "email"] as const;

export function LienHeCard({
  rows,
  batDau,
  days,
}: {
  rows: BreakdownRow[] | null;
  batDau: string | null;
  days: number;
}) {
  const dong = useMemo(
    () =>
      (rows ?? []).map((r) => {
        const [hd = "", nhom = "", vao = "", trang = ""] = r.key.split("|");
        return { hd, nhom, vao, trang, so: r.count };
      }),
    [rows],
  );
  const theoHanhDong = new Map(congDon(dong.map((d) => ({ khoa: d.hd, so: d.so }))));
  const theoNhom = congDon(dong.map((d) => ({ khoa: d.nhom, so: d.so })));
  const bang = [...dong].sort((a, b) => b.so - a.so).slice(0, 15);

  return (
    <div className={KHUNG}>
      <h2 className={TIEU_DE}>Khách liên hệ</h2>
      <p className={`${PHU_DE} mb-4`}>
        Mỗi khách tính một lần mỗi ngày cho mỗi việc. Form chỉ tính lượt đã gửi thành công.
        {batDau ? ` Ghi từ ${ngayDayDu(batDau)}.` : " Bắt đầu ghi từ bản cập nhật đợt C."}
      </p>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {THU_TU_HANH_DONG.map((hd) => (
          <div key={hd} className="border-foreground/8 rounded-lg border px-3 py-2.5">
            <p className="text-foreground text-xl font-bold tabular-nums">{fmt(theoHanhDong.get(hd) ?? 0)}</p>
            <p className="text-foreground/45 mt-0.5 text-[11px]">{NHAN_HANH_DONG[hd]}</p>
          </div>
        ))}
      </div>

      {!dong.length ? (
        <Trong chu={batDau ? `Chưa có khách liên hệ trong ${days} ngày qua.` : "Chưa có dữ liệu."} />
      ) : (
        <>
          <p className="text-foreground/55 mt-4 text-xs">
            Theo nguồn:{" "}
            {theoNhom.map(([k, so]) => `${NHAN_NHOM[k] ?? k}: ${fmt(so)}`).join(" · ")}
          </p>
          {/* Màn hẹp không đủ 5 cột: xếp mỗi dòng thành 2 hàng để số khách luôn nằm trong tầm mắt,
              thay vì bảng cuộn ngang giấu mất cột "Khách". */}
          <ul className="divide-foreground/5 mt-3 divide-y sm:hidden">
            {bang.map((d) => (
              <li key={`${d.hd}|${d.nhom}|${d.vao}|${d.trang}`} className="flex items-start justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="text-foreground/85 text-xs font-medium">
                    {NHAN_HANH_DONG[d.hd] ?? d.hd} · {NHAN_NHOM[d.nhom] ?? d.nhom}
                  </p>
                  <p className="text-foreground/45 mt-0.5 text-[11px]">
                    Vào trang đầu tiên: {nhanDuongDan(d.vao)} · Bấm ở:{" "}
                    {d.trang === d.vao ? "cùng trang" : nhanDuongDan(d.trang)}
                  </p>
                </div>
                <span className="text-foreground/85 text-xs font-semibold tabular-nums">{fmt(d.so)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 hidden sm:block">
            <table className="w-full text-left text-xs">
              <thead className="text-foreground/40">
                <tr className="border-foreground/8 border-b">
                  <th className="py-2 pr-3 font-medium">Việc</th>
                  <th className="py-2 pr-3 font-medium">Nguồn</th>
                  <th className="py-2 pr-3 font-medium">Vào trang đầu tiên</th>
                  <th className="py-2 pr-3 font-medium">Bấm ở trang</th>
                  <th className="py-2 text-right font-medium">Khách</th>
                </tr>
              </thead>
              <tbody className="text-foreground/80">
                {bang.map((d) => (
                  <tr key={`${d.hd}|${d.nhom}|${d.vao}|${d.trang}`} className="border-foreground/5 border-b">
                    <td className="py-2 pr-3 whitespace-nowrap">{NHAN_HANH_DONG[d.hd] ?? d.hd}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">{NHAN_NHOM[d.nhom] ?? d.nhom}</td>
                    <td className="py-2 pr-3">{nhanDuongDan(d.vao)}</td>
                    <td className="py-2 pr-3">{d.trang === d.vao ? "cùng trang" : nhanDuongDan(d.trang)}</td>
                    <td className="py-2 text-right tabular-nums">{fmt(d.so)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Khách vào trang nào đầu tiên ────────────────────────────────────────────

export function VaoTrangCard({ rows, batDau }: { rows: BreakdownRow[] | null; batDau: string | null }) {
  const [chon, setChon] = useState<string>("tat-ca");
  const dong = useMemo(
    () =>
      (rows ?? []).map((r) => {
        const i = r.key.indexOf("|");
        return { nhom: r.key.slice(0, i), trang: r.key.slice(i + 1), so: r.count };
      }),
    [rows],
  );
  const cacNhom = congDon(dong.map((d) => ({ khoa: d.nhom, so: d.so })));
  const loc = chon === "tat-ca" ? dong : dong.filter((d) => d.nhom === chon);
  const trang = congDon(loc.map((d) => ({ khoa: d.trang, so: d.so })));
  const tong = trang.reduce((a, [, so]) => a + so, 0);
  const toiDa = Math.max(1, ...trang.map(([, so]) => so));
  const hien = trang.slice(0, 12);

  const nut = (k: string, nhan: string, so: number) => (
    <button
      key={k}
      onClick={() => setChon(k)}
      className={[
        "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
        chon === k ? "bg-primary/15 text-primary" : "text-foreground/50 hover:text-foreground",
      ].join(" ")}
    >
      {nhan} <span className="tabular-nums opacity-70">{fmt(so)}</span>
    </button>
  );

  return (
    <div className={KHUNG}>
      <h2 className={TIEU_DE}>Khách vào trang nào đầu tiên</h2>
      <p className={`${PHU_DE} mb-3`}>
        Tính theo khách (mỗi người một lần mỗi ngày), theo trang họ mở đầu tiên.
        {batDau ? ` Ghi từ ${ngayDayDu(batDau)}.` : " Bắt đầu ghi từ bản cập nhật đợt C."}
      </p>
      {!dong.length ? (
        <Trong chu="Chưa có dữ liệu." />
      ) : (
        <>
          <div className="border-foreground/10 mb-4 flex flex-wrap gap-0.5 rounded-lg border p-0.5">
            {nut("tat-ca", "Tất cả", dong.reduce((a, d) => a + d.so, 0))}
            {cacNhom.map(([k, so]) => nut(k, NHAN_NHOM[k] ?? k, so))}
          </div>
          <div className="flex flex-col gap-3">
            {hien.map(([t, so]) => {
              // Ở "Tất cả": ghi kèm khách của trang này đến từ những nhóm nào.
              const tu =
                chon === "tat-ca"
                  ? congDon(dong.filter((d) => d.trang === t).map((d) => ({ khoa: d.nhom, so: d.so })))
                  : [];
              return (
                <div key={t}>
                  <div className="mb-1 flex justify-between gap-3 text-xs">
                    <span className="text-foreground truncate" title={t}>
                      {nhanDuongDan(t)}
                    </span>
                    <span className="text-foreground/50 tabular-nums">
                      {fmt(so)} · {tong ? Math.round((so / tong) * 100) : 0}%
                    </span>
                  </div>
                  <Thanh giaTri={so} toiDa={toiDa} />
                  {tu.length > 1 && (
                    <p className="text-foreground/45 mt-1 text-[11px]">
                      {tu.map(([k, n]) => `${NHAN_NHOM[k] ?? k}: ${fmt(n)}`).join(" · ")}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          {trang.length > hien.length && (
            <p className="text-foreground/40 mt-3 text-[11px]">
              Còn {trang.length - hien.length} trang khác, cộng {fmt(trang.slice(hien.length).reduce((a, [, so]) => a + so, 0))} khách.
            </p>
          )}
        </>
      )}
    </div>
  );
}

// ─── Máy nội bộ ──────────────────────────────────────────────────────────────

export function MayNoiBoCard() {
  const [noiBo, setNoiBo] = useState(() => laMayNoiBo());
  const doi = () => {
    datMayNoiBo(!noiBo);
    setNoiBo(!noiBo);
  };
  return (
    <div className={`${KHUNG} flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between`}>
      <div>
        <h2 className={TIEU_DE}>
          Máy này: {noiBo ? "không được đếm (máy của team)" : "đang được đếm như khách"}
        </h2>
        <p className={`${PHU_DE} max-w-160 leading-relaxed`}>
          Máy đã mở Portal tự được bỏ khỏi số khách. Điện thoại của team: mở{" "}
          <span className="text-foreground/70 font-mono">beezvn.com/?noi-bo=1</span> một lần trên trình duyệt hay dùng.
          Link mở trong Zalo, Facebook dùng trình duyệt riêng của ứng dụng nên phải mở lần nữa trong đó.
        </p>
      </div>
      <button
        onClick={doi}
        className="border-foreground/15 text-foreground/70 hover:text-foreground shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors"
      >
        {noiBo ? "Đếm lại máy này" : "Không đếm máy này"}
      </button>
    </div>
  );
}
