"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { PanelRightClose, PanelRightOpen } from "lucide-react";

const STORAGE_KEY = "ds.home.rail.collapsed";
const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getServerSnapshot() {
  return false;
}

function setCollapsed(next: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
  } catch {
    // Storage can be blocked; the current render still updates below.
  }
  for (const listener of listeners) listener();
}

/**
 * Collapsible "Your web" right rail, remembered in localStorage. Keeps the
 * prototype's slim collapsed state without losing access to the panel.
 */
export function RightRailShell({ children }: { children: ReactNode }) {
  const collapsed = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (collapsed) {
    return (
      <div className="sticky top-4 flex justify-end">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label="Expand your web panel"
          title="Expand your web panel"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--silver)] transition hover:bg-[var(--surface-3)] hover:text-white"
        >
          <PanelRightOpen size={18} aria-hidden />
        </button>
      </div>
    );
  }

  return (
    <div className="sticky top-4 flex flex-col gap-3">
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--muted)]">
          Your web
        </span>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          aria-label="Collapse your web panel"
          title="Collapse your web panel"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--silver)] transition hover:bg-[var(--surface-3)] hover:text-white"
        >
          <PanelRightClose size={17} aria-hidden />
        </button>
      </div>
      {children}
    </div>
  );
}
