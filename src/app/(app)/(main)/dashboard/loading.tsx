import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";
import { StatCardSkeleton } from "@/components/ui/skeletons";
import { PageHeadingSkeleton } from "@/components/ui/page-skeletons";

export default function DashboardLoading() {
  return (
    <LoadingRegion label="Loading your dashboard…" className="mx-auto w-full max-w-5xl px-4 py-6 sm:py-10">
      <div className="flex flex-wrap items-center gap-4">
        <Skeleton className="h-11 w-11 shrink-0 rounded-[12px]" />
        <div className="min-w-0 flex-1">
          <PageHeadingSkeleton title="w-40" subtitle="w-64" />
        </div>
        <Skeleton className="h-10 w-32 rounded-full" />
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <StatCardSkeleton key={index} />
        ))}
      </div>
      <Skeleton className="card mt-4 min-h-[260px] w-full" />
      <Skeleton className="card mt-4 min-h-[220px] w-full" />
    </LoadingRegion>
  );
}
