"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Inbox } from "lucide-react";
import { cn } from "@/lib/cn";
import { useSidebar } from "@/components/shell/sidebar-context";
import { OctIcon } from "@/components/shell/oct-icon";

export function SidebarInboxLink({ count }: { count: number }) {
  const pathname = usePathname();
  const { collapsed } = useSidebar();
  const active =
    pathname === "/notifications" || pathname.startsWith("/notifications/");
  const title = collapsed
    ? count > 0
      ? `Inbox, ${count} unread`
      : "Inbox"
    : undefined;

  return (
    <Link
      href="/notifications"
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
        <Inbox className="h-[19px] w-[19px]" strokeWidth={1.8} aria-hidden />
      </OctIcon>
      {collapsed ? (
        <OctIcon size={46} accent={active} className="hidden md:inline-flex">
          <Inbox className="h-6 w-6" strokeWidth={1.8} aria-hidden />
        </OctIcon>
      ) : null}
      <span className={cn("truncate whitespace-nowrap", collapsed && "md:hidden")}>Inbox</span>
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
