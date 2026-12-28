import { LoadingRegion } from "@/components/ui/skeleton";

export default function MessagesLoading() {
  return (
    <LoadingRegion
      label="Loading messages…"
      className="flex h-dvh max-h-dvh w-full min-w-0 flex-1 overflow-hidden bg-[var(--bg)]"
    >
      <div className="mx-auto flex min-h-0 w-full max-w-[1460px] flex-1 gap-6 p-5">
        <div className="hidden w-[380px] shrink-0 flex-col gap-4 md:flex">
          <div className="flex h-[52px] items-center justify-between px-1">
            <div className="ds-skeleton h-6 w-28" />
            <div className="ds-skeleton h-10 w-10 rounded-full" />
          </div>
          <div className="ds-skeleton h-11 w-full rounded-full" />
          <div className="card min-h-0 flex-1 p-2">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="flex items-center gap-3 p-3">
                <div className="ds-skeleton h-11 w-11 rounded-[12px]" />
                <div className="flex-1 space-y-2">
                  <div className="ds-skeleton h-3.5 w-28" />
                  <div className="ds-skeleton h-3 w-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="hidden min-h-0 flex-1 rounded-[24px] border border-[var(--line)] bg-[var(--surface)] md:block" />
        <div className="flex min-h-0 flex-1 flex-col px-4 pt-3 md:hidden">
          <div className="flex h-[52px] items-center gap-2.5">
            <div className="ds-skeleton h-9 w-9 rounded-lg" />
            <div className="ds-skeleton h-6 w-28" />
            <div className="ds-skeleton ml-auto h-10 w-10 rounded-full" />
          </div>
          <div className="ds-skeleton mt-2 h-11 w-full rounded-full" />
          <div className="card mt-3 min-h-0 flex-1 p-2">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="flex items-center gap-3 p-3">
                <div className="ds-skeleton h-11 w-11 rounded-[12px]" />
                <div className="flex-1 space-y-2">
                  <div className="ds-skeleton h-3.5 w-28" />
                  <div className="ds-skeleton h-3 w-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </LoadingRegion>
  );
}
