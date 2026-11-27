import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SITE } from "@/lib/site";

const PANEL_ITEMS = [
  "Small rooms",
  "80% votes",
  "48h window",
  "Ebooku",
  "De-Course",
  "Apps",
];

export function Hero() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-white/[0.08]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_-10%,rgba(255,255,255,0.12),transparent_65%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
        />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-14 px-5 pb-20 pt-16 sm:px-8 sm:pb-28 sm:pt-24 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-400">
              Members&apos; network · Est. {SITE.founded}
            </p>
            <h1 className="mt-5 max-w-3xl text-4xl font-semibold tracking-[-0.055em] text-balance sm:text-6xl">
              A members&apos; network for builders who ship.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-zinc-400 sm:text-lg">
              {SITE.description}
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
                href="/auth/sign-in"
                className="btn-pill inline-flex min-h-12 items-center border border-white/[0.16] px-6 text-sm text-zinc-200 transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                Sign in
              </Link>
            </div>
            <p className="mt-4 text-xs leading-5 text-zinc-400">
              Free to join. Membership is decided by the room you apply to.
            </p>
          </div>

          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute -inset-8 rounded-full bg-white/[0.04] blur-3xl"
            />
            <div className="card relative overflow-hidden p-6 sm:p-8">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                  The room
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] px-2.5 py-1 text-[10px] text-zinc-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
                  Member-run
                </span>
              </div>
              <Image
                src={SITE.logo}
                alt={SITE.name}
                width={406}
                height={396}
                className="mx-auto mt-8 h-36 w-auto object-contain sm:h-44"
                priority
              />
              <p className="mt-8 text-center text-lg font-medium tracking-[-0.03em] text-zinc-100">
                {SITE.tagline}
              </p>
              <div className="mt-7 grid grid-cols-2 gap-2">
                {PANEL_ITEMS.map((item) => (
                  <span
                    key={item}
                    className="rounded-lg border border-white/[0.08] bg-white/[0.02] px-3 py-2 text-center text-xs text-zinc-400"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-white/[0.08] bg-[#050505]">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-4 px-5 py-7 sm:px-8 md:flex-row md:items-center">
          <p className="max-w-2xl text-sm leading-6 text-zinc-400">
            {SITE.tagline}
          </p>
          <Link
            href="/how-it-works"
            className="inline-flex items-center gap-2 rounded-sm text-sm text-zinc-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            See how it works
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  );
}
