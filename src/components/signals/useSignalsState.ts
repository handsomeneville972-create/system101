"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  addSuggyComment,
  joinSuggyGroup,
  loadMoreSuggy,
  recordSuggyView,
  setSuggyVote,
  toggleSuggySave,
} from "@/lib/actions/suggy";
import { signalShareUrl, type SuggyPerson, type SuggySignal } from "@/lib/suggy";
import type { SuggestGroup } from "@/components/suggy/suggest-sheet";

const REMOVE_DELAY_MS = 450;
const TOAST_MS = 3800;

export type SignalsToast = { id: number; message: string };

export async function copySignalText(text: string): Promise<boolean> {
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

export function useSignalsState({
  initialItems,
  initialCursor,
  viewer,
  initialGroups,
  onRemoved,
}: {
  initialItems: SuggySignal[];
  initialCursor: string | null;
  viewer: SuggyPerson | null;
  initialGroups: SuggestGroup[];
  onRemoved?: (signalId: string) => void;
}) {
  const [signals, setSignals] = useState(initialItems);
  const [cursor, setCursor] = useState<string | null>(initialCursor);
  const [joinedGroups, setJoinedGroups] = useState<SuggestGroup[]>(initialGroups);
  const [justJoined, setJustJoined] = useState<Set<string>>(new Set());
  const [joinPendingId, setJoinPendingId] = useState<string | null>(null);
  const [pendingVotes, setPendingVotes] = useState<Set<string>>(new Set());
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [toast, setToast] = useState<SignalsToast | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [replying, setReplying] = useState(false);

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const removeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const viewedRef = useRef<Set<string>>(new Set());
  const hiddenRef = useRef<Set<string>>(new Set());
  const pendingVotesRef = useRef<Set<string>>(new Set());
  const cursorRef = useRef<string | null>(initialCursor);
  const loadingRef = useRef(false);
  const generationRef = useRef(0);
  const onRemovedRef = useRef(onRemoved);

  const viewerPerson = useMemo<SuggyPerson>(
    () => viewer ?? { id: "", name: "Guest", username: null, avatarUrl: null },
    [viewer],
  );

  useEffect(() => {
    onRemovedRef.current = onRemoved;
  }, [onRemoved]);

  useEffect(() => {
    cursorRef.current = cursor;
  }, [cursor]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      if (removeTimer.current) clearTimeout(removeTimer.current);
    };
  }, []);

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
          (signal) => !seen.has(signal.id) && !hiddenRef.current.has(signal.id),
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

  const retryLoadMore = useCallback(() => {
    setLoadError(null);
    void loadMore();
  }, [loadMore]);

  const recordViewOnce = useCallback((signalId: string) => {
    if (viewedRef.current.has(signalId)) return;
    viewedRef.current.add(signalId);
    void recordSuggyView(signalId)
      .then((result) => {
        if (result.ok && typeof result.viewCount === "number") {
          const viewCount = result.viewCount;
          setSignals((prev) =>
            prev.map((signal) =>
              signal.id === signalId ? { ...signal, viewCount } : signal,
            ),
          );
        }
      })
      .catch(() => {
        /* a missed view count is not worth interrupting reading */
      });
  }, []);

  const removeBelowThreshold = useCallback(
    (signalId: string) => {
      if (removeTimer.current) clearTimeout(removeTimer.current);
      setRemovingId(signalId);
      removeTimer.current = setTimeout(() => {
        hiddenRef.current.add(signalId);
        setSignals((prev) => prev.filter((signal) => signal.id !== signalId));
        setRemovingId(null);
        showToast("Dropped below 80%. Removed from Signals.");
        onRemovedRef.current?.(signalId);
      }, REMOVE_DELAY_MS);
    },
    [showToast],
  );

  const handleVote = useCallback(
    async (signal: SuggySignal, dir: "up" | "down") => {
      if (!signal.group.isJoined) return;
      if (signal.author.id && signal.author.id === viewerPerson.id) return;
      if (pendingVotesRef.current.has(signal.id) || removingId === signal.id) {
        return;
      }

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
            : item,
        ),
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
                : item,
            ),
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
              : item,
          ),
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
              : item,
          ),
        );
        showToast("Could not save your vote.");
      } finally {
        pendingVotesRef.current.delete(signal.id);
        setPendingVotes(new Set(pendingVotesRef.current));
      }
    },
    [removingId, removeBelowThreshold, showToast, viewerPerson.id],
  );

  const handleJoin = useCallback(
    async (signal: SuggySignal) => {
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
              : item,
          ),
        );
        setJustJoined((prev) => new Set(prev).add(groupId));
        setJoinedGroups((prev) =>
          prev.some((group) => group.id === groupId)
            ? prev
            : [...prev, { id: groupId, name: groupName, slug: signal.group.slug }],
        );
        showToast(`Joined ${groupName}`);
      } catch {
        showToast("Could not join this group.");
      } finally {
        setJoinPendingId(null);
      }
    },
    [joinPendingId, showToast],
  );

  const handleToggleSave = useCallback(
    async (signal: SuggySignal) => {
      const nextSaved = !signal.saved;
      setSignals((prev) =>
        prev.map((item) =>
          item.id === signal.id ? { ...item, saved: nextSaved } : item,
        ),
      );
      try {
        const result = await toggleSuggySave({
          signalId: signal.id,
          saved: nextSaved,
        });
        if (!result.ok) {
          setSignals((prev) =>
            prev.map((item) =>
              item.id === signal.id ? { ...item, saved: signal.saved } : item,
            ),
          );
          showToast(result.error ?? "Could not update your saved signals.");
          return;
        }
        showToast(nextSaved ? "Saved to your list" : "Removed from saved");
      } catch {
        setSignals((prev) =>
          prev.map((item) =>
            item.id === signal.id ? { ...item, saved: signal.saved } : item,
          ),
        );
        showToast("Could not update your saved signals.");
      }
    },
    [showToast],
  );

  const copyLink = useCallback(
    async (signal: SuggySignal) => {
      const copied = await copySignalText(signalShareUrl(signal.id));
      showToast(copied ? "Link copied to clipboard" : "Could not copy the link.");
    },
    [showToast],
  );

  const shareSignal = useCallback(
    async (signal: SuggySignal) => {
      const url = signalShareUrl(signal.id);
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function"
      ) {
        try {
          await navigator.share({
            title: signal.title,
            text: `${signal.title} — passed by ${signal.group.name} on Signals`,
            url,
          });
          showToast("Shared");
          return;
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") return;
        }
      }
      const copied = await copySignalText(url);
      showToast(copied ? "Link copied to clipboard" : "Could not copy the link.");
    },
    [showToast],
  );

  const handleReply = useCallback(
    async (signalId: string, body: string): Promise<boolean> => {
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
              : item,
          ),
        );
        return true;
      } catch {
        showToast("Could not post your reply.");
        return false;
      } finally {
        setReplying(false);
      }
    },
    [replying, showToast, viewerPerson],
  );

  const refreshFeed = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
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
        if (!silent) showToast("Signals refreshed");
      } catch {
        if (generation === generationRef.current && !silent) {
          showToast("Could not refresh the feed.");
        }
      } finally {
        if (generation === generationRef.current) {
          loadingRef.current = false;
          setLoadingMore(false);
          setRefreshing(false);
        }
      }
    },
    [refreshing, showToast],
  );

  return {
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
    replying,
    viewerPerson,
    showToast,
    loadMore,
    retryLoadMore,
    recordViewOnce,
    handleVote,
    handleJoin,
    handleToggleSave,
    copyLink,
    shareSignal,
    handleReply,
    refreshFeed,
  };
}
