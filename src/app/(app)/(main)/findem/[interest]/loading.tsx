import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";

export default function InterestLoading() {
  return (
    <LoadingRegion label="Loading this interest…" className="fm-page">
      <Skeleton className="h-4 w-24" />
      <div className="mt-5 flex items-center gap-4">
        <Skeleton className="h-24 w-24" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-44" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-52" />
        </div>
      </div>
      <Skeleton className="mt-8 h-4 w-24" />
      <div className="mt-3 space-y-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-24 w-full rounded-2xl" />
        ))}
      </div>
    </LoadingRegion>
  );
}
