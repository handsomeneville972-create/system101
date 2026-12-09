import { LoadingRegion, Skeleton, SkeletonOctagon } from "@/components/ui/skeleton";

export default function ChatLoading() {
  return (
    <LoadingRegion
      label="Loading chat…"
      className="flex h-[calc(100dvh-3.5rem)] flex-col bg-[#0F0F0F] md:h-dvh"
    >
      <div className="flex h-14 shrink-0 items-center gap-2 border-b border-[#1E1E1E] bg-[#0F0F0F]/85 px-2 backdrop-blur-xl sm:px-4">
        <Skeleton className="h-9 w-9 rounded-full" />
        <SkeletonOctagon className="h-[38px] w-[38px]" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-4 w-32 rounded-full" />
        </div>
        <Skeleton className="h-9 w-9 rounded-full" />
        <Skeleton className="h-9 w-9 rounded-full" />
      </div>

      <div className="flex-1 space-y-5 overflow-hidden px-3 py-5 sm:px-6">
        <div className="mx-auto w-full max-w-3xl space-y-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-px flex-1" />
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-px flex-1" />
          </div>
          {[
            { own: false, width: "w-56", lines: 2 },
            { own: false, width: "w-72", lines: 1 },
            { own: true, width: "w-48", lines: 2 },
            { own: false, width: "w-64", lines: 1 },
            { own: true, width: "w-80", lines: 1 },
          ].map((row, index) => (
            <div
              key={index}
              className={row.own ? "flex justify-end" : "flex justify-start gap-2"}
            >
              {!row.own && <SkeletonOctagon className="mt-0.5 h-[34px] w-[34px]" />}
              <div className={`space-y-2 ${row.width}`} aria-hidden="true">
                <Skeleton className="h-14 w-full rounded-2xl" />
                {row.lines > 1 && <Skeleton className="h-2.5 w-20" />}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="shrink-0 border-t border-[#1E1E1E] bg-[#0F0F0F] p-3 sm:p-4">
        <div className="mx-auto w-full max-w-3xl">
          <div className="h-5" />
          <div className="flex items-center gap-2 rounded-2xl border border-[#262626] bg-[#141414] p-2">
            <Skeleton className="h-9 w-9 rounded-full" />
            <Skeleton className="h-9 w-9 rounded-full" />
            <Skeleton className="h-9 flex-1" />
            <Skeleton className="h-10 w-10 rounded-full" />
          </div>
        </div>
      </div>
    </LoadingRegion>
  );
}
