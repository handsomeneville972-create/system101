import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SITE } from "@/lib/site";

export function FinalCta() {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
      <div className="card relative overflow-hidden p-8 text-center sm:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_80%_at_50%_0%,rgba(255,255,255,0.08),transparent_70%)]"
        />
        <div className="relative">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
            {SITE.name}
          </p>
          <h2 className="mx-auto mt-3 max-w-2xl text-3xl font-semibold tracking-[-0.045em] text-balance sm:text-4xl">
            Your people are already building. Come find your room.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-zinc-400">
            Free to join. One account for every room you are voted into.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href="/auth/sign-up"
              className="btn-pill inline-flex min-h-12 items-center gap-2 bg-white px-6 text-sm font-medium text-black transition-colors hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            >
              Create your account
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href={`mailto:${SITE.email}`}
              className="btn-pill inline-flex min-h-12 items-center border border-white/[0.16] px-6 text-sm text-zinc-200 transition-colors hover:bg-white/[0.04]"
            >
              Talk to us
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
