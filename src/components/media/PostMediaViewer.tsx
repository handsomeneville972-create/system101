"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export type PostMediaViewerProps = {
  /** Media source URL. */
  src: string;
  /** "image" or "video". */
  kind: "image" | "video";
  /** Accessible label. */
  alt: string;
  /** Intrinsic (natural) width in px. */
  width?: number | null;
  /** Intrinsic (natural) height in px. */
  height?: number | null;
  /** Poster image for video. */
  poster?: string | null;
  /** Optional gallery urls for next/previous navigation. */
  urls?: string[];
  /** Current index within `urls`. */
  index?: number;
  /** Fired when the gallery index changes. */
  onIndex?: (next: number) => void;
  /** Fired when the viewer should close. */
  onClose: () => void;
  /** Accessible title announced to screen readers. */
  title?: string;
  /** When true, offer a native fullscreen toggle for video. */
  useNativeFullscreen?: boolean;
};

/**
 * PostMediaViewer
 *
 * Immersive expanded media viewer. Shows the original media as large as
 * reasonably possible within the available viewport, without distortion or
 * cropping, on both desktop and mobile.
 *
 *  * Dark backdrop with a close button and Escape-to-close.
 *  * Media centred, object-fit: contain, clamped to the viewport.
 *  * Video: native controls (play/pause, volume, progress, duration, speed,
 *    fullscreen) plus a close control.
 *  * Mobile: safe-area insets, orientation-change safe, swipe-down to dismiss.
 *  * Optional gallery navigation across `urls`.
 */
export function PostMediaViewer({
  src,
  kind,
  alt,
  width: intrinsicWidth,
  height: intrinsicHeight,
  poster,
  urls,
  index: indexProp = 0,
  onIndex,
  onClose,
  title = "Media",
  useNativeFullscreen = false,
}: PostMediaViewerProps) {
  const total = urls ? urls.length : 1;
  const current = urls?.[indexProp] ?? src;
  const safeIndex = total > 0 ? ((indexProp % total) + total) % total : 0;

  const closeRef = useRef<HTMLButtonElement>(null);
  const mediaRef = useRef<HTMLVideoElement>(null);
  const [touchStart, setTouchStart] = useState<{ y: number; time: number } | null>(null);
  const latest = useRef({ onClose, onIndex, index: indexProp, total });
  useEffect(() => {
    latest.current = { onClose, onIndex, index: indexProp, total };
  }, [onClose, onIndex, indexProp, total]);

  useEffect(() => {
    if (total === 0) return;
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      const state = latest.current;
      if (event.key === "Escape") {
        event.preventDefault();
        state.onClose();
      } else if (event.key === "ArrowLeft" && state.total > 1) {
        event.preventDefault();
        state.onIndex?.(((state.index - 1) % state.total + state.total) % state.total);
      } else if (event.key === "ArrowRight" && state.total > 1) {
        event.preventDefault();
        state.onIndex?.(((state.index + 1) % state.total + state.total) % state.total);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [total]);

  const toggleFullscreen = useCallback(() => {
    const el = mediaRef.current as HTMLVideoElement | null;
    const target = el?.requestFullscreen ? el : undefined;
    if (!target) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void target.requestFullscreen().catch(() => {
        /* Fullscreen may be unavailable; viewer still usable. */
      });
    }
  }, []);

  const onTouchStart = useCallback((event: React.TouchEvent) => {
    setTouchStart({ y: event.touches[0].clientY, time: Date.now() });
  }, []);
  const onTouchMove = useCallback((event: React.TouchEvent) => {
    if (!touchStart) return;
    const dy = event.touches[0].clientY - touchStart.y;
    if (dy > 30) {
      (event.currentTarget as HTMLElement).style.transform = `translateY(${Math.min(dy, 140)}px)`;
    }
  }, [touchStart]);
  const onTouchEnd = useCallback(
    (event: React.TouchEvent) => {
      (event.currentTarget as HTMLElement).style.transform = "";
      if (!touchStart) return;
      const dy = event.changedTouches[0].clientY - touchStart.y;
      const dt = Date.now() - touchStart.time;
      if (dy > 120 || (dy > 60 && dt < 300)) {
        onClose();
      }
      setTouchStart(null);
    },
    [touchStart, onClose],
  );

  const aspectRatio =
    intrinsicWidth && intrinsicHeight
      ? `${intrinsicWidth}/${intrinsicHeight}`
      : undefined;

  return (
    <div
      data-post-media-viewer
      role="dialog"
      aria-modal="true"
      aria-label={title ? `${title} — media viewer` : "Media viewer"}
      className="fixed inset-0 z-[100] flex flex-col bg-black/95 backdrop-blur-sm"
      style={{
        paddingTop: `max(12px, env(safe-area-inset-top))`,
        paddingBottom: `max(12px, env(safe-area-inset-bottom))`,
        paddingLeft: `max(12px, env(safe-area-inset-left))`,
        paddingRight: `max(12px, env(safe-area-inset-right))`,
      }}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchEnd}
    >
      <div className="flex items-center justify-between gap-2 px-2 pt-1">
        <p
          className="min-w-0 flex-1 truncate text-[13px] font-semibold text-zinc-200"
          title={title}
        >
          {title}
          {total > 1 ? ` · ${safeIndex + 1} of ${total}` : ""}
        </p>
        <button
          ref={closeRef}
          type="button"
          aria-label="Close media viewer"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white hover:bg-white/10 transition"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div
        className="relative flex-1 flex items-center justify-center overflow-hidden bg-black"
      >
        {kind === "video" ? (
          <video
            ref={mediaRef}
            src={current}
            poster={poster ?? undefined}
            controls
            playsInline
            preload="metadata"
            aria-label={alt}
            className="block max-w-full max-h-full object-contain rounded-md"
            style={{ aspectRatio }}
            onClick={(event) => event.stopPropagation()}
          />
        ) : (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={current}
              src={current}
              alt={alt ? `${alt}` : `Image ${safeIndex + 1}`}
              className="block max-w-full max-h-full object-contain rounded-md opacity-0 transition-opacity duration-400"
              style={{ aspectRatio }}
              draggable={false}
              onClick={(event) => event.stopPropagation()}
            />
          </>
        )}

        {total > 1 ? (
          <>
            <button
              type="button"
              aria-label="Previous media"
              onClick={(event) => {
                event.stopPropagation();
                onIndex?.(((safeIndex - 1) % total + total) % total);
              }}
              className="absolute left-2 top-1/2 -translate-y-1/2 z-10 flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white hover:bg-white/10 transition"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next media"
              onClick={(event) => {
                event.stopPropagation();
                onIndex?.(((safeIndex + 1) % total + total) % total);
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 z-10 flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white hover:bg-white/10 transition"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </>
        ) : null}

        {kind === "video" && useNativeFullscreen && total === 1 ? (
          <button
            type="button"
            aria-label="Toggle fullscreen"
            onClick={(event) => {
              event.stopPropagation();
              toggleFullscreen();
            }}
            className="absolute bottom-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white hover:bg-white/10 transition"
          >
            <MaximizeFull />
          </button>
        ) : null}
      </div>
    </div>
  );
}

function MaximizeFull() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 3H5a2 2 0 0 0-2 2v3" />
      <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
      <path d="M3 16v3a2 2 0 0 0 2 2h3" />
      <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
    </svg>
  );
}
