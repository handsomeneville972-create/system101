"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  toggleHomePostLike,
  toggleHomePostRepost,
  toggleHomePostSave,
} from "@/lib/actions/home-posts";
import {
  getPostEngagement,
  POST_ENGAGEMENT_EVENT,
  updatePostEngagement,
} from "@/lib/post-engagement-cache";

type UsePostEngagementInput = {
  id: string;
  likedByMe?: boolean;
  likeCount?: number;
  savedByMe?: boolean;
  repostedByMe?: boolean;
  repostCount?: number;
  replyCount?: number;
  showToast?: (message: string) => void;
};

/**
 * Shared optimistic engagement logic for every post surface (feed, profile,
 * conversation). Successful changes are mirrored into a session cache so
 * navigating away and back keeps the member's latest likes, bookmarks,
 * reposts and reply counts in sync without refetching the feed.
 */
export function usePostEngagement({
  id,
  likedByMe = false,
  likeCount = 0,
  savedByMe = false,
  repostedByMe = false,
  repostCount = 0,
  replyCount = 0,
  showToast,
}: UsePostEngagementInput) {
  const [liked, setLiked] = useState(likedByMe);
  const [likes, setLikes] = useState(likeCount);
  const [saved, setSaved] = useState(savedByMe);
  const [reposted, setReposted] = useState(repostedByMe);
  const [reposts, setReposts] = useState(repostCount);
  const [replies, setReplies] = useState(replyCount);
  const busyRef = useRef<Set<string>>(new Set());

  const applyCached = useCallback(() => {
    const patch = getPostEngagement(id);
    if (!patch) return;
    if (patch.liked !== undefined) setLiked(patch.liked);
    if (patch.likeCount !== undefined) setLikes(patch.likeCount);
    if (patch.saved !== undefined) setSaved(patch.saved);
    if (patch.reposted !== undefined) setReposted(patch.reposted);
    if (patch.repostCount !== undefined) setReposts(patch.repostCount);
    if (patch.replyCount !== undefined) setReplies(patch.replyCount);
  }, [id]);

  useEffect(() => {
    const timer = window.setTimeout(applyCached, 0);
    return () => window.clearTimeout(timer);
  }, [applyCached]);

  useEffect(() => {
    const onUpdate = (event: Event) => {
      const detail = (event as CustomEvent).detail as
        | { postId?: string }
        | undefined;
      if (detail?.postId === id) applyCached();
    };
    window.addEventListener(POST_ENGAGEMENT_EVENT, onUpdate);
    return () => window.removeEventListener(POST_ENGAGEMENT_EVENT, onUpdate);
  }, [applyCached, id]);

  const toggleLike = useCallback(async () => {
    if (busyRef.current.has("like")) return;
    busyRef.current.add("like");
    const previous = { liked, likes };
    const nextLiked = !liked;
    const nextCount = Math.max(0, likes + (nextLiked ? 1 : -1));
    setLiked(nextLiked);
    setLikes(nextCount);
    updatePostEngagement(id, { liked: nextLiked, likeCount: nextCount });
    try {
      const result = await toggleHomePostLike(id, nextLiked);
      if (!result.ok) {
        setLiked(previous.liked);
        setLikes(previous.likes);
        updatePostEngagement(id, {
          liked: previous.liked,
          likeCount: previous.likes,
        });
        showToast?.(result.error ?? "Could not update that like.");
      }
    } catch {
      setLiked(previous.liked);
      setLikes(previous.likes);
      updatePostEngagement(id, {
        liked: previous.liked,
        likeCount: previous.likes,
      });
      showToast?.("Could not update that like.");
    } finally {
      busyRef.current.delete("like");
    }
  }, [id, liked, likes, showToast]);

  const toggleSave = useCallback(async () => {
    if (busyRef.current.has("save")) return;
    busyRef.current.add("save");
    const previous = saved;
    const next = !saved;
    setSaved(next);
    updatePostEngagement(id, { saved: next });
    try {
      const result = await toggleHomePostSave(id, next);
      if (!result.ok) {
        setSaved(previous);
        updatePostEngagement(id, { saved: previous });
        showToast?.(result.error ?? "Could not update that bookmark.");
        return;
      }
      showToast?.(next ? "Saved to bookmarks" : "Removed from bookmarks");
    } catch {
      setSaved(previous);
      updatePostEngagement(id, { saved: previous });
      showToast?.("Could not update that bookmark.");
    } finally {
      busyRef.current.delete("save");
    }
  }, [id, saved, showToast]);

  const toggleRepost = useCallback(async () => {
    if (busyRef.current.has("repost")) return;
    busyRef.current.add("repost");
    const previous = { reposted, reposts };
    const next = !reposted;
    const nextCount = Math.max(0, reposts + (next ? 1 : -1));
    setReposted(next);
    setReposts(nextCount);
    updatePostEngagement(id, { reposted: next, repostCount: nextCount });
    try {
      const result = await toggleHomePostRepost(id, next);
      if (!result.ok) {
        setReposted(previous.reposted);
        setReposts(previous.reposts);
        updatePostEngagement(id, {
          reposted: previous.reposted,
          repostCount: previous.reposts,
        });
        showToast?.(result.error ?? "Could not update that repost.");
        return;
      }
      showToast?.(next ? "Reposted" : "Repost removed");
    } catch {
      setReposted(previous.reposted);
      setReposts(previous.reposts);
      updatePostEngagement(id, {
        reposted: previous.reposted,
        repostCount: previous.reposts,
      });
      showToast?.("Could not update that repost.");
    } finally {
      busyRef.current.delete("repost");
    }
  }, [id, reposted, reposts, showToast]);

  const adjustReplyCount = useCallback(
    (delta: number) => {
      setReplies((current) => {
        const next = Math.max(0, current + delta);
        updatePostEngagement(id, { replyCount: next });
        return next;
      });
    },
    [id],
  );

  return {
    liked,
    likeCount: likes,
    saved,
    reposted,
    repostCount: reposts,
    replyCount: replies,
    toggleLike,
    toggleSave,
    toggleRepost,
    adjustReplyCount,
    setExactReplyCount: useCallback(
      (count: number) => {
        setReplies(Math.max(0, count));
        updatePostEngagement(id, { replyCount: Math.max(0, count) });
      },
      [id],
    ),
  };
}
