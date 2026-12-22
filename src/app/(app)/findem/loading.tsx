import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";

export default function FindEmLoading() {
  return (
    <LoadingRegion label="Loading interests…" className="fm-page">
      <Skeleton className="h-3 w-24" />
      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-7 w-36" />
          <Skeleton className="h-4 w-56" />
        </div>
        <Skeleton className="h-10 w-28 rounded-full" />
      </div>
      <Skeleton className="mt-5 h-12 w-full rounded-xl" />
      <Skeleton className="mt-7 h-4 w-40" />
      <div className="mt-3 space-y-3">
        {Array.from({ length: 2 }).map((_, index) => (
          <Skeleton key={index} className="h-28 w-full rounded-2xl" />
        ))}
      </div>
      <Skeleton className="mt-8 h-4 w-32" />
      <div className="mt-3 grid grid-cols-2 gap-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-40 w-full rounded-2xl" />
        ))}
      </div>
    </LoadingRegion>
  );
}
