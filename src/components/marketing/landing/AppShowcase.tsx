import Link from "next/link";
import { ArrowRight, LayoutGrid } from "lucide-react";
import { AppCard } from "@/components/apps/AppCard";
import type { AppListItem } from "@/lib/data/apps";

export function AppShowcase({ apps }: { apps: AppListItem[] }) {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-xl">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
            From the directory
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-balance sm:text-4xl">
            Built by members.
          </h2>
          <p className="mt-3 text-sm leading-6 text-zinc-400">
            A live look at the directory. Every listing is published by the person
            who made it.
          </p>
        </div>
        <Link
          href="/apps"
          className="group inline-flex shrink-0 items-center gap-1.5 text-sm text-zinc-300 transition-colors hover:text-white"
        >
          Browse all apps
          <ArrowRight
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      </div>

      {apps.length > 0 ? (
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {apps.slice(0, 3).map((app) => (
            <AppCard key={app.id} app={app} />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-xl border border-dashed border-white/[0.12] bg-black/30 px-6 py-12 text-center">
          <LayoutGrid className="mx-auto h-6 w-6 text-zinc-400" aria-hidden="true" />
          <p className="mt-3 text-sm text-zinc-300">
            The directory is open. Yours could be the first listing.
          </p>
          <Link
            href="/apps/publish"
            className="mt-4 inline-flex items-center gap-1.5 text-xs text-zinc-400 underline underline-offset-4 hover:text-zinc-200"
          >
            Share your app
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      )}
    </section>
  );
}
