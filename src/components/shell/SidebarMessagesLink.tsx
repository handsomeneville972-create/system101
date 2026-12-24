"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageSquare } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { refreshMessageBadge } from "@/lib/actions/messages";
import { useSidebar } from "@/components/shell/sidebar-context";
import { OctIcon } from "@/components/shell/oct-icon";

export function SidebarMessagesLink({ count: initialCount }: { count: number }) {
  const pathname = usePathname();
  const { collapsed } = useSidebar();
  const [count, setCount] = useState(initialCount);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      setCount(await refreshMessageBadge());
    } catch {
      // Keep the last known count; the next poll retries.
    } finally {
      inFlight.current = false;
    }
  }, []);

  const lastRefresh = useRef(0);
  useEffect(() => {
    const onRead = () => {
      lastRefresh.current = Date.now();
      void refresh();
    };
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      // Focus/visibility checks are throttled so tab switching does not spam
      // a server action on every visit.
      if (Date.now() - lastRefresh.current < 60_000) return;
      lastRefresh.current = Date.now();
      void refresh();
    };

    window.addEventListener("ds:messages-read", onRead);
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.removeEventListener("ds:messages-read", onRead);
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  const active = pathname === "/messages" || pathname.startsWith("/messages/");
  const title = collapsed
    ? count > 0
      ? `Messages, ${count} unread`
      : "Messages"
    : undefined;

  return (
    <Link
      href="/messages"
      title={title}
      aria-current={active ? "page" : undefined}
      data-active={active && collapsed ? "true" : undefined}
      className={cn(
        "spin-hover group relative flex h-11 w-full shrink-0 items-center gap-3 rounded-full px-2.5 text-left text-[15px] font-semibold tracking-tight transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
        active
          ? "bg-white text-zinc-950 shadow-[0_8px_24px_rgba(255,255,255,.18)]"
          : "text-zinc-200 hover:bg-[var(--surface-3)]",
        collapsed &&
          "rail-tile md:mx-0 md:h-[52px] md:w-full md:justify-center md:gap-0 md:rounded-none md:px-0",
        collapsed && !active && "md:text-zinc-200 md:hover:text-white",
        collapsed &&
          active &&
          "md:bg-transparent md:text-[var(--accent)] md:shadow-none"
      )}
    >
      {active && collapsed ? (
        <span
          aria-hidden="true"
          className="absolute left-0 top-1/2 z-10 hidden h-9 w-[3px] -translate-y-1/2 rounded-full bg-[var(--accent)] md:block"
        />
      ) : null}
      <OctIcon size={34} light={active} className={collapsed ? "md:hidden" : undefined}>
        <MessageSquare className="h-[19px] w-[19px]" strokeWidth={1.8} aria-hidden />
      </OctIcon>
      {collapsed ? (
        <OctIcon size={46} accent={active} className="hidden md:inline-flex">
          <MessageSquare className="h-6 w-6" strokeWidth={1.8} aria-hidden />
        </OctIcon>
      ) : null}
      <span className={cn("truncate whitespace-nowrap", collapsed && "md:hidden")}>Messages</span>
      {count > 0 && (
        <span
          className={cn(
            "ml-auto min-w-5 rounded-full bg-white px-1.5 text-center text-[10px] font-medium leading-5 text-black",
            collapsed && "md:hidden"
          )}
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
      {count > 0 && collapsed && (
        <span className="absolute right-1 top-1 hidden h-1.5 w-1.5 rounded-full bg-white md:block" />
      )}
    </Link>
  );
}
