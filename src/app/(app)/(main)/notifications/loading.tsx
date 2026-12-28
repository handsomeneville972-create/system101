import { LoadingRegion, Skeleton, SkeletonOctagon } from "@/components/ui/skeleton";

export default function NotificationsLoading() {
  return (
    <LoadingRegion label="Loading your inbox…" className="ib-page">
      <div className="ib-head" aria-hidden="true">
        <div className="ib-head-row">
          <Skeleton className="h-11 w-11 rounded-full" />
          <div className="flex gap-1">
            <Skeleton className="h-11 w-11 rounded-full" />
            <Skeleton className="h-11 w-11 rounded-full" />
          </div>
        </div>
        <Skeleton className="mt-2 h-8 w-28" />
        <Skeleton className="mt-3 h-4 w-40" />
        <Skeleton className="mt-5 h-11 w-full rounded-full" />
        <div className="mt-3.5 flex gap-2">
          <Skeleton className="h-9 w-24 rounded-full" />
          <Skeleton className="h-9 w-20 rounded-full" />
          <Skeleton className="h-9 w-20 rounded-full" />
        </div>
      </div>
      <div className="ib-main" aria-hidden="true">
        <Skeleton className="mb-2 h-3 w-16" />
        {[0, 1, 2].map((index) => (
          <div key={index} className="ib-skeleton-card">
            <SkeletonOctagon className="h-11 w-11 shrink-0" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-3/4" />
            </div>
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}
