"use client";

import { useDeferredValue, useMemo, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { PostCard } from "@/components/home/feed/PostCard";
import { PostComposer } from "@/components/home/feed/PostComposer";
import { loadMoreHomePosts } from "@/lib/actions/home-posts";
import {
  postMatchesQuery,
  type HomeFeedPage,
  type HomeFeedPerson,
  type HomePost,
} from "@/lib/home-feed";

/**
 * The Home feed: composer, search, the post list and cursor pagination. Every
 * post comes from `listHomePosts`; nothing here is seeded.
 */
export function HomeFeed({
  initialPage,
  viewer,
  now,
}: {
  initialPage: HomeFeedPage;
  viewer: HomeFeedPerson | null;
  now: number;
}) {
  const [extra, setExtra] = useState<HomePost[]>([]);
  const [created, setCreated] = useState<HomePost[]>([]);
  const [removed, setRemoved] = useState<Set<string>>(() => new Set());
  const [cursor, setCursor] = useState<string | null>(initialPage.nextCursor);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // New posts appear immediately (optimistic), server pages append after.
  // A refresh replaces the server page while keeping local updates/dedupes.
  const items = useMemo(() => {
    const seen = new Set<string>();
    const list: HomePost[] = [];
    for (const post of [...created, ...initialPage.items, ...extra]) {
      if (removed.has(post.id) || seen.has(post.id)) continue;
      seen.add(post.id);
      list.push(post);
    }
    return list;
  }, [created, extra, initialPage.items, removed]);

  const visible = items.filter((post) => postMatchesQuery(post, deferredQuery));

  const handleCreated = (post: HomePost) => {
    setCreated((current) => [post, ...current.filter((item) => item.id !== post.id)]);
  };

  const handleDeleted = (id: string) => {
    setRemoved((current) => new Set(current).add(id));
    setCreated((current) => current.filter((item) => item.id !== id));
    setExtra((current) => current.filter((item) => item.id !== id));
  };

  const loadMore = () => {
    if (!cursor) return;
    startTransition(async () => {
      try {
        const next = await loadMoreHomePosts(cursor);
        setExtra((current) => [...current, ...next.items]);
        setCursor(next.nextCursor);
      } catch {
        setError("Could not load older posts.");
      }
    });
  };

  return (
    <div className="space-y-4">
      <PostComposer viewer={viewer} onCreated={handleCreated} />

      {items.length > 4 ? (
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
            aria-hidden
          />
          <label htmlFor="home-feed-search" className="sr-only">
            Search the home feed
          </label>
          <input
            id="home-feed-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search posts, people, tags"
            className="h-11 w-full rounded-full border border-white/[0.1] bg-white/[0.02] pl-11 pr-4 text-sm text-zinc-100 outline-none focus:border-white/40"
          />
        </div>
      ) : null}

      {items.length === 0 ? (
        <div className="card px-5 py-10 text-center">
          <p className="text-sm text-zinc-200">The feed is quiet.</p>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-zinc-500">
            Write the first post above. Ask the network what it is building, or
            share a signal your room just passed.
          </p>
        </div>
      ) : visible.length === 0 ? (
        <div className="card px-5 py-8 text-center">
          <p className="text-sm text-zinc-300">No posts match “{query.trim()}”.</p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="mt-2 text-xs text-zinc-400 underline decoration-white/20 underline-offset-4 hover:text-white"
          >
            Clear search
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {visible.map((post) => (
            <li key={post.id}>
              <PostCard
                post={post}
                viewer={viewer}
                now={now}
                onDeleted={handleDeleted}
              />
            </li>
          ))}
        </ul>
      )}

      {error ? (
        <p role="alert" className="text-xs text-zinc-300">
          {error}
        </p>
      ) : null}

      {cursor && !query ? (
        <button
          type="button"
          onClick={loadMore}
          disabled={pending}
          className="w-full rounded-full border border-white/[0.1] py-2.5 text-xs text-zinc-300 transition-colors hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:opacity-50"
        >
          {pending ? "Loading…" : "Load older posts"}
        </button>
      ) : null}
    </div>
  );
}

export function HomeFeedSkeleton() {
  return (
    <div className="space-y-3" aria-hidden>
      <div className="card h-[132px] p-4">
        <div className="flex gap-3">
          <div className="ds-skeleton h-11 w-11 rounded-full" />
          <div className="ds-skeleton h-14 flex-1 rounded-2xl" />
        </div>
      </div>
      {Array.from({ length: 2 }).map((_, index) => (
        <div key={index} className="card p-5">
          <div className="flex items-center gap-3">
            <div className="ds-skeleton h-11 w-11 rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="ds-skeleton h-3 w-32" />
              <div className="ds-skeleton h-2.5 w-20" />
            </div>
          </div>
          <div className="mt-4 space-y-2">
            <div className="ds-skeleton h-3 w-full" />
            <div className="ds-skeleton h-3 w-4/5" />
          </div>
        </div>
      ))}
    </div>
  );
}
