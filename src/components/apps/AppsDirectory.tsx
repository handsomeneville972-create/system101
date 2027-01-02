"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Clock,
  Code,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Server,
  Sparkles,
  Tag,
  TicketPercent,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  X,
  Rocket,
} from "lucide-react";
import { AppCard, AppIconTile, AppRow, type AppCardHandlers } from "./AppCard";
import { AppWizard } from "./AppWizard";
import {
  removeApp,
  toggleAppLike,
  toggleAppSave,
} from "@/lib/actions/apps";
import type { AppListItem, MyAppRecord } from "@/lib/data/apps";
import type { AdCampaignRecord, ActiveAdCampaign } from "@/lib/data/app-ads";
import {
  AD_TIERS,
  adPriceKesCents,
  formatKes,
  type AdBilling,
  type AdTierId,
} from "@/lib/app-ads";
import { appPricingLabel, categoryLabel, isOsiLicense } from "@/lib/app-fields";
import { INTERESTS } from "@/lib/domain";
import { LinkifiedText } from "@/components/ui/linkified-text";

export type AppsTab =
  | "discover"
  | "alternatives"
  | "categories"
  | "collections"
  | "myapps"
  | "submit"
  | "advertise";

const TABS: { id: AppsTab; label: string }[] = [
  { id: "discover", label: "Discover" },
  { id: "alternatives", label: "Alternatives" },
  { id: "categories", label: "Categories" },
  { id: "collections", label: "Collections" },
  { id: "myapps", label: "My Apps" },
  { id: "submit", label: "Submit App" },
  { id: "advertise", label: "Advertise" },
];

type DiscoverFilter =
  | "trending"
  | "latest"
  | "network"
  | "opensource"
  | "selfhosted"
  | "free"
  | "ai"
  | "comingsoon"
  | "discounts";

const FILTERS: {
  id: DiscoverFilter;
  label: string;
  icon: typeof TrendingUp;
  desc: string;
  test: (app: AppListItem) => boolean;
}[] = [
  {
    id: "trending",
    label: "Trending",
    icon: TrendingUp,
    desc: "Apps gaining real likes, saves, stars and network traction.",
    test: (app) =>
      app.like_count + app.save_count > 0 ||
      app.network ||
      app.verified ||
      (app.github_cache?.stars ?? 0) > 0,
  },
  {
    id: "latest",
    label: "Latest",
    icon: Clock,
    desc: "Fresh releases and recent updates from makers.",
    test: () => true,
  },
  {
    id: "network",
    label: "From your network",
    icon: Users,
    desc: "Built by people already in your web.",
    test: (app) => app.network,
  },
  {
    id: "opensource",
    label: "Open source",
    icon: Code,
    desc: "Inspect it, fork it, run it your way.",
    test: (app) => isOsiLicense(app.license),
  },
  {
    id: "selfhosted",
    label: "Self-hosted",
    icon: Server,
    desc: "Your server, your data, your rules.",
    test: (app) => app.is_self_hosted,
  },
  {
    id: "free",
    label: "Free",
    icon: Tag,
    desc: "No card, no trial clock, just use it.",
    test: (app) =>
      app.pricing === "free" || (app.pricing_text ?? "").trim().toLowerCase() === "free",
  },
  {
    id: "ai",
    label: "AI-native",
    icon: Sparkles,
    desc: "AI is the product, not a sticker on it.",
    test: (app) => app.is_ai_native,
  },
  {
    id: "comingsoon",
    label: "Coming soon",
    icon: Rocket,
    desc: "Fresh listings opening up.",
    test: (app) => app.is_coming_soon,
  },
  {
    id: "discounts",
    label: "Discount codes",
    icon: TicketPercent,
    desc: "Listings running an offer for the network.",
    test: (app) => Boolean(app.discount_code?.trim()),
  },
];

function searchScore(app: AppListItem, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const tokens = q.split(/\s+/).filter(Boolean);
  const haystack = [
    app.title,
    app.tagline,
    app.description,
    app.category ? categoryLabel(app.category) : "",
    app.subcategory,
    app.author,
    app.author_username,
    app.license,
    app.pricing_text,
    ...(app.tags ?? []),
    ...(app.alternatives ?? []),
    app.alternative_to,
    app.github_repo,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  let score = 0;
  if (app.title.toLowerCase() === q) score += 60;
  if (app.title.toLowerCase().includes(q)) score += 30;
  if (app.tagline?.toLowerCase().includes(q)) score += 16;
  if (haystack.includes(q)) score += 10;
  for (const token of tokens) {
    if (haystack.includes(token)) score += 4;
  }
  return score;
}

function sortForFilter(apps: AppListItem[], filter: DiscoverFilter | null, query: string) {
  const list = [...apps];
  if (query.trim()) {
    return list
      .map((app) => ({ app, relevance: searchScore(app, query) }))
      .filter((entry) => entry.relevance > 0)
      .sort(
        (a, b) =>
          b.relevance - a.relevance ||
          b.app.score - a.app.score ||
          Date.parse(b.app.created_at) - Date.parse(a.app.created_at),
      )
      .map((entry) => entry.app);
  }
  if (filter === "latest") {
    return list.sort(
      (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || b.score - a.score,
    );
  }
  return list.sort(
    (a, b) =>
      b.score - a.score ||
      b.like_count - a.like_count ||
      Date.parse(b.created_at) - Date.parse(a.created_at),
  );
}

function WeightedSponsored({
  campaigns,
  adSeed,
  onOpen,
}: {
  campaigns: ActiveAdCampaign[];
  adSeed: number;
  onOpen: (url: string) => void;
}) {
  const active = useMemo(() => {
    if (campaigns.length === 0) return null;
    const weights = campaigns.map((campaign) => {
      if (campaign.tier === "platinum") return 4;
      if (campaign.tier === "gold") return 2;
      return 1;
    });
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let pick = adSeed % total;
    let selected = campaigns[0];
    for (let i = 0; i < campaigns.length; i += 1) {
      pick -= weights[i];
      if (pick < 0) {
        selected = campaigns[i];
        break;
      }
    }
    return selected;
  }, [campaigns, adSeed]);

  useEffect(() => {
    if (!active) return;
    void fetch("/api/apps/ads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ campaignId: active.id, kind: "impression", placement: "in-list" }),
    }).catch(() => {});
  }, [active]);

  if (!active) return null;
  const handleClick = async () => {
    try {
      const res = await fetch("/api/apps/ads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ campaignId: active.id, kind: "click", placement: "in-list" }),
      });
      const data = (await res.json()) as { destination?: string };
      onOpen(data.destination ?? active.destination_url);
    } catch {
      onOpen(active.destination_url);
    }
  };
  return (
    <article
      className="card app-card-premium hover-card relative flex min-w-0 flex-col p-3"
      aria-label="Sponsored app"
    >
      <div className="flex items-start gap-2.5">
        <span className="oct inline-flex h-10 w-10 shrink-0 items-center justify-center bg-gradient-to-br from-zinc-300 via-zinc-600 to-zinc-800 text-zinc-100">
          <Sparkles size={17} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-[15px] font-bold leading-tight">
            <span className="truncate">{active.brand_name}</span>
            <span className="shrink-0 rounded-full bg-[var(--surface-3)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--silver)]">
              Ad
            </span>
          </p>
          <p className="mt-0.5 text-[12px] text-[var(--muted)]">Sponsored</p>
        </div>
      </div>
      <p className="mt-2 line-clamp-2 min-h-[34px] text-[13px] leading-snug text-[var(--silver)]">
        {active.pitch}
      </p>
      <div className="mt-2.5 flex min-h-[40px] items-center border-t border-white/[0.07] pt-2.5">
        <button
          type="button"
          onClick={() => void handleClick()}
          className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-white px-3 text-[13px] font-bold text-zinc-950 transition hover:bg-zinc-200"
        >
          {active.cta} <ArrowRight size={14} aria-hidden />
        </button>
      </div>
    </article>
  );
}

export function AppsDirectory({
  apps: initialApps,
  myApps: initialMyApps,
  campaigns,
  activeCampaigns,
  adSeed,
  initialTab = "discover",
  initialQuery = "",
  initialAlt = "",
}: {
  apps: AppListItem[];
  myApps: MyAppRecord[];
  campaigns: AdCampaignRecord[];
  activeCampaigns: ActiveAdCampaign[];
  adSeed: number;
  initialTab?: AppsTab;
  initialQuery?: string;
  initialAlt?: string;
}) {
  const router = useRouter();
  const [apps, setApps] = useState(initialApps);
  const [tab, setTab] = useState<AppsTab>(TABS.some((t) => t.id === initialTab) ? initialTab : "discover");
  const [query, setQuery] = useState(initialQuery);
  const [filter, setFilter] = useState<DiscoverFilter | null>(null);
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [altTarget, setAltTarget] = useState<string | null>(initialAlt || null);
  const [categoryTarget, setCategoryTarget] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const appIdsKey = apps.map((app) => app.id).join(",");
  // Refresh GitHub caches every 30 minutes while visible.
  useEffect(() => {
    const ids = appIdsKey.split(",").filter(Boolean);
    if (ids.length === 0) return;
    let cancelled = false;
    const load = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/api/apps/github?ids=${ids.slice(0, 30).join(",")}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          apps?: Record<
            string,
            {
              github_cache?: AppListItem["github_cache"];
              repo_stars?: number | null;
              repo_forks?: number | null;
              repo_open_issues?: number | null;
              repo_license?: string | null;
              repo_language?: string | null;
              repo_last_commit_at?: string | null;
              repo_synced_at?: string | null;
            }
          >;
        };
        if (cancelled || !data.apps) return;
        setApps((previous) =>
          previous.map((app) => {
            const fresh = data.apps?.[app.id];
            if (!fresh) return app;
            return {
              ...app,
              github_cache: fresh.github_cache ?? app.github_cache,
              repo_stars: fresh.repo_stars ?? app.repo_stars,
              repo_forks: fresh.repo_forks ?? app.repo_forks,
              repo_open_issues: fresh.repo_open_issues ?? app.repo_open_issues,
              repo_license: fresh.repo_license ?? app.repo_license,
              repo_language: fresh.repo_language ?? app.repo_language,
            };
          }),
        );
      } catch {
        // Keep cached GitHub values.
      }
    };
    const timer = window.setTimeout(() => void load(), 800);
    const interval = window.setInterval(() => void load(), 30 * 60 * 1000);
    const onVisibility = () => void load();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [appIdsKey]);

  const counts = useMemo(() => {
    const map = new Map<DiscoverFilter, number>();
    for (const item of FILTERS) {
      map.set(item.id, apps.filter(item.test).length);
    }
    return map;
  }, [apps]);

  const filtered = useMemo(() => {
    const active = filter ? FILTERS.find((item) => item.id === filter) : null;
    const base = active ? apps.filter(active.test) : apps;
    return sortForFilter(base, filter, query);
  }, [apps, filter, query]);

  const commitInteraction = async (app: AppListItem, kind: "like" | "save") => {
    const isLiked = kind === "like";
    const next = isLiked ? !app.liked : !app.saved;
    setApps((previous) =>
      previous.map((item) =>
        item.id === app.id
          ? {
              ...item,
              liked: isLiked ? next : item.liked,
              saved: !isLiked ? next : item.saved,
              like_count: isLiked
                ? Math.max(0, item.like_count + (next ? 1 : -1))
                : item.like_count,
              save_count: !isLiked
                ? Math.max(0, item.save_count + (next ? 1 : -1))
                : item.save_count,
            }
          : item,
      ),
    );
    const result = isLiked
      ? await toggleAppLike(app.id, next)
      : await toggleAppSave(app.id, next);
    if (!result.ok) {
      showToast(result.error ?? "Could not update that action.");
      setApps((previous) => previous.map((item) => (item.id === app.id ? app : item)));
      return;
    }
    if (typeof result.count === "number") {
      setApps((previous) =>
        previous.map((item) =>
          item.id === app.id
            ? {
                ...item,
                ...(isLiked
                  ? { like_count: result.count as number }
                  : { save_count: result.count as number }),
              }
            : item,
        ),
      );
    }
  };

  const toggleCompare = (app: AppListItem) => {
    setCompareIds((previous) => {
      if (previous.includes(app.id)) return previous.filter((id) => id !== app.id);
      if (previous.length >= 3) {
        showToast("You can compare up to 3 apps.");
        return previous;
      }
      return [...previous, app.id];
    });
  };

  const openApp = (app: AppListItem) => {
    router.push(`/apps/${app.slug ?? app.id}`);
  };

  const handlers: AppCardHandlers = {
    onOpen: openApp,
    onLike: (app) => void commitInteraction(app, "like"),
    onSave: (app) => void commitInteraction(app, "save"),
    onCompare: toggleCompare,
    compareActive: (app) => compareIds.includes(app.id),
    onAlternative: (target) => {
      setAltTarget(target);
      setTab("alternatives");
    },
    onCategory: (category) => {
      setCategoryTarget(category || null);
      setTab("categories");
    },
  };

  const compareApps = apps.filter((app) => compareIds.includes(app.id));

  const openSponsored = (url: string) => {
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const resultsList =
    layout === "grid" ? (
      <div className="grid gap-3 p-1 sm:grid-cols-2 xl:grid-cols-3">
        {(() => {
          const items: (AppListItem | "sponsored")[] = [...filtered];
          if (activeCampaigns.length > 0) {
            items.splice(Math.min(2, items.length), 0, "sponsored");
          }
          return items.map((item) =>
            item === "sponsored" ? (
              <WeightedSponsored key="sponsored" campaigns={activeCampaigns} adSeed={adSeed} onOpen={openSponsored} />
            ) : (
              <AppCard key={item.id} app={item} handlers={handlers} />
            ),
          );
        })()}
      </div>
    ) : (
      <ol className="mt-2 flex flex-col gap-2.5 p-1">
        {(() => {
          const items: (AppListItem | "sponsored")[] = [...filtered];
          if (activeCampaigns.length > 0) {
            items.splice(Math.min(2, items.length), 0, "sponsored");
          }
          return items.map((item, index) =>
            item === "sponsored" ? (
              <li key="sponsored" className="list-none">
                <WeightedSponsored campaigns={activeCampaigns} adSeed={adSeed} onOpen={openSponsored} />
              </li>
            ) : (
              <AppRow key={item.id} app={item} rank={index + 1} handlers={handlers} />
            ),
          );
        })()}
      </ol>
    );

  const hasActive = Boolean(query.trim() || filter);

  return (
    <main className="mx-auto flex h-full min-h-0 w-full min-w-0 max-w-[1180px] flex-1 flex-col px-3 pb-4 pt-3 md:px-0 lg:py-4">
      <header className="flex shrink-0 flex-wrap items-center gap-3 px-1">
        <span className="spin-hover hidden lg:inline-flex">
          <span className="relative inline-flex h-10 w-10 items-center justify-center">
            <span className="oct oct-frame absolute inset-0 bg-gradient-to-br from-zinc-300 via-zinc-600 to-zinc-800" />
            <span className="oct absolute bg-[#17171a]" style={{ inset: 1.5 }} />
            <LayoutGrid size={19} className="relative z-10 text-zinc-100" aria-hidden />
          </span>
        </span>
        <div className="min-w-0">
          <h1 className="text-[24px] font-bold leading-tight tracking-tight">Apps</h1>
          <p className="text-[12px] text-[var(--muted)]">
            Community apps and the alternatives worth switching to
          </p>
        </div>
        <Link
          href="/apps/publish"
          className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-bold text-zinc-950 transition hover:bg-zinc-200"
        >
          <Upload size={14} aria-hidden /> Submit app
        </Link>
      </header>

      <div className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto px-1 pb-1.5 pt-2" role="tablist" aria-label="Apps sections">
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            role="tab"
            aria-selected={tab === entry.id}
            onClick={() => {
              setTab(entry.id);
              if (entry.id !== "alternatives") setAltTarget(null);
              if (entry.id !== "categories") setCategoryTarget(null);
              router.replace(`/apps?tab=${entry.id}`, { scroll: false });
            }}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-bold transition ${
              tab === entry.id
                ? "bg-white text-zinc-950"
                : "bg-[var(--surface-3)] text-[var(--silver)] hover:text-white"
            }`}
          >
            {entry.label}
          </button>
        ))}
      </div>

      {compareApps.length > 0 && !compareOpen ? (
        <div className="mx-1 mt-1 flex flex-wrap items-center gap-2 rounded-full bg-[#1c1c20] py-2 pl-3 pr-2" role="region" aria-label="Compare">
          <span className="flex -space-x-2">
            {compareApps.map((app) => (
              <AppIconTile key={app.id} app={app} size={30} />
            ))}
          </span>
          <span className="text-[12px] font-semibold text-[var(--silver)]">
            {compareApps.length} of 3 to compare
          </span>
          <span className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="rounded-full px-3 py-1.5 text-[12px] font-bold text-[var(--silver)] hover:bg-[var(--surface-3)] hover:text-white"
            >
              Clear
            </button>
            <button
              type="button"
              disabled={compareApps.length < 2}
              onClick={() => setCompareOpen(true)}
              className="rounded-full bg-white px-3.5 py-1.5 text-[12px] font-bold text-zinc-950 disabled:opacity-40"
            >
              Compare now
            </button>
          </span>
        </div>
      ) : null}

      <div className="relative min-h-0 flex-1 overflow-y-auto pr-0.5">
        {tab === "discover" ? (
          <div className="pb-6">
            <section
              className="card relative mt-1 overflow-hidden p-3.5 sm:p-4"
              aria-label="Find apps"
            >
              <div
                className="pointer-events-none absolute inset-0"
                aria-hidden="true"
                style={{
                  background:
                    "linear-gradient(90deg, rgba(5,5,7,.96) 0%, rgba(5,5,7,.88) 42%, rgba(5,5,7,.52) 68%, rgba(5,5,7,.18) 100%), linear-gradient(0deg, rgba(5,5,7,.55), transparent 55%)",
                }}
              />
              <div className="relative">
                <h2 className="max-w-[600px] text-[clamp(18px,2.6vw,24px)] font-bold leading-snug tracking-tight">
                  Find apps from your network, or alternative to the one you are leaving
                </h2>
                <div className="search-swirl relative mt-2.5 max-w-[600px]">
                  <label className="flex items-center gap-2.5 rounded-full">
                    <Search size={17} className="shrink-0 text-[var(--muted)]" aria-hidden />
                    <input
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Search apps, or type what you want to replace..."
                      aria-label="Search apps"
                      className="w-full min-w-0 bg-transparent text-[14px] outline-none"
                    />
                    {query ? (
                      <button
                        type="button"
                        aria-label="Clear search"
                        onClick={() => setQuery("")}
                        className="shrink-0 text-[var(--muted)] hover:text-white"
                      >
                        <X size={16} aria-hidden />
                      </button>
                    ) : null}
                  </label>
                </div>
              </div>
            </section>

            <div
              className="filter-marquee no-scrollbar -mx-1 mt-2.5 px-1 pb-1 pt-0.5"
              role="group"
              aria-label="Filter apps"
            >
              <div className="filter-marquee-track">
                {[0, 1].map((copy) => (
                  <div
                    key={copy}
                    aria-hidden={copy === 1 || undefined}
                    className={`flex shrink-0 gap-2 pr-2 ${copy === 1 ? "filter-marquee-duplicate" : ""}`}
                  >
                    {FILTERS.map((entry) => {
                      const Icon = entry.icon;
                      const active = filter === entry.id;
                      const count = counts.get(entry.id) ?? 0;
                      return (
                        <button
                          key={`${copy}-${entry.id}`}
                          type="button"
                          aria-pressed={active}
                          tabIndex={copy === 1 ? -1 : undefined}
                          title={entry.desc}
                          onClick={() => {
                            setFilter((current) => (current === entry.id ? null : entry.id));
                          }}
                          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-bold transition ${
                            active
                              ? "bg-white text-zinc-950"
                              : "bg-[var(--surface-3)] text-[var(--silver)] hover:text-white"
                          }`}
                        >
                          <Icon size={14} aria-hidden /> {entry.label}
                          <span className={active ? "text-zinc-500" : "text-[var(--muted)]"}>{count}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-3 px-1">
              <p className="text-[13px] font-semibold text-[var(--muted)]" role="status">
                {filtered.length} {filtered.length === 1 ? "app" : "apps"}
                {query.trim() ? ` for “${query.trim()}”` : ""}
              </p>
              {hasActive ? (
                <button
                  type="button"
                  onClick={() => {
                    setFilter(null);
                    setQuery("");
                  }}
                  className="rounded-full px-2 py-1 text-[13px] font-bold text-zinc-100 underline decoration-zinc-600 underline-offset-2 transition hover:decoration-white"
                >
                  Clear
                </button>
              ) : null}
              <div className="ml-auto flex rounded-full bg-[var(--surface-3)] p-1" role="group" aria-label="Layout">
                <button
                  type="button"
                  aria-label="Grid view"
                  aria-pressed={layout === "grid"}
                  onClick={() => setLayout("grid")}
                  className={`inline-flex h-8 w-9 items-center justify-center rounded-full transition ${
                    layout === "grid" ? "bg-white text-zinc-950" : "text-[var(--silver)] hover:text-white"
                  }`}
                >
                  <LayoutGrid size={15} aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label="List view"
                  aria-pressed={layout === "list"}
                  onClick={() => setLayout("list")}
                  className={`inline-flex h-8 w-9 items-center justify-center rounded-full transition ${
                    layout === "list" ? "bg-white text-zinc-950" : "text-[var(--silver)] hover:text-white"
                  }`}
                >
                  <List size={15} aria-hidden />
                </button>
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="card mt-2 px-4 py-8 text-center">
                <p className="text-[15px] font-bold">
                  {apps.length === 0 ? "No apps yet" : "No apps match that yet"}
                </p>
                <p className="mx-auto mt-1 max-w-[420px] text-[13px] text-[var(--silver)]">
                  {apps.length === 0
                    ? "Submit your app and be the first listing in the directory."
                    : "Clear the search, or submit the missing app."}
                </p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {hasActive ? (
                    <button
                      type="button"
                      onClick={() => {
                        setFilter(null);
                        setQuery("");
                      }}
                      className="rounded-full bg-white px-5 py-2.5 text-[13px] font-bold text-zinc-950"
                    >
                      Clear
                    </button>
                  ) : null}
                  <Link
                    href="/apps/publish"
                    className="rounded-full bg-[var(--surface-3)] px-5 py-2.5 text-[13px] font-bold text-zinc-100 hover:bg-zinc-700"
                  >
                    Submit app
                  </Link>
                </div>
              </div>
            ) : (
              <div className="mt-2">{resultsList}</div>
            )}
          </div>
        ) : null}

        {tab === "alternatives" ? (
          <div className="pb-6 pt-2">
            {altTarget ? (
              <>
                <div className="flex flex-wrap items-center gap-3 px-1">
                  <button
                    type="button"
                    onClick={() => setAltTarget(null)}
                    className="inline-flex items-center gap-1 text-[13px] font-bold text-[var(--silver)] hover:text-white"
                  >
                    <ArrowLeft size={14} aria-hidden /> All alternatives
                  </button>
                  <h2 className="w-full text-[20px] font-bold tracking-tight">
                    Alternatives to {altTarget}
                  </h2>
                </div>
                {apps.filter(
                  (app) =>
                    app.alternative_to === altTarget ||
                    (app.alternatives ?? []).includes(altTarget),
                ).length === 0 ? (
                  <div className="card mt-3 p-6 text-center text-[13px] text-[var(--silver)]">
                    No alternatives to {altTarget} yet.{" "}
                    <Link href="/apps/publish" className="text-white underline">
                      Submit the first one
                    </Link>
                    .
                  </div>
                ) : (
                  <div className="mt-3 grid gap-3 p-1 sm:grid-cols-2 xl:grid-cols-3">
                    {sortForFilter(
                      apps.filter(
                        (app) =>
                          app.alternative_to === altTarget ||
                          (app.alternatives ?? []).includes(altTarget),
                      ),
                      null,
                      "",
                    ).map((app) => (
                      <AppCard key={app.id} app={app} handlers={handlers} />
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                <h2 className="px-1 text-[20px] font-bold tracking-tight">What are you leaving?</h2>
                <p className="mt-0.5 px-1 text-[13px] text-[var(--silver)]">
                  Pick a tool and see what the network ranks above it.
                </p>
                {(() => {
                  const tools = new Map<string, number>();
                  for (const app of apps) {
                    const list = app.alternatives?.length
                      ? app.alternatives
                      : app.alternative_to
                        ? [app.alternative_to]
                        : [];
                    for (const tool of list) {
                      tools.set(tool, (tools.get(tool) ?? 0) + 1);
                    }
                  }
                  if (tools.size === 0) {
                    return (
                      <div className="card mt-3 p-6 text-center text-[13px] text-[var(--silver)]">
                        No alternatives listed yet.{" "}
                        <Link href="/apps/publish" className="text-white underline">
                          Submit an app
                        </Link>{" "}
                        with an alternative-to tag.
                      </div>
                    );
                  }
                  return (
                    <div className="mt-3 grid gap-3 p-1 sm:grid-cols-2 xl:grid-cols-3">
                      {Array.from(tools.entries())
                        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
                        .map(([name, count]) => (
                          <button
                            key={name}
                            type="button"
                            onClick={() => setAltTarget(name)}
                            className="card hover-card group relative overflow-hidden p-3.5 text-left"
                          >
                            <span className="flex items-center gap-2.5">
                              <span className="spin-hover relative inline-flex h-10 w-10 shrink-0 items-center justify-center">
                                <span className="oct oct-frame absolute inset-0 bg-gradient-to-br from-zinc-300 via-zinc-600 to-zinc-800" />
                                <span className="oct absolute bg-[#17171a]" style={{ inset: 1.5 }} />
                                <span className="relative z-10 text-zinc-100">
                                  <LayoutGrid size={18} aria-hidden />
                                </span>
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[15px] font-bold tracking-tight">{name}</span>
                                <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-[var(--surface-3)] px-2 py-0.5 text-[11px] font-bold text-zinc-100">
                                  {count} {count === 1 ? "alternative" : "alternatives"}{" "}
                                  <ArrowRight size={11} aria-hidden />
                                </span>
                              </span>
                            </span>
                          </button>
                        ))}
                    </div>
                  );
                })()}
              </>
            )}
          </div>
        ) : null}

        {tab === "categories" ? (
          <div className="pb-6 pt-2">
            {categoryTarget ? (
              <>
                <div className="flex flex-wrap items-center gap-3 px-1">
                  <button
                    type="button"
                    onClick={() => setCategoryTarget(null)}
                    className="inline-flex items-center gap-1 text-[13px] font-bold text-[var(--silver)] hover:text-white"
                  >
                    <ArrowLeft size={14} aria-hidden /> All categories
                  </button>
                  <h2 className="w-full text-[20px] font-bold tracking-tight">
                    {categoryLabel(categoryTarget) ?? categoryTarget}
                  </h2>
                </div>
                {apps.filter((app) => app.category === categoryTarget).length === 0 ? (
                  <div className="card mt-3 p-6 text-center text-[13px] text-[var(--silver)]">
                    No apps in this category yet.
                  </div>
                ) : (
                  <div className="mt-3 grid gap-3 p-1 sm:grid-cols-2 xl:grid-cols-3">
                    {apps
                      .filter((app) => app.category === categoryTarget)
                      .map((app) => (
                        <AppCard key={app.id} app={app} handlers={handlers} />
                      ))}
                  </div>
                )}
              </>
            ) : (
              <>
                <h2 className="px-1 text-[20px] font-bold tracking-tight">Categories</h2>
                <p className="mt-0.5 px-1 text-[13px] text-[var(--silver)]">
                  Browse the directory by what the app does.
                </p>
                <div className="mt-3 grid gap-3 p-1 sm:grid-cols-2 xl:grid-cols-3">
                  {INTERESTS.map((interest) => {
                    const count = apps.filter((app) => app.category === interest.slug).length;
                    return (
                      <button
                        key={interest.slug}
                        type="button"
                        onClick={() => setCategoryTarget(interest.slug)}
                        className="card hover-card group relative overflow-hidden p-3.5 text-left"
                      >
                        <span className="flex items-start gap-2.5">
                          <span className="spin-hover relative inline-flex h-10 w-10 shrink-0 items-center justify-center">
                            <span className="oct oct-frame absolute inset-0 bg-gradient-to-br from-zinc-300 via-zinc-600 to-zinc-800" />
                            <span className="oct absolute bg-[#17171a]" style={{ inset: 1.5 }} />
                            <span className="relative z-10 text-zinc-100">
                              <LayoutGrid size={18} aria-hidden />
                            </span>
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[15px] font-bold tracking-tight">
                              {interest.label}
                            </span>
                            <span className="mt-0.5 line-clamp-2 block text-[13px] leading-snug text-[var(--silver)]">
                              {interest.blurb}
                            </span>
                            <span className="mt-2 inline-flex rounded-full bg-[var(--surface-3)] px-2 py-0.5 text-[11px] font-bold text-zinc-100">
                              {count} {count === 1 ? "app" : "apps"}
                            </span>
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        ) : null}

        {tab === "collections" ? (
          <div className="pb-6 pt-2">
            <h2 className="px-1 text-[20px] font-bold tracking-tight">Collections</h2>
            <p className="mt-0.5 px-1 text-[13px] text-[var(--silver)]">
              Shelves the network keeps stocked.
            </p>
            <div className="mt-3 grid gap-3 p-1 sm:grid-cols-2">
              {FILTERS.map((entry) => {
                const Icon = entry.icon;
                const list = apps.filter(entry.test);
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      setFilter(entry.id);
                      setQuery("");
                      setTab("discover");
                      router.replace("/apps?tab=discover", { scroll: false });
                    }}
                    className="card hover-card group relative overflow-hidden p-3.5 text-left"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="spin-hover relative inline-flex h-10 w-10 shrink-0 items-center justify-center">
                        <span className="oct oct-frame absolute inset-0 bg-gradient-to-br from-zinc-300 via-zinc-600 to-zinc-800" />
                        <span className="oct absolute bg-[#17171a]" style={{ inset: 1.5 }} />
                        <span className="relative z-10 text-zinc-100">
                          <Icon size={18} aria-hidden />
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-bold tracking-tight">{entry.label}</span>
                        <span className="text-[12px] font-semibold text-[var(--muted)]">
                          {list.length} {list.length === 1 ? "app" : "apps"}
                        </span>
                      </span>
                      <ArrowRight size={16} className="ml-auto shrink-0 text-[var(--muted)]" aria-hidden />
                    </span>
                    <span className="mt-2 line-clamp-2 block text-[13px] leading-snug text-[var(--silver)]">
                      {entry.desc}
                    </span>
                    <span className="mt-2 flex -space-x-2">
                      {list.slice(0, 5).map((app) => (
                        <AppIconTile key={app.id} app={app} size={26} />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {tab === "myapps" ? (
          <div className="pb-8 pt-2">
            <div className="flex flex-wrap items-center gap-3 px-1">
              <div className="min-w-0 flex-1">
                <h2 className="text-[20px] font-bold tracking-tight">My Apps</h2>
                <p className="mt-0.5 text-[13px] text-[var(--silver)]">
                  Your listings, payment status and real performance. Paid listings are
                  live to the public while under review, then switch to Approved.
                </p>
              </div>
              <Link
                href="/apps/publish"
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-[13px] font-bold text-zinc-950 hover:bg-zinc-200"
              >
                <Plus size={15} aria-hidden /> Submit app
              </Link>
            </div>
            {initialMyApps.length === 0 ? (
              <div className="card mt-4 p-6 text-center text-[13px] text-[var(--silver)]">
                No apps yet.{" "}
                <Link href="/apps/publish" className="text-white underline">
                  Submit your first app
                </Link>
                .
              </div>
            ) : (
              <div className="mt-4 grid gap-3 p-1 lg:grid-cols-2">
                {initialMyApps.map((app) => {
                  const statusLabel =
                    app.status === "approved"
                      ? "Approved"
                      : app.status === "live_under_review"
                        ? "Live · Under review"
                        : "Draft";
                  const publicHref = `/apps/${app.slug ?? app.id}${
                    app.status === "unpaid" ? "?preview=1" : ""
                  }`;
                  return (
                    <article key={app.id} className="card app-card-premium relative overflow-hidden p-4">
                      <div className="flex items-start gap-3">
                        <AppIconTile app={app} size={44} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[15px] font-bold tracking-tight">{app.title}</p>
                          <p className="truncate text-[12px] text-[var(--muted)]">
                            <LinkifiedText text={app.tagline || app.description || "No description"} />
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            app.status === "approved"
                              ? "bg-[var(--surface-3)] text-[var(--green)]"
                              : app.status === "live_under_review"
                                ? "bg-amber-200/15 text-amber-200"
                                : "bg-[var(--surface-3)] text-amber-300"
                          }`}
                        >
                          {statusLabel}
                        </span>
                      </div>
                      <div className="mt-4 grid grid-cols-4 gap-2 text-center" aria-label={`${app.title} stats`}>
                        {[
                          ["Views", app.views],
                          ["Clicks", app.clicks],
                          ["Likes", app.like_count],
                          ["Saves", app.save_count],
                        ].map(([label, value]) => (
                          <div key={String(label)} className="rounded-xl bg-black/30 px-1 py-2">
                            <p className="text-[14px] font-bold">{value}</p>
                            <p className="text-[10px] font-semibold text-[var(--muted)]">{label}</p>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <Link
                          href={`/apps/publish/edit/${app.id}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-3)] px-4 py-2 text-[13px] font-bold text-zinc-100 hover:bg-zinc-700"
                        >
                          <Pencil size={14} aria-hidden /> Edit listing
                        </Link>
                        <Link
                          href={publicHref}
                          className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-bold text-zinc-950 hover:bg-zinc-200"
                        >
                          View app <ArrowRight size={13} aria-hidden />
                        </Link>
                        <form
                          className="ml-auto inline-flex"
                          onSubmit={async (event) => {
                            event.preventDefault();
                            const formData = new FormData();
                            formData.set("app_id", app.id);
                            await removeApp(formData);
                          }}
                        >
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-bold text-red-300 hover:bg-[var(--surface-3)]"
                          >
                            <Trash2 size={14} aria-hidden /> Delete
                          </button>
                        </form>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}

        {tab === "submit" ? (
          <div className="pb-8 pt-1">
            <div className="card p-4 sm:p-5">
              <h2 className="text-[20px] font-bold tracking-tight">Submit app</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-[var(--silver)]">
                Upload your icon and 1–3 screenshots, enter your details, and submit.
                Listing an app is free. Basic and Pro include 1 listing; Plus includes up to 5.
                Submissions go live to the public while under review.
              </p>
              <div className="mt-4">
                <AppWizard />
              </div>
            </div>
          </div>
        ) : null}

        {tab === "advertise" ? (
          <AdvertiseView campaigns={campaigns} />
        ) : null}
      </div>

      {compareOpen && compareApps.length >= 2 ? (
        <div
          className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 p-3 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Compare apps"
          onClick={() => setCompareOpen(false)}
        >
          <div
            className="sheet-in max-h-[88dvh] w-full max-w-4xl overflow-y-auto rounded-[24px] border border-[var(--line)] bg-[var(--surface-2)] p-4 sm:p-5"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[18px] font-bold tracking-tight">Compare apps</h2>
              <button
                type="button"
                aria-label="Close compare"
                onClick={() => setCompareOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-3)]"
              >
                <X size={16} aria-hidden />
              </button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {compareApps.map((app) => (
                <div key={app.id} className="card p-3.5">
                  <div className="flex items-center gap-2.5">
                    <AppIconTile app={app} size={40} />
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-bold">{app.title}</p>
                      <p className="truncate text-[11px] text-[var(--muted)]">{app.author ?? "Member"}</p>
                    </div>
                  </div>
                  <dl className="mt-3 flex flex-col gap-1.5 text-[12px]">
                    {[
                      ["Pricing", appPricingLabel(app.pricing, app.pricing_text) ?? "—"],
                      ["Category", categoryLabel(app.category) ?? "—"],
                      ["License", app.github_cache?.license ?? app.license ?? "—"],
                      ["Platforms", (app.platforms ?? []).join(", ") || "—"],
                      ["Score", String(Math.round(app.score))],
                      ["Likes / saves", `${app.like_count} / ${app.save_count}`],
                      ["GitHub stars", app.github_cache ? String(app.github_cache.stars) : "—"],
                    ].map(([label, value]) => (
                      <div key={label} className="flex justify-between gap-2">
                        <dt className="text-[var(--muted)]">{label}</dt>
                        <dd className="text-right font-semibold text-zinc-100">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="toast-in fixed bottom-6 left-1/2 z-[95] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full border border-[var(--line-strong)] bg-[#1d1d21] px-5 py-2.5 text-center text-[13px] font-semibold text-white shadow-2xl"
        >
          {toast}
        </div>
      ) : null}
    </main>
  );
}

function AdvertiseView({
  campaigns,
}: {
  campaigns: AdCampaignRecord[];
}) {
  const [billing, setBilling] = useState<AdBilling>("monthly");
  const [placement, setPlacement] = useState<"in-list" | "home-video">("in-list");
  const [selectedTier, setSelectedTier] = useState<AdTierId | null>(null);
  const [brandName, setBrandName] = useState("");
  const [pitch, setPitch] = useState("");
  const [cta, setCta] = useState("Learn more");
  const [destinationUrl, setDestinationUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const startCheckout = async () => {
    if (!selectedTier) return;
    if (!brandName.trim() || !pitch.trim() || !/^https:\/\//i.test(destinationUrl.trim())) {
      setError("Enter brand name, pitch and a valid https:// destination URL.");
      return;
    }
    if (placement === "home-video" && !/^https:\/\//i.test(videoUrl.trim())) {
      setError("Enter a valid https:// video URL for the Home feed video ad.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/checkout/app-ad", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          tier: selectedTier,
          billing,
          brandName,
          pitch,
          cta,
          destinationUrl,
          placement,
          videoUrl,
        }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      setError(data.error ?? "Could not start checkout.");
    } catch {
      setError("Could not start checkout.");
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    "min-h-11 w-full rounded-2xl border border-[var(--line)] bg-black/30 px-4 text-[14px] outline-none focus:border-[var(--line-strong)]";

  return (
    <div className="pb-10 pt-2">
      <div className="flex flex-wrap items-end gap-3 px-1">
        <div className="min-w-0 flex-1">
          <h2 className="text-[22px] font-bold tracking-tight">Advertise on De&apos;System</h2>
          <p className="mt-0.5 text-[13px] text-[var(--silver)]">
            Sponsored Apps directory placement or a Home feed video promotion, clearly labelled as an ad. Never shown in private chats.
          </p>
        </div>
        <div className="inline-flex rounded-full bg-[var(--surface-3)] p-1" role="group" aria-label="Billing period">
          {(["monthly", "yearly"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={billing === option}
              onClick={() => setBilling(option)}
              className={`rounded-full px-4 py-1.5 text-[13px] font-bold transition ${
                billing === option ? "bg-white text-zinc-950" : "text-[var(--silver)] hover:text-white"
              }`}
            >
              {option === "monthly" ? "Monthly" : "Yearly"}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 px-1" role="group" aria-label="Ad placement">
        {([
          ["in-list", "Apps directory"],
          ["home-video", "Home feed video"],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={placement === value}
            onClick={() => { setPlacement(value); setError(""); }}
            className={`rounded-full px-4 py-1.5 text-[12.5px] font-bold transition ${placement === value ? "bg-white text-zinc-950" : "border border-[var(--line)] text-[var(--silver)] hover:text-white"}`}
          >
            {label}
          </button>
        ))}
        <span className="text-[11.5px] text-[var(--muted)]">
          {placement === "home-video" ? "Video plays in the Home feed for Basic members; hidden for Pro and Plus." : "Card appears in Discover results for Basic members; hidden for Pro and Plus."}
        </span>
      </div>

      <div className="mt-4 grid gap-3 p-1 lg:grid-cols-3">
        {AD_TIERS.map((tier) => {
          const price = adPriceKesCents(tier.id, billing);
          const active = selectedTier === tier.id;
          return (
            <article
              key={tier.id}
              className={`card relative flex flex-col p-5 ${
                tier.popular ? "shadow-[inset_0_0_0_1.5px_rgba(252,211,119,.55)]" : ""
              } ${active ? "border-amber-200/60" : ""}`}
            >
              <p className="flex items-center gap-2 text-[16px] font-bold tracking-tight">
                {tier.name}
                {tier.popular ? (
                  <span className="rounded-full bg-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-zinc-950">
                    Most popular
                  </span>
                ) : null}
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--silver)]">{tier.blurb}</p>
              <p className="mt-4 text-[30px] font-bold leading-none tracking-tight">
                {formatKes(price)}
                <span className="text-[13px] font-semibold text-[var(--muted)]">
                  /{billing === "yearly" ? "year" : "month"}
                </span>
              </p>
              <ul className="mt-4 flex flex-1 flex-col gap-2">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-[13px] text-zinc-200">
                    <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-md bg-amber-200/90 text-zinc-950">
                      <BadgeCheck size={11} aria-hidden />
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => {
                  setSelectedTier(tier.id);
                  setError("");
                }}
                className={`mt-5 min-h-[44px] w-full rounded-full py-3 text-[14px] font-bold transition ${
                  tier.popular || active
                    ? "bg-white text-zinc-950 hover:bg-zinc-200"
                    : "bg-[var(--surface-3)] text-zinc-100 hover:bg-zinc-700"
                }`}
              >
                {active ? `Selected ${tier.name}` : `Choose ${tier.name}`}
              </button>
            </article>
          );
        })}
      </div>

      {selectedTier ? (
        <section className="card mt-4 p-4 sm:p-5" aria-label="Campaign checkout">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[16px] font-bold tracking-tight">
              New {AD_TIERS.find((tier) => tier.id === selectedTier)?.name} campaign
            </h3>
            <span className="text-[13px] font-semibold text-[var(--muted)]">
              {formatKes(adPriceKesCents(selectedTier, billing))} /{billing === "yearly" ? "year" : "month"}
            </span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-[12px] font-semibold text-[var(--silver)]">
              Brand name
              <input
                value={brandName}
                onChange={(event) => setBrandName(event.target.value)}
                className={`${inputClass} mt-1.5`}
                placeholder="Your company or product"
              />
            </label>
            <label className="text-[12px] font-semibold text-[var(--silver)]">
              CTA label
              <input
                value={cta}
                onChange={(event) => setCta(event.target.value)}
                className={`${inputClass} mt-1.5`}
                placeholder="Learn more"
              />
            </label>
            <label className="text-[12px] font-semibold text-[var(--silver)] sm:col-span-2">
              One-line pitch
              <input
                value={pitch}
                onChange={(event) => setPitch(event.target.value)}
                className={`${inputClass} mt-1.5`}
                placeholder="What should builders know about your product?"
              />
            </label>
            <label className="text-[12px] font-semibold text-[var(--silver)] sm:col-span-2">
              Destination URL
              <input
                value={destinationUrl}
                onChange={(event) => setDestinationUrl(event.target.value)}
                className={`${inputClass} mt-1.5`}
                placeholder="https://example.com"
              />
            </label>
            {placement === "home-video" ? (
              <label className="text-[12px] font-semibold text-[var(--silver)] sm:col-span-2">
                Video URL (HTTPS MP4/WebM)
                <input
                  value={videoUrl}
                  onChange={(event) => setVideoUrl(event.target.value)}
                  className={`${inputClass} mt-1.5`}
                  placeholder="https://cdn.example.com/ad.mp4"
                />
                {/^https:\/\//i.test(videoUrl.trim()) ? (
                  <video
                    src={videoUrl.trim()}
                    controls
                    muted
                    playsInline
                    preload="metadata"
                    className="mt-2 max-h-44 w-full rounded-xl border border-white/10 bg-black object-contain"
                  />
                ) : null}
              </label>
            ) : null}
          </div>
          {error ? (
            <p role="alert" className="mt-3 text-[13px] font-semibold text-red-300">
              {error}
            </p>
          ) : null}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void startCheckout()}
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-white px-6 text-[14px] font-bold text-zinc-950 hover:bg-zinc-200 disabled:opacity-50"
            >
              {busy ? "Starting checkout…" : `Pay ${formatKes(adPriceKesCents(selectedTier, billing))} with Paystack`}
            </button>
            <button
              type="button"
              onClick={() => setSelectedTier(null)}
              className="rounded-full bg-[var(--surface-3)] px-5 py-2.5 text-[13px] font-bold text-zinc-100"
            >
              Cancel
            </button>
          </div>
        </section>
      ) : null}

      <section className="mt-6 px-1" aria-label="Your campaigns">
        <h3 className="text-[16px] font-bold tracking-tight">Your campaigns</h3>
        {campaigns.length === 0 ? (
          <p className="mt-2 text-[13px] text-[var(--silver)]">
            No campaigns yet. Choose a tier above to start a sponsored placement.
          </p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {campaigns.map((campaign) => (
              <article key={campaign.id} className="card p-4">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-bold">{campaign.brand_name}</p>
                    <p className="truncate text-[12px] text-[var(--muted)]">{campaign.pitch}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      campaign.status === "active"
                        ? "bg-emerald-400/15 text-emerald-300"
                        : campaign.status === "pending_payment"
                          ? "bg-amber-200/15 text-amber-200"
                          : "bg-[var(--surface-3)] text-[var(--silver)]"
                    }`}
                  >
                    {campaign.status === "pending_payment"
                      ? "Pending payment"
                      : campaign.status === "active"
                        ? "Active"
                        : campaign.status === "paused"
                          ? "Paused"
                          : "Expired"}
                  </span>
                </div>
                <p className="mt-2 text-[12px] font-semibold text-[var(--silver)]">
                  {campaign.tier[0].toUpperCase() + campaign.tier.slice(1)} · {campaign.billing} ·{" "}
                  {formatKes(campaign.price_kes_cents)} · Placement:{" "}
                  {campaign.placements.map((slot) => slot === "home-video" ? "Home feed video" : "Apps directory").join(", ") || "Apps directory"}
                </p>
                {campaign.ends_at ? (
                  <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                    Ends {new Date(campaign.ends_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </p>
                ) : null}
                <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                  <div className="rounded-xl bg-black/30 px-2 py-2">
                    <p className="text-[15px] font-bold">{campaign.impressions}</p>
                    <p className="text-[11px] font-semibold text-[var(--muted)]">Impressions</p>
                  </div>
                  <div className="rounded-xl bg-black/30 px-2 py-2">
                    <p className="text-[15px] font-bold">{campaign.clicks}</p>
                    <p className="text-[11px] font-semibold text-[var(--muted)]">Clicks</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
