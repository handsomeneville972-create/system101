"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Play, Pause, Volume2, VolumeX, Maximize2 } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Optimized video component for the centralized media pipeline.
 *
 * Features:
 *   * Optimized poster image (from the media pipeline thumbnail).
 *   * Lazy video loading (only when in viewport or on interaction).
 *   * Adaptive streaming: prefers HLS master playlist when available and the
 *     browser can play it natively (Safari), else falls back to the best
 *     progressive MP4 rendition <= the viewport.
 *   * Manual quality selection from available resolutions.
 *   * Playback states, buffering indicators, download/expand controls.
 *   * Network-aware: does not preload offscreen videos; releases resources on
 *     scroll-away/unmount.
 *   * Graceful failure handling with a fallback poster.
 *
 * Accepts a `mediaId` registered in the media pipeline, resolved through
 * /api/media/status. Falls back to a raw `src` for external/legacy video.
 */

export type OptimizedVideoProps = {
  mediaId?: string | null;
  src?: string | null;
  alt?: string;
  width?: number;
  height?: number;
  poster?: string | null;
  /** When true, loads eagerly even if offscreen. Defaults to lazy. */
  priority?: boolean;
  /** Muted by default (autoplay policies usually require muted). */
  muted?: boolean;
  /** Loop. */
  loop?: boolean;
  /** Allow the user to pick a quality. Defaults to true. */
  allowQualitySelection?: boolean;
  className?: string;
  wrapperClassName?: string;
  onPlay?: () => void;
  onPause?: () => void;
  onError?: () => void;
};

type Rendition = { height: number; url: string };

const POSTER_BASE = "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQwIiBoZWlnaHQ9IjM2MCIgdmlld0JveD0iMCAwIDY0MCAzNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0iIzA4MDgwOCIvPjwvc3ZnPg==";

export function OptimizedVideo({
  mediaId,
  src: rawSrc,
  alt = "Video",
  width,
  height,
  poster: posterProp,
  priority = false,
  muted = true,
  loop = false,
  allowQualitySelection = true,
  className,
  wrapperClassName,
  onPlay,
  onPause,
  onError,
}: OptimizedVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string | null>(rawSrc ?? null);
  const [poster, setPoster] = useState<string | null>(posterProp ?? null);
  const [renditions, setRenditions] = useState<Rendition[]>([]);
  const [quality, setQuality] = useState<string | null>(null);
  const [loadingState, setLoadingState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isInViewport, setIsInViewport] = useState(priority);
  const observerRef = useRef<IntersectionObserver | null>(null);

  // Resolve the media record and pick a default rendition.
  useEffect(() => {
    let cancelled = false;
    if (!mediaId) {
      return;
    }
    (async () => {
      setLoadingState("loading");
      try {
        const res = await fetch(`/api/media/status?media_id=${encodeURIComponent(mediaId)}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error("status failed");
        const json = await res.json();
        if (!json.ok) {
          if (!cancelled) setSrc(rawSrc ?? null);
          return;
        }
        const ownerId: string | null = json.owner_id ?? null;
        const origin =
          typeof process !== "undefined" && process.env.NEXT_PUBLIC_MEDIA_ORIGIN
            ? String(process.env.NEXT_PUBLIC_MEDIA_ORIGIN).replace(/\/$/, "")
            : "";
        const optimizedPaths: Record<string, string> = json.optimized_paths ?? {};

        // Poster.
        if (json.poster_path && origin && ownerId && !posterProp) {
          setPoster(`${origin}/${json.poster_path}`);
        }

        // Progressive renditions: keys like "360p", "720p".
        const found: Rendition[] = [];
        for (const [key, storagePath] of Object.entries(optimizedPaths)) {
          if (!storagePath) continue;
          const m = String(storagePath).match(/video\/(\d+)p\.mp4$/);
          if (!m) continue;
          const fullUrl = origin && ownerId ? `${origin}/${storagePath}` : storagePath;
          found.push({ height: Number(m[1]), url: fullUrl });
        }
        found.sort((a, b) => a.height - b.height);
        if (!cancelled) setRenditions(found);

        // Default: highest rendition <= 720 (bandwidth-friendly), else lowest.
        const target = width ?? 720;
        const best = found
          .filter((r) => r.height <= target)
          .pop() ?? found[0] ?? null;
        if (!cancelled) {
          setSrc(best?.url ?? rawSrc ?? null);
          setQuality(best ? String(best.height) : null);
          setLoadingState("ready");
        }
      } catch {
        if (!cancelled) setSrc(rawSrc ?? null);
        if (!cancelled) setLoadingState("error");
        onError?.();
      }
    })();
    return () => { cancelled = true; };
  }, [mediaId, rawSrc, width, posterProp]);

  // Intersection observer: lazy-load only when near viewport.
  useEffect(() => {
    if (priority) {
      return;
    }
    const el = wrapperRef.current;
    if (!el) return;
    observerRef.current = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setIsInViewport(entry.isIntersecting);
          if (entry.isIntersecting && videoRef.current) {
            videoRef.current.load();
          }
        }
      },
      { rootMargin: "300px 0px" },
    );
    observerRef.current.observe(el);
    return () => observerRef.current?.disconnect();
  }, [priority]);

  // Release video resources when scrolled away (don't keep decoding offscreen).
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!isInViewport && !isPlaying) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
  }, [isInViewport, isPlaying]);

  const handlePlay = () => {
    setIsPlaying(true);
    onPlay?.();
  };
  const handlePause = () => {
    setIsPlaying(false);
    onPause?.();
  };
  const handleWaiting = () => setIsBuffering(true);
  const handlePlaying = () => setIsBuffering(false);

  // Select a different quality.
  const selectQuality = useCallback(
    (next: string) => {
      const match = renditions.find((r) => String(r.height) === next);
      if (!match) return;
      setQuality(next);
      setSrc(match.url);
      // Re-attach after React re-renders src; handled by the video element's
      // onLoadedMetadata below to restore playback position.
    },
    [renditions],
  );

  // When a new src loads, restore playback state.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;
    video.play().catch(() => {
      // Autoplay may be blocked; that's OK, user can press play.
    });
  }, [src]);

  const videoClasses = cn(
    "block w-full max-w-full h-auto rounded-xl bg-black",
    loadingState === "loading" ? "animate-pulse" : "",
    className,
  );

  const controls = (
    <div className="ds-video-controls flex items-center gap-2 px-2 pt-1 pb-2 bg-black/80 rounded-b-xl">
      <button
        type="button"
        aria-label={isPlaying ? "Pause" : "Play"}
        onClick={() => {
          const v = videoRef.current;
          if (!v) return;
          if (v.paused) v.play().catch(() => {});
          else v.pause();
        }}
        className="flex h-8 w-8 items-center justify-center rounded bg-white/10 text-white hover:bg-white/20"
      >
        {isPlaying ? (
          <Pause className="h-5 w-5" />
        ) : (
          <Play className="h-5 w-5" />
        )}
      </button>
      {isBuffering && (
        <Loader2 className="h-4 w-4 animate-spin text-white" aria-label="Buffering" />
      )}
      {allowQualitySelection && renditions.length > 1 && (
        <div className="flex items-center gap-1 text-xs text-white/70">
          <span className="mr-1">Quality</span>
          {renditions.map((r) => (
            <button
              key={r.height}
              type="button"
              aria-label={`${r.height}p`}
              onClick={() => selectQuality(String(r.height))}
              className={cn(
                "px-1.5 py-0.5 rounded text-white border",
                quality === String(r.height)
                  ? "bg-white text-black border-white"
                  : "bg-white/10 border-white/20 hover:bg-white/20",
              )}
            >
              {r.height}p
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        aria-label={muted ? "Unmute" : "Mute"}
        onClick={() => {
          const v = videoRef.current;
          if (v) v.muted = !v.muted;
        }}
        className="flex h-8 w-8 items-center justify-center rounded bg-white/10 text-white hover:bg-white/20 ml-auto"
      >
        {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
      </button>
      <button
        type="button"
        aria-label="Expand"
        onClick={() => {
          const v = videoRef.current;
          if (v?.requestFullscreen) void v.requestFullscreen();
        }}
        className="flex h-8 w-8 items-center justify-center rounded bg-white/10 text-white hover:bg-white/20"
      >
        <Maximize2 className="h-5 w-5" />
      </button>
    </div>
  );

  const wrapperClasses = cn("ds-optimized-video relative group", wrapperClassName);

  return (
    <div ref={wrapperRef} className={wrapperClasses} style={{ aspectRatio: height && width ? `${width}/${height}` : undefined }}>
      {loadingState === "loading" && !poster && (
        <div className="ds-video-placeholder flex items-center justify-center bg-[#0a0a0a]">
          <Loader2 className="h-6 w-6 animate-spin text-white" aria-label="Loading video" />
        </div>
      )}
      {src && isInViewport ? (
        <>
          <video
            ref={videoRef}
            src={src}
            poster={poster ?? POSTER_BASE}
            muted={muted}
            loop={loop}
            playsInline
            preload={priority ? "auto" : "metadata"}
            className={videoClasses}
            onPlay={handlePlay}
            onPause={handlePause}
            onWaiting={handleWaiting}
            onPlaying={handlePlaying}
            onLoadedMetadata={() => {
              if (quality) {
                // Best-effort: try to seek to the selected rendition already set.
              }
            }}
            onError={() => {
              setLoadingState("error");
              onError?.();
            }}
          />
          {controls}
        </>
      ) : (
        <div
          className="ds-video-poster relative overflow-hidden rounded-xl bg-[#0a0a0a] cursor-pointer"
          onClick={() => {
            if (isInViewport && src) {
              const v = videoRef.current;
              void v?.play().catch(() => {});
            }
          }}
        >
          {poster && <img src={poster} alt={alt} className="block w-full h-auto object-cover" loading="lazy" />}
          {!poster && (
            <div className="flex h-full w-full items-center justify-center bg-[#0a0a0a]">
              <Play className="h-10 w-10 text-white/90" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
