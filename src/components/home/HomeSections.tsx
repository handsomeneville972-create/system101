import Link from "next/link";
import { ArrowUpRight, BookOpen, Lightbulb, UsersRound } from "lucide-react";
import {
  HomeCardHeader,
  HomeEmpty,
  HomeRow,
} from "@/components/home/HomeChrome";
import { NeedsYou } from "@/components/home/NeedsYou";
import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";
import { ListCardSkeleton } from "@/components/ui/skeletons";
import type { EbookListItem } from "@/lib/data/ebooks";
import type { MyGroup } from "@/lib/data/groups";
import type { HomeInbox } from "@/lib/data/notifications";
import type { TrendingSignal } from "@/lib/data/suggy";

async function settle<T>(promise: Promise<T>, fallback: T, label: string): Promise<T> {
  try {
    return await promise;
  } catch (error) {
    console.error(`home section failed: ${label}`, error);
    return fallback;
  }
}

export async function NeedsYouSection({ inbox }: { inbox: Promise<HomeInbox> }) {
  const value = await settle(
    inbox,
    { unread: 0, requests: [], signals: [] },
    "needs-you"
  );
  return <NeedsYou inbox={value} />;
}

export function NeedsYouSkeleton({ label }: { label?: string }) {
  return (
    <section
      className="card mt-6 min-h-[168px] p-5 sm:p-6"
      aria-hidden={label ? undefined : true}
    >
      {label && <SkeletonStatus label={label} />}
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-3 w-14" />
      </div>
      <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="rounded-xl border hairline bg-white/[0.02] p-4">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-2 h-7 w-10" />
          </div>
        ))}
      </div>
    </section>
  );
}

export async function MyGroupsCard({ groups }: { groups: Promise<MyGroup[]> }) {
  const list = await settle(groups, [], "my-groups");
  const rows = list.filter((group) => group.group);

  return (
    <section className="card flex flex-col p-5 sm:p-6 lg:col-span-2">
      <HomeCardHeader
        icon={UsersRound}
        title="My groups"
        count={rows.length}
        href="/findem"
        linkLabel="Discover"
      />
      {rows.length === 0 ? (
        <HomeEmpty
          icon={UsersRound}
          title="No rooms yet."
          body="Join a room to vote on decisions and ship with people who share your interest."
          href="/findem"
          cta="Find a room"
        />
      ) : (
        <ul className="mt-3 divide-y divide-white/[0.06]">
          {rows.map(({ group, role }) => (
            <HomeRow
              key={group!.id}
              href={`/groups/${group!.slug}`}
              title={group!.name}
              meta={`${group!.active ? "Active room" : "Forming"} · ${
                role === "leader" ? "You lead" : "Member"
              }`}
              trailing={
                <ArrowUpRight
                  className="h-3.5 w-3.5 shrink-0 text-zinc-600 transition-colors group-hover:text-zinc-300"
                  aria-hidden
                />
              }
            />
          ))}
        </ul>
      )}
    </section>
  );
}

export function MyGroupsSkeleton() {
  return (
    <ListCardSkeleton
      rows={3}
      className="lg:col-span-2"
      label="Loading your groups…"
    />
  );
}

export async function TrendingCard({
  signals,
}: {
  signals: Promise<TrendingSignal[]>;
}) {
  const list = await settle(signals, [], "trending");

  return (
    <section className="card flex flex-col p-5 sm:p-6">
      <HomeCardHeader
        icon={Lightbulb}
        title="Passed signals"
        href="/suggy"
        linkLabel="All signals"
      />
      {list.length === 0 ? (
        <HomeEmpty
          icon={Lightbulb}
          title="Nothing trending yet."
          body="Post a signal in a room and let the vote decide what ships."
          href="/suggy"
          cta="Browse signals"
        />
      ) : (
        <ol className="mt-3 space-y-0.5">
          {list.slice(0, 5).map((signal) => (
            <HomeRow
              key={signal.id}
              href="/suggy"
              title={signal.title}
              meta={`${signal.group_name ?? "Signal"} · ${signal.pass_rate}% pass`}
              trailing={
                <span
                  className="shrink-0 rounded-full border border-white/[0.1] px-2 py-0.5 text-[10px] tabular-nums text-zinc-300"
                  title={`${signal.pass_rate}% of votes passed`}
                >
                  {signal.pass_rate}%
                </span>
              }
            />
          ))}
        </ol>
      )}
    </section>
  );
}

export function TrendingSkeleton() {
  return <ListCardSkeleton rows={4} label="Loading trending signals…" />;
}

export async function NewEbooksCard({
  ebooks,
}: {
  ebooks: Promise<EbookListItem[]>;
}) {
  const list = await settle(ebooks, [], "new-ebooks");

  return (
    <section className="card flex flex-col p-5 sm:p-6 lg:col-span-3">
      <HomeCardHeader
        icon={BookOpen}
        title="New in the library"
        count={list.length}
        href="/ebooku"
        linkLabel="All books"
      />
      {list.length === 0 ? (
        <HomeEmpty
          icon={BookOpen}
          title="The library is empty."
          body="Share the first book and let the network read it."
          href="/ebooku/upload"
          cta="Upload a book"
        />
      ) : (
        <ul className="mt-3 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((book) => (
            <HomeRow
              key={book.id}
              href={`/ebooku/${book.id}`}
              title={book.title}
              meta={book.price_cents === 0 ? "Free" : `$${(book.price_cents / 100).toFixed(2)}`}
              trailing={
                <span className="shrink-0 text-xs text-zinc-500 group-hover:text-zinc-300">
                  Read
                </span>
              }
            />
          ))}
        </ul>
      )}
      <div className="mt-4 border-t border-white/[0.06] pt-3">
        <Link
          href="/ebooku/upload"
          className="text-xs text-zinc-400 underline decoration-white/20 underline-offset-4 transition-colors hover:text-white"
        >
          Upload a book
        </Link>
      </div>
    </section>
  );
}

export function NewEbooksSkeleton() {
  return <ListCardSkeleton rows={3} className="lg:col-span-3" label="Loading new ebooks…" />;
}
