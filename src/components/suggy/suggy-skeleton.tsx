import { Skeleton, SkeletonOctagon } from "@/components/ui/skeleton";

/** Compact skeleton row shown at the bottom while the next page loads. */
export function SuggyInlineRowSkeleton() {
  return (
    <div className="sg-skel-row sg-skel-inline" aria-hidden="true">
      <div className="sg-skel-rail">
        <SkeletonOctagon className="h-11 w-11" />
        <span className="sg-skel-thread" />
      </div>
      <div className="sg-skel-main">
        <div className="sg-skel-line-head">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
        <Skeleton className="h-3 w-44" />
        <Skeleton className="mt-3.5 h-4 w-3/4" />
        <Skeleton className="mt-2.5 h-3 w-full" />
        <Skeleton className="mt-2 h-3 w-10/12" />
      </div>
    </div>
  );
}

/** Charcoal timeline-row skeletons shown while the Suggy page loads. */
export function SuggyTimelineSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="sg-page sg-skel" aria-hidden="true">
      <div className="sg-skel-head">
        <div className="sg-skel-bar">
          <SkeletonOctagon className="h-9 w-9" />
          <Skeleton className="h-5 w-20" />
          <Skeleton className="ml-auto h-10 w-10 rounded-full" />
        </div>
        <Skeleton className="sg-skel-sub" />
        <div className="sg-skel-tabs">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-4 flex-1" />
          ))}
        </div>
        <div className="sg-skel-composer">
          <SkeletonOctagon className="h-9 w-9" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-10 w-24 rounded-full" />
        </div>
      </div>

      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="sg-skel-row">
          <div className="sg-skel-rail">
            <SkeletonOctagon className="h-11 w-11" />
            <span className="sg-skel-thread" />
          </div>
          <div className="sg-skel-main">
            <div className="sg-skel-line-head">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="ml-auto h-6 w-6 rounded-full" />
            </div>
            <Skeleton className="h-3 w-52" />
            <Skeleton className="mt-3.5 h-4 w-4/5" />
            <Skeleton className="mt-2.5 h-3 w-full" />
            <Skeleton className="mt-2 h-3 w-11/12" />
            {index % 2 === 0 ? (
              <Skeleton className="mt-3 aspect-[16/10] w-full rounded-2xl" />
            ) : null}
            <div className="sg-skel-actions">
              <Skeleton className="h-9 w-28 rounded-full" />
              <Skeleton className="h-6 w-10 rounded-full" />
              <Skeleton className="h-6 w-6 rounded-full" />
              <Skeleton className="h-6 w-6 rounded-full" />
              <Skeleton className="h-6 w-12 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
