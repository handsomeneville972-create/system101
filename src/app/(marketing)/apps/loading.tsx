import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";
import { AppCardSkeleton } from "@/components/ui/skeletons";

export default function AppsLoading() {
  return (
    <LoadingRegion
      label="Loading community apps…"
      className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14"
    >
      <div className="mb-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div className="space-y-3">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-10 w-80 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <Skeleton className="h-11 w-36 rounded-full" />
      </div>
      <div className="grid gap-8 lg:grid-cols-[210px_minmax(0,1fr)]">
        <div className="space-y-3">
          <Skeleton className="h-10 w-full" />
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-7 w-full" />
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <AppCardSkeleton key={index} />
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}
