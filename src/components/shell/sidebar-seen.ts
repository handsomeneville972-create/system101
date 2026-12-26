"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

export type SidebarUnreadSection = "messages" | "notifications" | "group";

const SECTIONS: SidebarUnreadSection[] = ["messages", "notifications", "group"];
const STORAGE_PREFIX = "ds.sidebar.seen.v1:";
const LIVE_UNREAD_EVENT = "ds:live-unread-read";

const listeners = new Set<() => void>();

function storageKey(userId: string | null | undefined) {
  return `${STORAGE_PREFIX}${userId || "guest"}`;
}

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key?.startsWith(STORAGE_PREFIX)) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function readSeen(userId: string | null | undefined) {
  try {
    return window.localStorage.getItem(storageKey(userId)) ?? "";
  } catch {
    return "";
  }
}

/**
 * Remember that a signed-in member viewed Messages, Notifications or Group
 * Chat. Standalone reference sidebars and the real app sidebar use this to
 * clear their count badges; the sidebar itself is never hidden.
 */
export function markSidebarSectionSeen(
  section: SidebarUnreadSection,
  userId?: string | null,
) {
  const key = storageKey(userId);
  let changed = false;
  try {
    const next = new Set(
      (window.localStorage.getItem(key) ?? "").split(",").filter(Boolean),
    );
    if (!next.has(section)) {
      next.add(section);
      window.localStorage.setItem(
        key,
        SECTIONS.filter((entry) => next.has(entry)).join(","),
      );
      changed = true;
    }
  } catch {
    // Storage is optional; clearing live badges still works for this visit.
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<string>(LIVE_UNREAD_EVENT, { detail: section }),
    );
  }
  if (changed) emit();
}

export function useSeenSidebarSections(
  userId?: string | null,
): Set<SidebarUnreadSection> {
  const raw = useSyncExternalStore(
    subscribe,
    () => readSeen(userId),
    () => "",
  );
  return new Set(
    raw
      .split(",")
      .filter((entry): entry is SidebarUnreadSection =>
        SECTIONS.includes(entry as SidebarUnreadSection),
      ),
  );
}

/** Drop badge counts for sections the member has already viewed. */
export function omitSeenSections<T extends string>(
  base: Partial<Record<T, number>>,
  seen: Set<SidebarUnreadSection>,
): Partial<Record<T, number>> {
  const next: Partial<Record<T, number>> = { ...base };
  for (const section of SECTIONS) {
    if (seen.has(section)) delete next[section as T];
  }
  return next;
}

/**
 * Live app sidebar counts: start from the server unread count and clear a
 * section immediately when its page is viewed (or a chat is read), so the
 * badge disappears without waiting for a reload.
 */
export function useLiveUnreadCount(
  section: "messages" | "notifications",
  initial: number,
) {
  const [cleared, setCleared] = useState(false);
  useEffect(() => {
    const onRead = (event: Event) => {
      if ((event as CustomEvent<string>).detail === section) setCleared(true);
    };
    const onMessagesRead = () => {
      if (section === "messages") setCleared(true);
    };
    window.addEventListener(LIVE_UNREAD_EVENT, onRead);
    if (section === "messages") {
      window.addEventListener("ds:messages-read", onMessagesRead);
    }
    return () => {
      window.removeEventListener(LIVE_UNREAD_EVENT, onRead);
      if (section === "messages") {
        window.removeEventListener("ds:messages-read", onMessagesRead);
      }
    };
  }, [section]);
  return cleared ? 0 : initial;
}
