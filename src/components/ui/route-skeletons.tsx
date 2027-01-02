import { LoadingRegion, Skeleton, SkeletonCircle } from "@/components/ui/skeleton";
import { AppCardSkeleton } from "@/components/ui/skeletons";
import { PostSkeleton } from "@/components/ui/post-skeleton";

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

/** Home feed: header bar plus post cards in the same column as HomePage. */
export function FeedSkeleton({ label = "Loading feed…" }: { label?: string }) {
  return (
    <LoadingRegion label={label} className="min-h-screen w-full">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-neutral-800 bg-black/85 px-4 py-3 backdrop-blur-xl">
        <Skeleton className="h-6 w-24" />
      </header>
      <div className="flex flex-col gap-4 p-3 sm:p-4">
        <PostSkeleton count={4} label={label} />
      </div>
    </LoadingRegion>
  );
}

/** Public and own profile: banner, avatar, identity, pills, tabs, posts. */
export function ProfileSkeleton({ label = "Loading profile…" }: { label?: string }) {
  return (
    <LoadingRegion label={label} className="min-h-screen w-full bg-black">
      <div className="relative h-[210px] w-full sm:h-[238px]" aria-hidden="true">
        <Skeleton className="h-full w-full rounded-none" />
        <Skeleton className="absolute left-4 top-4 h-10 w-10 rounded-full sm:left-6" />
        <Skeleton className="absolute right-4 top-4 h-10 w-10 rounded-full sm:right-6" />
        <Skeleton className="absolute bottom-0 left-4 h-[88px] w-[88px] translate-y-1/2 rounded-full border-4 border-black sm:left-6 sm:h-[112px] sm:w-[112px]" />
        <Skeleton className="absolute bottom-3 right-4 h-9 w-28 rounded-full sm:right-6" />
      </div>
      <div className="px-4 pt-14 sm:px-6 sm:pt-16" aria-hidden="true">
        <Skeleton className="h-8 w-48 sm:h-9" />
        <Skeleton className="mt-2 h-4 w-32" />
        <div className="mt-3.5 flex flex-wrap gap-2">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-8 w-28 rounded-full" />
          ))}
        </div>
        <div className="mt-3.5 space-y-1.5">
          <Skeleton className="h-4 w-full max-w-xl" />
          <Skeleton className="h-4 w-2/3 max-w-md" />
        </div>
      </div>
      <div
        className="mt-4 flex w-full items-stretch border-b border-white/10"
        aria-hidden="true"
      >
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="flex min-h-[48px] flex-1 items-center justify-center sm:min-h-[56px]"
          >
            <Skeleton className="h-3.5 w-14" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-4 p-3 sm:p-4">
        <PostSkeleton count={3} label={label} />
      </div>
    </LoadingRegion>
  );
}

/** Bookmarks: header, type tabs, folder panels and saved item lists. */
export function BookmarksSkeleton({ label = "Loading bookmarks…" }: { label?: string }) {
  return (
    <LoadingRegion label={label} className="min-h-screen w-full">
      <div className="border-b border-neutral-800 px-4 pb-3" aria-hidden="true">
        <div className="flex items-center gap-3 py-3">
          <Skeleton className="h-5 w-5 shrink-0 rounded-full" />
          <Skeleton className="h-6 w-32" />
          <Skeleton className="ml-auto h-3 w-16" />
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-8 w-20 rounded-full" />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-5 p-4">
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, index) => (
            <div key={index} className="card space-y-3 p-4" aria-hidden="true">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-3/4" />
              <Skeleton className="h-9 w-28 rounded-full" />
            </div>
          ))}
        </div>
        {Array.from({ length: 2 }).map((_, section) => (
          <div key={section} aria-hidden="true">
            <div className="flex items-center gap-2 px-1">
              <Skeleton className="h-4 w-4 shrink-0 rounded-full" />
              <Skeleton className="h-4 w-20" />
            </div>
            <div className="mt-2 overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-950">
              {Array.from({ length: 3 }).map((_, row) => (
                <div
                  key={row}
                  className="flex items-center gap-3 border-b border-neutral-800 px-4 py-3 last:border-b-0"
                >
                  <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-36" />
                    <Skeleton className="h-3 w-48" />
                  </div>
                  <Skeleton className="h-6 w-6 shrink-0 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}

/** Network people lists: matching section headings, rows and action pills. */
export function NetworkSkeleton({ label = "Loading network…" }: { label?: string }) {
  return (
    <LoadingRegion
      label={label}
      className="mx-auto w-full max-w-4xl px-4 py-6 sm:py-10"
    >
      <div className="px-1" aria-hidden="true">
        <Skeleton className="h-8 w-40 sm:h-9" />
        <Skeleton className="mt-2 h-4 w-72" />
      </div>
      {Array.from({ length: 2 }).map((_, section) => (
        <div key={section} className="mt-8">
          <div className="flex items-center justify-between gap-3" aria-hidden="true">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-16" />
          </div>
          <div className="mt-3 space-y-2">
            {Array.from({ length: section === 0 ? 4 : 3 }).map((_, index) => (
              <div
                key={index}
                className="card flex items-center gap-3 p-4"
                aria-hidden="true"
              >
                <SkeletonCircle className="h-11 w-11 shrink-0" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-36" />
                  <Skeleton className="h-3 w-28" />
                </div>
                <div className="ml-auto flex shrink-0 items-center gap-2">
                  <Skeleton className="h-9 w-24 rounded-full" />
                  <Skeleton className="h-9 w-9 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </LoadingRegion>
  );
}

/** Plans and billing: heading, interval toggle, summary, plan cards, comparison table. */
export function PlansSkeleton({ label = "Loading plans…" }: { label?: string }) {
  return (
    <LoadingRegion
      label={label}
      className="mx-auto w-full max-w-[1120px] px-4 pb-24 pt-5 sm:px-6 lg:pb-12"
    >
      <div className="flex flex-wrap items-end justify-between gap-3" aria-hidden="true">
        <div className="w-full max-w-[620px]">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="mt-2 h-8 w-32" />
          <Skeleton className="mt-2 h-4 w-full" />
          <Skeleton className="mt-1.5 h-4 w-4/5" />
        </div>
        <Skeleton className="h-11 w-44 rounded-full" />
      </div>
      <div className="mt-5 grid gap-3 lg:grid-cols-[1.4fr_1fr]" aria-hidden="true">
        <div className="card space-y-3 p-5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-32" />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-40" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3 w-36" />
            </div>
          </div>
        </div>
        <div className="card space-y-3 p-5">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-9 w-full rounded-xl" />
          <Skeleton className="h-9 w-full rounded-xl" />
        </div>
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3" aria-hidden="true">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="flex flex-col rounded-[22px] border border-white/10 bg-[#08080a] p-4 sm:p-5"
          >
            <div className="flex items-start justify-between gap-2">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="mt-3 h-3 w-full" />
            <Skeleton className="mt-1.5 h-3 w-4/5" />
            <Skeleton className="mt-4 h-8 w-28" />
            <Skeleton className="mt-1.5 h-3 w-32" />
            <div className="mt-4 flex-1 space-y-2 border-t border-white/8 pt-3">
              {Array.from({ length: 6 }).map((_, row) => (
                <Skeleton key={row} className="h-3 w-full" />
              ))}
            </div>
            <Skeleton className="mt-5 h-10 w-full rounded-full" />
          </div>
        ))}
      </div>
      <div className="mt-7" aria-hidden="true">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="mt-1.5 h-3 w-72" />
        <div className="mt-3 space-y-1 rounded-[20px] border border-white/10 bg-[#08080a] p-4">
          {Array.from({ length: 6 }).map((_, row) => (
            <Skeleton key={row} className="h-4 w-full" />
          ))}
        </div>
      </div>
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
