import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, LayoutGrid, Search } from "lucide-react";
import { AppCard } from "@/components/apps/AppCard";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { listApps } from "@/lib/data/apps";
import { INTERESTS } from "@/lib/domain";
import { categoryLabel, PRICING_OPTIONS } from "@/lib/app-fields";
import { pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/cn";

export const instant = false;

export const metadata: Metadata = pageMetadata({
  title: "Apps built by members",
  description: `Browse apps built by ${SITE.name} members: what each one does, who it is for, pricing, platforms, screenshots and source links. Share your own app for a one-time fee.`,
  path: "/apps",
});

type Query = Record<string, string | string[] | undefined>;

function value(query: Query, key: string): string {
  const raw = query[key];
  return typeof raw === "string" ? raw.trim() : "";
}

function hrefWith(
  current: { q: string; category: string; pricing: string; sort: string },
  updates: Partial<{ q: string; category: string; pricing: string; sort: string }>
): string {
  const next = { ...current, ...updates };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.category) params.set("category", next.category);
  if (next.pricing) params.set("pricing", next.pricing);
  if (next.sort && next.sort !== "newest") params.set("sort", next.sort);
  const query = params.toString();
  return query ? `/apps?${query}` : "/apps";
}

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "updated", label: "Recently updated" },
  { value: "az", label: "A–Z" },
] as const;

export default async function AppsDirectory({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const query = await searchParams;
  const filters = {
    q: value(query, "q"),
    category: value(query, "category"),
    pricing: value(query, "pricing"),
    sort: value(query, "sort") || "newest",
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
  }));
  const legacyCategories = Array.from(categories.entries())
    .filter(([slug]) => !INTERESTS.some((interest) => interest.slug === slug))
    .map(([slug, count]) => ({ slug, label: categoryLabel(slug) ?? slug, count }));

  const needle = filters.q.toLowerCase();
  const filtered = apps
    .filter((app) => {
      if (filters.category && app.category !== filters.category) return false;
      if (filters.pricing && app.pricing !== filters.pricing) return false;
      if (!needle) return true;
      return [
        app.title,
        app.tagline,
        app.author,
        app.category,
        ...(app.tags ?? []),
      ]
        .filter(Boolean)
        .some((entry) => String(entry).toLowerCase().includes(needle));
    })
    .sort((a, b) => {
      if (filters.sort === "az") return a.title.localeCompare(b.title);
      if (filters.sort === "updated") {
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

  const hasFilters = Boolean(filters.q || filters.category || filters.pricing);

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
          <p className="text-xs text-zinc-400">{SITE.name} directory</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-balance sm:text-5xl">
            Apps built by members.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-zinc-400">
            Tools, experiments and products made by people in the network. Browse
            what they do, who they are for and where to find them.
          </p>
        </div>
        <Link
          href="/apps/publish"
          className="btn-pill inline-flex min-h-11 shrink-0 items-center justify-center gap-2 bg-white px-5 text-sm font-medium text-black transition-colors hover:bg-zinc-200"
        >
          Share your app
          <ArrowUpRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[210px_minmax(0,1fr)]">
        <aside>
          <form action="/apps" method="get" className="relative">
            {filters.category ? <input type="hidden" name="category" value={filters.category} /> : null}
            {filters.pricing ? <input type="hidden" name="pricing" value={filters.pricing} /> : null}
            {filters.sort !== "newest" ? <input type="hidden" name="sort" value={filters.sort} /> : null}
            <label htmlFor="app-search" className="sr-only">
              Search apps
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
              aria-hidden
            />
            <input
              id="app-search"
              name="q"
              defaultValue={filters.q}
              placeholder="Search apps"
              className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#0a0a0a] pl-9 pr-3 text-sm text-zinc-200 placeholder:text-zinc-400 focus:border-white/30 focus:outline-none"
            />
          </form>

          <nav aria-label="Categories" className="mt-6">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-400">
              Category
            </p>
            <ul className="mt-2 space-y-0.5">
              <li>
                <FilterLink
                  href={hrefWith(filters, { category: "" })}
                  active={!filters.category}
                  count={apps.length}
                >
                  All apps
                </FilterLink>
              </li>
              {[...knownCategories, ...legacyCategories].map((category) => (
                <li key={category.slug}>
                  <FilterLink
                    href={hrefWith(filters, { category: category.slug })}
                    active={filters.category === category.slug}
                    count={category.count}
                  >
                    {category.label}
                  </FilterLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="mt-6">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-400">
              Pricing
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <FilterPill
                href={hrefWith(filters, { pricing: "" })}
                active={!filters.pricing}
              >
                Any
              </FilterPill>
              {PRICING_OPTIONS.map((option) => (
                <FilterPill
                  key={option.value}
                  href={hrefWith(filters, { pricing: option.value })}
                  active={filters.pricing === option.value}
                >
                  {option.label}
                </FilterPill>
              ))}
            </div>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <p className="text-xs text-zinc-400">
              {filtered.length} app{filtered.length === 1 ? "" : "s"}
              {hasFilters ? " match your filters" : " in the directory"}
            </p>
            <div className="flex flex-wrap items-center gap-1">
              {SORTS.map((sort) => (
                <Link
                  key={sort.value}
                  href={hrefWith(filters, { sort: sort.value })}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-xs transition-colors",
                    filters.sort === sort.value
                      ? "bg-white/[0.08] text-zinc-100"
                      : "text-zinc-400 hover:text-zinc-200"
                  )}
                >
                  {sort.label}
                </Link>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="mt-8 rounded-xl border border-white/[0.08] bg-[#0a0a0a] px-6 py-16 text-center">
              <LayoutGrid className="mx-auto h-7 w-7 text-zinc-700" aria-hidden />
              <p className="mt-3 text-sm text-zinc-300">
                {hasFilters ? "No apps match those filters." : "No apps yet."}
              </p>
              <p className="mt-1 text-sm text-zinc-400">
                {hasFilters
                  ? "Try a different category or clear the search."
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
          ) : (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {filtered.map((app) => (
                <AppCard key={app.id} app={app} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function FilterLink({
  href,
  active,
  count,
  children,
}: {
  href: string;
  active: boolean;
  count: number;
  children: string;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center justify-between gap-3 rounded-md px-2 py-1.5 text-sm transition-colors",
        active ? "bg-white/[0.07] text-zinc-100" : "text-zinc-400 hover:bg-white/[0.03] hover:text-zinc-200"
      )}
    >
      <span className="truncate">{children}</span>
      <span className="text-[10px] tabular-nums text-zinc-400">{count}</span>
    </Link>
  );
}

function FilterPill({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: string;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "rounded-full border px-2.5 py-1 text-[11px] transition-colors",
        active
          ? "border-white/25 bg-white/[0.08] text-zinc-100"
          : "border-white/[0.08] text-zinc-400 hover:text-zinc-300"
      )}
    >
      {children}
    </Link>
  );
}
