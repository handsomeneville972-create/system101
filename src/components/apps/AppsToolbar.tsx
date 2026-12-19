"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LayoutGrid, Rows3, Search, X } from "lucide-react";
import { cn } from "@/lib/cn";

export type AppFilters = {
  q: string;
  category: string;
  pricing: string;
  sort: string;
  view: string;
};

type CategoryOption = { slug: string; label: string; count: number };

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "updated", label: "Recently updated" },
  { value: "stars", label: "Most starred" },
  { value: "az", label: "A–Z" },
] as const;

const PRICING = [
  { value: "", label: "Any pricing" },
  { value: "free", label: "Free" },
  { value: "freemium", label: "Freemium" },
  { value: "paid", label: "Paid" },
  { value: "contact", label: "Contact" },
] as const;

function buildUrl(next: AppFilters): string {
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.category) params.set("category", next.category);
  if (next.pricing) params.set("pricing", next.pricing);
  if (next.sort && next.sort !== "newest") params.set("sort", next.sort);
  if (next.view === "list") params.set("view", "list");
  const query = params.toString();
  return query ? `/apps?${query}` : "/apps";
}

const SELECT =
  "h-9 rounded-full border border-white/[0.1] bg-[#0a0a0a] pl-3 pr-8 text-xs text-zinc-300 outline-none transition-colors hover:border-white/[0.2] focus:border-white/40 focus-visible:ring-2 focus-visible:ring-white/30";

export function AppsToolbar({
  filters,
  categories,
  total,
}: {
  filters: AppFilters;
  categories: CategoryOption[];
  total: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState(filters.q);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setQuery(filters.q);
  }, [filters.q]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function apply(updates: Partial<AppFilters>) {
    startTransition(() => {
      router.push(buildUrl({ ...filters, q: query, ...updates }), { scroll: false });
    });
  }

  return (
    <div
      className={cn(
        "sticky top-16 z-30 -mx-5 border-y border-white/[0.07] bg-black/85 px-5 py-3 backdrop-blur-xl transition-opacity sm:-mx-8 sm:px-8",
        pending && "opacity-70"
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <form
          className="relative min-w-0 flex-1 sm:max-w-[280px]"
          onSubmit={(event) => {
            event.preventDefault();
            apply({ q: query.trim() });
          }}
        >
          <label htmlFor="app-search" className="sr-only">
            Search apps
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
            aria-hidden
          />
          <input
            ref={inputRef}
            id="app-search"
            name="q"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search apps…"
            autoComplete="off"
            className="h-9 w-full rounded-full border border-white/[0.1] bg-[#0a0a0a] pl-9 pr-9 text-xs text-zinc-200 placeholder:text-zinc-500 transition-colors hover:border-white/[0.2] focus:border-white/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                apply({ q: "" });
              }}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-white/[0.12] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[9px] text-zinc-500 sm:block">
              /
            </kbd>
          )}
        </form>

        <select
          aria-label="Filter by category"
          value={filters.category}
          onChange={(event) => apply({ category: event.target.value })}
          className={SELECT}
        >
          <option value="">All categories ({total})</option>
          {categories.map((category) => (
            <option key={category.slug} value={category.slug}>
              {category.label} ({category.count})
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by pricing"
          value={filters.pricing}
          onChange={(event) => apply({ pricing: event.target.value })}
          className={SELECT}
        >
          {PRICING.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Order apps"
          value={filters.sort}
          onChange={(event) => apply({ sort: event.target.value })}
          className={SELECT}
        >
          {SORTS.map((sort) => (
            <option key={sort.value} value={sort.value}>
              {sort.label}
            </option>
          ))}
        </select>

        <div
          role="group"
          aria-label="Layout"
          className="ml-auto flex items-center gap-0.5 rounded-full border border-white/[0.1] p-1"
        >
          <button
            type="button"
            onClick={() => apply({ view: "grid" })}
            aria-pressed={filters.view !== "list"}
            aria-label="Grid view"
            className={cn(
              "grid h-7 w-7 place-items-center rounded-full transition-colors",
              filters.view !== "list"
                ? "bg-white/[0.1] text-zinc-100"
                : "text-zinc-500 hover:text-zinc-200"
            )}
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => apply({ view: "list" })}
            aria-pressed={filters.view === "list"}
            aria-label="List view"
            className={cn(
              "grid h-7 w-7 place-items-center rounded-full transition-colors",
              filters.view === "list"
                ? "bg-white/[0.1] text-zinc-100"
                : "text-zinc-500 hover:text-zinc-200"
            )}
          >
            <Rows3 className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}
