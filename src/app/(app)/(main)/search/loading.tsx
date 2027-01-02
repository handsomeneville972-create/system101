import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";
import { PostSkeleton } from "@/components/ui/post-skeleton";

export default function SearchLoading() {
  return (
    <LoadingRegion
      label="Loading search"
      className="min-h-screen w-full bg-black pb-24 md:pb-10"
    >
      <header className="sticky top-0 z-30 border-b border-neutral-800 bg-black/90 px-4 pb-3 pt-3 backdrop-blur-xl">
        <div aria-hidden="true">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="mt-2.5 h-11 w-full rounded-full" />
          <div className="mt-3 grid grid-cols-3 gap-1 rounded-full border border-white/10 bg-[#0a0a0c] p-1">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-[38px] rounded-full" />
            ))}
          </div>
        </div>
      </header>
      <div className="p-3 sm:p-4">
        <PostSkeleton count={3} label="Loading search" />
      </div>
    </LoadingRegion>
  );
}
