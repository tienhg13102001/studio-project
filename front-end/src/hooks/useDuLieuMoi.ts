import { useEffect } from "react";
import { SU_KIEN_DU_LIEU_MOI } from "#lib/dungSan";

/**
 * Gọi `lam` khi bản ghi sẵn trong HTML của `duongApi` hoá ra đã cũ và máy chủ vừa
 * trả bản mới (xem lib/dungSan.ts). `lam` thường là gọi lại apiFetch(duongApi):
 * bộ đệm lúc đó đã giữ bản mới nên không tốn thêm lượt gọi mạng.
 */
export function useDuLieuMoi(duongApi: string | null, lam: () => void) {
  useEffect(() => {
    if (!duongApi) return;
    const nghe = (e: Event) => {
      if ((e as CustomEvent<string>).detail === duongApi) lam();
    };
    window.addEventListener(SU_KIEN_DU_LIEU_MOI, nghe);
    return () => window.removeEventListener(SU_KIEN_DU_LIEU_MOI, nghe);
  }, [duongApi, lam]);
}
