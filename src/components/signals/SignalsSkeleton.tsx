import { Skeleton, SkeletonOctagon } from "@/components/ui/skeleton";

export function SignalsInlineSkeleton() {
  return (
    <div className="sgl-skel-row sgl-skel-inline" aria-hidden="true">
      <div className="sgl-skel-rail">
        <SkeletonOctagon className="h-11 w-11" />
      </div>
      <div className="sgl-skel-main">
        <div className="sgl-skel-headline">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-3 w-16" />
        </div>
        <Skeleton className="mt-3 h-4 w-4/5" />
        <Skeleton className="mt-2 h-3 w-full" />
        <Skeleton className="mt-2 h-3 w-11/12" />
        <div className="sgl-skel-actions">
          <Skeleton className="h-8 w-24 rounded-full" />
          <Skeleton className="h-6 w-10 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="ml-auto h-6 w-12 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function SignalsTimelineSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="sgl-page sgl-skel" aria-hidden="true">
      <div className="sgl-skel-header">
        <div className="sgl-skel-title-row">
          <div>
            <Skeleton className="h-5 w-24" />
            <Skeleton className="mt-2 h-3 w-52" />
          </div>
          <div className="sgl-skel-header-actions">
            <Skeleton className="h-10 w-10 rounded-full" />
            <SkeletonOctagon className="h-9 w-9" />
          </div>
        </div>
        <div className="sgl-skel-tabs">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-4 flex-1" />
          ))}
        </div>
        <div className="sgl-skel-composer">
          <SkeletonOctagon className="h-9 w-9" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-9 w-24 rounded-full" />
        </div>
      </div>

      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="sgl-skel-row">
          <div className="sgl-skel-rail">
            <SkeletonOctagon className="h-11 w-11" />
          </div>
          <div className="sgl-skel-main">
            <div className="sgl-skel-headline">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-4 w-12 rounded-full" />
              <Skeleton className="ml-auto h-7 w-7 rounded-full" />
            </div>
            <Skeleton className="mt-3 h-4 w-4/5" />
            <Skeleton className="mt-2.5 h-3 w-full" />
            <Skeleton className="mt-2 h-3 w-10/12" />
            {index % 2 === 0 ? (
              <Skeleton className="mt-3 aspect-[16/10] w-full rounded-2xl" />
            ) : null}
            <div className="sgl-skel-actions">
              <Skeleton className="h-8 w-24 rounded-full" />
              <Skeleton className="h-6 w-10 rounded-full" />
              <Skeleton className="h-6 w-16 rounded-full" />
              <Skeleton className="ml-auto h-6 w-12 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
