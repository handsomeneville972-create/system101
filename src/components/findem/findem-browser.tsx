"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, Plus, Search, X } from "lucide-react";
import { INTERESTS, interestLabel, type Interest } from "@/lib/domain";
import { groupCountLabel, interestStatus } from "@/lib/findem-labels";
import type { InterestSummary } from "@/lib/data/findem";
import { Avatar } from "@/components/ui/avatar";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { InterestGlyph } from "./interest-glyph";
import { HoneycombFade, SpiderWeb } from "./motifs";
import { CreateGroupSheet, type CreatedGroup } from "./create-group-sheet";

const QUERY_KEY = "findem:query";
const SORT_KEY = "findem:sort";

type SortMode = "active" | "az";

function matchesQuery(item: Interest, raw: string): boolean {
  const haystack = `${item.label} ${item.blurb} ${item.keywords}`.toLowerCase();
  return haystack.includes(raw);
}

export function FindemBrowser({ interests }: { interests: Record<string, InterestSummary> }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortMode>("active");
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [extra, setExtra] = useState<Record<string, number>>({});
  const [serverInterests, setServerInterests] = useState(interests);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Returning from an interest page keeps the search text and sort choice.
  useEffect(() => {
    try {
      const savedQuery = sessionStorage.getItem(QUERY_KEY);
      const savedSort = sessionStorage.getItem(SORT_KEY);
      if (savedQuery) setQuery(savedQuery);
      if (savedSort === "az" || savedSort === "active") setSort(savedSort);
    } catch {
      /* storage can be blocked; the defaults still work */
    }
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(QUERY_KEY, query);
    } catch {
      /* ignore */
    }
  }, [query]);

  useEffect(() => {
    try {
      sessionStorage.setItem(SORT_KEY, sort);
    } catch {
      /* ignore */
    }
  }, [sort]);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  // Once the server sends refreshed data, the optimistic counts are redundant.
  if (serverInterests !== interests) {
    setServerInterests(interests);
    setExtra({});
  }

  const countOf = (slug: string) => (interests[slug]?.groupCount ?? 0) + (extra[slug] ?? 0);
  const trimmed = query.trim();
  const searching = trimmed.length > 0;
  const needle = trimmed.toLowerCase();

  const ordered = useMemo(() => {
    const source = searching ? INTERESTS.filter((item) => matchesQuery(item, needle)) : INTERESTS;
    const copy = [...source];
    if (sort === "az") return copy.sort((a, b) => a.label.localeCompare(b.label));
    return copy.sort(
      (a, b) =>
        Number(countOf(b.slug) > 0) - Number(countOf(a.slug) > 0) ||
        INTERESTS.findIndex((item) => item.slug === a.slug) -
          INTERESTS.findIndex((item) => item.slug === b.slug)
    );
    // countOf reads the current state values below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needle, searching, sort, interests, extra]);

  const activeInterests = INTERESTS.filter((item) => countOf(item.slug) > 0);

  function handleCreated(group: CreatedGroup) {
    setOpen(false);
    setExtra((prev) => ({ ...prev, [group.interest]: (prev[group.interest] ?? 0) + 1 }));
    setToast(`Group created in ${interestLabel(group.interest)}`);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 4000);
    router.refresh();
  }

  function tile(item: Interest) {
    const count = countOf(item.slug);
    const summary = interests[item.slug];
    const status = interestStatus(count, summary?.lastActiveAt ?? null);
    return (
      <Link
        key={item.slug}
        href={`/findem/${item.slug}`}
        className="fm-tile"
        aria-label={`${item.label}. ${item.blurb} ${status}`}
      >
        <InterestGlyph slug={item.slug} />
        <span className="fm-tile-name">{item.label}</span>
        <span className="fm-tile-tag">{item.blurb}</span>
        {count > 0 ? (
          <span className="fm-tile-status">
            <span className="fm-dot" aria-hidden="true" />
            {groupCountLabel(count)}
          </span>
        ) : (
          <>
            <SpiderWeb className="fm-tile-web" />
            <span className="fm-tile-empty">Be first</span>
          </>
        )}
      </Link>
    );
  }

  return (
    <div className="fm-page">
      <header className="fm-head">
        <div className="fm-head-main">
          <Breadcrumbs
            path="/findem"
            items={[
              { name: "Home", href: "/" },
              { name: "Find'em", href: "/findem" },
            ]}
          />
          <h1 className="fm-title">Find&apos;em</h1>
          <p className="fm-sub">Pick your interest. Enter or create.</p>
        </div>
        <button type="button" className="fm-cta fm-create" onClick={() => setOpen(true)}>
          Create
          <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </button>
      </header>

      <div className="fm-search">
        <Search className="fm-search-icon" strokeWidth={1.6} aria-hidden="true" />
        <input
          type="text"
          inputMode="search"
          enterKeyHint="search"
          className="fm-search-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search interests, groups, or people"
          aria-label="Search interests, groups, or people"
          autoComplete="off"
        />
        {query.length > 0 && (
          <button
            type="button"
            className="fm-search-clear"
            aria-label="Clear search"
            onClick={() => setQuery("")}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {searching ? (
        <section className="fm-section" aria-label="Search results">
          <p className="fm-results" role="status">
            {ordered.length} {ordered.length === 1 ? "result" : "results"} for &ldquo;{trimmed}&rdquo;
          </p>
          {ordered.length > 0 ? (
            <div className="fm-grid">{ordered.map(tile)}</div>
          ) : (
            <div className="fm-empty">
              <SpiderWeb className="fm-empty-web" />
              <h2 className="fm-empty-title">No interests match &apos;{trimmed}&apos;</h2>
              <p className="fm-empty-copy">Try a different word, or show every interest again.</p>
              <button type="button" className="fm-ghost" onClick={() => setQuery("")}>
                Clear search
              </button>
            </div>
          )}
        </section>
      ) : (
        <>
          {activeInterests.length > 0 && (
            <section className="fm-section" aria-labelledby="fm-active-title">
              <h2 id="fm-active-title" className="fm-section-title">
                Active in De&apos;System
              </h2>
              <div className="fm-active-list">
                {activeInterests.map((item) => {
                  const summary = interests[item.slug];
                  const count = countOf(item.slug);
                  const status = interestStatus(count, summary?.lastActiveAt ?? null);
                  return (
                    <Link
                      key={item.slug}
                      href={`/findem/${item.slug}`}
                      className="fm-active-card"
                      aria-label={`${item.label}. ${item.blurb} ${status}`}
                    >
                      <InterestGlyph slug={item.slug} size="lg" />
                      <div className="fm-active-main">
                        <h3 className="fm-name">{item.label}</h3>
                        <p className="fm-tagline">{item.blurb}</p>
                        {summary && summary.people.length > 0 && (
                          <div className="fm-stack" aria-hidden="true">
                            {summary.people.slice(0, 4).map((person) => (
                              <Avatar
                                key={person.id}
                                name={person.name}
                                src={person.avatarUrl}
                                size="xs"
                                className="fm-stack-avatar"
                              />
                            ))}
                            {summary.peopleCount > 4 && (
                              <span className="fm-stack-more">+{summary.peopleCount - 4}</span>
                            )}
                          </div>
                        )}
                        <p className="fm-status">
                          <span className="fm-dot" aria-hidden="true" />
                          {status}
                        </p>
                      </div>
                      <span className="fm-enter">
                        Enter
                        <ChevronRight className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                      </span>
                      <HoneycombFade className="fm-active-fade" />
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          <section className="fm-section" aria-labelledby="fm-all-title">
            <div className="fm-section-head">
              <h2 id="fm-all-title" className="fm-section-title">
                All interests
              </h2>
              <div className="fm-sort" role="group" aria-label="Sort interests">
                <button
                  type="button"
                  className="fm-sort-btn"
                  aria-pressed={sort === "active"}
                  onClick={() => setSort("active")}
                >
                  Active first
                </button>
                <button
                  type="button"
                  className="fm-sort-btn"
                  aria-pressed={sort === "az"}
                  onClick={() => setSort("az")}
                >
                  A-Z
                </button>
              </div>
            </div>
            <div className="fm-grid">{ordered.map(tile)}</div>
          </section>

          <section className="fm-create-card" aria-labelledby="fm-create-title">
            <SpiderWeb className="fm-create-web" />
            <h2 id="fm-create-title" className="fm-create-title">
              Don&apos;t see your people?
            </h2>
            <p className="fm-create-copy">Create a group and they will find you.</p>
            <button type="button" className="fm-cta" onClick={() => setOpen(true)}>
              Create a group
            </button>
          </section>
        </>
      )}

      <CreateGroupSheet
        open={open}
        onClose={() => setOpen(false)}
        onCreated={handleCreated}
      />

      {toast && (
        <div className="fm-toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
