"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

const STORAGE_KEY = "sys.sidebar.collapsed";
const MEDIA_QUERY = "(min-width: 768px)";

const listeners = new Set<() => void>();

function subscribeCollapsed(callback: () => void) {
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

function getCollapsedSnapshot() {
  // Desktop navigation is permanent and never collapses.
  return false;
}

function getServerCollapsedSnapshot() {
  return false;
}

function subscribeMedia(callback: () => void) {
  const media = window.matchMedia(MEDIA_QUERY);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getDesktopSnapshot() {
  return window.matchMedia(MEDIA_QUERY).matches;
}

function getServerDesktopSnapshot() {
  return true;
}

function subscribeHydration() {
  return () => {};
}

function getHydratedSnapshot() {
  return true;
}

function getServerHydratedSnapshot() {
  return false;
}

type SidebarContextValue = {
  collapsed: boolean;
  mounted: boolean;
  mobileOpen: boolean;
  isDesktop: boolean;
  toggleCollapsed: () => void;
  openMobile: () => void;
  closeMobile: () => void;
};

const SidebarContext = createContext<SidebarContextValue | null>(null);

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const collapsed = useSyncExternalStore(
    subscribeCollapsed,
    getCollapsedSnapshot,
    getServerCollapsedSnapshot,
  );
  const mounted = useSyncExternalStore(
    subscribeHydration,
    getHydratedSnapshot,
    getServerHydratedSnapshot,
  );
  const isDesktop = useSyncExternalStore(
    subscribeMedia,
    getDesktopSnapshot,
    getServerDesktopSnapshot,
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleCollapsed = useCallback(() => {
    // No-op: the desktop sidebar never collapses into an icon rail.
  }, []);

  const openMobile = useCallback(() => {
    setMobileOpen(true);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("ds:open-mobile-nav"));
    }
  }, []);
  const closeMobile = useCallback(() => {
    setMobileOpen(false);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("ds:close-mobile-nav"));
    }
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  useEffect(() => {
    const media = window.matchMedia(MEDIA_QUERY);
    const onChange = () => {
      if (media.matches) setMobileOpen(false);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const value = useMemo(
    () => ({
      collapsed,
      mounted,
      mobileOpen,
      isDesktop,
      toggleCollapsed,
      openMobile,
      closeMobile,
    }),
    [
      collapsed,
      mounted,
      mobileOpen,
      isDesktop,
      toggleCollapsed,
      openMobile,
      closeMobile,
    ],
  );

  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>;
}

export function useSidebar() {
  const value = useContext(SidebarContext);
  if (!value) throw new Error("useSidebar must be used within SidebarProvider");
  return value;
}
