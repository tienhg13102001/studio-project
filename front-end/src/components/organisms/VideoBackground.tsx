import { useEffect, useRef, useState } from "react";

type Props = {
  src?: string;
  /** Ảnh hiện ngay trong lúc video chưa tải, và thay hẳn video trên điện thoại. */
  poster?: string;
};

const mimeFromSrc = (url?: string) => {
  const ext = url?.split("?")[0].split(".").pop()?.toLowerCase();
  if (ext === "webm") return "video/webm";
  if (ext === "mov") return "video/quicktime";
  return "video/mp4";
};

const DEFAULT_POSTER = "/bg-main.webp";

/**
 * Bản video DỌC cho điện thoại cầm đứng (đợt V, mục A2, 04/12/2026).
 *
 * VÌ SAO: video nền 1080×608, 56,5 giây, 15 MB. Màn dọc chỉ thấy ~26% bề ngang
 * khung hình, vậy mà 15 giây đầu đã tải ~13 MB; 4G chậm tải 8 MB video vẫn đứng
 * ở giây 0. Bản này cắt đúng phần giữa đang hiện (9:16, 360×640) từ giây 20–37,5
 * của chính video đó, lặp vòng, 2,06 MB. Nét như cũ (cùng điểm ảnh gốc), nhẹ
 * hơn 7 lần.
 *
 * Tệp tĩnh trong public/ — ĐỔI video nền trong Portal thì bản dọc KHÔNG tự đổi
 * theo: phải cắt lại bằng ffmpeg (lệnh trong bàn giao đợt V).
 *
 * Đợt AP (30/12/2026, mục G6): đoạn cũ (giây 20–37,5) có cảnh gốc dính sọc đen
 * trên/dưới ở giây 22,5–24, màn đầu nháy sọc ở giây thứ 3. Video gốc không có
 * đoạn 17,5 giây nào sạch hẳn; Hoàn chọn (phiếu AP, câu H5) cắt đoạn sạch dài
 * nhất giây 24,2–40,4 (16,2 giây, 1,97 MB) thay vì vá phóng to đoạn cũ. Lệnh cắt
 * trong bàn giao đợt AP.
 */
const VIDEO_DOC = "/video/nen-trang-chu-doc.mp4";

/** Điện thoại / máy tính bảng đang cầm đứng. */
function useManDoc(): boolean {
  const [doc, setDoc] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px) and (orientation: portrait)");
    const doi = () => setDoc(mq.matches);
    doi();
    mq.addEventListener("change", doi);
    return () => mq.removeEventListener("change", doi);
  }, []);
  return doc;
}

/**
 * Quyết định có tải video nền hay không.
 *
 * Điện thoại CŨNG chạy video như máy tính: màn hình đầu tiên là thứ quyết định
 * ấn tượng về một hãng làm phim, mà phần lớn khách vào bằng điện thoại — cắt
 * video ở đó là cắt đúng chỗ cần nhất.
 *
 * Vẫn chừa hai lối thoát, và chỉ hai: khách tự bật tiết kiệm dữ liệu, hoặc tự
 * bật giảm chuyển động trong hệ điều hành. Đó là lựa chọn của họ, không phải
 * mình đoán hộ.
 */
function useShouldPlayVideo(): boolean {
  const [play, setPlay] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const decide = () => {
      // `saveData` chỉ có trên một số trình duyệt — không có thì coi như không bật.
      const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
      setPlay(!reduced.matches && !conn?.saveData);
    };
    decide();
    reduced.addEventListener("change", decide);
    return () => reduced.removeEventListener("change", decide);
  }, []);

  return play;
}

const VideoBackground = ({ src, poster }: Props) => {
  const shouldPlay = useShouldPlayVideo();
  const manDoc = useManDoc();
  const posterSrc = poster || DEFAULT_POSTER;
  const nguon = src ? (manDoc ? VIDEO_DOC : src) : undefined;
  const khung = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Cuộn qua màn đầu thì dừng video, quay lại thì chạy tiếp — không tốn pin, CPU
  // cho thứ khách không còn nhìn thấy.
  useEffect(() => {
    const el = khung.current;
    if (!el || !nguon) return;
    const ob = new IntersectionObserver(([e]) => {
      const v = videoRef.current;
      if (!v) return;
      if (e.isIntersecting) void v.play().catch(() => undefined);
      else v.pause();
    });
    ob.observe(el);
    return () => ob.disconnect();
  }, [nguon, shouldPlay]);

  return (
    <div ref={khung} className="absolute inset-0 -z-10 h-full w-full overflow-hidden">
      {shouldPlay && nguon ? (
        <video
          ref={videoRef}
          key={nguon}
          autoPlay
          loop
          muted
          playsInline
          // Hiện ảnh ngay lập tức thay vì khung đen chờ video buffer xong.
          poster={posterSrc}
          preload="metadata"
          className="absolute top-0 left-0 h-full w-full object-cover"
        >
          <source src={nguon} type={mimeFromSrc(nguon)} />
          Trình duyệt của bạn không hỗ trợ thẻ video.
        </video>
      ) : (
        <img
          src={posterSrc}
          alt=""
          aria-hidden="true"
          // Đây là ảnh đầu tiên khách nhìn thấy nên tải sớm, không lazy.
          fetchPriority="high"
          decoding="async"
          className="absolute top-0 left-0 h-full w-full object-cover"
        />
      )}
      {/* Lớp tối để chữ trắng đọc được. Trước để 75% — video và ảnh nền gần như
          biến mất sau nó, đổi ảnh trong portal cũng không thấy khác gì. */}
      <div className="absolute inset-0 bg-black/60" />
      {/* background black mờ dần từ dưới lên */}
      <div className="absolute inset-0 bg-linear-to-b from-background/10 to-transparent" />
      <div className="absolute inset-0 bg-linear-to-t from-background/90 to-transparent" />
    </div>
  );
};

export default VideoBackground;
