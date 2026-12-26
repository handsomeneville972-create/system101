import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";
import { EbookCardSkeleton } from "@/components/ui/skeletons";

export default function EbookuLoading() {
  return (
    <LoadingRegion
      label="Loading books…"
      className="mx-auto w-full max-w-2xl px-3 py-3 sm:px-4"
    >
      <Skeleton className="h-[210px] w-full rounded-[22px]" />
      <div className="mt-3 flex gap-2 overflow-hidden">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-7 w-20 shrink-0 rounded-full" />
        ))}
      </div>
      <div className="mt-5 space-y-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-3 w-40" />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <EbookCardSkeleton key={index} />
        ))}
      </div>
    </LoadingRegion>
  );
}
