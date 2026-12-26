import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";
import { TextCardSkeleton } from "@/components/ui/page-skeletons";

export default function EbookDetailLoading() {
  return (
    <LoadingRegion label="Loading book…" className="mx-auto w-full max-w-2xl px-3 py-3 sm:px-4">
      <Skeleton className="h-3 w-20" />
      <div className="card mt-3 p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-[150px_minmax(0,1fr)]">
          <Skeleton className="mx-auto aspect-[2/3] w-32 shrink-0 rounded-xl sm:mx-0 sm:w-full" />
          <div className="min-w-0 space-y-2">
            <Skeleton className="h-4 w-24 rounded-full" />
            <Skeleton className="h-7 w-4/5" />
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-3 w-40" />
            <Skeleton className="mt-3 h-10 w-36 rounded-full" />
          </div>
        </div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <TextCardSkeleton rows={3} />
        <TextCardSkeleton rows={3} />
      </div>
      <div className="card mt-3 p-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="mt-3 h-9 w-full rounded-md" />
        <Skeleton className="mt-4 h-3 w-full" />
        <Skeleton className="h-3 w-4/5" />
      </div>
    </LoadingRegion>
  );
}
