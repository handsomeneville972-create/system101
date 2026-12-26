"use client";

import {
  BadgeCheck,
  Bookmark,
  Bot,
  Briefcase,
  Bus,
  CircleDot,
  Clock,
  Code,
  Code2,
  Compass,
  FileText,
  GitCompare,
  GitFork,
  Globe,
  GraduationCap,
  Heart,
  Landmark,
  Laptop,
  Layers,
  LayoutGrid,
  Monitor,
  Palette,
  Smartphone,
  Sparkles,
  Star,
  Store,
  Terminal,
  TicketPercent,
  TrendingUp,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { appPricingLabel, formatCompactCount, isOsiLicense, platformLabel } from "@/lib/app-fields";
import type { AppListItem } from "@/lib/data/apps";
import { categoryLabel } from "@/lib/app-fields";

export function relTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "";
  const secs = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (secs < 60) return "just now";
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.round(months / 12)}y ago`;
}

export function categoryIcon(category: string | null | undefined, size = 12): ReactNode {
  const key = (category ?? "").toLowerCase();
  if (key.includes("business") || key.includes("startup")) return <Briefcase size={size} aria-hidden />;
  if (key.includes("trading")) return <Landmark size={size} aria-hidden />;
  if (key.includes("tech") || key.includes("coding") || key.includes("developer")) return <Code size={size} aria-hidden />;
  if (key.includes("content")) return <Globe size={size} aria-hidden />;
  if (key.includes("design") || key.includes("art")) return <Palette size={size} aria-hidden />;
  if (key.includes("music")) return <Layers size={size} aria-hidden />;
  if (key.includes("fitness") || key.includes("health")) return <Heart size={size} aria-hidden />;
  if (key.includes("books") || key.includes("learning") || key.includes("education")) return <GraduationCap size={size} aria-hidden />;
  if (key.includes("gaming")) return <Layers size={size} aria-hidden />;
  if (key.includes("marketing")) return <TrendingUp size={size} aria-hidden />;
  if (key.includes("mindset")) return <Compass size={size} aria-hidden />;
  if (key.includes("faith")) return <Users size={size} aria-hidden />;
  if (key.includes("transport")) return <Bus size={size} aria-hidden />;
  if (key.includes("commerce")) return <Store size={size} aria-hidden />;
  if (key.includes("ai")) return <Bot size={size} aria-hidden />;
  return <Compass size={size} aria-hidden />;
}

export function platformIcon(platform: string): ReactNode {
  const value = platform.toLowerCase();
  if (value.includes("web")) return <Globe size={12} aria-hidden />;
  if (value.includes("android") || value.includes("ios")) return <Smartphone size={12} aria-hidden />;
  if (value.includes("linux") || value.includes("cli")) return <Terminal size={12} aria-hidden />;
  if (value.includes("mac")) return <Laptop size={12} aria-hidden />;
  return <Monitor size={12} aria-hidden />;
}

export function AppIconTile({
  app,
  size = 40,
}: {
  app: Pick<AppListItem, "title" | "icon_url">;
  size?: number;
}) {
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <span className="oct absolute inset-0 bg-gradient-to-br from-zinc-300 via-zinc-600 to-zinc-800" />
      <span className="oct absolute overflow-hidden bg-[#17171a]" style={{ inset: 1.5 }}>
        {app.icon_url ? (
          // Signed Supabase URLs are short-lived, so next/image is not a fit.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={app.icon_url}
            alt={`${app.title} icon`}
            className="h-full w-full object-cover"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-zinc-400">
            <LayoutGrid size={Math.round(size * 0.42)} aria-hidden />
          </span>
        )}
      </span>
    </span>
  );
}

export function StatusBadge({ app }: { app: Pick<AppListItem, "status"> }) {
  if (app.status === "live_under_review") {
    return (
      <span className="rounded-full bg-amber-200/15 px-2 py-0.5 text-[11px] font-bold text-amber-200 ring-1 ring-amber-200/25">
        Under review
      </span>
    );
  }
  if (app.status === "unpaid") {
    return (
      <span className="rounded-full bg-[var(--surface-3)] px-2 py-0.5 text-[11px] font-bold text-amber-300 ring-1 ring-white/10">
        Draft unpaid
      </span>
    );
  }
  return null;
}

export function GitHubMetaRow({
  app,
  className = "",
}: {
  app: AppListItem;
  className?: string;
}) {
  const gh = app.github_cache;
  if (!app.github_repo) return null;
  const updated = gh?.fetchedAt ? relTime(gh.fetchedAt) : "";
  return (
    <span
      className={`inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-semibold text-[var(--silver)] ${className}`}
      aria-label={`${app.title} GitHub status`}
    >
      {gh ? (
        <>
          <span
            className="inline-flex items-center gap-1"
            title={`${gh.stars.toLocaleString("en-US")} GitHub stars`}
            aria-label={`${gh.stars.toLocaleString("en-US")} GitHub stars`}
          >
            <Star size={12} className="fill-amber-200 text-amber-200" aria-hidden />{" "}
            {formatCompactCount(gh.stars)}
          </span>
          <span
            className="inline-flex items-center gap-1"
            title={`${gh.forks.toLocaleString("en-US")} GitHub forks`}
            aria-label={`${gh.forks.toLocaleString("en-US")} GitHub forks`}
          >
            <GitFork size={12} aria-hidden /> {formatCompactCount(gh.forks)}
          </span>
          {gh.language ? (
            <span
              className="inline-flex items-center gap-1"
              title={`Primary language ${gh.language}`}
              aria-label={`Primary language ${gh.language}`}
            >
              <Code2 size={12} aria-hidden /> {gh.language}
            </span>
          ) : null}
          <span
            className="inline-flex items-center gap-1"
            title={`${gh.openIssues.toLocaleString("en-US")} open issues`}
            aria-label={`${gh.openIssues.toLocaleString("en-US")} open issues`}
          >
            <CircleDot size={12} aria-hidden /> {formatCompactCount(gh.openIssues)}
          </span>
          {gh.lastCommitAt ? (
            <span
              className="inline-flex items-center gap-1"
              title={`Last commit ${relTime(gh.lastCommitAt)}`}
              aria-label={`Last commit ${relTime(gh.lastCommitAt)}`}
            >
              <Clock size={12} aria-hidden /> {relTime(gh.lastCommitAt)}
            </span>
          ) : null}
          {updated ? (
            <span
              className="inline-flex items-center gap-1 text-emerald-300"
              title={`GitHub stats cached ${updated}`}
              aria-label={`GitHub stats updated ${updated}`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--green)]" aria-hidden /> {updated}
            </span>
          ) : null}
        </>
      ) : (
        <span className="inline-flex items-center gap-1 text-[var(--muted)]">
          <span className="h-1.5 w-1.5 rounded-full bg-zinc-500" aria-hidden /> GitHub loading
        </span>
      )}
    </span>
  );
}

function MetaRow({ app }: { app: AppListItem }) {
  const license = app.github_cache?.license ?? app.license;
  const discount = app.discount_code?.trim();
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[11px] font-semibold text-[var(--silver)]">
      <GitHubMetaRow app={app} />
      {license ? (
        <span
          className="inline-flex items-center gap-1"
          aria-label={`License ${license}`}
          title={`License ${license}`}
        >
          <FileText size={12} aria-hidden /> {license}
        </span>
      ) : null}
      {discount ? (
        <span
          className="inline-flex items-center gap-1 text-amber-200"
          aria-label={`Discount offer ${discount}`}
          title={`Discount code ${discount}`}
        >
          <TicketPercent size={12} aria-hidden /> {discount}
        </span>
      ) : null}
      <span
        className="inline-flex items-center gap-1 rounded-full bg-gradient-to-b from-zinc-100 to-zinc-400 px-1.5 py-0.5 text-[10px] font-bold text-zinc-950"
        title={`Network score ${Math.round(app.score)}`}
        aria-label={`Score ${Math.round(app.score)}`}
      >
        <TrendingUp size={11} aria-hidden /> {Math.round(app.score)}
      </span>
    </div>
  );
}

function CompareButton({
  app,
  active,
  onToggle,
  disabled,
}: {
  app: AppListItem;
  active?: boolean;
  onToggle?: () => void;
  disabled?: boolean;
}) {
  if (disabled) {
    return (
      <span
        className="ml-auto inline-flex items-center gap-1 text-[var(--muted)]"
        aria-hidden
      >
        <GitCompare size={13} />
      </span>
    );
  }
  return (
    <button
      type="button"
      aria-label={active ? `Remove ${app.title} from compare` : `Compare ${app.title}`}
      aria-pressed={Boolean(active)}
      title="Compare"
      onClick={(event) => {
        event.stopPropagation();
        onToggle?.();
      }}
      className={`ml-auto inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition ${
        active ? "bg-white text-zinc-950" : "bg-black/30 text-[var(--silver)] hover:bg-[var(--surface-3)] hover:text-white"
      }`}
    >
      <GitCompare size={13} aria-hidden />
    </button>
  );
}

export type AppCardHandlers = {
  onOpen?: (app: AppListItem) => void;
  onLike?: (app: AppListItem) => void;
  onSave?: (app: AppListItem) => void;
  onCompare?: (app: AppListItem) => void;
  onAlternative?: (target: string) => void;
  onCategory?: (category: string) => void;
  compareActive?: (app: AppListItem) => boolean;
};

export function AppCard({
  app,
  handlers = {},
  compact = false,
}: {
  app: AppListItem;
  handlers?: AppCardHandlers;
  compact?: boolean;
}) {
  const pricing = appPricingLabel(app.pricing, app.pricing_text);
  const alternatives = app.alternatives?.length
    ? app.alternatives
    : app.alternative_to
      ? [app.alternative_to]
      : [];
  const platforms = app.platforms ?? [];
  const category = categoryLabel(app.category) ?? app.category;
  const open = () => handlers.onOpen?.(app);

  return (
    <article
      className={`card app-card-premium hover-card group relative flex min-w-0 cursor-pointer flex-col p-3 text-left ${
        compact ? "p-3.5" : ""
      }`}
      onClick={open}
    >
      <div className="flex items-start gap-2.5">
        <span className="spin-hover app-icon-ring inline-flex shrink-0">
          <AppIconTile app={app} size={40} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                open();
              }}
              className="card-title truncate text-left text-[15px] font-bold leading-tight tracking-tight hover:underline"
            >
              {app.title}
            </button>
            {app.verified ? (
              <BadgeCheck size={14} className="shrink-0 text-amber-300" aria-label="Verified" />
            ) : null}
            {app.is_ai_native ? (
              <Sparkles size={13} className="shrink-0 text-sky-300" aria-label="AI-native" />
            ) : null}
            <StatusBadge app={app} />
          </div>
          {app.author ? (
            <p className="mt-0.5 truncate text-[12px] leading-snug text-[var(--muted)]">
              {app.author}
            </p>
          ) : null}
        </div>
      </div>

      <p className="mt-2 line-clamp-2 min-h-[34px] text-[13px] leading-snug text-[var(--silver)] [overflow-wrap:anywhere]">
        {app.tagline || app.description || "No description yet."}
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-1">
        {alternatives.slice(0, 1).map((target) => (
          <button
            key={target}
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              handlers.onAlternative?.(target);
            }}
            className="rounded-full bg-amber-200/10 px-2 py-0.5 text-[11px] font-semibold text-amber-100 ring-1 ring-amber-200/20 transition hover:bg-amber-200/20"
          >
            Alternative to {target}
          </button>
        ))}
        {category ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              handlers.onCategory?.(app.category ?? "");
            }}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-3)] px-2 py-0.5 text-[11px] font-semibold text-[var(--silver)] ring-1 ring-white/5 transition hover:bg-zinc-700 hover:text-white"
          >
            {categoryIcon(app.category, 12)} {category}
          </button>
        ) : null}
        {platforms.length > 0 ? (
          <span
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-3)] px-2 py-0.5 text-[11px] text-[var(--silver)] ring-1 ring-white/5"
            aria-label={`Platforms: ${platforms.map(platformLabel).join(", ")}`}
          >
            {platforms.slice(0, 3).map((platform) => (
              <span key={platform} className="inline-flex" title={platformLabel(platform)}>
                {platformIcon(platform)}
              </span>
            ))}
            {platforms.length > 3 ? <span>+{platforms.length - 3}</span> : null}
          </span>
        ) : null}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[11px] font-semibold text-[var(--silver)]">
        <GitHubMetaRow app={app} />
        {(app.github_cache?.license ?? app.license) ? (
          <span
            className="inline-flex items-center gap-1"
            aria-label={`License ${app.github_cache?.license ?? app.license}`}
            title={`License ${app.github_cache?.license ?? app.license}`}
          >
            <FileText size={12} aria-hidden /> {app.github_cache?.license ?? app.license}
          </span>
        ) : null}
        {app.discount_code?.trim() ? (
          <span
            className="inline-flex items-center gap-1 text-amber-200"
            aria-label={`Discount code ${app.discount_code}`}
            title={`Discount code ${app.discount_code}`}
          >
            <TicketPercent size={12} aria-hidden /> {app.discount_code}
          </span>
        ) : null}
        <span
          className="inline-flex items-center gap-1 rounded-full bg-gradient-to-b from-zinc-100 to-zinc-400 px-1.5 py-0.5 text-[10px] font-bold text-zinc-950"
          title={`Network score ${Math.round(app.score)}`}
          aria-label={`Score ${Math.round(app.score)}`}
        >
          <TrendingUp size={11} aria-hidden /> {Math.round(app.score)}
        </span>
        <CompareButton
          app={app}
          active={handlers.compareActive?.(app)}
          onToggle={() => handlers.onCompare?.(app)}
        />
      </div>

      {pricing ? (
        <p className="mt-1.5 truncate text-[11px] font-semibold text-[var(--muted)]">{pricing}</p>
      ) : null}

      <div className="mt-2.5 flex min-h-[40px] items-center gap-2 border-t border-white/[0.07] pt-2.5">
        <button
          type="button"
          aria-label={`View app ${app.title}`}
          onClick={(event) => {
            event.stopPropagation();
            open();
          }}
          className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-3 text-[13px] font-bold text-zinc-950 transition hover:bg-zinc-200"
        >
          View app
        </button>
        <button
          type="button"
          aria-label={`Like ${app.title}`}
          aria-pressed={app.liked}
          onClick={(event) => {
            event.stopPropagation();
            handlers.onLike?.(app);
          }}
          className={`inline-flex h-9 min-w-[58px] items-center justify-center gap-1 rounded-full px-2.5 text-[12px] font-bold ring-1 ring-white/10 transition hover:bg-[var(--surface-3)] ${
            app.liked ? "text-white" : "text-[var(--silver)]"
          }`}
        >
          <Heart size={14} className={app.liked ? "fill-white" : ""} aria-hidden />{" "}
          {formatCompactCount(app.like_count)}
        </button>
        <button
          type="button"
          aria-label={app.saved ? `Remove ${app.title} from saved` : `Save ${app.title}`}
          aria-pressed={app.saved}
          onClick={(event) => {
            event.stopPropagation();
            handlers.onSave?.(app);
          }}
          className={`inline-flex h-9 min-w-[58px] items-center justify-center gap-1 rounded-full px-2.5 text-[12px] font-bold ring-1 ring-white/10 transition hover:bg-[var(--surface-3)] ${
            app.saved ? "text-white" : "text-[var(--silver)]"
          }`}
        >
          <Bookmark size={14} className={app.saved ? "fill-white" : ""} aria-hidden />{" "}
          {formatCompactCount(app.save_count)}
        </button>
      </div>
    </article>
  );
}

export function AppRow({
  app,
  rank,
  handlers = {},
}: {
  app: AppListItem;
  rank?: number;
  handlers?: AppCardHandlers;
}) {
  const pricing = appPricingLabel(app.pricing, app.pricing_text);
  const alternatives = app.alternatives?.length
    ? app.alternatives
    : app.alternative_to
      ? [app.alternative_to]
      : [];
  const category = categoryLabel(app.category) ?? app.category;
  const platforms = app.platforms ?? [];
  const open = () => handlers.onOpen?.(app);
  return (
    <li
      className="card app-card-premium hover-row relative flex min-w-0 cursor-pointer flex-wrap items-center gap-3 p-3.5 sm:flex-nowrap"
      onClick={open}
    >
      {rank ? (
        <span className="hidden w-5 shrink-0 text-center text-[15px] font-bold text-[var(--muted)] min-[480px]:block">
          {rank}
        </span>
      ) : null}
      <span className="spin-hover app-icon-ring inline-flex shrink-0">
        <AppIconTile app={app} size={40} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex min-w-0 flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              open();
            }}
            className="card-title truncate text-left text-[15px] font-bold tracking-tight hover:underline"
          >
            {app.title}
          </button>
          {app.verified ? <BadgeCheck size={14} className="shrink-0 text-amber-300" aria-label="Verified" /> : null}
          {app.is_ai_native ? <Sparkles size={13} className="shrink-0 text-sky-300" aria-label="AI-native" /> : null}
          <StatusBadge app={app} />
        </p>
        <p className="truncate text-[11px] text-[var(--muted)]">{app.author ?? "Member"}</p>
        <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-[var(--silver)]">
          {app.tagline || app.description || "No description yet."}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          {alternatives.slice(0, 1).map((target) => (
            <button
              key={target}
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                handlers.onAlternative?.(target);
              }}
              className="rounded-full bg-amber-200/10 px-2 py-0.5 text-[11px] font-semibold text-amber-100 ring-1 ring-amber-200/20"
            >
              Alternative to {target}
            </button>
          ))}
          {category ? (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                handlers.onCategory?.(app.category ?? "");
              }}
              className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-3)] px-2 py-0.5 text-[11px] font-semibold text-[var(--silver)] ring-1 ring-white/5"
            >
              {categoryIcon(app.category, 12)} {category}
            </button>
          ) : null}
          {platforms.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-3)] px-2 py-0.5 text-[11px] text-[var(--silver)]">
              {platforms.slice(0, 3).map((platform) => (
                <span key={platform} title={platformLabel(platform)}>
                  {platformIcon(platform)}
                </span>
              ))}
            </span>
          ) : null}
        </div>
        <MetaRow app={app} />
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <CompareButton
          app={app}
          active={handlers.compareActive?.(app)}
          onToggle={() => handlers.onCompare?.(app)}
        />
      </div>
      <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            open();
          }}
          className="inline-flex h-9 flex-1 items-center justify-center rounded-full bg-white px-4 text-[13px] font-bold text-zinc-950 sm:flex-none"
        >
          View app
        </button>
        <button
          type="button"
          aria-label={`Like ${app.title}`}
          aria-pressed={app.liked}
          onClick={(event) => {
            event.stopPropagation();
            handlers.onLike?.(app);
          }}
          className="inline-flex h-9 min-w-[46px] items-center justify-center gap-1 rounded-full bg-black/30 px-2 text-[12px] font-bold ring-1 ring-white/10"
        >
          <Heart size={14} className={app.liked ? "fill-white" : ""} aria-hidden />{" "}
          {formatCompactCount(app.like_count)}
        </button>
        <button
          type="button"
          aria-label={app.saved ? `Remove ${app.title} from saved` : `Save ${app.title}`}
          aria-pressed={app.saved}
          onClick={(event) => {
            event.stopPropagation();
            handlers.onSave?.(app);
          }}
          className="inline-flex h-9 min-w-[46px] items-center justify-center gap-1 rounded-full bg-black/30 px-2 text-[12px] font-bold ring-1 ring-white/10"
        >
          <Bookmark size={14} className={app.saved ? "fill-white" : ""} aria-hidden />{" "}
          {formatCompactCount(app.save_count)}
        </button>
      </div>
      {pricing ? <span className="hidden text-[11px] font-semibold text-[var(--muted)] lg:block">{pricing}</span> : null}
    </li>
  );
}

export { isOsiLicense };
