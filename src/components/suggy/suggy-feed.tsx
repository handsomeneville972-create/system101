"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type TouchEvent as ReactTouchEvent,
} from "react";
import {
  Plus,
  RotateCw,
  Search,
  UserRound,
  X,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { SpiderWeb } from "@/components/findem/motifs";
import {
  addSuggyComment,
  joinSuggyGroup,
  loadMoreSuggy,
  recordSuggyView,
  setSuggyVote,
  toggleSuggySave,
} from "@/lib/actions/suggy";
import {
  SUGGY_RULES,
  SUGGY_TABS,
  filterAndSortSignals,
  formatResultCount,
  signalShareUrl,
  type SuggyPerson,
  type SuggySignal,
  type SuggyTab,
} from "@/lib/suggy";
import { SignalDetail } from "./signal-detail";
import { SignalRow } from "./signal-row";
import { SuggestSheet, type SuggestGroup } from "./suggest-sheet";
import { SuggyInlineRowSkeleton } from "./suggy-skeleton";
import { SuggyLightbox } from "./suggy-lightbox";

const PULL_TRIGGER = 64;
const REMOVE_DELAY_MS = 450;
const TOAST_MS = 3800;

type ToastState = { id: number; message: string };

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
      fallback={<UserRound className="h-1/2 w-1/2" strokeWidth={1.5} aria-hidden="true" />}
    />
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy copy path */
  }
  try {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    const ok = document.execCommand("copy");
    field.remove();
    return ok;
  } catch {
    return false;
  }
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
      <div className="sg-empty">
        <span className="sg-empty-icon">
          <SpiderWeb className="sg-empty-web" />
        </span>
        <p className="sg-empty-title">No passed signals match &ldquo;{query}&rdquo;</p>
        <button type="button" className="sg-primary-btn" onClick={onClearSearch}>
          Clear search
        </button>
      </div>
    );
  }

  if (tab === "groups") {
    return (
      <div className="sg-empty">
        <span className="sg-empty-icon">
          <SpiderWeb className="sg-empty-web" />
        </span>
        <p className="sg-empty-title">No passed signals in your groups</p>
        <p className="sg-empty-copy">
          Join a group and suggest a signal. It shows up here once the group
          votes it through at {SUGGY_RULES.passThresholdPct}%.
        </p>
        <div className="sg-empty-actions">
          <button type="button" className="sg-primary-btn" onClick={onBrowsePassed}>
            Browse Passed
          </button>
          <Link href="/findem" className="sg-ghost-btn">
            Find groups
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="sg-empty">
      <span className="sg-empty-icon">
        <SpiderWeb className="sg-empty-web" />
      </span>
      <p className="sg-empty-title">No passed signals yet</p>
      <p className="sg-empty-copy">
        Signals appear here after their group votes them through at{" "}
        {SUGGY_RULES.passThresholdPct}%.
      </p>
      <div className="sg-empty-actions">
        <Link href="/findem" className="sg-primary-btn">
          Find groups
        </Link>
        <button type="button" className="sg-ghost-btn" onClick={onSuggest}>
          Suggest a signal
        </button>
      </div>
    </div>
  );
}

export function SuggyFeed({
  initialItems,
  initialCursor,
  viewer,
  groups,
  now,
}: {
  initialItems: SuggySignal[];
  initialCursor: string | null;
  viewer: SuggyPerson | null;
  groups: SuggestGroup[];
  now: number;
}) {
  const [signals, setSignals] = useState(initialItems);
  const [cursor, setCursor] = useState<string | null>(initialCursor);
  const [tab, setTab] = useState<SuggyTab>("passed");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [joinedGroups, setJoinedGroups] = useState<SuggestGroup[]>(groups);
  const [justJoined, setJustJoined] = useState<Set<string>>(new Set());
  const [joinPendingId, setJoinPendingId] = useState<string | null>(null);
  const [pendingVotes, setPendingVotes] = useState<Set<string>>(new Set());
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [lightbox, setLightbox] = useState<{ signalId: string; index: number } | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [replying, setReplying] = useState(false);
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const removeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const viewedRef = useRef<Set<string>>(new Set());
  const hiddenRef = useRef<Set<string>>(new Set());
  const pendingVotesRef = useRef<Set<string>>(new Set());
  const cursorRef = useRef<string | null>(initialCursor);
  const loadingRef = useRef(false);
  const generationRef = useRef(0);
  const detailIdRef = useRef<string | null>(null);
  const feedScrollRef = useRef(0);
  const restoreScrollRef = useRef<number | null>(null);
  const pullStartRef = useRef<{ x: number; y: number } | null>(null);
  const pullRef = useRef(0);

  const viewerPerson: SuggyPerson =
    viewer ?? { id: "", name: "Guest", username: null, avatarUrl: null };
  const trimmed = query.trim();

  const visible = useMemo(
    () => filterAndSortSignals(signals, tab, query),
    [signals, tab, query]
  );
  const activeDetail = detailId
    ? signals.find((signal) => signal.id === detailId) ?? null
    : null;
  const lightboxSignal = lightbox
    ? signals.find((signal) => signal.id === lightbox.signalId) ?? null
    : null;
  const awaitingMore = visible.length === 0 && (loadingMore || (Boolean(cursor) && !loadError));

  useEffect(() => {
    cursorRef.current = cursor;
  }, [cursor]);

  useEffect(() => {
    detailIdRef.current = detailId;
  }, [detailId]);

  // Dismiss an open row menu on outside click or Escape.
  useEffect(() => {
    if (!menuId) return;
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (target?.closest(".sg-menu-wrap")) return;
      setMenuId(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuId(null);
    };
    document.addEventListener("click", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuId]);

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      if (removeTimer.current) clearTimeout(removeTimer.current);
    };
  }, []);

  // Returning from the detail view restores the feed's scroll position.
  useEffect(() => {
    if (detailId !== null) return;
    const target = restoreScrollRef.current;
    if (target === null) return;
    restoreScrollRef.current = null;
    const raf = requestAnimationFrame(() => window.scrollTo(0, target));
    return () => cancelAnimationFrame(raf);
  }, [detailId]);

  const showToast = useCallback((message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message });
    toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  const loadMore = useCallback(async () => {
    if (loadingRef.current) return;
    const activeCursor = cursorRef.current;
    if (!activeCursor) return;
    const generation = generationRef.current;
    loadingRef.current = true;
    setLoadingMore(true);
    setLoadError(null);
    try {
      const page = await loadMoreSuggy(activeCursor);
      if (generation !== generationRef.current) return;
      setSignals((prev) => {
        const seen = new Set(prev.map((signal) => signal.id));
        const additions = page.items.filter(
          (signal) => !seen.has(signal.id) && !hiddenRef.current.has(signal.id)
        );
        return additions.length > 0 ? [...prev, ...additions] : prev;
      });
      cursorRef.current = page.nextCursor;
      setCursor(page.nextCursor);
    } catch {
      if (generation === generationRef.current) {
        setLoadError("Could not load more signals.");
      }
    } finally {
      if (generation === generationRef.current) {
        loadingRef.current = false;
        setLoadingMore(false);
      }
    }
  }, []);

  // Load the next page as the bottom sentinel comes into view.
  useEffect(() => {
    if (detailId || !cursor || loadError || loadingMore) return;
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadMore();
      },
      { rootMargin: "600px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [detailId, cursor, loadError, loadingMore, loadMore]);

  function recordViewOnce(signalId: string) {
    if (viewedRef.current.has(signalId)) return;
    viewedRef.current.add(signalId);
    void recordSuggyView(signalId)
      .then((result) => {
        if (result.ok && typeof result.viewCount === "number") {
          const viewCount = result.viewCount;
          setSignals((prev) =>
            prev.map((signal) =>
              signal.id === signalId ? { ...signal, viewCount } : signal
            )
          );
        }
      })
      .catch(() => {
        /* a missed view count is not worth interrupting reading */
      });
  }

  function openDetail(signalId: string) {
    if (detailId === signalId) return;
    feedScrollRef.current = window.scrollY;
    setMenuId(null);
    setDetailId(signalId);
    window.scrollTo(0, 0);
    recordViewOnce(signalId);
  }

  function closeDetail() {
    restoreScrollRef.current = feedScrollRef.current;
    setDetailId(null);
  }

  function removeBelowThreshold(signalId: string) {
    if (removeTimer.current) clearTimeout(removeTimer.current);
    setRemovingId(signalId);
    removeTimer.current = setTimeout(() => {
      hiddenRef.current.add(signalId);
      setSignals((prev) => prev.filter((signal) => signal.id !== signalId));
      setRemovingId(null);
      if (detailIdRef.current === signalId) {
        restoreScrollRef.current = feedScrollRef.current;
        setDetailId(null);
      }
      showToast("Dropped below 80%. Removed from showcase.");
    }, REMOVE_DELAY_MS);
  }

  async function handleVote(signal: SuggySignal, dir: "up" | "down") {
    if (!signal.group.isJoined) return;
    if (pendingVotesRef.current.has(signal.id) || removingId === signal.id) return;

    const prevVote = signal.currentUserVote;
    const nextVote = prevVote === dir ? null : dir;
    const upvotes =
      signal.upvotes -
      (prevVote === "up" ? 1 : 0) +
      (nextVote === "up" ? 1 : 0);
    const downvotes =
      signal.downvotes -
      (prevVote === "down" ? 1 : 0) +
      (nextVote === "down" ? 1 : 0);

    pendingVotesRef.current.add(signal.id);
    setPendingVotes(new Set(pendingVotesRef.current));
    setSignals((prev) =>
      prev.map((item) =>
        item.id === signal.id
          ? { ...item, upvotes, downvotes, currentUserVote: nextVote }
          : item
      )
    );

    try {
      const result = await setSuggyVote({ signalId: signal.id, vote: nextVote });
      if (!result.ok) {
        setSignals((prev) =>
          prev.map((item) =>
            item.id === signal.id
              ? {
                  ...item,
                  upvotes: signal.upvotes,
                  downvotes: signal.downvotes,
                  currentUserVote: signal.currentUserVote,
                }
              : item
          )
        );
        showToast(result.error ?? "Could not save your vote.");
        return;
      }

      const confirmed = {
        upvotes: result.upvotes ?? upvotes,
        downvotes: result.downvotes ?? downvotes,
      };
      setSignals((prev) =>
        prev.map((item) =>
          item.id === signal.id
            ? {
                ...item,
                upvotes: confirmed.upvotes,
                downvotes: confirmed.downvotes,
                currentUserVote: nextVote,
              }
            : item
        )
      );

      if (result.passed === false) {
        removeBelowThreshold(signal.id);
      }
    } catch {
      setSignals((prev) =>
        prev.map((item) =>
          item.id === signal.id
            ? {
                ...item,
                upvotes: signal.upvotes,
                downvotes: signal.downvotes,
                currentUserVote: signal.currentUserVote,
              }
            : item
        )
      );
      showToast("Could not save your vote.");
    } finally {
      pendingVotesRef.current.delete(signal.id);
      setPendingVotes(new Set(pendingVotesRef.current));
    }
  }

  async function handleJoin(signal: SuggySignal) {
    const groupId = signal.group.id;
    if (signal.group.isJoined || joinPendingId) return;
    setJoinPendingId(groupId);
    try {
      const result = await joinSuggyGroup(groupId);
      if (!result.ok) {
        showToast(result.error ?? "Could not join this group.");
        return;
      }
      const groupName = result.groupName ?? signal.group.name;
      setSignals((prev) =>
        prev.map((item) =>
          item.group.id === groupId
            ? {
                ...item,
                group: { ...item.group, isJoined: true, role: "member" },
              }
            : item
        )
      );
      setJustJoined((prev) => new Set(prev).add(groupId));
      setJoinedGroups((prev) =>
        prev.some((group) => group.id === groupId)
          ? prev
          : [...prev, { id: groupId, name: groupName, slug: signal.group.slug }]
      );
      showToast(`Joined ${groupName}`);
    } catch {
      showToast("Could not join this group.");
    } finally {
      setJoinPendingId(null);
    }
  }

  async function handleToggleSave(signal: SuggySignal) {
    const nextSaved = !signal.saved;
    setSignals((prev) =>
      prev.map((item) =>
        item.id === signal.id ? { ...item, saved: nextSaved } : item
      )
    );
    try {
      const result = await toggleSuggySave({ signalId: signal.id, saved: nextSaved });
      if (!result.ok) {
        setSignals((prev) =>
          prev.map((item) =>
            item.id === signal.id ? { ...item, saved: signal.saved } : item
          )
        );
        showToast(result.error ?? "Could not update your saved signals.");
        return;
      }
      showToast(nextSaved ? "Saved to your list" : "Removed from saved");
    } catch {
      setSignals((prev) =>
        prev.map((item) =>
          item.id === signal.id ? { ...item, saved: signal.saved } : item
        )
      );
      showToast("Could not update your saved signals.");
    }
  }

  async function shareSignal(signal: SuggySignal) {
    const url = signalShareUrl(signal.id);
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: signal.title,
          text: `${signal.title} — passed by ${signal.group.name} on Suggy`,
          url,
        });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    const copied = await copyText(url);
    showToast(copied ? "Link copied to clipboard" : "Could not copy the link.");
  }

  async function copyLink(signal: SuggySignal) {
    const copied = await copyText(signalShareUrl(signal.id));
    showToast(copied ? "Link copied to clipboard" : "Could not copy the link.");
  }

  async function handleReply(signalId: string, body: string): Promise<boolean> {
    if (replying) return false;
    setReplying(true);
    try {
      const result = await addSuggyComment({ signalId, body });
      if (!result.ok || !result.comment) {
        showToast(result.error ?? "Could not post your reply.");
        return false;
      }
      const comment = result.comment;
      setSignals((prev) =>
        prev.map((item) =>
          item.id === signalId
            ? {
                ...item,
                comments: [
                  ...item.comments,
                  {
                    id: comment.id,
                    body: comment.body,
                    createdAt: comment.createdAt,
                    author: viewerPerson,
                  },
                ],
                commentCount: item.commentCount + 1,
              }
            : item
        )
      );
      return true;
    } catch {
      showToast("Could not post your reply.");
      return false;
    } finally {
      setReplying(false);
    }
  }

  function handleTag(tag: string) {
    setQuery(`#${tag}`);
    setSearchOpen(true);
    setMenuId(null);
    if (detailId) closeDetail();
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
    setComposerOpen(false);
    showToast(
      `Sent to ${groupName} for voting. It will appear here if it passes 80%.`
    );
  }

  async function refreshFeed() {
    if (refreshing || loadingRef.current) return;
    setRefreshing(true);
    loadingRef.current = true;
    const generation = ++generationRef.current;
    try {
      const page = await loadMoreSuggy(null);
      if (generation !== generationRef.current) return;
      hiddenRef.current.clear();
      setSignals(page.items);
      cursorRef.current = page.nextCursor;
      setCursor(page.nextCursor);
      setLoadError(null);
      setMenuId(null);
      showToast("Feed refreshed");
    } catch {
      if (generation === generationRef.current) {
        showToast("Could not refresh the feed.");
      }
    } finally {
      if (generation === generationRef.current) {
        loadingRef.current = false;
        setLoadingMore(false);
        setRefreshing(false);
      }
    }
  }

  function onTouchStart(event: ReactTouchEvent<HTMLDivElement>) {
    if (
      detailId ||
      composerOpen ||
      lightbox ||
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

  function renderRow(signal: SuggySignal) {
    return (
      <SignalRow
        key={signal.id}
        signal={signal}
        now={now}
        saved={signal.saved}
        menuOpen={menuId === signal.id}
        paused={pendingVotes.has(signal.id)}
        joined={signal.group.isJoined}
        justJoined={justJoined.has(signal.group.id)}
        joinPending={joinPendingId === signal.group.id}
        removing={removingId === signal.id}
        onOpen={() => openDetail(signal.id)}
        onMenu={() => setMenuId((cur) => (cur === signal.id ? null : signal.id))}
        onCloseMenu={() => setMenuId(null)}
        onVote={(dir) => void handleVote(signal, dir)}
        onComments={() => openDetail(signal.id)}
        onShare={() => void shareSignal(signal)}
        onToggleSave={() => void handleToggleSave(signal)}
        onJoin={() => void handleJoin(signal)}
        onTag={handleTag}
        onOpenMedia={(index) => setLightbox({ signalId: signal.id, index })}
        onCopy={() => void copyLink(signal)}
      />
    );
  }

  return (
    <div
      className="sg-page"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchEnd}
    >
      {activeDetail ? (
        <SignalDetail
          signal={activeDetail}
          viewer={viewerPerson}
          now={now}
          saved={activeDetail.saved}
          paused={pendingVotes.has(activeDetail.id)}
          joined={activeDetail.group.isJoined}
          justJoined={justJoined.has(activeDetail.group.id)}
          joinPending={joinPendingId === activeDetail.group.id}
          replying={replying}
          removing={removingId === activeDetail.id}
          onBack={closeDetail}
          onVote={(dir) => void handleVote(activeDetail, dir)}
          onShare={() => void shareSignal(activeDetail)}
          onToggleSave={() => void handleToggleSave(activeDetail)}
          onJoin={() => void handleJoin(activeDetail)}
          onTag={handleTag}
          onOpenMedia={(index) =>
            setLightbox({ signalId: activeDetail.id, index })
          }
          onReply={(body) => handleReply(activeDetail.id, body)}
        />
      ) : (
        <>
          <header className="sg-head">
            <div className="sg-appbar">
              <ViewerAvatar viewer={viewer} size={36} />
              <h1 className="sg-brand">Suggy</h1>
              <button
                type="button"
                className={`sg-search-toggle${searchOpen ? " is-on" : ""}`}
                aria-label={searchOpen ? "Close search" : "Search signals"}
                aria-expanded={searchOpen}
                aria-controls="sg-search"
                onClick={toggleSearch}
              >
                <Search size={20} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
            <p className="sg-sub">Passed group signals only. 80% up to enter.</p>

            {searchOpen ? (
              <div id="sg-search" className="sg-search">
                <div className="sg-search-box">
                  <Search
                    className="sg-search-icon"
                    size={16}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    inputMode="search"
                    enterKeyHint="search"
                    autoComplete="off"
                    className="sg-search-input"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search signals, groups, or tags"
                    aria-label="Search signals, groups, or tags"
                  />
                  {trimmed ? (
                    <button
                      type="button"
                      className="sg-search-clear"
                      aria-label="Clear search"
                      onClick={clearSearch}
                    >
                      <X size={13} strokeWidth={2.6} aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
                {trimmed ? (
                  <p className="sg-search-count" role="status" aria-live="polite">
                    {formatResultCount(visible.length)} for &ldquo;{trimmed}&rdquo;
                  </p>
                ) : null}
              </div>
            ) : null}
          </header>

          <div className="sg-tabs" role="tablist" aria-label="Signal tabs">
            {SUGGY_TABS.map((item) => {
              const active = tab === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`sg-tab${active ? " is-active" : ""}`}
                  onClick={() => {
                    setTab(item.value);
                    setMenuId(null);
                  }}
                >
                  {item.label}
                  <span className="sg-tab-line" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          <div className="sg-composer">
            <ViewerAvatar viewer={viewer} size={38} />
            <button
              type="button"
              className="sg-composer-prompt"
              onClick={() => setComposerOpen(true)}
            >
              Suggest a signal to your group...
            </button>
            <button
              type="button"
              className="sg-suggest-btn"
              onClick={() => setComposerOpen(true)}
            >
              <Plus size={14} strokeWidth={2.4} aria-hidden="true" />
              Suggest
            </button>
          </div>

          <main id="sg-feed" className="sg-feed" aria-label="Passed signals">
            {refreshing || pull > 0 ? (
              <div
                className="sg-pull"
                role="status"
                style={{ height: refreshing ? 40 : Math.round(pull) }}
              >
                {refreshing
                  ? "Refreshing…"
                  : pull >= PULL_TRIGGER
                    ? "Release to refresh"
                    : "Pull to refresh"}
              </div>
            ) : null}

            {visible.map(renderRow)}

            {awaitingMore || (loadingMore && visible.length > 0) ? (
              <SuggyInlineRowSkeleton />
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
              <div className="sg-load-error" role="status">
                <p>{loadError}</p>
                <button
                  type="button"
                  className="sg-retry"
                  onClick={() => {
                    setLoadError(null);
                    void loadMore();
                  }}
                >
                  <RotateCw size={14} strokeWidth={2.2} aria-hidden="true" />
                  Try again
                </button>
              </div>
            ) : null}

            {cursor ? (
              <div ref={sentinelRef} className="sg-sentinel" aria-hidden="true" />
            ) : null}

            {!cursor && !loadingMore && visible.length > 0 ? (
              <div className="sg-end" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
            ) : null}
          </main>
        </>
      )}

      {composerOpen ? (
        <SuggestSheet
          groups={joinedGroups}
          viewerId={viewerPerson.id || undefined}
          onClose={() => setComposerOpen(false)}
          onSent={handleSuggested}
        />
      ) : null}

      {lightbox && lightboxSignal ? (
        <SuggyLightbox
          signal={lightboxSignal}
          index={lightbox.index}
          onIndex={(next) =>
            setLightbox((cur) =>
              cur
                ? {
                    ...cur,
                    index:
                      ((next % lightboxSignal.media.length) +
                        lightboxSignal.media.length) %
                      lightboxSignal.media.length,
                  }
                : cur
            )
          }
          onClose={() => setLightbox(null)}
        />
      ) : null}

      {toast ? (
        <div key={toast.id} className="sg-toast" role="status">
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
