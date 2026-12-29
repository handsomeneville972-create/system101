"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type TouchEvent as ReactTouchEvent,
} from "react";
import { Plus, RotateCw, UserRound } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { SpiderWeb } from "@/components/findem/motifs";
import {
  filterAndSortSignals,
  SUGGY_RULES,
  type SuggyPerson,
  type SuggySignal,
  type SuggyTab,
} from "@/lib/suggy";
import type { SuggestGroup } from "@/components/suggy/suggest-sheet";
import { SignalComposer } from "./SignalComposer";
import { SignalPost } from "./SignalPost";
import { SignalsFeedHeader } from "./SignalsFeedHeader";
import { SignalsInlineSkeleton } from "./SignalsSkeleton";
import { SignalsTabs } from "./SignalsTabs";
import { useSignalsState } from "./useSignalsState";

const PULL_TRIGGER = 64;
const FEED_SCROLL_KEY = "sgl:feed-scroll";

function ViewerAvatar({
  viewer,
  size,
}: {
  viewer: SuggyPerson | null;
  size: number;
}) {
  if (viewer) {
    return <Avatar name={viewer.name} src={viewer.avatarUrl} alt="" size={size} />;
  }
  return (
    <Avatar
      name="Guest"
      alt=""
      size={size}
      fallback={
        <UserRound
          className="h-1/2 w-1/2"
          strokeWidth={1.5}
          aria-hidden="true"
        />
      }
    />
  );
}

function EmptyState({
  tab,
  query,
  onClearSearch,
  onBrowsePassed,
  onSuggest,
}: {
  tab: SuggyTab;
  query: string;
  onClearSearch: () => void;
  onBrowsePassed: () => void;
  onSuggest: () => void;
}) {
  if (query) {
    return (
      <div className="sgl-empty">
        <span className="sgl-empty-icon" aria-hidden="true">
          <SpiderWeb className="sgl-empty-web" />
        </span>
        <p className="sgl-empty-title">
          No passed signals match &ldquo;{query}&rdquo;
        </p>
        <p className="sgl-empty-copy">
          Try a group name, hashtag or a different phrase.
        </p>
        <button type="button" className="sgl-primary-btn" onClick={onClearSearch}>
          Clear search
        </button>
      </div>
    );
  }

  if (tab === "groups") {
    return (
      <div className="sgl-empty">
        <span className="sgl-empty-icon" aria-hidden="true">
          <SpiderWeb className="sgl-empty-web" />
        </span>
        <p className="sgl-empty-title">No passed signals in your groups</p>
        <p className="sgl-empty-copy">
          Join a group and suggest a signal. It shows up here once the group
          votes it through at {SUGGY_RULES.passThresholdPct}%.
        </p>
        <div className="sgl-empty-actions">
          <button
            type="button"
            className="sgl-primary-btn"
            onClick={onBrowsePassed}
          >
            Browse Passed
          </button>
          <Link href="/findem" className="sgl-ghost-btn">
            Find groups
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="sgl-empty">
      <span className="sgl-empty-icon" aria-hidden="true">
        <SpiderWeb className="sgl-empty-web" />
      </span>
      <p className="sgl-empty-title">No passed signals yet</p>
      <p className="sgl-empty-copy">
        Signals appear here after their group votes them through at{" "}
        {SUGGY_RULES.passThresholdPct}%.
      </p>
      <div className="sgl-empty-actions">
        <Link href="/findem" className="sgl-primary-btn">
          Find groups
        </Link>
        <button type="button" className="sgl-ghost-btn" onClick={onSuggest}>
          Suggest a signal
        </button>
      </div>
    </div>
  );
}

export function SignalsFeed({
  initialItems,
  initialCursor,
  viewer,
  groups,
  now,
  initialQuery = "",
}: {
  initialItems: SuggySignal[];
  initialCursor: string | null;
  viewer: SuggyPerson | null;
  groups: SuggestGroup[];
  now: number;
  initialQuery?: string;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<SuggyTab>("passed");
  const [query, setQuery] = useState(initialQuery);
  const [searchOpen, setSearchOpen] = useState(Boolean(initialQuery));
  const [composerOpen, setComposerOpen] = useState(false);
  const [pull, setPull] = useState(0);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const pullStartRef = useRef<{ x: number; y: number } | null>(null);
  const pullRef = useRef(0);
  const suggestedGroupRef = useRef<string | null>(null);

  const {
    signals,
    cursor,
    joinedGroups,
    justJoined,
    joinPendingId,
    pendingVotes,
    removingId,
    toast,
    loadingMore,
    loadError,
    refreshing,
    viewerPerson,
    showToast,
    loadMore,
    retryLoadMore,
    handleVote,
    handleJoin,
    handleToggleSave,
    copyLink,
    shareSignal,
    refreshFeed,
  } = useSignalsState({
    initialItems,
    initialCursor,
    viewer,
    initialGroups: groups,
  });

  const visible = useMemo(
    () => filterAndSortSignals(signals, tab, query),
    [signals, tab, query],
  );
  const trimmed = query.trim();
  const awaitingMore =
    visible.length === 0 && (loadingMore || (Boolean(cursor) && !loadError));

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  // Restore feed position when returning from a signal detail route.
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(FEED_SCROLL_KEY);
      if (!stored) return;
      sessionStorage.removeItem(FEED_SCROLL_KEY);
      const target = Number(stored);
      if (!Number.isFinite(target) || target <= 0) return;
      const frame = requestAnimationFrame(() => window.scrollTo(0, target));
      return () => cancelAnimationFrame(frame);
    } catch {
      return;
    }
  }, []);

  // Carry a detail removal message onto the feed after the redirect.
  useEffect(() => {
    try {
      const message = sessionStorage.getItem("sgl:flash-toast");
      if (!message) return;
      sessionStorage.removeItem("sgl:flash-toast");
      showToast(message);
    } catch {
      /* the feed toast is best-effort */
    }
  }, [showToast]);

  // Keep old /suggy#signal-<id> links working alongside /suggy/<id>.
  useEffect(() => {
    const routeHash = () => {
      const match = /^#signal-([0-9a-f-]{36})$/i.exec(window.location.hash);
      if (!match?.[1]) return;
      const id = match[1];
      try {
        sessionStorage.setItem(FEED_SCROLL_KEY, String(window.scrollY));
      } catch {
        /* scroll restoration is best-effort */
      }
      router.replace(`/suggy/${id}`);
    };
    routeHash();
    window.addEventListener("hashchange", routeHash);
    const frame = requestAnimationFrame(routeHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", routeHash);
    };
  }, [router]);

  // Load the next page as the bottom sentinel comes into view.
  useEffect(() => {
    if (!cursor || loadError || loadingMore) return;
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadMore();
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [cursor, loadError, loadingMore, loadMore]);

  function openDetail(signalId: string, replace = false) {
    try {
      sessionStorage.setItem(FEED_SCROLL_KEY, String(window.scrollY));
    } catch {
      /* scroll restoration is best-effort */
    }
    const href = `/suggy/${signalId}`;
    if (replace) router.replace(href);
    else router.push(href);
  }

  function handleTag(tag: string) {
    setQuery(`#${tag}`);
    setSearchOpen(true);
  }

  function clearSearch() {
    setQuery("");
    searchInputRef.current?.focus();
  }

  function toggleSearch() {
    setSearchOpen((open) => {
      if (open) setQuery("");
      return !open;
    });
  }

  function handleSuggested(groupName: string) {
    suggestedGroupRef.current = groupName;
    void refreshFeed({ silent: true });
  }

  function handleComposerClose() {
    setComposerOpen(false);
    const groupName = suggestedGroupRef.current;
    if (!groupName) return;
    suggestedGroupRef.current = null;
    showToast(
      `Sent to ${groupName} for voting. It will appear here if it passes ${SUGGY_RULES.passThresholdPct}%.`,
    );
  }

  function onTouchStart(event: ReactTouchEvent<HTMLDivElement>) {
    if (
      composerOpen ||
      refreshing ||
      event.touches.length !== 1 ||
      window.scrollY > 0
    ) {
      pullStartRef.current = null;
      return;
    }
    pullStartRef.current = {
      x: event.touches[0].clientX,
      y: event.touches[0].clientY,
    };
  }

  function onTouchMove(event: ReactTouchEvent<HTMLDivElement>) {
    const start = pullStartRef.current;
    if (!start || event.touches.length !== 1) return;
    if (window.scrollY > 0) {
      pullStartRef.current = null;
      pullRef.current = 0;
      setPull(0);
      return;
    }
    const dx = event.touches[0].clientX - start.x;
    const dy = event.touches[0].clientY - start.y;
    if (dy <= 0 || Math.abs(dx) > Math.abs(dy)) {
      pullRef.current = 0;
      setPull(0);
      return;
    }
    const next = Math.min(88, dy * 0.5);
    pullRef.current = next;
    setPull(next);
  }

  function onTouchEnd() {
    pullStartRef.current = null;
    const distance = pullRef.current;
    pullRef.current = 0;
    setPull(0);
    if (distance >= PULL_TRIGGER) void refreshFeed();
  }

  return (
    <div
      className="sgl-page"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchEnd}
    >
      <SignalsFeedHeader
        viewer={viewer}
        searchOpen={searchOpen}
        query={query}
        resultsCount={visible.length}
        onQueryChange={setQuery}
        onToggleSearch={toggleSearch}
        onClearSearch={clearSearch}
        inputRef={searchInputRef}
      />

      <SignalsTabs active={tab} onChange={setTab} />

      <div className="sgl-composer">
        <ViewerAvatar viewer={viewer} size={38} />
        <button
          type="button"
          className="sgl-composer-prompt"
          onClick={() => setComposerOpen(true)}
        >
          Suggest a signal to your group...
        </button>
        <button
          type="button"
          className="sgl-suggest-btn"
          onClick={() => setComposerOpen(true)}
        >
          <Plus size={14} strokeWidth={2.4} aria-hidden="true" />
          Suggest
        </button>
      </div>

      <main id="sgl-feed" className="sgl-feed" aria-label="Passed signals">
        {refreshing || pull > 0 ? (
          <div
            className="sgl-pull"
            role="status"
            style={{ height: refreshing ? 40 : Math.round(pull) }}
          >
            {refreshing
              ? "Refreshing..."
              : pull >= PULL_TRIGGER
                ? "Release to refresh"
                : "Pull to refresh"}
          </div>
        ) : null}

        {visible.map((signal) => (
          <SignalPost
            key={signal.id}
            signal={signal}
            viewerId={viewer?.id}
            now={now}
            saved={signal.saved}
            paused={pendingVotes.has(signal.id)}
            joined={signal.group.isJoined}
            justJoined={justJoined.has(signal.group.id)}
            joinPending={joinPendingId === signal.group.id}
            removing={removingId === signal.id}
            onOpen={() => openDetail(signal.id)}
            onVote={(dir) => void handleVote(signal, dir)}
            onComments={() => openDetail(signal.id)}
            onShare={() => void shareSignal(signal)}
            onToggleSave={() => void handleToggleSave(signal)}
            onJoin={() => void handleJoin(signal)}
            onTag={handleTag}
            onCopy={() => void copyLink(signal)}
          />
        ))}

        {awaitingMore || (loadingMore && visible.length > 0) ? (
          <SignalsInlineSkeleton />
        ) : null}

        {visible.length === 0 && !awaitingMore ? (
          <EmptyState
            tab={tab}
            query={trimmed}
            onClearSearch={clearSearch}
            onBrowsePassed={() => setTab("passed")}
            onSuggest={() => setComposerOpen(true)}
          />
        ) : null}

        {loadError ? (
          <div className="sgl-load-error" role="status">
            <p>{loadError}</p>
            <button
              type="button"
              className="sgl-retry"
              onClick={retryLoadMore}
            >
              <RotateCw size={14} strokeWidth={2.2} aria-hidden="true" />
              Try again
            </button>
          </div>
        ) : null}

        {cursor ? (
          <div ref={sentinelRef} className="sgl-sentinel" aria-hidden="true" />
        ) : null}

        {!cursor && !loadingMore && visible.length > 0 ? (
          <div className="sgl-end" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        ) : null}
      </main>

      {composerOpen ? (
        <SignalComposer
          groups={joinedGroups}
          viewerId={viewerPerson.id || undefined}
          onClose={handleComposerClose}
          onSent={handleSuggested}
        />
      ) : null}

      {toast ? (
        <div key={toast.id} className="sgl-toast" role="status">
          {toast.message}
        </div>
      ) : null}

    </div>
  );
}
