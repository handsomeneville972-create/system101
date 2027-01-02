"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Maximize2, Play, Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  classifyOrientation,
  sizeMedia,
  MEDIA_CONSTRAINTS,
  type MediaOrientation,
  type SizedMedia,
} from "@/lib/media-sizing";

export type PostMediaProps = {
  /** Media source URL. */
  src: string;
  /** Accessible label. */
  alt: string;
  /** "image" or "video". */
  kind: "image" | "video";
  /** Intrinsic (natural) width in px. Reserves layout space before load. */
  width?: number | null;
  /** Intrinsic (natural) height in px. */
  height?: number | null;
  /** Poster image displayed before the video is ready. */
  poster?: string | null;
  /** "compact" (feed preview) or "detail" (post page). */
  mode?: "compact" | "detail";
  /** Width of the post content column (px) used for sizing math. */
  containerWidth?: number;
  /** Fired when the user taps the expand control (compact mode only). */
  onExpand?: () => void;
  /** Show native media controls (video). */
  controls?: boolean;
  /** Start muted (required for autoplay). Defaults to true. */
  muted?: boolean;
  /** Autoplay when the media enters the viewport (muted). */
  autoplay?: boolean;
  /** Loop the video. */
  loop?: boolean;
  /** Play inline (required for autoplay on mobile Safari). */
  playsInline?: boolean;
  className?: string;
  style?: React.CSSProperties;
};

const DEFAULT_CONTAINER_WIDTH = 600;

/**
 * PostMedia
 *
 * Centralized, intelligent media rendering for post images and videos across
 * Home, Explore, profile timelines and individual post pages.
 *
 * Responsibilities:
 *  * Reserve layout space from intrinsic dimensions (no layout shift).
 *  * Classify portrait / square / landscape from actual proportions.
 *  * Apply responsive max-width / max-height constraints with object-fit: contain.
 *  * Center portrait media within the full-width post column.
 *  * Loading and error states.
 *  * Discoverable expand control (compact mode) that never hijacks playback.
 *  * Viewport-aware autoplay for video (muted, pause when scrolled away).
 */
export function PostMedia({
  src,
  alt,
  kind,
  width: intrinsicWidth,
  height: intrinsicHeight,
  poster,
  mode = "compact",
  containerWidth: containerWidthProp,
  onExpand,
  controls = false,
  muted = true,
  autoplay = false,
  loop = false,
  playsInline = true,
  className,
  style,
}: PostMediaProps) {
  const containerWidth = containerWidthProp ?? DEFAULT_CONTAINER_WIDTH;
  const containerRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLImageElement | HTMLVideoElement>(null);
  const [dimensions, setDimensions] = useState<SizedMedia | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const observerRef = useRef<IntersectionObserver | null>(null);

  const knownIntrinsic = useMemo(() => {
    if (!intrinsicWidth || !intrinsicHeight) return null;
    return { width: intrinsicWidth, height: intrinsicHeight };
  }, [intrinsicWidth, intrinsicHeight]);

  const maxHeightLimit = mode === "detail" ? 760 : MEDIA_CONSTRAINTS.desktop.maxHeightPx;

  const sized = useMemo(() => {
    if (!knownIntrinsic) return null;
    return sizeMedia({
      intrinsicWidth: knownIntrinsic.width,
      intrinsicHeight: knownIntrinsic.height,
      availableWidth: containerWidth,
      maxHeight: maxHeightLimit,
    });
  }, [knownIntrinsic, containerWidth, maxHeightLimit]);

  const orientation: MediaOrientation =
    dimensions?.orientation ??
    sized?.orientation ??
    (knownIntrinsic
      ? classifyOrientation(knownIntrinsic.width, knownIntrinsic.height)
      : "landscape");
  const aspectRatio = dimensions?.aspectRatio ?? sized?.aspectRatio;

  const maxHeightCss = mode === "detail" ? "min(86dvh, 760px)" : undefined;

  // Viewport-aware autoplay: play (muted) when visible, pause when scrolled away.
  useEffect(() => {
    if (kind !== "video") return undefined;
    const el = mediaRef.current as HTMLVideoElement | null;
    const root = containerRef.current;
    if (!root || !autoplay || !el) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const next = entries.some((entry) => entry.isIntersecting);
        setIsVisible(next);
        if (next) {
          void el.play().catch(() => {
            /* Autoplay can be blocked by the browser; controls remain usable. */
          });
        } else if (!controls) {
          el.pause();
        }
      },
      { rootMargin: "200px 0px", threshold: [0, 0.1, 0.3] },
    );
    observer.observe(root);
    observerRef.current = observer;

    const onVisibilityChange = () => {
      if (document.hidden && !controls) el.pause();
    };
    window.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      observer.disconnect();
      window.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [autoplay, controls, kind]);

  const handleLoaded = useCallback(
    (el: HTMLImageElement | HTMLVideoElement) => {
      const naturalW =
        kind === "video"
          ? (el as HTMLVideoElement).videoWidth
          : (el as HTMLImageElement).naturalWidth;
      const naturalH =
        kind === "video"
          ? (el as HTMLVideoElement).videoHeight
          : (el as HTMLImageElement).naturalHeight;
      if (naturalW && naturalH && (!intrinsicWidth || !intrinsicHeight)) {
        setDimensions(
          sizeMedia({
            intrinsicWidth: naturalW,
            intrinsicHeight: naturalH,
            availableWidth: containerWidth,
            maxHeight: maxHeightLimit,
          }),
        );
      }
      setLoaded(true);
    },
    [kind, intrinsicWidth, intrinsicHeight, containerWidth, maxHeightLimit],
  );

  const handleError = useCallback(() => {
    setError(true);
    setLoaded(true);
  }, []);

  const mediaStyle: React.CSSProperties = {
    ...(aspectRatio ? { aspectRatio } : {}),
    ...(maxHeightCss ? { maxHeight: maxHeightCss } : {}),
  };

  const isVideo = kind === "video";
  const showExpand = mode === "compact" && Boolean(onExpand) && !error;
  const mediaClasses = cn(
    "ds-post-media__media block max-w-full h-auto object-contain",
    error ? "hidden" : "",
    className,
  );

  const stopPropagation = (event: React.SyntheticEvent) => {
    event.stopPropagation();
  };

  return (
    <div
      ref={containerRef}
      data-orientation={orientation}
      data-mode={mode}
      data-kind={kind}
      className={cn(
        "ds-post-media relative w-full flex items-center justify-center overflow-hidden",
        mode === "compact" ? "ds-post-media--compact" : "ds-post-media--detail",
        `ds-post-media--${orientation}`,
        className,
      )}
      style={style}
    >
      {!loaded && !error && !poster ? (
        <div
          className="ds-post-media-placeholder absolute inset-0 flex items-center justify-center bg-[#0a0a0a]"
          style={{ aspectRatio }}
        >
          <Loader2 className="h-6 w-6 animate-spin text-white" aria-label="Loading media" />
        </div>
      ) : null}

      {kind === "image" ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={(node) => {
              mediaRef.current = node;
            }}
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            draggable={false}
            style={mediaStyle}
            className={cn(
              mediaClasses,
              loaded ? "opacity-100" : "opacity-0 transition-opacity duration-400",
            )}
            onLoad={(event) => {
              handleLoaded(event.currentTarget);
              setLoaded(true);
            }}
            onError={handleError}
          />
        </>
      ) : (
        <video
          ref={(node) => {
            mediaRef.current = node;
            if (!loaded && node) {
              node.addEventListener("loadedmetadata", () => {
                handleLoaded(node as HTMLVideoElement);
              });
            }
          }}
          src={src}
          poster={poster ?? undefined}
          muted={muted}
          loop={loop}
          playsInline={playsInline}
          preload="metadata"
          style={mediaStyle}
          className={cn(
            mediaClasses,
            loaded && !error ? "opacity-100" : "opacity-0 transition-opacity duration-400",
          )}
          onClick={stopPropagation}
          onDoubleClick={stopPropagation}
          onLoadedData={() => setLoaded(true)}
          onError={handleError}
        />
      )}

      {!controls && isVideo && loaded && !error && (
        <button
          type="button"
          aria-label={isVisible && autoplay ? "Pause video" : "Play video"}
          onClick={(event) => {
            stopPropagation(event);
            const el = mediaRef.current as HTMLVideoElement | null;
            if (!el) return;
            if (el.paused) void el.play().catch(() => {});
            else el.pause();
          }}
          className="ds-post-media-play absolute inset-0 flex items-center justify-center bg-black/40 hover:bg-black/60 transition"
        >
          <Play size={32} fill="currentColor" aria-hidden="true" className="ml-1" />
        </button>
      )}

      {poster && isVideo && !loaded && !error && (
        <div
          className="ds-post-media-poster absolute inset-0 flex items-center justify-center bg-black"
          style={{ aspectRatio }}
          onClick={stopPropagation}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={poster}
            alt={alt}
            className="block h-full w-full object-cover"
            loading="lazy"
          />
          <Play size={40} fill="currentColor" className="text-white/90" />
        </div>
      )}

      {showExpand && (
        <button
          type="button"
          aria-label={`Expand ${kind}: ${alt}`}
          onClick={(event) => {
            stopPropagation(event);
            onExpand?.();
          }}
          className="ds-post-media-expand absolute bottom-2 right-2 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white hover:bg-white/10 transition"
        >
          <Maximize2 size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      )}

      {error && (
        <div className="ds-post-media-error absolute inset-0 flex flex-col items-center justify-center bg-[#0a0a0a] text-white/60 text-xs">
          <span>Media unavailable</span>
        </div>
      )}
    </div>
  );
}
