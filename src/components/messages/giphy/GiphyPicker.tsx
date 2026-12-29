"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Film, RotateCcw } from "lucide-react";
import { cn } from "@/lib/cn";
import { GIPHY_CATEGORIES, type GiphyMedia, type GiphySurface } from "@/lib/giphy-types";
import { recentGiphyMedia } from "@/lib/actions/giphy";

type Tab = "recent" | "gifs" | "stickers";

type Page = {
  items: GiphyMedia[];
  nextOffset: number;
  hasMore: boolean;
  fetchedAt: number;
};

/** Session cache: reopening the picker does not call GIPHY again. */
const CACHE_TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, Page>();
const inFlight = new Map<string, Promise<Page>>();

function cachedPage(key: string): Page | null {
  const page = cache.get(key);
  if (!page) return null;
  if (Date.now() - page.fetchedAt > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return page;
}

async function fetchPage(key: string, query: string): Promise<Page> {
  const pending = inFlight.get(key);
  if (pending) return pending;

  const request = (async () => {
    const response = await fetch(`/api/giphy?${query}`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    const payload = (await response.json()) as {
      items?: GiphyMedia[];
      nextOffset?: number;
      hasMore?: boolean;
      error?: string;
    };
    if (!response.ok) throw new Error(payload.error ?? "Could not load media.");
    const page: Page = {
      items: payload.items ?? [],
      nextOffset: payload.nextOffset ?? 0,
      hasMore: !!payload.hasMore,
      fetchedAt: Date.now(),
    };
    cache.set(key, page);
    return page;
  })().finally(() => inFlight.delete(key));

  inFlight.set(key, request);
  return request;
}

function TileSkeleton() {
  return <span className="ds-skeleton block aspect-square w-full rounded-[10px]" />;
}

const TABS: { id: Tab; label: string }[] = [
  { id: "recent", label: "Recent" },
  { id: "gifs", label: "GIFs" },
  { id: "stickers", label: "Stickers" },
];

export function GiphyPicker({
  onPick,
  busy = false,
  error: outerError = null,
}: {
  onPick: (media: GiphyMedia) => void;
  busy?: boolean;
  error?: string | null;
}) {
  const [tab, setTab] = useState<Tab>("recent");
  const [category, setCategory] = useState<(typeof GIPHY_CATEGORIES)[number]["key"]>("business");
  const [items, setItems] = useState<GiphyMedia[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [nextOffset, setNextOffset] = useState(0);
  // The picker mounts on the Recent tab, which always fetches.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const requestKey = useRef(0);
  const fetchingRef = useRef(false);

  const surface: GiphySurface = tab === "stickers" ? "stickers" : "gifs";
  const pageKey = tab === "recent" ? "recent" : `${surface}:${category}`;

  // Adjust state during render when the active page changes (React's
  // "keeping state in sync with props" pattern) instead of inside an effect.
  const [renderedKey, setRenderedKey] = useState(pageKey);
  if (renderedKey !== pageKey) {
    const warm = tab === "recent" ? null : cachedPage(`${pageKey}:0`);
    setRenderedKey(pageKey);
    setItems(warm ? warm.items : []);
    setHasMore(warm ? warm.hasMore : false);
    setNextOffset(warm ? warm.nextOffset : 0);
    setLoading(!warm);
    setError(null);
  }

  const load = useCallback(
    async (offset: number) => {
      const token = ++requestKey.current;
      fetchingRef.current = true;
      try {
        if (tab === "recent") {
          const result = await recentGiphyMedia();
          if (token !== requestKey.current) return;
          if (result.error) setError(result.error);
          setItems(result.items);
          setHasMore(false);
          setNextOffset(0);
          return;
        }
        const query = new URLSearchParams({
          surface,
          offset: String(offset),
        });
        if (surface === "gifs") query.set("category", category);
        const page = await fetchPage(`${pageKey}:${offset}`, query.toString());
        if (token !== requestKey.current) return;
        // GIPHY repeats items across pages; keep one entry per id.
        setItems((prev) => {
          const seen = new Set(prev.map((item) => item.id));
          const merged = [...prev];
          for (const item of page.items) {
            if (seen.has(item.id)) continue;
            seen.add(item.id);
            merged.push(item);
          }
          return merged;
        });
        setHasMore(page.hasMore);
        setNextOffset(page.nextOffset);
      } catch (cause) {
        if (token !== requestKey.current) return;
        setError(cause instanceof Error ? cause.message : "Could not load media.");
      } finally {
        if (token === requestKey.current) {
          fetchingRef.current = false;
          setLoading(false);
        }
      }
    },
    [category, pageKey, surface, tab],
  );

  // First page for the active tab: served from the cache when it is warm,
  // otherwise fetched. Warm state was already applied during render above.
  useEffect(() => {
    const warm = tab === "recent" ? null : cachedPage(`${pageKey}:0`);
    if (warm) return;
    // Defer a tick so the fetch (and its state updates) start outside the
    // effect body; the request-key guard keeps stale responses out.
    queueMicrotask(() => void load(0));
  }, [load, pageKey, tab]);

  const loadMore = useCallback(() => {
    if (fetchingRef.current || loading || !hasMore || tab === "recent") return;
    setLoading(true);
    void load(nextOffset);
  }, [hasMore, load, loading, nextOffset, tab]);

  useEffect(() => {
    const node = sentinel.current;
    if (!node || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadMore();
      },
      { rootMargin: "160px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loadMore]);

  const pick = (media: GiphyMedia) => {
    if (busy) return;
    setPicked(media.id);
    onPick(media);
  };

  return (
    <div className="fade-in relative mt-5">
      <div
        role="tablist"
        aria-label="GIF and sticker sections"
        className="flex items-center gap-1 rounded-full border border-[#2A2A2A] bg-[#111] p-1"
      >
        {TABS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={cn(
                "flex-1 rounded-full px-3 py-2 text-[12.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50",
                active ? "bg-white text-black" : "text-[#a3a3a3] hover:text-white",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === "gifs" ? (
        <div className="no-scrollbar mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
          {GIPHY_CATEGORIES.map((item) => {
            const active = category === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(item.key)}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition-colors",
                  active
                    ? "border-white/70 bg-[#1f1f1f] text-white"
                    : "border-[#2A2A2A] text-[#a3a3a3] hover:text-white",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      ) : null}

      {(error ?? outerError) ? (
        <p
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-[12px] border border-[rgba(248,113,113,0.35)] bg-[rgba(127,29,29,0.2)] px-3 py-2 text-[12px] text-[#fecaca]"
        >
          <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden />
          <span className="min-w-0 flex-1">{error ?? outerError}</span>
          {tab !== "recent" ? (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setLoading(true);
                void load(0);
              }}
              className="inline-flex shrink-0 items-center gap-1 font-semibold text-white"
            >
              <RotateCcw size={12} aria-hidden /> Retry
            </button>
          ) : null}
        </p>
      ) : null}

      {items.length === 0 && !loading && !(error ?? outerError) ? (
        <div className="mt-4 flex flex-col items-center rounded-[16px] border border-dashed border-[#2E2E2E] bg-[#101010] px-4 py-8 text-center">
          <Film size={22} className="text-[#6b6b6b]" aria-hidden />
          <p className="mt-2.5 text-[13.5px] font-semibold text-white">
            {tab === "recent" ? "No recent media yet" : "Nothing here yet"}
          </p>
          <p className="mt-1 max-w-[28ch] text-[12px] leading-relaxed text-[#a3a3a3]">
            {tab === "recent"
              ? "GIFs and stickers you send show up here, newest first. Pick one from the GIFs or Stickers tab."
              : "Try another collection."}
          </p>
        </div>
      ) : null}

      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {items.map((media) => (
          <button
            key={media.id}
            type="button"
            disabled={busy}
            onClick={() => pick(media)}
            aria-label={`Send ${media.title}`}
            className={cn(
              "relative aspect-square w-full overflow-hidden rounded-[10px] border bg-[#101010] transition disabled:opacity-60",
              picked === media.id
                ? "border-white ring-2 ring-white/60"
                : "border-[#262626] hover:border-[#52525B]",
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={media.previewUrl}
              alt=""
              loading="lazy"
              decoding="async"
              draggable={false}
              className="h-full w-full object-cover"
            />
          </button>
        ))}
        {loading
          ? Array.from({ length: 9 }, (_, index) => <TileSkeleton key={`skeleton-${index}`} />)
          : null}
      </div>

      <div ref={sentinel} aria-hidden className="h-1 w-full" />

      <p className="mt-3 text-center text-[10.5px] font-medium uppercase tracking-[0.16em] text-[#71717A]">
        Powered by GIPHY
      </p>
    </div>
  );
}
