import { useLanguage } from "#i18n";
import { cn } from "#lib/utils";
import { srcSetAnh } from "#lib/api";
import {
  ArrowClockwiseIcon,
  ArrowCounterClockwiseIcon,
  ArrowsInIcon,
  ArrowsOutIcon,
  PauseIcon,
  PlayIcon,
  SpeakerHighIcon,
  SpeakerLowIcon,
  SpeakerSlashIcon,
} from "@phosphor-icons/react";
import { useCallback, useEffect, useRef, useState, type FC } from "react";

type Props = {
  src: string;
  poster?: string;
  alt?: string;
  className?: string;
  videoClassName?: string;
  autoPlay?: boolean;
  /** Extra classes on the control bar — e.g. to lift it above an overlapping
   *  bottom sheet on mobile. Ignored while fullscreen. */
  controlsClassName?: string;
};

/** Seconds → "m:ss" (or "h:mm:ss" past an hour). NaN/∞ → "0:00". */
function formatTime(value: number): string {
  if (!Number.isFinite(value) || value < 0) return "0:00";
  const total = Math.floor(value);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, "0");
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${ss}`;
  return `${m}:${ss}`;
}

const HIDE_DELAY = 2500;

const MediaPlayer: FC<Props> = ({
  src,
  poster,
  alt,
  className,
  videoClassName,
  autoPlay = false,
  controlsClassName,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hideTimer = useRef<number | null>(null);
  // Kiểu con trỏ của cú chạm/bấm gần nhất — chạm ngón tay và bấm chuột xử lý khác nhau.
  const loaiCham = useRef<string>("mouse");
  const { lang } = useLanguage();
  const en = lang === "en";

  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(autoPlay); // autoplay needs to start muted
  const [volume, setVolume] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  // ── Auto-hide controls while playing ──────────────────────────────────────
  const showControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      // Pull the latest playing state off the element to avoid stale closures.
      if (videoRef.current && !videoRef.current.paused) setControlsVisible(false);
    }, HIDE_DELAY);
  }, []);

  useEffect(() => {
    return () => {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    };
  }, []);

  // ── Keep fullscreen state in sync (Esc, etc.) ─────────────────────────────
  useEffect(() => {
    const onFs = () => setIsFullscreen(document.fullscreenElement === containerRef.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const togglePlayPause = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play();
    else video.pause();
    showControls();
  };

  const seekBy = (delta: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.min(Math.max(video.currentTime + delta, 0), video.duration || 0);
    showControls();
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const value = Number(e.target.value);
    video.currentTime = value;
    setCurrentTime(value);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
    // Un-muting at zero volume should restore audible level.
    if (!video.muted && video.volume === 0) {
      video.volume = 1;
      setVolume(1);
    }
    showControls();
  };

  const handleVolume = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const value = Number(e.target.value);
    video.volume = value;
    video.muted = value === 0;
    setVolume(value);
    setMuted(value === 0);
  };

  const toggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else if (el.requestFullscreen && document.fullscreenEnabled !== false) {
      void el.requestFullscreen().catch(() => moToanManHinhVideo());
    } else {
      // iPhone không cho phóng to cả khối (chỉ có toàn màn hình của chính thẻ
      // video) — đợt V, mục B2.
      moToanManHinhVideo();
    }
    showControls();
  };

  const moToanManHinhVideo = () => {
    const v = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    v?.webkitEnterFullscreen?.();
  };

  /**
   * Chạm vào khung video (đợt V, mục B2). Trên điện thoại thanh điều khiển tự ẩn
   * khi đang phát; trước đây chạm một lần để gọi thanh lại thì video DỪNG luôn.
   * Giờ: thanh đang ẩn → chạm chỉ hiện thanh; thanh đang hiện → chạm mới phát/dừng.
   * Chuột thì như cũ (bấm là phát/dừng — thanh đã hiện sẵn khi rê chuột).
   */
  const bamKhung = () => {
    if (loaiCham.current !== "mouse" && isPlaying && !controlsVisible) {
      showControls();
      return;
    }
    togglePlayPause();
  };

  const VolumeIcon = muted || volume === 0 ? SpeakerSlashIcon : volume < 0.5 ? SpeakerLowIcon : SpeakerHighIcon;
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      className={cn(
        "group/player relative cursor-pointer overflow-hidden bg-black",
        className,
        // In fullscreen the element fills the screen — drop the size caps from
        // `className` and center the video so it isn't pinned to a corner.
        isFullscreen &&
          "flex max-h-none! max-w-none! items-center justify-center rounded-none",
      )}
      onPointerDown={(e) => {
        loaiCham.current = e.pointerType;
      }}
      onClick={bamKhung}
      onMouseMove={() => {
        // Trình duyệt điện thoại bắn thêm "mousemove" giả sau mỗi cú chạm — bỏ qua,
        // không thì thanh luôn hiện trước khi `bamKhung` kịp xét.
        if (loaiCham.current === "mouse") showControls();
      }}
      onMouseLeave={() => isPlaying && setControlsVisible(false)}
    >
      {/* Poster shown before first play */}
      {!hasStarted && poster && (
        <img
          src={poster}
          // Bản thu nhỏ vừa màn hình thay vì ảnh gốc tới 1920px (Lighthouse 07/12: ảnh bìa
          // trang dự án thừa ~81 KB trên điện thoại). PHẢI khớp thẻ tải trước trong
          // scripts/prerender-meta.mjs (theTaiTruocAnh), không thì trình duyệt tải hai lần.
          srcSet={srcSetAnh(poster)}
          sizes="100vw"
          alt={alt}
          className={cn("h-full w-full object-cover", videoClassName)}
        />
      )}

      <video
        ref={videoRef}
        src={src}
        playsInline
        autoPlay={autoPlay}
        muted={autoPlay}
        // Có ảnh bìa thì chưa tải video tới khi khách bấm phát (đợt V, mục T1):
        // trước đây mở trang dự án là tải sẵn 1–3 MB video (Fresh Garden 2,1 MB =
        // 60–67% cả trang), kể cả `preload="metadata"` cũng tải ngần ấy (đo
        // 04/12/2026). Không có ảnh bìa thì vẫn tải phần đầu để hiện khung hình.
        preload={poster && !autoPlay ? "none" : "metadata"}
        onPlay={() => {
          setIsPlaying(true);
          setHasStarted(true);
          showControls();
        }}
        onPause={() => {
          setIsPlaying(false);
          setControlsVisible(true);
          if (hideTimer.current) window.clearTimeout(hideTimer.current);
        }}
        onEnded={() => {
          setIsPlaying(false);
          setControlsVisible(true);
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration);
          setVolume(e.currentTarget.volume);
          setMuted(e.currentTarget.muted);
        }}
        onVolumeChange={(e) => {
          setVolume(e.currentTarget.volume);
          setMuted(e.currentTarget.muted);
        }}
        className={cn(
          "h-full w-full cursor-pointer object-cover",
          !hasStarted && poster && "pointer-events-none absolute inset-0 opacity-0",
          videoClassName,
          // Letterbox-fit and center within the fullscreen container.
          isFullscreen && "h-full! max-h-none! w-full! max-w-none! object-contain",
        )}
      />

      {/* Big center play/pause affordance — visible while paused */}
      <div
        className={cn(
          "pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-300",
          isPlaying ? "opacity-0" : "opacity-100",
        )}
      >
        <div className="bg-primary text-primary-foreground flex h-16 w-16 items-center justify-center rounded-full shadow-lg">
          {isPlaying ? <PauseIcon size={32} weight="fill" /> : <PlayIcon size={32} weight="fill" />}
        </div>
      </div>

      {/* ── Control bar ───────────────────────────────────────────────────── */}
      {/* Lớp nền mờ của thanh KHÔNG nuốt chạm (đợt V, mục B2): trước đây cả lớp —
          46% chiều cao video 16:9 — chặn mọi cú chạm, chạm vào khoảng 3/4 chiều
          cao là trúng thanh tua và phim nhảy. Giờ chỉ thanh tua và hàng nút nhận
          chạm; phần nền mờ phía trên để cú chạm rơi xuống khung video.

          Khoảng cách thanh tua ↔ hàng nút là 12px (gap-3), không phải 8px (đợt AA,
          07/12/2026): Lighthouse target-size đòi vòng tròn 24px quanh tâm thanh tua
          (cao 4px) không chạm nút nào, 8px thì chạm nút âm lượng. ĐỪNG nới vùng bấm
          thanh tua lên 24px để chữa lỗi đó — đã thử, chạm vào khoảng 3/4 chiều cao
          video lại nhảy tua đúng như lỗi đợt V (bài thử V-B2 bắt được). */}
      <div
        className={cn(
          "pointer-events-none absolute right-0 bottom-0 left-0 z-10 flex flex-col gap-3 bg-linear-to-t from-black/80 via-black/40 to-transparent px-3 pt-8 pb-3 transition-opacity duration-300",
          controlsVisible ? "opacity-100 [&>*]:pointer-events-auto" : "opacity-0",
          // Consumer offset (e.g. above a bottom sheet) — never in fullscreen.
          !isFullscreen && controlsClassName,
        )}
      >
        {/* Seek / progress bar */}
        <input
          type="range"
          min={0}
          max={duration || 0}
          step="any"
          value={currentTime}
          onChange={handleSeek}
          onClick={(e) => e.stopPropagation()}
          aria-label={en ? "Seek" : "Tua video"}
          style={{
            background: `linear-gradient(to right, var(--primary) ${progress}%, rgba(255,255,255,0.25) ${progress}%)`,
          }}
          className="accent-primary h-1 w-full cursor-pointer appearance-none rounded-full outline-none [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white"
        />

        {/* Nút 44px trên màn cảm ứng (đợt V, mục B2; trước 32px), 32px với chuột. */}
        <div className="pointer-coarse:gap-1 flex items-center gap-2 text-white" onClick={(e) => e.stopPropagation()}>
          {/* Skip back */}
          <button
            type="button"
            onClick={() => seekBy(-10)}
            aria-label={en ? "Back 10 seconds" : "Tua lại 10 giây"}
            className="hover:text-primary pointer-coarse:h-11 pointer-coarse:w-11 flex h-8 w-8 shrink-0 items-center justify-center transition-colors"
          >
            <ArrowCounterClockwiseIcon size={20} />
          </button>

          {/* Play / Pause */}
          <button
            type="button"
            onClick={togglePlayPause}
            aria-label={isPlaying ? (en ? "Pause" : "Tạm dừng") : en ? "Play" : "Phát"}
            className="hover:text-primary pointer-coarse:h-11 pointer-coarse:w-11 flex h-8 w-8 shrink-0 items-center justify-center transition-colors"
          >
            {isPlaying ? (
              <PauseIcon size={22} weight="fill" />
            ) : (
              <PlayIcon size={22} weight="fill" />
            )}
          </button>

          {/* Skip forward */}
          <button
            type="button"
            onClick={() => seekBy(10)}
            aria-label={en ? "Forward 10 seconds" : "Tua tới 10 giây"}
            className="hover:text-primary pointer-coarse:h-11 pointer-coarse:w-11 flex h-8 w-8 shrink-0 items-center justify-center transition-colors"
          >
            <ArrowClockwiseIcon size={20} />
          </button>

          {/* Mute + volume */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? (en ? "Unmute" : "Bật âm thanh") : en ? "Mute" : "Tắt âm thanh"}
              className="hover:text-primary pointer-coarse:h-11 pointer-coarse:w-11 flex h-8 w-8 shrink-0 items-center justify-center transition-colors"
            >
              <VolumeIcon size={20} weight="fill" />
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={handleVolume}
              aria-label={en ? "Volume" : "Âm lượng"}
              style={{
                background: `linear-gradient(to right, var(--primary) ${(muted ? 0 : volume) * 100}%, rgba(255,255,255,0.25) ${(muted ? 0 : volume) * 100}%)`,
              }}
              className="accent-primary hidden h-1 w-16 cursor-pointer appearance-none rounded-full outline-none sm:block [&::-webkit-slider-thumb]:h-2.5 [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-moz-range-thumb]:h-2.5 [&::-moz-range-thumb]:w-2.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white"
            />
          </div>

          {/* Time */}
          <span className="ml-1 shrink-0 text-xs font-medium whitespace-nowrap tabular-nums text-white/90">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>

          <div className="flex-1" />

          {/* Fullscreen */}
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? (en ? "Exit full screen" : "Thoát toàn màn hình") : en ? "Full screen" : "Toàn màn hình"}
            className="hover:text-primary pointer-coarse:h-11 pointer-coarse:w-11 flex h-8 w-8 shrink-0 items-center justify-center transition-colors"
          >
            {isFullscreen ? <ArrowsInIcon size={20} /> : <ArrowsOutIcon size={20} />}
          </button>
        </div>
      </div>
    </div>
  );
};

export default MediaPlayer;
