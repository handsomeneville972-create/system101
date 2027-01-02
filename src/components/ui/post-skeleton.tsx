"use client";

import { Skeleton, SkeletonCircle } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";

type MediaSkeletonProps = {
  /** Aspect ratio of the media placeholder, e.g. "16/9" or "4/3". */
  aspectRatio?: string;
  /** Fixed height for the placeholder. */
  height?: string;
  className?: string;
  /** Render a centred spinner inside the media placeholder (video-like). */
  loading?: boolean;
};

/**
 * A dimension-preserving media placeholder that mirrors an attached image or
 * video so the post box never collapses while the real media loads.
 */
export function MediaSkeleton({
  aspectRatio,
  height = "320px",
  className,
  loading = false,
}: MediaSkeletonProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-white/10 bg-black",
        className,
      )}
      style={{ height, ...(aspectRatio ? { aspectRatio } : {}) }}
    >
      <Skeleton className="h-full w-full" />
      {loading ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <SkeletonCircle
            className="h-12 w-12 shrink-0 border border-white/20 bg-black/40"
          />
        </div>
      ) : null}
    </div>
  );
}

type PostSkeletonProps = {
  /** Number of skeleton posts to render. */
  count?: number;
  /** Label announced to assistive technologies. */
  label?: string;
  className?: string;
};

/**
 * A single feed post skeleton whose dimensions mirror a real
 * `SocialPostCard` (avatar, byline, body lines, media, engagement row) so
 * swapping in actual content causes no layout shift.
 */
export function PostSkeleton({
  count = 4,
  label = "Loading posts…",
  className,
}: PostSkeletonProps) {
  return (
    <div
      className={cn("mx-auto w-full max-w-2xl space-y-3 px-4 py-6", className)}
      aria-busy="true"
    >
      <Skeleton className="h-11 w-full rounded-full" aria-hidden="true" />
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }).map((_, index) => (
        <PostSkeletonRow key={index} />
      ))}
    </div>
  );
}

function PostSkeletonRow() {
  return (
    <div
      className="card static-card sp-feed-card relative p-4 sm:p-5 space-y-3"
      aria-hidden="true"
    >
      <div className="flex items-start gap-3">
        <SkeletonCircle className="h-10 w-10 shrink-0" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-x-2">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-16" />
          </div>
          <Skeleton className="mt-1 h-3 w-full" />
          <Skeleton className="mt-1 h-3 w-5/6" />
        </div>
        <div className="relative">
          <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
        </div>
      </div>

      <div className="mt-3">
        <Skeleton className="h-[15px] w-full [overflow-wrap:anywhere]" />
        <Skeleton className="mt-1 h-3 w-7/12" />
      </div>

      <MediaSkeleton height="320px" loading />

      <div className="card-stats mt-3.5 flex items-center gap-1 border-t border-white/8 pt-2.5">
        <div className="flex gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="flex items-center gap-1.5"
              aria-hidden="true"
            >
              <Skeleton className="h-5 w-5 shrink-0" />
              <Skeleton className="h-4 w-16" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
