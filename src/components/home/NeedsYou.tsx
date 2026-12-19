import Link from "next/link";
import { Bell, Check, Lightbulb, UserPlus, type LucideIcon } from "lucide-react";
import type { HomeInbox, InboxGroup } from "@/lib/data/notifications";

function detail(groups: InboxGroup[], empty: string) {
  const first = groups[0];
  if (!first) return empty;
  return groups.length === 1
    ? first.name
    : `${first.name} +${groups.length - 1} more`;
}

function Stat({
  icon: Icon,
  label,
  count,
  note,
  href,
}: {
  icon: LucideIcon;
  label: string;
  count: number;
  note: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 transition-colors hover:border-white/[0.16] hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
    >
      <span className="flex items-center gap-2 text-xs text-zinc-400">
        <Icon className="h-4 w-4 text-zinc-500" aria-hidden />
        {label}
      </span>
      <span className="mt-2 flex items-baseline gap-2">
        <span className="text-2xl font-semibold tabular-nums text-white">
          {count}
        </span>
        <span className="truncate text-xs text-zinc-500">{note}</span>
      </span>
    </Link>
  );
}

export function NeedsYou({ inbox }: { inbox: HomeInbox }) {
  const requests = inbox.requests.reduce((sum, group) => sum + group.count, 0);
  const signals = inbox.signals.reduce((sum, group) => sum + group.count, 0);
  const total = requests + signals + inbox.unread;

  return (
    <section className="card mt-6 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-medium">Needs you</h2>
          <span className="rounded-full border border-white/[0.1] px-2 py-0.5 text-[10px] leading-none text-zinc-400">
            {total === 0 ? "All clear" : `${total} open`}
          </span>
        </div>
        <Link
          href="/notifications"
          className="text-xs text-zinc-500 transition-colors hover:text-white"
        >
          Open inbox
        </Link>
      </div>

      {total === 0 ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.02] px-4 py-3.5">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/[0.06]">
            <Check className="h-3.5 w-3.5 text-zinc-300" aria-hidden />
          </span>
          <p className="text-sm text-zinc-300">
            You&apos;re all caught up. Nothing is waiting on you.
          </p>
          <Link
            href="/findem"
            className="ml-auto text-xs text-zinc-400 underline decoration-white/20 underline-offset-4 hover:text-white"
          >
            Find your people
          </Link>
        </div>
      ) : (
        <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
          {requests > 0 && (
            <Stat
              icon={UserPlus}
              label={requests === 1 ? "Join request" : "Join requests"}
              count={requests}
              note={detail(inbox.requests, "None waiting")}
              href={
                inbox.requests[0]
                  ? `/groups/${inbox.requests[0].slug}`
                  : "/findem"
              }
            />
          )}
          {signals > 0 && (
            <Stat
              icon={Lightbulb}
              label={signals === 1 ? "Signal to vote" : "Signals to vote"}
              count={signals}
              note={detail(inbox.signals, "All voted")}
              href={
                inbox.signals[0] ? `/groups/${inbox.signals[0].slug}` : "/findem"
              }
            />
          )}
          {inbox.unread > 0 && (
            <Stat
              icon={Bell}
              label="Unread"
              count={inbox.unread}
              note="Inbox"
              href="/notifications"
            />
          )}
        </div>
      )}
    </section>
  );
}
