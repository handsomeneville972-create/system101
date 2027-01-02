"use client";

import { useCallback, useState } from "react";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/cn";

type ImageLoadingPlaceholderProps = {
  src: string;
  alt: string;
  className?: string;
  /** CSS aspect-ratio value, e.g. "16/9" or "4/3". Falls back to natural ratio. */
  aspectRatio?: string;
  /** Maximum height for the placeholder container. */
  maxHeight?: string;
  /** Optional visible retry label. */
  retryLabel?: string;
  onLoad?: () => void;
  onError?: () => void;
};

/**
 * An image that renders a dimension-preserving placeholder while it loads,
 * cross-fades into the actual image, and offers a discreet retry on failure.
 * Loads independently of any parent post.
 */
export function ImageLoadingPlaceholder({
  src,
  alt,
  className,
  aspectRatio,
  maxHeight,
  retryLabel = "Retry",
  onLoad,
  onError,
}: ImageLoadingPlaceholderProps) {
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");

  const handleLoad = useCallback(() => {
    setStatus("loaded");
    onLoad?.();
  }, [onLoad]);

  const handleError = useCallback(() => {
    setStatus("error");
    onError?.();
  }, [onError]);

  const retry = useCallback(() => {
    setStatus("loading");
  }, []);

  const containerStyle = aspectRatio ? { aspectRatio } : undefined;

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden bg-[#0a0a0a] border border-white/10",
        className,
      )}
      style={{ maxHeight, ...(containerStyle ? { aspectRatio } : {}) }}
    >
      {/* Placeholder preserved for the entire load lifecycle so the box never
         collapses or shifts. */}
      <div
        className="absolute inset-0 flex items-center justify-center"
        aria-hidden="true"
      >
        <div className="ds-skeleton h-full w-full rounded-xl" />
      </div>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        draggable={false}
        className={cn(
          "absolute inset-0 h-full w-full object-contain rounded-xl opacity-0 transition-opacity duration-400",
          status === "loaded" ? "opacity-100" : "",
        )}
        onLoad={handleLoad}
        onError={handleError}
      />

      {status === "error" ? (
        <button
          type="button"
          onClick={retry}
          aria-label={retryLabel}
          className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/60 px-2 text-white/90 hover:bg-white/10 hover:text-white transition"
        >
          <RefreshCw size={16} aria-hidden="true" />
          <span className="sr-only">{retryLabel}</span>
        </button>
      ) : null}
    </div>
  );
}
