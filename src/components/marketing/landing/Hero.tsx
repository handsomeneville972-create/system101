import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SystemMap } from "@/components/marketing/landing/SystemMap";
import type { AppListItem } from "@/lib/data/apps";
import { INTERESTS, PASS_RATIO, VOTE_WINDOW_HOURS } from "@/lib/domain";
import { SITE } from "@/lib/site";

const FACTS = [
  `${INTERESTS.length} interests`,
  `${Math.round(PASS_RATIO * 100)}% to pass`,
  `${VOTE_WINDOW_HOURS}h window`,
];

export function Hero({ apps }: { apps: AppListItem[] }) {
  return (
    <>
      <section className="relative overflow-hidden border-b border-white/[0.08]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_55%_at_50%_-10%,rgba(255,255,255,0.12),transparent_65%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
        />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pb-16 pt-14 sm:px-8 sm:pb-20 sm:pt-20 lg:grid-cols-[1.02fr_0.98fr] lg:gap-8">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-400">
              Members&apos; network · Est. {SITE.founded}
            </p>
            <h1 className="mt-5 max-w-2xl text-4xl font-semibold tracking-[-0.055em] text-balance sm:text-5xl lg:text-6xl">
              A network small enough to answer back.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-zinc-400 sm:text-lg sm:leading-8">
              Join small, member-run rooms. Share what you make. Vote on what happens
              next. One account for the rooms, books, courses and apps you build.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/auth/sign-up"
                className="btn-pill inline-flex min-h-12 items-center gap-2 bg-white px-6 text-sm font-medium text-black transition-colors hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
              >
                Create your account
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/apps"
                className="btn-pill inline-flex min-h-12 items-center border border-white/[0.16] px-6 text-sm text-zinc-200 transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                Browse the directory
              </Link>
            </div>
            <p className="mt-4 text-xs leading-5 text-zinc-400">
              Free to join. Rooms vote on who gets in.
            </p>
          </div>

          <SystemMap apps={apps} />
        </div>
      </section>

      <section className="border-b border-white/[0.08] bg-[#050505]">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-4 px-5 py-7 sm:px-8 md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {FACTS.map((fact) => (
              <span
                key={fact}
                className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400"
              >
                {fact}
              </span>
            ))}
            <span className="text-sm leading-6 text-zinc-400">{SITE.tagline}</span>
          </div>
          <Link
            href="/how-it-works"
            className="inline-flex shrink-0 items-center gap-2 rounded-sm text-sm text-zinc-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            See how it works
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  );
}
