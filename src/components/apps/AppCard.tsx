import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";
import type { AppListItem } from "@/lib/data/apps";
import {
  appPath,
  categoryLabel,
  formatCompactCount,
  pricingLabel,
} from "@/lib/app-fields";

export function AppCard({ app }: { app: AppListItem }) {
  const category = categoryLabel(app.category);
  const pricing = pricingLabel(app.pricing);
  const platforms = (app.platforms ?? []).length;

  return (
    <Link
      href={appPath(app)}
      className="group flex min-h-[172px] flex-col rounded-xl border border-white/[0.08] bg-[#0a0a0a] p-5 transition-colors hover:border-white/[0.18] hover:bg-white/[0.025] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
    >
      <div className="flex items-start gap-4">
        <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/[0.1] bg-white/[0.04]">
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
        <span className="min-w-0 flex-1">
          <span className="flex items-start justify-between gap-2">
            <span className="truncate text-base font-medium tracking-[-0.015em] text-zinc-100">
              {app.title}
            </span>
            {pricing ? (
              <span className="shrink-0 rounded-full border border-white/[0.1] px-2 py-0.5 text-[10px] text-zinc-400">
                {pricing}
              </span>
            ) : null}
          </span>
          {app.tagline ? (
            <span className="mt-1.5 line-clamp-2 text-sm leading-6 text-zinc-400">
              {app.tagline}
            </span>
          ) : null}
        </span>
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-4 text-[11px] text-zinc-400">
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          {category ? <span className="truncate text-zinc-400">{category}</span> : null}
          {category && (app.author || platforms) ? <span aria-hidden>·</span> : null}
          {app.author ? <span className="truncate">{app.author}</span> : null}
          {platforms > 0 ? (
            <>
              <span aria-hidden>·</span>
              <span>
                {platforms} platform{platforms === 1 ? "" : "s"}
              </span>
            </>
          ) : null}
        </span>
        {app.repo_stars !== null && app.repo_stars > 0 ? (
          <span className="inline-flex shrink-0 items-center gap-1 tabular-nums text-zinc-400">
            <Star className="h-3 w-3" aria-hidden />
            {formatCompactCount(app.repo_stars)}
          </span>
        ) : null}
      </div>
    </Link>
  );
}
