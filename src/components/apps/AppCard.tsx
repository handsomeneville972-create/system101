import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  MonitorSmartphone,
  Star,
  Tag,
} from "lucide-react";
import { AppLeaderRow } from "@/components/apps/AppLeaderRow";
import type { AppListItem } from "@/lib/data/apps";
import {
  appPath,
  categoryLabel,
  formatCompactCount,
  formatDate,
  pricingLabel,
} from "@/lib/app-fields";

function AppIcon({ app, size }: { app: AppListItem; size: string }) {
  return (
    <span
      className={`relative ${size} shrink-0 overflow-hidden rounded-xl border border-white/[0.1] bg-white/[0.04]`}
    >
      {app.icon_url ? (
        <Image
          src={app.icon_url}
          alt=""
          fill
          unoptimized
          sizes="56px"
          className="object-cover"
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-lg font-semibold text-zinc-400">
          {app.title.charAt(0).toUpperCase()}
        </span>
      )}
    </span>
  );
}

export function AppCard({ app }: { app: AppListItem }) {
  const category = categoryLabel(app.category);
  const pricing = pricingLabel(app.pricing);
  const platforms = (app.platforms ?? []).length;
  const updated = formatDate(app.updated_at);
  const stars =
    app.repo_stars !== null && app.repo_stars > 0
      ? formatCompactCount(app.repo_stars)
      : null;

  return (
    <Link
      href={appPath(app)}
      className="group relative flex min-h-[218px] flex-col rounded-2xl border border-white/[0.08] bg-[#0a0a0a] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-white/[0.18] hover:bg-[#0c0c0c] hover:shadow-[0_22px_48px_-28px_rgba(0,0,0,0.95)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
    >
      <div className="flex items-start gap-3.5">
        <AppIcon app={app} size="h-11 w-11" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <span className="truncate text-[15px] font-semibold tracking-[-0.01em] text-zinc-100">
              {app.title}
            </span>
            {category ? (
              <span className="shrink-0 rounded-full border border-white/[0.1] bg-white/[0.03] px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                {category}
              </span>
            ) : null}
          </div>
          {app.tagline ? (
            <span className="mt-1.5 line-clamp-2 min-h-10 text-[13px] leading-5 text-zinc-400">
              {app.tagline}
            </span>
          ) : null}
        </div>
      </div>

      <dl className="mt-auto space-y-2 border-t border-white/[0.06] pt-4">
        {pricing ? <AppLeaderRow icon={Tag} label="Pricing" value={pricing} /> : null}
        {platforms > 0 ? (
          <AppLeaderRow
            icon={MonitorSmartphone}
            label="Platforms"
            value={`${platforms} platform${platforms === 1 ? "" : "s"}`}
          />
        ) : null}
        {stars ? (
          <AppLeaderRow icon={Star} label="Stars" value={stars} />
        ) : updated ? (
          <AppLeaderRow icon={CalendarDays} label="Updated" value={updated} />
        ) : null}
      </dl>

      <span className="pointer-events-none absolute right-4 top-[4.4rem] text-zinc-600 opacity-0 transition-opacity group-hover:opacity-100">
        <ArrowUpRight className="h-4 w-4" aria-hidden />
      </span>
    </Link>
  );
}

/** Dense row used by the list view. */
export function AppRow({ app }: { app: AppListItem }) {
  const category = categoryLabel(app.category);
  const pricing = pricingLabel(app.pricing);
  const stars =
    app.repo_stars !== null && app.repo_stars > 0
      ? formatCompactCount(app.repo_stars)
      : null;

  return (
    <Link
      href={appPath(app)}
      className="group flex items-center gap-4 rounded-xl border border-white/[0.08] bg-[#0a0a0a] px-4 py-3.5 transition-colors hover:border-white/[0.16] hover:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
    >
      <AppIcon app={app} size="h-10 w-10" />
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-medium text-zinc-100">{app.title}</span>
          {category ? (
            <span className="hidden shrink-0 rounded-full border border-white/[0.1] px-2 py-0.5 text-[10px] text-zinc-400 sm:inline">
              {category}
            </span>
          ) : null}
        </span>
        {app.tagline ? (
          <span className="mt-0.5 block truncate text-xs text-zinc-400">{app.tagline}</span>
        ) : null}
      </span>
      <span className="hidden w-20 shrink-0 text-right text-xs text-zinc-400 md:block">
        {pricing ?? ""}
      </span>
      <span className="hidden w-14 shrink-0 items-center justify-end gap-1 text-xs tabular-nums text-zinc-400 sm:flex">
        {stars ? (
          <>
            <Star className="h-3 w-3" aria-hidden />
            {stars}
          </>
        ) : null}
      </span>
      <ArrowUpRight
        className="h-4 w-4 shrink-0 text-zinc-600 transition-colors group-hover:text-zinc-300"
        aria-hidden
      />
    </Link>
  );
}
