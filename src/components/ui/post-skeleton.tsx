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
  height = "260px",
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

const ROWS: { lines: string[]; media: boolean }[] = [
  { lines: ["w-full", "w-7/12"], media: true },
  { lines: ["w-full", "w-5/6", "w-1/2"], media: false },
  { lines: ["w-11/12", "w-2/3"], media: true },
  { lines: ["w-full", "w-3/5"], media: false },
];

/**
 * Feed post skeletons whose dimensions mirror a real `SocialPostCard`
 * (46px avatar, byline, body lines, optional media, engagement row) so
 * swapping in actual content causes no layout shift.
 */
export function PostSkeleton({
  count = 4,
  label = "Loading posts…",
  className,
}: PostSkeletonProps) {
  return (
    <div
      className={cn("flex w-full flex-col gap-4", className)}
      aria-busy="true"
    >
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }).map((_, index) => (
        <PostSkeletonRow
          key={index}
          lines={ROWS[index % ROWS.length].lines}
          media={ROWS[index % ROWS.length].media}
        />
      ))}
    </div>
  );
}

function PostSkeletonRow({
  lines,
  media,
}: {
  lines: string[];
  media: boolean;
}) {
  return (
    <div
      className="card static-card sp-feed-card relative p-4 sm:p-5"
      aria-hidden="true"
    >
      <div className="flex items-start gap-3">
        <SkeletonCircle className="h-[46px] w-[46px] shrink-0" />
        <div className="min-w-0 flex-1 pt-0.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
        <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
      </div>

      <div className="mt-3 space-y-1.5">
        {lines.map((width, index) => (
          <Skeleton key={index} className={cn("h-[15px]", width)} />
        ))}
      </div>

      {media ? <MediaSkeleton className="mt-3.5 w-full" height="260px" /> : null}

      <div className="card-stats mt-3.5 flex items-center gap-1 border-t border-[var(--line)] pt-2.5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="flex min-w-0 flex-1 items-center gap-1.5">
            <Skeleton className="h-[17px] w-[17px] shrink-0 rounded-full" />
            <Skeleton className="h-3.5 w-10" />
          </div>
        ))}
        <Skeleton className="ml-auto h-3.5 w-12 shrink-0" />
      </div>
    </div>
  );
}
