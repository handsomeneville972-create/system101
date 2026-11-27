import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SITE } from "@/lib/site";
import { FEATURES } from "@/components/marketing/landing/data";

export function FeatureGrid() {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
      <div className="max-w-2xl">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
          What you get
        </p>
        <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-balance sm:text-4xl">
          Built for the work between people.
        </h2>
        <p className="mt-4 text-base leading-7 text-zinc-400">
          {SITE.name} is not a feed. It is a small set of rooms, a shared way to
          decide, and a place to put the work you want to be known for.
        </p>
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <Link
              key={feature.title}
              href={feature.href}
              className="card group flex flex-col p-6 transition-colors hover:bg-white/[0.025] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.03]">
                <Icon className="h-5 w-5 text-zinc-300" aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-base font-medium tracking-[-0.02em] text-zinc-100">
                {feature.title}
              </h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-zinc-400">
                {feature.body}
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs text-zinc-300">
                {feature.link}
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
