import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";

export default function AppsLoading() {
  return (
    <LoadingRegion label="Loading apps?" className="mx-auto w-full max-w-[1180px] px-4 py-4">
      <Skeleton className="h-8 w-40" />
      <div className="mt-3 flex gap-2">
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className="h-7 w-20 rounded-full" />
        ))}
      </div>
      <Skeleton className="mt-4 h-[170px] w-full rounded-2xl" />
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-[220px] w-full rounded-2xl" />
        ))}
      </div>
    </LoadingRegion>
  );
}
