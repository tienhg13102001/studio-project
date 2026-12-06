import { Button } from "#components/ui/button";
import { useLanguage } from "#i18n";

/**
 * Hiện khi gọi API hỏng vì mạng hay máy chủ chập — KHÔNG phải 404.
 *
 * Cố ý KHÔNG khai noindex ở đây. Trang dựng sẵn cho bot đã khai `index, follow`;
 * Googlebot gặp đúng nhịp máy chủ chập mà thấy noindex là gỡ luôn trang khỏi
 * Google, phải chờ lần quét sau mới vào lại (vụ /bai-viet, 06/12/2026).
 * Trang thật sự không có (404) vẫn dùng NotFoundPage, có noindex.
 */
const LoiTaiNoiDung = ({ trongTrang = false }: { trongTrang?: boolean }) => {
  const { lang } = useLanguage();
  const en = lang === "en";
  return (
    <div
      className={`flex flex-col items-center justify-center gap-4 px-6 text-center ${
        trongTrang ? "border-border rounded-xl border border-dashed py-14" : "min-h-screen"
      }`}
    >
      <p className="text-muted-foreground max-w-sm">
        {en ? "This page didn't load. Check your connection and try again." : "Chưa tải được nội dung. Kiểm tra kết nối mạng rồi thử lại."}
      </p>
      <Button variant="outline" className="min-h-11 rounded-xl" onClick={() => window.location.reload()}>
        {en ? "Try again" : "Tải lại trang"}
      </Button>
    </div>
  );
};

export default LoiTaiNoiDung;
