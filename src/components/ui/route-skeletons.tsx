import { LoadingRegion, Skeleton, SkeletonCircle } from "@/components/ui/skeleton";
import { AppCardSkeleton, ListCardSkeleton } from "@/components/ui/skeletons";

/** Sign-in, sign-up and password-reset card. */
export function AuthSkeleton({ label = "Loading…" }: { label?: string }) {
  return (
    <LoadingRegion
      label={label}
      className="flex min-h-dvh items-center justify-center bg-black px-4 py-10"
    >
      <div className="w-full max-w-md space-y-4" aria-hidden="true">
        <Skeleton className="mx-auto h-14 w-14 rounded-2xl" />
        <Skeleton className="mx-auto h-7 w-40" />
        <Skeleton className="mx-auto h-4 w-64" />
        <div className="card space-y-4 p-6">
          <Skeleton className="h-11 w-full rounded-full" />
          <Skeleton className="h-11 w-full rounded-full" />
          <Skeleton className="h-11 w-full rounded-full" />
          <Skeleton className="h-11 w-32 rounded-full" />
        </div>
      </div>
    </LoadingRegion>
  );
}

/** Terms, Privacy, About, Help and FAQ shared legal shell. */
export function LegalPageSkeleton({ label = "Loading page…" }: { label?: string }) {
  return (
    <LoadingRegion label={label} className="legal-shell">
      <div className="legal-frame">
        <aside className="legal-sidebar-left">
          <div className="space-y-4 p-6" aria-hidden="true">
            <Skeleton className="h-10 w-36" />
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full rounded-xl" />
            ))}
          </div>
        </aside>
        <div className="legal-body">
          <div className="legal-columns">
            <main className="legal-center">
              <div className="space-y-5 p-6" aria-hidden="true">
                <Skeleton className="h-3 w-48" />
                <Skeleton className="h-12 w-56" />
                <Skeleton className="h-4 w-full max-w-xl" />
                <Skeleton className="h-4 w-4/5 max-w-lg" />
                <Skeleton className="h-28 w-full rounded-2xl" />
                <Skeleton className="h-[320px] w-full rounded-2xl" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </main>
            <aside className="legal-sidebar-right">
              <div className="space-y-4 p-4" aria-hidden="true">
                <Skeleton className="h-11 w-full rounded-full" />
                <Skeleton className="h-64 w-full rounded-2xl" />
                <Skeleton className="h-40 w-full rounded-2xl" />
              </div>
            </aside>
          </div>
        </div>
      </div>
    </LoadingRegion>
  );
}

/** Home feed. */
export function FeedSkeleton({ label = "Loading feed…" }: { label?: string }) {
  return (
    <LoadingRegion
      label={label}
      className="mx-auto w-full max-w-2xl space-y-3 px-4 py-6"
    >
      <Skeleton className="h-11 w-full rounded-full" />
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="card static-card sp-feed-card relative p-4 sm:p-5 space-y-3"
          aria-hidden="true"
        >
          <div className="flex items-start gap-3">
            <SkeletonCircle className="h-10 w-10 shrink-0" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-x-2">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-3 w-16" />
              </div>
              <Skeleton className="mt-1 h-3 w-full" />
              <Skeleton className="mt-1 h-3 w-5/6" />
            </div>
            <div className="relative">
              <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
            </div>
          </div>

          <div className="mt-3">
            <Skeleton className="h-[15px] w-full [overflow-wrap:anywhere]" />
          </div>

          <div className="mt-3.5">
            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black">
              <Skeleton className="h-[320px] w-full rounded-2xl" />
              <div className="absolute inset-0 flex items-center justify-center">
                <SkeletonCircle className="h-14 w-14 border border-white/20 bg-black/40" />
              </div>
            </div>
          </div>

          <div className="card-stats mt-3.5 flex items-center gap-1 border-t border-white/8 pt-2.5">
            <div className="flex gap-3">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="flex items-center gap-1.5"
                  aria-hidden="true"
                >
                  <Skeleton className="h-5 w-5 shrink-0" />
                  <Skeleton className="h-4 w-16" />
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}
    </LoadingRegion>
  );
}

/** Public and own profile. */
export function ProfileSkeleton({ label = "Loading profile…" }: { label?: string }) {
  return (
    <LoadingRegion label={label} className="mx-auto w-full max-w-4xl px-4 py-6">
      <Skeleton className="h-36 w-full rounded-2xl" />
      <div className="mt-[-32px] flex items-end gap-4 px-4" aria-hidden="true">
        <SkeletonCircle className="h-20 w-20 shrink-0 border-4 border-black" />
        <div className="flex-1 space-y-2 pb-2">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-3 w-24" />
        </div>
        <Skeleton className="mb-2 h-9 w-28 rounded-full" />
      </div>
      <div className="mt-5 flex gap-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-8 w-20 rounded-full" />
        ))}
      </div>
      <div className="mt-5 space-y-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <ListCardSkeleton key={index} rows={2} />
        ))}
      </div>
    </LoadingRegion>
  );
}

/** Bookmarks list and folders. */
export function BookmarksSkeleton({ label = "Loading bookmarks…" }: { label?: string }) {
  return (
    <LoadingRegion label={label} className="min-h-screen w-full">
      <div className="border-b border-neutral-800 px-4 py-3" aria-hidden="true">
        <Skeleton className="h-7 w-36" />
        <div className="mt-3 flex gap-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-7 w-20 rounded-full" />
          ))}
        </div>
      </div>
      <div className="space-y-4 p-4">
        <div className="grid gap-3 md:grid-cols-2">
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
        <ListCardSkeleton rows={4} />
        <ListCardSkeleton rows={3} />
      </div>
    </LoadingRegion>
  );
}

/** Network people lists. */
export function NetworkSkeleton({ label = "Loading network…" }: { label?: string }) {
  return (
    <LoadingRegion
      label={label}
      className="mx-auto w-full max-w-4xl px-4 py-6 sm:py-10"
    >
      <Skeleton className="h-8 w-40" />
      <Skeleton className="mt-2 h-4 w-72" />
      <Skeleton className="mt-8 h-4 w-32" />
      <div className="mt-3 space-y-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="card flex items-center gap-3 p-4"
            aria-hidden="true"
          >
            <SkeletonCircle className="h-11 w-11 shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-36" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-8 w-24 rounded-full" />
          </div>
        ))}
      </div>
      <Skeleton className="mt-8 h-4 w-44" />
      <div className="mt-3 space-y-2">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="card flex items-center gap-3 p-4"
            aria-hidden="true"
          >
            <SkeletonCircle className="h-11 w-11 shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-36" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-8 w-24 rounded-full" />
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}

/** Plans and billing. */
export function PlansSkeleton({ label = "Loading plans…" }: { label?: string }) {
  return (
    <LoadingRegion
      label={label}
      className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6"
    >
      <Skeleton className="h-8 w-48" />
      <Skeleton className="mt-2 h-4 w-80" />
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="card space-y-3 p-5" aria-hidden="true">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-8 w-28" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-5/6" />
            <Skeleton className="h-10 w-full rounded-full" />
          </div>
        ))}
      </div>
      <ListCardSkeleton rows={4} className="mt-6" />
    </LoadingRegion>
  );
}

/** Single app listing. */
export function AppDetailSkeleton({ label = "Loading app…" }: { label?: string }) {
  return (
    <LoadingRegion label={label} className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
      <div className="flex gap-4" aria-hidden="true">
        <Skeleton className="h-20 w-20 shrink-0 rounded-2xl" />
        <div className="flex-1 space-y-2 py-1">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-64" />
        </div>
        <Skeleton className="h-10 w-32 rounded-full" />
      </div>
      <Skeleton className="mt-6 h-44 w-full rounded-2xl" />
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <AppCardSkeleton key={index} />
        ))}
      </div>
    </LoadingRegion>
  );
}

/** Direct message and group chat. */
export function ChatSkeleton({ label = "Loading messages…" }: { label?: string }) {
  return (
    <LoadingRegion
      label={label}
      className="flex h-dvh max-h-dvh w-full min-w-0 flex-1 overflow-hidden bg-[var(--bg)]"
    >
      <div className="mx-auto flex min-h-0 w-full max-w-[1460px] flex-1 gap-6 p-5">
        <div className="hidden w-[340px] shrink-0 flex-col gap-4 md:flex" aria-hidden="true">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-11 w-full rounded-full" />
          <div className="card min-h-0 flex-1 space-y-3 p-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="flex items-center gap-3">
                <Skeleton className="h-11 w-11 rounded-[12px]" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-3 w-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex min-h-0 flex-1 flex-col rounded-[24px] border border-[var(--line)] bg-[var(--surface)] p-5" aria-hidden="true">
          <Skeleton className="h-7 w-40" />
          <div className="mt-5 flex-1 space-y-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className={`flex gap-3 ${index % 2 ? "justify-end" : ""}`}
              >
                <Skeleton className="h-12 w-2/5 rounded-2xl" />
              </div>
            ))}
          </div>
          <Skeleton className="mt-4 h-11 w-full rounded-full" />
        </div>
      </div>
    </LoadingRegion>
  );
}

/** Group chat index: group list and chat panel. */
export function GroupChatIndexSkeleton({ label = "Loading group chat…" }: { label?: string }) {
  return (
    <LoadingRegion
      label={label}
      className="flex h-[calc(100dvh-4rem)] min-h-0 w-full min-w-0 overflow-hidden bg-black md:h-dvh"
    >
      <div className="flex w-full max-w-[380px] shrink-0 flex-col gap-3 border-r border-[var(--line)] p-4" aria-hidden="true">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-11 w-full rounded-full" />
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="flex items-center gap-3 py-2">
            <SkeletonCircle className="h-11 w-11 shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-3 w-full" />
            </div>
          </div>
        ))}
      </div>
      <div className="hidden min-h-0 flex-1 flex-col items-center justify-center gap-4 p-6 md:flex" aria-hidden="true">
        <SkeletonCircle className="h-24 w-24" />
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
    </LoadingRegion>
  );
}

/** Keenlea workspace: chat sidebar and thread. */
export function KeenleaSkeleton({ label = "Loading Keenlea…" }: { label?: string }) {
  return <ChatSkeleton label={label} />;
}

/** Contact page. */
export function ContactSkeleton({ label = "Loading contact…" }: { label?: string }) {
  return (
    <LoadingRegion label={label} className="mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-24">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="mt-4 h-12 w-72" />
      <Skeleton className="mt-5 h-4 w-full max-w-xl" />
      <Skeleton className="mt-2 h-4 w-4/5 max-w-lg" />
      <Skeleton className="mt-8 h-36 w-full rounded-2xl" />
      <Skeleton className="mt-14 h-7 w-56" />
      <div className="mt-6 space-y-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-24 w-full rounded-2xl" />
        ))}
      </div>
    </LoadingRegion>
  );
}
