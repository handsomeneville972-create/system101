"use client";

import { useCallback, useState } from "react";
import { cn } from "@/lib/cn";

type VideoLoadingIndicatorProps = {
  src: string;
  alt: string;
  className?: string;
  /** Maximum height of the video container. */
  maxHeight?: string;
  /** Whether the video should attempt to autoplay (muted). */
  autoPlay?: boolean;
  /** Whether the video should loop. */
  loop?: boolean;
  /** Whether the video should start muted. */
  muted?: boolean;
  /** Show native media controls. */
  controls?: boolean;
  /** Optional visible retry label. */
  retryLabel?: string;
  onReady?: () => void;
  onError?: () => void;
  onPlay?: () => void;
  onPause?: () => void;
};

/**
 * A video container that renders immediately with its intended dimensions,
 * shows a dark placeholder and a centred spinner while the video prepares,
 * then cross-fades to the actual video once it is ready for playback.
 *
 * A separate buffering state is tracked during playback so the spinner can
 * reappear without being confused with the initial load. Errors surface a
 * discreet retry control instead of leaving a spinner running forever.
 */
export function VideoLoadingIndicator({
  src,
  alt,
  className,
  maxHeight,
  autoPlay = false,
  loop = false,
  muted = true,
  controls = false,
  retryLabel = "Retry",
  onReady,
  onError,
  onPlay,
  onPause,
}: VideoLoadingIndicatorProps) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [buffering, setBuffering] = useState(false);

  const handleCanPlay = useCallback(() => {
    setStatus("ready");
    setBuffering(false);
    onReady?.();
  }, [onReady]);

  const handleWaiting = useCallback(() => {
    // Only treat waiting as buffering once the initial load is done.
    if (status === "ready") setBuffering(true);
  }, [status]);

  const handlePlaying = useCallback(() => {
    setBuffering(false);
    onPlay?.();
  }, [onPlay]);

  const handlePause = useCallback(() => {
    onPause?.();
  }, [onPause]);

  const handleError = useCallback(() => {
    setStatus("error");
    setBuffering(false);
    onError?.();
  }, [onError]);

  const retry = useCallback(() => {
    setStatus("loading");
    setBuffering(false);
  }, []);

  const showSpinner = status === "loading" || buffering;

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden bg-black border border-white/10 rounded-2xl",
        className,
      )}
      style={{ maxHeight }}
    >
      <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
        {/* Dark media placeholder that holds the container's dimensions. */}
        <div className="absolute inset-0 bg-black/60" />
        {showSpinner ? (
          <div
            className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-black/40"
          >
            <svg
              className="h-6 w-6 text-white animate-spin"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 12a9 9 0 1 1-6.243-8.327" />
              <path d="M12 3v1m0 16v1m9-9h-1m4 0h-1" />
            </svg>
            {status === "error" ? (
              <button
                type="button"
                onClick={retry}
                aria-label={retryLabel}
                className="absolute inset-0 flex items-center justify-center"
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M1 4v6h6" />
                  <path d="M23 4v-6h-6" />
                  <path d="M20 4.93A10 10 0 0 1 19.54 16M4 19.07A10 10 0 0 1 4.46 8" />
                </svg>
                <span className="sr-only">{retryLabel}</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      <video
        src={src}
        preload="metadata"
        playsInline
        muted={muted}
        loop={loop}
        autoPlay={autoPlay}
        controls={controls}
        aria-label={alt}
        className="absolute inset-0 h-full w-full object-contain opacity-0 transition-opacity duration-400"
        style={{ opacity: status === "ready" ? 1 : 0 }}
        onCanPlay={handleCanPlay}
        onWaiting={handleWaiting}
        onPlaying={handlePlaying}
        onPause={handlePause}
        onError={handleError}
      />
    </div>
  );
}
