"use client";

import type { HomePost } from "@/lib/home-feed";

export type SavedHomeFeedState = {
  posts: HomePost[];
  cursor: string | null;
  scrollY: number;
  anchorId: string | null;
  anchorOffset: number | null;
  savedAt: number;
};

const HOME_FEED_PREFIX = "ds.home.feed.v1:";
const MOBILE_SCROLL_PREFIX = "ds.mobile.home.scroll.v1:";
const MAX_AGE_MS = 30 * 60_000;

export function saveHomeFeedState(userId: string, state: Omit<SavedHomeFeedState, "savedAt">) {
  if (typeof window === "undefined" || !userId) return;
  try {
    const payload: SavedHomeFeedState = { ...state, savedAt: Date.now() };
    window.sessionStorage.setItem(HOME_FEED_PREFIX + userId, JSON.stringify(payload));
  } catch {
    // Session storage may be unavailable.
  }
}

export function readHomeFeedState(userId: string): SavedHomeFeedState | null {
  if (typeof window === "undefined" || !userId) return null;
  try {
    const raw = window.sessionStorage.getItem(HOME_FEED_PREFIX + userId);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedHomeFeedState;
    if (!parsed || !Array.isArray(parsed.posts)) return null;
    if (Date.now() - Number(parsed.savedAt ?? 0) > MAX_AGE_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearHomeFeedState(userId: string) {
  if (typeof window === "undefined" || !userId) return;
  try {
    window.sessionStorage.removeItem(HOME_FEED_PREFIX + userId);
  } catch {
    // ignore
  }
}

export function saveMobileHomeScroll(userId: string, scrollTop: number) {
  if (typeof window === "undefined" || !userId) return;
  try {
    window.sessionStorage.setItem(
      MOBILE_SCROLL_PREFIX + userId,
      JSON.stringify({ scrollTop, savedAt: Date.now() }),
    );
  } catch {
    // ignore
  }
}

export function readMobileHomeScroll(userId: string): number | null {
  if (typeof window === "undefined" || !userId) return null;
  try {
    const raw = window.sessionStorage.getItem(MOBILE_SCROLL_PREFIX + userId);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { scrollTop?: number; savedAt?: number };
    if (Date.now() - Number(parsed.savedAt ?? 0) > MAX_AGE_MS) return null;
    return typeof parsed.scrollTop === "number" ? parsed.scrollTop : null;
  } catch {
    return null;
  }
}
