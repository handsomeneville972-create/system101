"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, ImageOff } from "lucide-react";
import { cn } from "@/lib/cn";

export type OptimizedImageProps = {
  mediaId?: string | null;
  src?: string | null;
  alt?: string;
  width?: number;
  height?: number;
  kind?: "avatar" | "group_avatar" | "group_banner" | "feed" | "feed_thumbnail" | "chat" | "story" | "attachment";
  priority?: boolean;
  placeholder?: "blur" | "none";
  className?: string;
  wrapperClassName?: string;
  onError?: () => void;
};

const POSTER_BASE = "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQwIiBoZWlnaHQ9IjM2MCIgdmlld0JveD0iMCAwIDY0MCAzNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0iIzA4MDgwOCIvPjwvc3ZnPg==";

export function OptimizedImage({
  mediaId,
  src: rawSrc,
  alt = "Image",
  width,
  height,
  kind = "feed",
  priority = false,
  placeholder = "blur",
  className,
  wrapperClassName,
  onError,
}: OptimizedImageProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string | null>(rawSrc ?? null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loadingState, setLoadingState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [isInViewport, setIsInViewport] = useState(priority);
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!mediaId) {
      setSrc(rawSrc ?? null);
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
        const origin =
          typeof process !== "undefined" && process.env.NEXT_PUBLIC_MEDIA_ORIGIN
            ? String(process.env.NEXT_PUBLIC_MEDIA_ORIGIN).replace(/\/$/, "")
            : "";
        const optimizedPaths: Record<string, string> = json.optimized_paths ?? {};
        const ownerId: string | null = json.owner_id ?? null;
        const target = width ?? 720;
        const candidates: Array<[string, string]> = Object.entries(optimizedPaths).filter(
          ([, path]) => Boolean(path),
        );
        candidates.sort((a, b) => {
          const wa = Number(String(a[1]).match(/(\d+)w/)?.[1] ?? 0);
          const wb = Number(String(b[1]).match(/(\d+)w/)?.[1] ?? 0);
          return wa - wb;
        });
        const best = candidates.filter(([, path]) => {
          const w = Number(String(path).match(/(\d+)w/)?.[1] ?? 0);
          return w <= target;
        }).pop() ?? candidates[0] ?? null;
        if (!cancelled) {
          if (best) {
            const full = origin && ownerId ? `${origin}/${best[1]}` : best[1];
            setSrc(full);
          } else {
            setSrc(rawSrc ?? null);
          }
          setLoadingState("ready");
        }
      } catch {
        if (!cancelled) setSrc(rawSrc ?? null);
        if (!cancelled) setLoadingState("error");
        onError?.();
      }
    })();
    return () => { cancelled = true; };
  }, [mediaId, rawSrc, width]);

  useEffect(() => {
    if (priority) {
      setIsInViewport(true);
      return;
    }
    const el = wrapperRef.current;
    if (!el) return;
    observerRef.current = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setIsInViewport(entry.isIntersecting);
        }
      },
      { rootMargin: "300px 0px" },
    );
    observerRef.current.observe(el);
    return () => observerRef.current?.disconnect();
  }, [priority]);

  const aspect = height && width ? `${width}/${height}` : undefined;

  return (
    <div
      ref={wrapperRef}
      className={cn("ds-optimized-image relative overflow-hidden", wrapperClassName)}
      style={{ aspectRatio: aspect }}
    >
      {loadingState === "loading" && placeholder === "blur" ? (
        <div className="ds-image-placeholder flex items-center justify-center bg-[#0a0a0a]">
          <Loader2 className="h-6 w-6 animate-spin text-white" aria-label="Loading image" />
        </div>
      ) : null}
      {src && isInViewport ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          className={cn(
            "block w-full max-w-full h-auto rounded-xl bg-black object-contain",
            loaded ? "opacity-100" : "opacity-0 transition-opacity duration-400",
            failed ? "hidden" : "",
            className,
          )}
          onLoad={() => {
            setLoaded(true);
            setFailed(false);
          }}
          onError={() => {
            setFailed(true);
            setLoaded(false);
            onError?.();
          }}
        />
      ) : (
        <div
          className="ds-image-poster relative flex items-center justify-center rounded-xl bg-[#0a0a0a]"
          aria-hidden="true"
        >
          <ImageOff className="h-10 w-10 text-white/40" />
        </div>
      )}
      {failed ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0a0a0a] text-white/60 text-xs">
          <ImageOff className="h-6 w-6 mb-1" aria-hidden="true" />
          <span>Image unavailable</span>
        </div>
      ) : null}
    </div>
  );
}

export default OptimizedImage;
