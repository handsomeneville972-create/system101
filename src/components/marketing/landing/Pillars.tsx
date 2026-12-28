import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Clock,
  GraduationCap,
  LayoutGrid,
  Lightbulb,
  UsersRound,
} from "lucide-react";
import { INTERESTS, PASS_RATIO, VOTE_WINDOW_HOURS } from "@/lib/domain";

function feeLabel() {
  const cents = Number(process.env.APP_LISTING_FEE_CENTS ?? 499);
  return `$${(cents / 100).toFixed(2)}`;
}

const WORK = [
  {
    href: "/ebooku",
    eyebrow: "Shelf",
    body: "Knowledge worth keeping. Free or paid books; authors keep 90% of every sale.",
    icon: BookOpen,
  },
  {
    href: "/decourse",
    eyebrow: "De-Course",
    body: "Member-taught courses on YouTube or Vimeo, with notes attached.",
    icon: GraduationCap,
  },
  {
    href: "/apps",
    eyebrow: "Apps",
    body: "Member-built tools, listed for a one-time fee.",
    icon: LayoutGrid,
  },
];

export function Pillars() {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
      <div className="max-w-2xl">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
          The system
        </p>
        <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-balance sm:text-4xl">
          Three parts, one small network.
        </h2>
        <p className="mt-4 text-base leading-7 text-zinc-400">
          Rooms decide who joins. Signals decide what happens. Work is what you put
          in front of people.
        </p>
      </div>

      <div className="mt-10 grid gap-4 lg:grid-cols-12">
        <Link
          href="/findem"
          className="card group relative flex flex-col overflow-hidden p-6 transition-colors hover:bg-white/[0.025] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:p-8 lg:col-span-7"
        >
          <UsersRound
            className="pointer-events-none absolute -right-6 -top-6 h-40 w-40 text-white/[0.04]"
            strokeWidth={1}
            aria-hidden="true"
          />
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
            01 / Rooms
          </p>
          <h3 className="mt-4 max-w-md text-2xl font-semibold tracking-[-0.035em] text-balance">
            Small rooms, not audiences.
          </h3>
          <p className="mt-2 max-w-md text-sm leading-6 text-zinc-400">
            Every group is built around one interest and stays small on purpose.
            You request to join, and the room votes on it.
          </p>
          <div className="mt-5 flex flex-wrap gap-1.5">
            {INTERESTS.map((interest) => (
              <span
                key={interest.slug}
                className="rounded-full border border-white/[0.08] bg-white/[0.02] px-2.5 py-1 text-[11px] text-zinc-400"
              >
                {interest.label}
              </span>
            ))}
          </div>
          <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm text-zinc-200">
            Find your room
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </Link>

        <div className="card flex flex-col p-6 sm:p-8 lg:col-span-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
            02 / Signals
          </p>
          <h3 className="mt-4 text-2xl font-semibold tracking-[-0.035em] text-balance">
            Decisions with a clock.
          </h3>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            A signal passes at {Math.round(PASS_RATIO * 100)}% of cast votes after{" "}
            {VOTE_WINDOW_HOURS} hours, or early when every member has voted. Dissent is
            saved with the result.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-white/[0.08] bg-black/40 p-4">
              <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-zinc-400">
                <Lightbulb className="h-3 w-3" aria-hidden="true" />
                To pass
              </span>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.04em] tabular-nums">
                {Math.round(PASS_RATIO * 100)}%
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-black/40 p-4">
              <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-zinc-400">
                <Clock className="h-3 w-3" aria-hidden="true" />
                Window
              </span>
              <p className="mt-2 text-3xl font-semibold tracking-[-0.04em] tabular-nums">
                {VOTE_WINDOW_HOURS}h
              </p>
            </div>
          </div>

          <Link
            href="/how-it-works"
            className="group mt-auto inline-flex items-center gap-1.5 pt-6 text-sm text-zinc-200"
          >
            Read the protocol
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        <div className="card p-6 sm:p-8 lg:col-span-12">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                03 / Work
              </p>
              <h3 className="mt-4 text-2xl font-semibold tracking-[-0.035em] text-balance">
                A place for what you make.
              </h3>
            </div>
            <p className="max-w-sm text-sm leading-6 text-zinc-400">
              Publish a book, teach a course, or list the app you built. The credit
              stays with you.
            </p>
          </div>

          <div className="mt-6 grid gap-2 sm:grid-cols-3">
            {WORK.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-start gap-3 rounded-xl border border-white/[0.08] bg-black/40 p-4 transition-colors hover:border-white/[0.16] hover:bg-black/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/[0.1] bg-white/[0.03]">
                    <Icon className="h-4 w-4 text-zinc-300" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 text-sm font-medium text-zinc-100">
                      {item.eyebrow}
                      <ArrowRight
                        className="h-3 w-3 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-zinc-300"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-zinc-400">
                      {item.body}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>

          <p className="mt-3 text-[11px] text-zinc-400">
            App listings are {feeLabel()}, one-time. Paid ebooks start at $2.99.
          </p>
        </div>
      </div>
    </section>
  );
}
