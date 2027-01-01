import { useMemo } from "react";
import { useVisitorTheoTuan, type TuanKhach } from "#hooks/useVisitorTheoTuan";
import { fmt } from "./analyticsNhan";

/**
 * Khách thật theo TUẦN, chồng theo nhóm nguồn (01/2027).
 *
 * VÌ SAO THEO TUẦN: web vài chục khách mỗi ngày thì biểu đồ ngày nhảy lung tung, không
 * đọc được "Google có lên không". Trước đây phải chạy script lấy hiệu hai khoảng ngày.
 *
 * VÌ SAO 6 NHÓM chứ không 9: cột chồng quá 6–8 màu thì mắt không phân biệt nổi. Gộp
 * Facebook + Zalo + mạng xã hội khác, gộp máy tìm kiếm khác vào "Khác". Màu theo thứ
 * tự cố định của bảng màu đã kiểm mù màu (dataviz), Google ở đáy cho dễ đọc xu hướng.
 *
 * Phần "mở trang, chưa thao tác" (xám, vân chéo) nằm trên cùng: lượt bị loại vì không
 * chạm/cuộn/di chuột — máy quét lọt lưới và người mở ra rồi đi ngay. Chỉ có từ tuần
 * bộ đếm chuyển sang đếm theo thao tác.
 */

const CHUOI = [
  { id: "google", nhan: "Google", nhom: ["google"], mau: "bg-[#257de0] dark:bg-[#338ced]" },
  { id: "ai", nhan: "Trợ lý AI", nhom: ["ai"], mau: "bg-[#f47230] dark:bg-[#e76624]" },
  { id: "thu-chao", nhan: "Thư chào", nhom: ["thu-chao"], mau: "bg-[#00b894] dark:bg-[#00a888]" },
  {
    id: "mxh",
    nhan: "Mạng xã hội",
    nhom: ["facebook", "zalo", "mxh-khac"],
    mau: "bg-[#f2a600] dark:bg-[#d28e05]",
  },
  { id: "direct", nhan: "Trực tiếp", nhom: ["direct"], mau: "bg-[#ee7fac] dark:bg-[#e24d8b]" },
  {
    id: "khac",
    nhan: "Khác",
    nhom: ["tim-kiem-khac", "khac", "khong-ro"],
    mau: "bg-[#008a17] dark:bg-[#0aac23]",
  },
] as const;

/** Vân chéo 135° màu chữ mờ — kênh thứ hai ngoài màu, in trắng đen vẫn phân biệt được. */
const VAN_CHEO = {
  backgroundImage: "repeating-linear-gradient(135deg, currentColor 0 2px, transparent 2px 6px)",
} as const;

const ngayNgan = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const congNgay = (iso: string, n: number) =>
  new Date(Date.parse(iso + "T00:00:00Z") + n * 86_400_000).toISOString().slice(0, 10);

type Cot = {
  tuan: string;
  den: string;
  dang: boolean; // tuần đang chạy, chưa hết
  so: number[]; // theo CHUOI
  that: number;
  chuaThaoTac: number | null;
};

function dungCot(t: TuanKhach, homNay: string): Cot {
  const so = CHUOI.map((c) => c.nhom.reduce((a, k) => a + (t.nhom[k] ?? 0), 0));
  const den = congNgay(t.tuan, 6);
  return {
    tuan: t.tuan,
    den,
    dang: den >= homNay,
    so,
    that: t.that,
    chuaThaoTac: t.mo === null ? null : Math.max(0, t.mo - t.thatCoMo),
  };
}

export function TuanTheoNguonCard() {
  const { data, loading } = useVisitorTheoTuan(12);
  const cot = useMemo(() => (data ? data.tuan.map((t) => dungCot(t, data.homNay)) : []), [data]);
  const coMo = cot.some((c) => c.chuaThaoTac !== null);
  const moc = cot.findIndex((c) => c.chuaThaoTac !== null);
  const dinh = Math.max(4, ...cot.map((c) => c.that + (c.chuaThaoTac ?? 0)));
  const tran = Math.ceil(dinh / 4) * 4;

  return (
    <div className="border-foreground/8 bg-foreground/3 rounded-xl border p-5">
      <h2 className="text-foreground/80 text-sm font-semibold">
        Khách thật theo tuần, chia theo nguồn
      </h2>
      <p className="text-foreground/40 mt-0.5 text-xs">
        12 tuần gần nhất (thứ Hai → Chủ nhật). Khách duy nhất mỗi ngày, cộng cả tuần.
      </p>

      {/* Chú giải ở trên biểu đồ: ≥ 2 chuỗi thì phải có, màu không đứng một mình. */}
      <div className="text-foreground/60 mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
        {CHUOI.map((c) => (
          <span key={c.id} className="flex items-center gap-1.5">
            <span className={`size-2.5 rounded-sm ${c.mau}`} />
            {c.nhan}
          </span>
        ))}
        {coMo && (
          <span className="flex items-center gap-1.5">
            <span
              className="text-foreground/40 border-foreground/30 size-3 rounded-sm border"
              style={VAN_CHEO}
            />
            Mở trang, chưa thao tác
          </span>
        )}
        {/* Tên mốc ở chú giải: nhãn trong biểu đồ che đỉnh cột cạnh vạch. */}
        {moc > 0 && (
          <span className="flex items-center gap-1.5">
            <span className="border-foreground/50 h-3 border-l border-dashed" />
            Đổi cách đếm từ tuần {ngayNgan(cot[moc].tuan)}
          </span>
        )}
      </div>

      {loading ? (
        <div className="bg-foreground/5 mt-4 h-56 animate-pulse rounded-lg" />
      ) : !data ? (
        <p className="text-foreground/40 py-10 text-center text-sm">Không đọc được số theo tuần.</p>
      ) : (
        <>
          <div className="relative mt-4 h-56 pl-8">
            <div className="absolute top-0 right-0 bottom-5 left-8">
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="border-foreground/8 absolute inset-x-0 border-t"
                  style={{ top: `${i * 25}%` }}
                >
                  <span className="text-foreground/30 absolute -top-2 -left-8 w-7 pr-1.5 text-right text-[10px] tabular-nums">
                    {fmt(Math.round((tran / 4) * (4 - i)))}
                  </span>
                </div>
              ))}
              {/* Mốc đổi cách đếm: số trước mốc là mọi khách qua lọc bot, sau mốc chỉ khách có thao tác. */}
              {moc > 0 && (
                <div
                  className="border-foreground/40 absolute top-0 bottom-0 z-[1] border-l border-dashed"
                  style={{ left: `${(moc / cot.length) * 100}%` }}
                />
              )}
              <div className="absolute inset-0 flex items-stretch gap-1.5">
                {cot.map((c, viTri) => (
                  <div
                    key={c.tuan}
                    className="group/cot relative flex flex-1 flex-col-reverse"
                    tabIndex={0}
                  >
                    {/* Khoảng 2px nền giữa các khúc; khúc trên cùng bo 4px ở đầu dữ liệu. */}
                    <div
                      className="flex flex-col-reverse gap-[2px]"
                      style={{ height: `${((c.that + (c.chuaThaoTac ?? 0)) / tran) * 100}%` }}
                    >
                      {CHUOI.map((s, i) =>
                        c.so[i] > 0 ? (
                          <div
                            key={s.id}
                            className={`${s.mau} w-full last:rounded-t ${c.dang ? "opacity-60" : ""}`}
                            style={{ flexGrow: c.so[i], flexBasis: 0, minHeight: 2 }}
                          />
                        ) : null,
                      )}
                      {(c.chuaThaoTac ?? 0) > 0 && (
                        <div
                          className="text-foreground/35 w-full rounded-t"
                          style={{
                            ...VAN_CHEO,
                            flexGrow: c.chuaThaoTac ?? 0,
                            flexBasis: 0,
                            minHeight: 2,
                          }}
                        />
                      )}
                    </div>
                    {/* Chú thích khi rê chuột / chọn bằng bàn phím — vùng bấm là cả cột, to hơn khúc màu.
                        Đặt CẠNH cột (nửa trái hiện sang phải, nửa phải hiện sang trái), không đặt trên
                        đỉnh: cột cả khung cao nên chú thích trên đỉnh trùm chú giải và tràn khỏi thẻ. */}
                    <div
                      className={`bg-card border-foreground/15 pointer-events-none absolute top-0 z-10 hidden w-48 rounded-md border p-2 text-xs shadow-lg group-hover/cot:block group-focus/cot:block ${
                        viTri < cot.length / 2 ? "left-full ml-1" : "right-full mr-1"
                      }`}
                    >
                      <p className="text-foreground/50 mb-1 text-[10px]">
                        {ngayNgan(c.tuan)} – {ngayNgan(c.den)}
                        {c.dang ? " · tuần này, tới hôm nay" : ""}
                      </p>
                      {CHUOI.map((s, i) => (
                        <p key={s.id} className="flex items-center justify-between gap-2">
                          <span className="text-foreground/70 flex items-center gap-1.5">
                            <span className={`size-2 rounded-sm ${s.mau}`} />
                            {s.nhan}
                          </span>
                          <span className="text-foreground tabular-nums">{fmt(c.so[i])}</span>
                        </p>
                      ))}
                      <p className="border-foreground/10 mt-1 flex justify-between border-t pt-1 font-semibold">
                        <span className="text-foreground/70">Khách thật</span>
                        <span className="text-foreground tabular-nums">{fmt(c.that)}</span>
                      </p>
                      {c.chuaThaoTac !== null && (
                        <p className="flex justify-between">
                          <span className="text-foreground/50">Chưa thao tác</span>
                          <span className="text-foreground/70 tabular-nums">
                            {fmt(c.chuaThaoTac)}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="text-foreground/30 absolute right-0 bottom-0 left-8 flex gap-1.5 text-[10px] tabular-nums">
              {cot.map((c, i) => (
                <span
                  key={c.tuan}
                  className={`flex-1 text-center ${i % 2 ? "hidden sm:block" : ""}`}
                >
                  {ngayNgan(c.tuan)}
                </span>
              ))}
            </div>
          </div>
          {moc > 0 && (
            <p className="text-foreground/40 mt-3 text-xs">
              Trước vạch đứt: mọi khách qua bộ lọc bot (lẫn máy quét giả trình duyệt). Sau vạch: chỉ
              khách có chạm, cuộn, di chuột hoặc gõ phím. Cột tụt ở vạch là do đổi cách đếm, không
              phải web giảm khách.
            </p>
          )}

          {/* Bảng số: đọc được cả khi không phân biệt được màu. */}
          <details className="mt-3">
            <summary className="text-foreground/60 hover:text-foreground cursor-pointer text-xs">
              Bảng số theo tuần
            </summary>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-xs tabular-nums">
                <thead>
                  <tr className="text-foreground/40">
                    <th className="py-1 pr-3 text-left font-normal">Nguồn</th>
                    {cot.map((c) => (
                      <th
                        key={c.tuan}
                        className="px-1.5 py-1 text-right font-normal whitespace-nowrap"
                      >
                        {ngayNgan(c.tuan)}
                        {c.dang ? "*" : ""}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="text-foreground/80">
                  {CHUOI.map((s, i) => (
                    <tr key={s.id} className="border-foreground/5 border-t">
                      <td className="py-1 pr-3 whitespace-nowrap">{s.nhan}</td>
                      {cot.map((c) => (
                        <td key={c.tuan} className="px-1.5 py-1 text-right">
                          {fmt(c.so[i])}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr className="border-foreground/10 border-t font-semibold">
                    <td className="py-1 pr-3 whitespace-nowrap">Khách thật</td>
                    {cot.map((c) => (
                      <td key={c.tuan} className="px-1.5 py-1 text-right">
                        {fmt(c.that)}
                      </td>
                    ))}
                  </tr>
                  {coMo && (
                    <tr className="text-foreground/50 border-foreground/5 border-t">
                      <td className="py-1 pr-3 whitespace-nowrap">Chưa thao tác</td>
                      {cot.map((c) => (
                        <td key={c.tuan} className="px-1.5 py-1 text-right">
                          {c.chuaThaoTac === null ? "–" : fmt(c.chuaThaoTac)}
                        </td>
                      ))}
                    </tr>
                  )}
                </tbody>
              </table>
              <p className="text-foreground/35 mt-1 text-[10px]">
                * tuần đang chạy, tính tới hôm nay.
              </p>
            </div>
          </details>
        </>
      )}
    </div>
  );
}
