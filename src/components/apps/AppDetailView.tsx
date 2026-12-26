"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  Bookmark,
  ExternalLink,
  FileText,
  GitCompare,
  GitFork,
  Globe,
  Heart,
  RefreshCw,
  Server,
  Sparkles,
} from "lucide-react";
import { AppGallery } from "./AppGallery";
import { AppCard, AppIconTile, StatusBadge, categoryIcon, platformIcon, relTime } from "./AppCard";
import {
  refreshGithubStatus,
  toggleAppLike,
  toggleAppSave,
} from "@/lib/actions/apps";
import type { AppDetail, AppListItem } from "@/lib/data/apps";
import {
  appPricingLabel,
  categoryLabel,
  formatCompactCount,
  formatDate,
  platformLabel,
} from "@/lib/app-fields";

export function AppDetailView({
  app: initialApp,
  related,
  canonical,
}: {
  app: AppDetail;
  related: AppListItem[];
  canonical: string;
}) {
  const router = useRouter();
  const [app, setApp] = useState(initialApp);
  const [busy, setBusy] = useState<"like" | "save" | "github" | null>(null);
  const [githubError, setGithubError] = useState<string | null>(null);
  const category = categoryLabel(app.category) ?? app.category;
  const pricing = appPricingLabel(app.pricing, app.pricing_text);
  const alternatives = app.alternatives?.length
    ? app.alternatives
    : app.alternative_to
      ? [app.alternative_to]
      : [];
  const gh = app.github_cache;
  const license = gh?.license ?? app.license;
  const [compare, setCompare] = useState(false);

  const like = async () => {
    setBusy("like");
    const next = !app.liked;
    setApp((current) => ({
      ...current,
      liked: next,
      like_count: Math.max(0, current.like_count + (next ? 1 : -1)),
    }));
    const result = await toggleAppLike(app.id, next);
    if (!result.ok) {
      setApp((current) => ({ ...current, liked: app.liked, like_count: app.like_count }));
    } else if (typeof result.count === "number") {
      setApp((current) => ({ ...current, like_count: result.count as number }));
    }
    setBusy(null);
  };

  const save = async () => {
    setBusy("save");
    const next = !app.saved;
    setApp((current) => ({
      ...current,
      saved: next,
      save_count: Math.max(0, current.save_count + (next ? 1 : -1)),
    }));
    const result = await toggleAppSave(app.id, next);
    if (!result.ok) {
      setApp((current) => ({ ...current, saved: app.saved, save_count: app.save_count }));
    } else if (typeof result.count === "number") {
      setApp((current) => ({ ...current, save_count: result.count as number }));
    }
    setBusy(null);
  };

  const refreshGithub = async () => {
    setBusy("github");
    setGithubError(null);
    const result = await refreshGithubStatus(app.id);
    if (result.ok && result.cache) {
      setApp((current) => ({
        ...current,
        github_cache: result.cache ?? current.github_cache,
        repo_stars: result.cache?.stars ?? current.repo_stars,
        repo_forks: result.cache?.forks ?? current.repo_forks,
        repo_open_issues: result.cache?.openIssues ?? current.repo_open_issues,
        repo_license: result.cache?.license ?? current.repo_license,
        repo_language: result.cache?.language ?? current.repo_language,
      }));
      router.refresh();
    } else {
      setGithubError(result.error ?? "Could not refresh GitHub stats.");
    }
    setBusy(null);
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-3 py-4 sm:px-6 sm:py-6">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/apps"
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-3)] px-3 py-1.5 text-[12px] font-bold text-[var(--silver)] hover:text-white"
        >
          <ArrowLeft size={13} aria-hidden /> Apps
        </Link>
        {app.is_uploader ? (
          <Link
            href={`/apps/publish/edit/${app.id}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-3)] px-3 py-1.5 text-[12px] font-bold text-zinc-100 hover:bg-zinc-700"
          >
            Edit listing
          </Link>
        ) : null}
      </div>

      <section className="card mt-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-start gap-4">
          <AppIconTile app={app} size={64} />
          <div className="min-w-[200px] flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[26px] font-bold leading-tight tracking-tight sm:text-[32px]">
                {app.title}
              </h1>
              {app.verified ? (
                <BadgeCheck size={18} className="text-amber-300" aria-label="Verified" />
              ) : null}
              {app.is_ai_native ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-400/15 px-2 py-0.5 text-[11px] font-bold text-sky-200">
                  <Sparkles size={11} aria-hidden /> AI-native
                </span>
              ) : null}
              <StatusBadge app={app} />
            </div>
            <p className="mt-1 text-[13px] font-semibold text-[var(--muted)]">
              {app.author ?? "Member"}
              {app.author_username ? ` · @${app.author_username}` : ""}
            </p>
            {app.tagline ? (
              <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-[var(--silver)]">
                {app.tagline}
              </p>
            ) : null}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {app.website_url ? (
                <a
                  href={app.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Visit ${app.title} website`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-bold text-zinc-950 hover:bg-zinc-200"
                >
                  <Globe size={14} aria-hidden /> Visit <ArrowUpRight size={13} aria-hidden />
                </a>
              ) : null}
              <button
                type="button"
                disabled={busy === "like"}
                aria-label={`Like ${app.title}`}
                aria-pressed={app.liked}
                onClick={() => void like()}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-bold ring-1 ring-white/10 ${
                  app.liked ? "bg-white text-zinc-950" : "bg-[var(--surface-3)] text-zinc-100"
                }`}
              >
                <Heart size={14} className={app.liked ? "fill-zinc-950" : ""} aria-hidden /> Like{" "}
                {formatCompactCount(app.like_count)}
              </button>
              <button
                type="button"
                disabled={busy === "save"}
                aria-label={app.saved ? `Remove ${app.title} from saved` : `Save ${app.title}`}
                aria-pressed={app.saved}
                onClick={() => void save()}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-bold ring-1 ring-white/10 ${
                  app.saved ? "bg-white text-zinc-950" : "bg-[var(--surface-3)] text-zinc-100"
                }`}
              >
                <Bookmark size={14} className={app.saved ? "fill-zinc-950" : ""} aria-hidden /> Save{" "}
                {formatCompactCount(app.save_count)}
              </button>
              <button
                type="button"
                aria-label={`Compare ${app.title}`}
                aria-pressed={compare}
                onClick={() => setCompare((value) => !value)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-bold ring-1 ring-white/10 ${
                  compare ? "bg-white text-zinc-950" : "bg-[var(--surface-3)] text-zinc-100"
                }`}
              >
                <GitCompare size={14} aria-hidden /> Compare
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0 space-y-4">
          {app.screenshot_urls.length > 0 ? (
            <AppGallery title={app.title} screenshots={app.screenshot_urls} />
          ) : null}

          <section className="card p-4 sm:p-5" aria-label="About">
            <h2 className="text-[15px] font-bold tracking-tight">About</h2>
            <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-[var(--silver)]">
              {app.description || "No description yet."}
            </p>
          </section>

          {app.github_repo ? (
            <section className="card p-4 sm:p-5" aria-label="GitHub">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-tight">
                  <GitFork size={16} aria-hidden /> GitHub
                </h2>
                <a
                  href={`https://github.com/${app.github_repo}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-w-0 items-center gap-1 text-[12px] font-semibold text-[var(--silver)] underline decoration-zinc-600 underline-offset-2 hover:text-white"
                >
                  <span className="truncate">{app.github_repo}</span>
                  <ExternalLink size={11} aria-hidden />
                </a>
                <button
                  type="button"
                  onClick={() => void refreshGithub()}
                  disabled={busy === "github"}
                  aria-label={`Refresh GitHub stats for ${app.title}`}
                  className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--surface-3)] px-3 text-[12px] font-bold text-zinc-100 hover:bg-zinc-700 disabled:opacity-60"
                >
                  <RefreshCw size={12} className={busy === "github" ? "animate-spin" : ""} aria-hidden /> Refresh
                </button>
              </div>
              <p className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[var(--muted)]" role="status">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-3)] px-2 py-0.5 text-[10px] font-bold text-[var(--silver)]">
                  <span className="gh-live-dot h-1.5 w-1.5 rounded-full bg-[var(--green)]" aria-hidden />
                  {gh ? "Live" : "Loading"}
                </span>
                {gh ? `Updated ${relTime(gh.fetchedAt)} · refreshes every 30 minutes` : "Fetching from GitHub…"}
              </p>
              {githubError ? (
                <p className="mt-2 text-[12px] font-semibold text-amber-300">{githubError}</p>
              ) : null}
              {gh ? (
                <>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                      ["Stars", formatCompactCount(gh.stars)],
                      ["Forks", formatCompactCount(gh.forks)],
                      ["Open issues", formatCompactCount(gh.openIssues)],
                      ["Language", gh.language ?? "—"],
                    ].map(([label, value]) => (
                      <div key={label} className="rounded-xl bg-black/30 px-3 py-2.5">
                        <p className="text-[15px] font-bold leading-tight">{value}</p>
                        <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
                          {label}
                        </p>
                      </div>
                    ))}
                  </div>
                  <dl className="mt-3 flex flex-col gap-2 text-[13px]">
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--muted)]">Last commit</dt>
                      <dd className="font-semibold">
                        {gh.lastCommitAt ? `${relTime(gh.lastCommitAt)} · ${formatDate(gh.lastCommitAt) ?? ""}` : "—"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--muted)]">License</dt>
                      <dd className="font-semibold">{gh.license ?? license ?? "—"}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--muted)]">Primary language</dt>
                      <dd className="font-semibold">{gh.language ?? "—"}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--muted)]">Last updated</dt>
                      <dd className="font-semibold">{relTime(gh.fetchedAt)}</dd>
                    </div>
                  </dl>
                </>
              ) : null}
            </section>
          ) : null}

          {related.length > 0 ? (
            <section className="card p-4 sm:p-5" aria-label="Similar apps">
              <h2 className="text-[15px] font-bold tracking-tight">Similar apps</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {related.map((item) => (
                  <AppCard
                    key={item.id}
                    app={item}
                    handlers={{
                      onOpen: () => router.push(`/apps/${item.slug ?? item.id}`),
                      onLike: (target) =>
                        void toggleAppLike(target.id, !target.liked),
                      onSave: (target) =>
                        void toggleAppSave(target.id, !target.saved),
                    }}
                  />
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <aside className="space-y-4">
          <section className="card p-4" aria-label="Details">
            <h2 className="text-[15px] font-bold tracking-tight">Details</h2>
            <dl className="mt-3 flex flex-col gap-2.5 text-[13px]">
              {category ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--muted)]">Category</dt>
                  <dd className="inline-flex items-center gap-1 font-semibold text-zinc-100">
                    {categoryIcon(app.category, 12)} {category}
                  </dd>
                </div>
              ) : null}
              {app.subcategory ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--muted)]">Subcategory</dt>
                  <dd className="font-semibold text-zinc-100">{app.subcategory}</dd>
                </div>
              ) : null}
              {pricing ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--muted)]">Pricing</dt>
                  <dd className="font-semibold text-zinc-100">{pricing}</dd>
                </div>
              ) : null}
              {license ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--muted)]">License</dt>
                  <dd className="inline-flex items-center gap-1 font-semibold text-zinc-100">
                    <FileText size={12} aria-hidden /> {license}
                  </dd>
                </div>
              ) : null}
              {(app.platforms ?? []).length > 0 ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--muted)]">Platforms</dt>
                  <dd className="flex flex-wrap justify-end gap-1.5">
                    {(app.platforms ?? []).map((platform) => (
                      <span
                        key={platform}
                        className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-3)] px-2 py-0.5 text-[11px] font-semibold"
                      >
                        {platformIcon(platform)} {platformLabel(platform)}
                      </span>
                    ))}
                  </dd>
                </div>
              ) : null}
              {app.discount_code ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--muted)]">Offer</dt>
                  <dd className="font-semibold text-amber-200">{app.discount_code}</dd>
                </div>
              ) : null}
              {app.score > 0 ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-[var(--muted)]">Score</dt>
                  <dd className="font-semibold text-zinc-100">{Math.round(app.score)}</dd>
                </div>
              ) : null}
            </dl>
          </section>

          {alternatives.length > 0 ? (
            <section className="card p-4" aria-label="Alternatives">
              <h2 className="text-[15px] font-bold tracking-tight">Alternative to</h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {alternatives.map((alternative) => (
                  <Link
                    key={alternative}
                    href={`/apps?tab=alternatives&alt=${encodeURIComponent(alternative)}`}
                    className="rounded-full bg-amber-200/10 px-2.5 py-1 text-[11px] font-semibold text-amber-100 ring-1 ring-amber-200/20"
                  >
                    {alternative}
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {(app.tags ?? []).length > 0 ? (
            <section className="card p-4" aria-label="Tags">
              <h2 className="text-[15px] font-bold tracking-tight">Tags</h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(app.tags ?? []).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[var(--surface-3)] px-2.5 py-1 text-[11px] font-semibold text-[var(--silver)]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </section>
          ) : null}

          {app.is_self_hosted ? (
            <section className="card p-4" aria-label="Self-hosted">
              <h2 className="flex items-center gap-2 text-[15px] font-bold tracking-tight">
                <Server size={15} aria-hidden /> Self-hosted
              </h2>
              <p className="mt-2 text-[13px] leading-relaxed text-[var(--silver)]">
                This app can be self-hosted on your own server. Check the project link for setup instructions.
              </p>
            </section>
          ) : null}

          {canonical ? (
            <p className="px-1 text-[11px] text-[var(--muted)]">
              Listed {formatDate(app.created_at)}
            </p>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
