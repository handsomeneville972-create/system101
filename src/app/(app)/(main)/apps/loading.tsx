import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";
import { AppCardSkeleton } from "@/components/ui/skeletons";

export default function AppsLoading() {
  return (
    <LoadingRegion
      label="Loading apps…"
      className="mx-auto flex h-full min-h-0 w-full min-w-0 max-w-[1180px] flex-1 flex-col px-3 pb-4 pt-3 md:px-0 lg:py-4"
    >
      <div className="flex shrink-0 flex-wrap items-center gap-3 px-1" aria-hidden="true">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="ml-auto h-9 w-28 rounded-full" />
      </div>
      <div
        className="flex shrink-0 gap-1 overflow-x-auto px-1 pb-1.5 pt-2"
        aria-hidden="true"
      >
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-9 w-24 shrink-0 rounded-full" />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2 px-1" aria-hidden="true">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-8 w-24 rounded-full" />
        ))}
      </div>
      <div
        className="mt-3 grid gap-3 p-1 sm:grid-cols-2 xl:grid-cols-3"
        aria-hidden="true"
      >
        {Array.from({ length: 6 }).map((_, index) => (
          <AppCardSkeleton key={index} />
        ))}
      </div>
    </LoadingRegion>
  );
}
