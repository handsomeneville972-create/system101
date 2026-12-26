"use client";

import { useSyncExternalStore } from "react";

/** No synthetic Group Chat unread; real unread messages use the Messages badge. */
export const INITIAL_GROUPCHAT_UNREAD = 0;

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
