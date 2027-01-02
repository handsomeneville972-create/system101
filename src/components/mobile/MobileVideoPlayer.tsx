"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  Maximize2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { formatVideoTime, type VideoSurface } from "./mobile-data";
import { OctFrame } from "./octagon";

export type SharedVideo = {
  surface: VideoSurface;
  playing: boolean;
  muted: boolean;
  rate: number;
  timeRef: { current: number };
  durationRef: { current: number };
  setSurface: (surface: VideoSurface) => void;
  setPlaying: (playing: boolean) => void;
  setMuted: (muted: boolean) => void;
  setRate: (rate: number) => void;
};

export function MobileVideoPlayer({
  src,
  poster,
  alt,
  surface,
  shared,
  autoplay = false,
  variant = "inline",
  className = "",
  onExpand,
}: {
  src: string;
  poster?: string;
  alt: string;
  surface: VideoSurface;
  shared: SharedVideo;
  autoplay?: boolean;
  variant?: "inline" | "viewer";
  className?: string;
  onExpand?: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const sharedRef = useRef(shared);
  const autoplayRef = useRef(autoplay);

  const [time, setTime] = useState(() => shared.timeRef.current);
  const [duration, setDuration] = useState(() => shared.durationRef.current || 0);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [scrubbing, setScrubbing] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [videoAspect, setVideoAspect] = useState<string | null>(null);
  const hideTimer = useRef<number | undefined>(undefined);

  const isActive = shared.surface === surface;
  const playing = isActive && shared.playing;
  const { muted, rate } = shared;
  const controlsShown = controlsVisible || !playing || scrubbing;
  const pct = duration > 0 ? Math.min(100, (time / duration) * 100) : 0;

  const clearHideTimer = () => {
    if (hideTimer.current !== undefined) {
      window.clearTimeout(hideTimer.current);
      hideTimer.current = undefined;
    }
  };

  const showControls = () => {
    setControlsVisible(true);
    clearHideTimer();
    const s = sharedRef.current;
    if (s.playing && s.surface === surface) {
      hideTimer.current = window.setTimeout(() => {
        setControlsVisible(false);
      }, 2600);
    }
  };

  useEffect(() => {
    sharedRef.current = shared;
    autoplayRef.current = autoplay;
  }, [shared, autoplay]);

  useEffect(() => {
    const video = videoRef.current;
    return () => {
      clearHideTimer();
      video?.pause();
    };
  }, []);

  /* Controls fade while playing; stay up while paused or scrubbing. */
  useEffect(() => {
    clearHideTimer();
    if (playing && !scrubbing) {
      hideTimer.current = window.setTimeout(() => {
        setControlsVisible(false);
      }, 2600);
    }
    return clearHideTimer;
  }, [playing, scrubbing]);

  /* Keep element mute/speed/play state synced with the shared player. */
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = muted;
    video.playbackRate = rate;
    if (!isActive) {
      video.pause();
      return;
    }
    if (playing) {
      const result = video.play();
      if (result && typeof result.catch === "function") {
        result.catch(() => {
          /* Autoplay may be refused; the centre play control stays usable. */
        });
      }
    } else {
      video.pause();
    }
  }, [isActive, playing, muted, rate]);

  /* Carry the playback position over when this surface becomes active. */
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isActive) return;
    const startAt = sharedRef.current.timeRef.current;
    const max = Number.isFinite(video.duration) && video.duration > 0
      ? Math.max(0, video.duration - 0.05)
      : null;
    try {
      video.currentTime = max === null ? Math.max(0, startAt) : Math.min(Math.max(0, startAt), max);
    } catch {
      /* Metadata may not be ready yet; onLoadedMetadata applies it. */
    }
    setTime(startAt);
    video.muted = sharedRef.current.muted;
    video.playbackRate = sharedRef.current.rate;
  }, [isActive]);

  /* Only the active surface advances the shared timeline. */
  useEffect(() => {
    if (!isActive || !playing) return;
    let raf = 0;
    let lastPaint = 0;
    const tick = (now: number) => {
      const video = videoRef.current;
      if (video && now - lastPaint >= 100) {
        lastPaint = now;
        const next = video.currentTime;
        sharedRef.current.timeRef.current = next;
        setTime(next);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isActive, playing]);

  /* Feed autoplay: muted loop while visible, pause once scrolled away. */
  useEffect(() => {
    if (surface !== "feed" || !rootRef.current || typeof IntersectionObserver === "undefined") {
      return;
    }
    let wasVisible = false;
    const observer = new IntersectionObserver(
      (entries) => {
        const ratio = entries[0]?.intersectionRatio ?? 0;
        if (ratio >= 0.35 && !wasVisible) {
          wasVisible = true;
          if (autoplayRef.current) {
            const s = sharedRef.current;
            s.setSurface("feed");
            s.setPlaying(true);
          }
        } else if (ratio < 0.15 && wasVisible) {
          wasVisible = false;
          const s = sharedRef.current;
          if (s.surface === "feed") s.setPlaying(false);
        }
      },
      { threshold: [0, 0.15, 0.35, 0.6] },
    );
    observer.observe(rootRef.current);
    return () => observer.disconnect();
  }, [surface]);

  const togglePlay = (event?: { stopPropagation: () => void }) => {
    event?.stopPropagation();
    const s = sharedRef.current;
    s.setSurface(surface);
    s.setPlaying(!playing);
    setControlsVisible(true);
    if (!playing) showControls();
  };

  const seekTo = (next: number) => {
    const video = videoRef.current;
    const total = duration || (video && Number.isFinite(video.duration) ? video.duration : 0);
    const max = total > 0 ? total - 0.05 : next;
    const clamped = Math.min(Math.max(next, 0), Math.max(0, max));
    if (video) {
      try {
        video.currentTime = clamped;
      } catch {
        /* Ignore seeks before metadata is ready. */
      }
    }
    sharedRef.current.timeRef.current = clamped;
    setTime(clamped);
  };

  const scrubFromEvent = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const total = duration || sharedRef.current.durationRef.current;
    if (!rect.width || !total) return;
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    seekTo(ratio * total);
  };

  const toggleMute = (event: { stopPropagation: () => void }) => {
    event.stopPropagation();
    sharedRef.current.setMuted(!muted);
    showControls();
  };

  const cycleRate = (event: { stopPropagation: () => void }) => {
    event.stopPropagation();
    sharedRef.current.setRate(rate === 1 ? 1.5 : rate === 1.5 ? 2 : 1);
    showControls();
  };

  const skip = (delta: number) => (event: { stopPropagation: () => void }) => {
    event.stopPropagation();
    seekTo(time + delta);
    showControls();
  };

  const skipButton = (delta: number, label: string, Icon: typeof RotateCcw) => (
    <button
      type="button"
      aria-label={label}
      onClick={skip(delta)}
      className="relative flex h-12 w-12 items-center justify-center text-white"
    >
      <OctFrame size={44} variant="glass">
        <span className="relative flex items-center justify-center">
          <Icon size={24} strokeWidth={2} aria-hidden="true" />
          <span
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center pt-0.5 text-[9px] font-extrabold"
          >
            10
          </span>
        </span>
      </OctFrame>
    </button>
  );

  return (
    <div
      ref={rootRef}
      onClick={(event) => {
        event.stopPropagation();
        togglePlay();
      }}
      onPointerMove={showControls}
      className={`relative isolate overflow-hidden bg-black flex items-center justify-center ${
        variant === "viewer" ? "" : "rounded-2xl border border-[#2f3336]"
      } ${className}`}
      style={{
        aspectRatio: videoAspect ?? "16/9",
        maxHeight: variant === "viewer" ? undefined : "min(78svh, 680px)",
        maxWidth: "100%",
      }}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        aria-label={alt}
        playsInline
        muted={muted}
        loop
        preload="metadata"
        className="absolute inset-0 h-full w-full object-contain"
        style={{ maxHeight: variant === "viewer" ? undefined : "min(78svh, 680px)" }}
        onLoadedMetadata={(event) => {
          const video = event.currentTarget;
          const total = Number.isFinite(video.duration) ? video.duration : 0;
          setDuration(total);
          sharedRef.current.durationRef.current = total;
          if (video.videoWidth && video.videoHeight) {
            setVideoAspect(`${video.videoWidth}/${video.videoHeight}`);
          }
          video.muted = sharedRef.current.muted;
          video.playbackRate = sharedRef.current.rate;
          if (isActive) {
            const target = Math.min(
              Math.max(0, sharedRef.current.timeRef.current),
              Math.max(0, total - 0.05),
            );
            try {
              video.currentTime = target;
            } catch {
              /* Ignore */
            }
            if (sharedRef.current.playing) {
              const result = video.play();
              if (result && typeof result.catch === "function") result.catch(() => {});
            }
          }
        }}
        onCanPlay={() => {
          setVideoReady(true);
          setVideoError(false);
        }}
        onError={() => {
          setVideoReady(false);
          setVideoError(true);
        }}
        onTimeUpdate={(event) => {
          if (!isActive) return;
          const next = event.currentTarget.currentTime;
          sharedRef.current.timeRef.current = next;
          setTime(next);
        }}
      />

      {videoError ? (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center text-white"
          role="alert"
        >
          <span className="mb-2 text-sm">Video could not be loaded.</span>
          <button
            type="button"
            onClick={() => {
              setVideoReady(false);
              setVideoError(false);
            }}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white/90 hover:bg-white/10 hover:text-white transition"
          >
            <RefreshCw size={16} aria-hidden="true" />
          </button>
        </div>
      ) : !videoReady ? (
        <div
          className="absolute inset-0 flex items-center justify-center"
          aria-hidden="true"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-black/40">
            <svg
              className="h-6 w-6 text-white animate-spin"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 12a9 9 0 1 1-6.243-8.327" />
              <path d="M12 3v1m0 16v1m9-9h-1m4 0h-1" />
            </svg>
          </div>
        </div>
      ) : null}

      {/* Slim progress line while controls are faded out */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-white/25 transition-opacity duration-300 ${
          controlsShown ? "opacity-0" : "opacity-100"
        }`}
      >
        <div className="h-full bg-white" style={{ width: `${pct}%` }} />
      </div>

      {/* Centre playback controls */}
      {variant === "viewer" ? (
        <div
          className={`pointer-events-none absolute inset-0 flex items-center justify-center gap-6 transition-opacity duration-300 ${
            controlsShown ? "opacity-100" : "opacity-0"
          }`}
        >
          <div className="pointer-events-auto flex items-center gap-4">
            {skipButton(-10, "Skip back 10 seconds", RotateCcw)}
            <button
              type="button"
              aria-label={playing ? "Pause video" : "Play video"}
              onClick={togglePlay}
              className="flex h-[72px] w-[72px] items-center justify-center text-white"
            >
              <OctFrame size={64} variant="glass">
                {playing ? (
                  <Pause size={28} fill="currentColor" aria-hidden="true" />
                ) : (
                  <Play
                    size={28}
                    fill="currentColor"
                    className="ml-1"
                    aria-hidden="true"
                  />
                )}
              </OctFrame>
            </button>
            {skipButton(10, "Skip forward 10 seconds", RotateCw)}
          </div>
        </div>
      ) : !playing ? (
        <button
          type="button"
          aria-label="Play video"
          onClick={togglePlay}
          className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center text-white"
        >
          <OctFrame size={56} variant="glass">
            <Play
              size={24}
              fill="currentColor"
              className="ml-0.5"
              aria-hidden="true"
            />
          </OctFrame>
        </button>
      ) : null}

      {/* Bottom playback bar */}
      <div
        onClick={(event) => event.stopPropagation()}
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-2.5 pb-1.5 pt-6 transition-opacity duration-300 ${
          controlsShown ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div
          role="slider"
          aria-label="Seek video"
          tabIndex={0}
          aria-valuemin={0}
          aria-valuemax={Math.max(0, Math.round(duration))}
          aria-valuenow={Math.round(time)}
          aria-valuetext={`${formatVideoTime(time)} of ${formatVideoTime(duration)}`}
          className="dsm-video-slider relative flex h-5 cursor-pointer items-center outline-none"
          onPointerDown={(event) => {
            event.stopPropagation();
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            sharedRef.current.setSurface(surface);
            setScrubbing(true);
            setControlsVisible(true);
            scrubFromEvent(event);
          }}
          onPointerMove={(event) => {
            if (scrubbing) scrubFromEvent(event);
          }}
          onPointerUp={() => setScrubbing(false)}
          onPointerCancel={() => setScrubbing(false)}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") {
              event.preventDefault();
              event.stopPropagation();
              seekTo(time + 5);
            }
            if (event.key === "ArrowLeft") {
              event.preventDefault();
              event.stopPropagation();
              seekTo(time - 5);
            }
          }}
        >
          <div className="relative h-1 w-full rounded-full bg-white/30">
            <div className="h-full rounded-full bg-white" style={{ width: `${pct}%` }} />
            <span
              aria-hidden="true"
              className="absolute top-1/2 h-3 w-3 rounded-full bg-white"
              style={{ left: `${pct}%`, transform: "translate(-50%, -50%)" }}
            />
          </div>
        </div>
        <div className="flex items-center gap-1 text-white">
          <button
            type="button"
            aria-label={playing ? "Pause video" : "Play video"}
            onClick={togglePlay}
            className="flex h-10 w-10 shrink-0 items-center justify-center"
          >
            <OctFrame size={28} variant="glass">
              {playing ? (
                <Pause size={15} fill="currentColor" aria-hidden="true" />
              ) : (
                <Play size={15} fill="currentColor" className="ml-0.5" aria-hidden="true" />
              )}
            </OctFrame>
          </button>
          <span className="shrink-0 text-[12px] font-semibold tabular-nums">
            {formatVideoTime(time)} / {formatVideoTime(duration)}
          </span>
          <span className="min-w-0 flex-1" />
          {variant === "viewer" ? (
            <button
              type="button"
              aria-label={`Playback speed ${rate}x — tap to change`}
              onClick={cycleRate}
              className="flex h-10 shrink-0 items-center justify-center"
            >
              <span
                aria-hidden="true"
                className="dsm-frame dsm-frame-glass relative inline-flex h-7 items-center justify-center px-2.5"
              >
                <span className="dsm-frame-inner" />
                <span className="dsm-frame-content text-[12px] font-extrabold">
                  {rate}x
                </span>
              </span>
            </button>
          ) : null}
          <button
            type="button"
            aria-label={muted ? "Unmute video" : "Mute video"}
            onClick={toggleMute}
            className="flex h-10 w-10 shrink-0 items-center justify-center"
          >
            <OctFrame size={28} variant="glass">
              {muted ? (
                <VolumeX size={16} aria-hidden="true" />
              ) : (
                <Volume2 size={16} aria-hidden="true" />
              )}
            </OctFrame>
          </button>
          {onExpand ? (
            <button
              type="button"
              aria-label={`Expand video: ${alt}`}
              onClick={(event) => {
                event.stopPropagation();
                onExpand();
              }}
              className="flex h-10 w-10 shrink-0 items-center justify-center"
            >
              <OctFrame size={28} variant="glass">
                <Maximize2 size={14} strokeWidth={2.4} aria-hidden="true" />
              </OctFrame>
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
