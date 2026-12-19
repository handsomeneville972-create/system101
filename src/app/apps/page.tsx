import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, LayoutGrid, SearchX, X } from "lucide-react";
import { AppCard, AppRow } from "@/components/apps/AppCard";
import { AppsToolbar, type AppFilters } from "@/components/apps/AppsToolbar";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { listApps } from "@/lib/data/apps";
import { INTERESTS } from "@/lib/domain";
import { categoryLabel, PRICING_OPTIONS, platformLabel } from "@/lib/app-fields";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const instant = false;

export const metadata: Metadata = pageMetadata({
  title: "Apps built by members",
  description: `Browse apps built by ${SITE.name} members: what each one does, who it is for, pricing, platforms, screenshots and source links. Share your own app for a one-time fee.`,
  path: "/apps",
});

type Query = Record<string, string | string[] | undefined>;

const SORTS = new Set(["newest", "updated", "stars", "az"]);
const PRICING_VALUES = new Set<string>(PRICING_OPTIONS.map((option) => option.value));

function value(query: Query, key: string): string {
  const raw = query[key];
  return typeof raw === "string" ? raw.trim() : "";
}

function hrefWith(filters: AppFilters, updates: Partial<AppFilters>): string {
  const next = { ...filters, ...updates };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.category) params.set("category", next.category);
  if (next.pricing) params.set("pricing", next.pricing);
  if (next.sort && next.sort !== "newest") params.set("sort", next.sort);
  if (next.view === "list") params.set("view", "list");
  const query = params.toString();
  return query ? `/apps?${query}` : "/apps";
}

export default async function AppsDirectory({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const query = await searchParams;
  const sortRaw = value(query, "sort");
  const pricingRaw = value(query, "pricing");
  const filters: AppFilters = {
    q: value(query, "q"),
    category: value(query, "category"),
    pricing: PRICING_VALUES.has(pricingRaw) ? pricingRaw : "",
    sort: SORTS.has(sortRaw) ? sortRaw : "newest",
    view: value(query, "view") === "list" ? "list" : "grid",
  };

  const apps = await listApps(200);

  const categories = new Map<string, number>();
  for (const app of apps) {
    if (!app.category) continue;
    categories.set(app.category, (categories.get(app.category) ?? 0) + 1);
  }
  const knownCategories = INTERESTS.map((interest) => ({
    slug: interest.slug,
    label: interest.label,
    count: categories.get(interest.slug) ?? 0,
  })).filter((category) => category.count > 0);
  const legacyCategories = Array.from(categories.entries())
    .filter(([slug]) => !INTERESTS.some((interest) => interest.slug === slug))
    .map(([slug, count]) => ({ slug, label: categoryLabel(slug) ?? slug, count }));
  const categoryOptions = [...knownCategories, ...legacyCategories];
  // Keep an active filter visible even when its category has no listings yet.
  if (
    filters.category &&
    !categoryOptions.some((category) => category.slug === filters.category)
  ) {
    categoryOptions.push({
      slug: filters.category,
      label: categoryLabel(filters.category) ?? filters.category,
      count: 0,
    });
  }

  const needle = filters.q.toLowerCase();
  const filtered = apps
    .filter((app) => {
      if (filters.category && app.category !== filters.category) return false;
      if (filters.pricing && app.pricing !== filters.pricing) return false;
      if (!needle) return true;
      return [
        app.title,
        app.tagline,
        app.description,
        app.author,
        app.category,
        ...(app.platforms ?? []).map(platformLabel),
        ...(app.tags ?? []),
      ]
        .filter(Boolean)
        .some((entry) => String(entry).toLowerCase().includes(needle));
    })
    .sort((a, b) => {
      if (filters.sort === "az") return a.title.localeCompare(b.title);
      if (filters.sort === "stars") {
        return (b.repo_stars ?? -1) - (a.repo_stars ?? -1);
      }
      if (filters.sort === "updated") {
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

  const hasFilters = Boolean(filters.q || filters.category || filters.pricing);
  const activeChips = [
    filters.q
      ? { label: `“${filters.q}”`, href: hrefWith(filters, { q: "" }) }
      : null,
    filters.category
      ? {
          label: categoryLabel(filters.category) ?? filters.category,
          href: hrefWith(filters, { category: "" }),
        }
      : null,
    filters.pricing
      ? {
          label:
            PRICING_OPTIONS.find((option) => option.value === filters.pricing)?.label ??
            filters.pricing,
          href: hrefWith(filters, { pricing: "" }),
        }
      : null,
  ].filter((chip): chip is { label: string; href: string } => chip !== null);

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <Breadcrumbs
        path="/apps"
        items={[
          { name: "Home", href: "/" },
          { name: "Apps", href: "/apps" },
        ]}
      />

      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
            The directory
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.045em] text-balance sm:text-[2.75rem] sm:leading-[1.05]">
            Apps built by members.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-400">
            Tools, experiments and products made by people in the network. Compare
            pricing, platforms and source, then open the ones that fit.
          </p>
        </div>
        <Link
          href="/apps/publish"
          className="btn-pill inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start bg-white px-5 text-sm font-medium text-black transition-colors hover:bg-zinc-200 sm:self-auto"
        >
          Share your app
          <ArrowUpRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>

      <div className="mt-8">
        <AppsToolbar
          filters={filters}
          categories={categoryOptions}
          total={apps.length}
        />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-zinc-400" aria-live="polite">
          <span className="font-medium text-zinc-200">{filtered.length}</span>{" "}
          app{filtered.length === 1 ? "" : "s"}
          {hasFilters ? " match your filters" : " in the directory"}
        </p>
        {activeChips.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {activeChips.map((chip) => (
              <Link
                key={chip.label}
                href={chip.href}
                className="inline-flex items-center gap-1 rounded-full border border-white/[0.12] bg-white/[0.03] px-2.5 py-1 text-[11px] text-zinc-300 transition-colors hover:border-white/[0.24] hover:text-white"
              >
                {chip.label}
                <X className="h-3 w-3 text-zinc-500" aria-hidden />
              </Link>
            ))}
            <Link
              href="/apps"
              className="px-1 text-[11px] text-zinc-500 underline underline-offset-4 hover:text-zinc-300"
            >
              Clear all
            </Link>
          </div>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-white/[0.08] bg-[#0a0a0a] px-6 py-16 text-center">
          {hasFilters ? (
            <SearchX className="mx-auto h-7 w-7 text-zinc-600" aria-hidden />
          ) : (
            <LayoutGrid className="mx-auto h-7 w-7 text-zinc-600" aria-hidden />
          )}
          <p className="mt-3 text-sm text-zinc-300">
            {hasFilters ? "No apps match those filters." : "No apps yet."}
          </p>
          <p className="mt-1 text-sm text-zinc-400">
            {hasFilters
              ? "Try another category, or clear the search."
              : "Yours could be the first one here."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {hasFilters ? (
              <Link
                href="/apps"
                className="btn-pill border border-white/[0.14] px-4 py-2 text-sm text-zinc-200 hover:bg-white/[0.04]"
              >
                Clear filters
              </Link>
            ) : null}
            <Link
              href="/apps/publish"
              className="btn-pill bg-white px-4 py-2 text-sm font-medium text-black hover:bg-zinc-200"
            >
              Share your app
            </Link>
          </div>
        </div>
      ) : filters.view === "list" ? (
        <div className="mt-4 space-y-2">
          {filtered.map((app) => (
            <AppRow key={app.id} app={app} />
          ))}
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((app) => (
            <AppCard key={app.id} app={app} />
          ))}
        </div>
      )}
    </div>
  );
}
