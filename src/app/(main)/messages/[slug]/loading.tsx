import { LoadingRegion, Skeleton, SkeletonOctagon } from "@/components/ui/skeleton";

export default function ChatLoading() {
  return (
    <LoadingRegion
      label="Loading chat…"
      className="gc-root flex h-dvh min-h-0 w-full flex-col overflow-hidden bg-black text-[#f5f5f4]"
    >
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-[rgba(235,235,235,0.14)] px-3 sm:px-4">
        <Skeleton className="h-9 w-9 rounded-full bg-white/[0.06]" />
        <SkeletonOctagon className="h-11 w-11 bg-white/[0.08]" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-36 bg-white/[0.08]" />
          <Skeleton className="h-2.5 w-28 bg-white/[0.05]" />
        </div>
        <Skeleton className="h-9 w-9 rounded-full bg-white/[0.06]" />
        <Skeleton className="h-9 w-9 rounded-full bg-white/[0.06]" />
      </div>

      <div className="min-h-0 flex-1 overflow-hidden px-3 py-4 sm:px-5">
        <div className="mx-auto w-full max-w-3xl space-y-5">
          <div className="flex items-center justify-center">
            <Skeleton className="h-6 w-20 rounded-full bg-white/[0.06]" />
          </div>
          {[
            { own: false, width: "w-[62%]", lines: 2 },
            { own: false, width: "w-[48%]", lines: 1 },
            { own: true, width: "w-[54%]", lines: 2 },
            { own: false, width: "w-[70%]", lines: 1 },
            { own: false, width: "w-full", lines: 3 },
            { own: true, width: "w-[44%]", lines: 1 },
          ].map((row, index) => (
            <div
              key={index}
              className={row.own ? "flex justify-end" : "flex justify-start gap-2.5"}
            >
              {row.own ? (
                <div className="w-[50px] shrink-0" aria-hidden="true" />
              ) : (
                <SkeletonOctagon className="h-[50px] w-[50px] shrink-0 bg-white/[0.08]" />
              )}
              <div className={`space-y-2 ${row.width}`} aria-hidden="true">
                <Skeleton className="h-2.5 w-24 bg-white/[0.05]" />
                <Skeleton
                  className={`w-full rounded-[16px] bg-[#1d1d1d] ${
                    row.lines > 2 ? "h-28" : row.lines > 1 ? "h-14" : "h-9"
                  }`}
                />
              </div>
              {!row.own ? null : (
                <SkeletonOctagon className="h-[50px] w-[50px] shrink-0 bg-white/[0.08]" />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="shrink-0 border-t border-[rgba(235,235,235,0.14)] bg-black px-3 pb-4 pt-3 sm:px-5">
        <div className="mx-auto flex w-full max-w-3xl items-end gap-2">
          <SkeletonOctagon className="h-11 w-11 shrink-0 bg-white/[0.08]" />
          <Skeleton className="h-[54px] flex-1 rounded-[16px] border border-[rgba(235,235,235,0.14)] bg-[#151515]" />
          <SkeletonOctagon className="h-11 w-11 shrink-0 bg-white/[0.12]" />
        </div>
      </div>
    </LoadingRegion>
  );
}
