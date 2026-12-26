import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";
import { StatCardSkeleton } from "@/components/ui/skeletons";
import { PageHeadingSkeleton } from "@/components/ui/page-skeletons";

export default function DashboardLoading() {
  return (
    <LoadingRegion label="Loading your dashboard…" className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
      <PageHeadingSkeleton title="w-40" subtitle="w-64" action />
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <StatCardSkeleton key={index} />
        ))}
      </div>
      <Skeleton className="card mt-4 min-h-[260px] w-full" />
      <Skeleton className="card mt-4 min-h-[220px] w-full" />
    </LoadingRegion>
  );
}
