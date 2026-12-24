"use client";

import { useSyncExternalStore } from "react";

/** Initial unread total from the Group Chat seed groups (3 + 2 + 4 + 1 = 10). */
export const INITIAL_GROUPCHAT_UNREAD = 10;

let unread = INITIAL_GROUPCHAT_UNREAD;
const listeners = new Set<() => void>();

export function setGroupChatUnread(next: number) {
  const value = Math.max(0, Math.floor(next));
  if (value === unread) return;
  unread = value;
  listeners.forEach((listener) => listener());
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function getSnapshot() {
  return unread;
}

function getServerSnapshot() {
  return INITIAL_GROUPCHAT_UNREAD;
}

export function useGroupChatUnread() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
