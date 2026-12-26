"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Ellipsis,
  LayoutGrid,
  Lightbulb,
  LogOut,
  MessageSquare,
  Settings,
  UsersRound,
  Wallet,
  X,
} from "lucide-react";
import { signOut } from "@/lib/actions/auth";
import { cn } from "@/lib/cn";
import {
  useLiveUnreadCount,
  useSeenSidebarSections,
} from "@/components/shell/sidebar-seen";
import { isNavActive, PRIMARY_NAV } from "./nav-items";

type MobileBottomNavProps = {
  userId?: string;
  unreadMessages?: number;
  unreadNotifications?: number;
};

const MORE_LINKS = [
  { href: "/apps", label: "Apps", icon: LayoutGrid },
  { href: "/ebooku", label: "Ebooku", icon: BookOpen },
  { href: "/suggy", label: "Suggy", icon: Lightbulb },
  { href: "/groups", label: "Group Chat", icon: UsersRound },
  { href: "/dashboard", label: "Dashboard", icon: Wallet },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function MobileBottomNav({
  userId,
  unreadMessages = 0,
  unreadNotifications = 0,
}: MobileBottomNavProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const seen = useSeenSidebarSections(userId);
  const liveMessages = useLiveUnreadCount("messages", unreadMessages);
  const liveNotifications = useLiveUnreadCount(
    "notifications",
    unreadNotifications,
  );
  const badges = {
    messages: seen.has("messages") ? 0 : liveMessages,
    notifications: seen.has("notifications") ? 0 : liveNotifications,
  };

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("ds:open-mobile-nav", onOpen);
    return () => window.removeEventListener("ds:open-mobile-nav", onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-50 flex flex-col border-t border-neutral-800 bg-black/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <div className="flex h-16 items-stretch justify-around">
          {PRIMARY_NAV.map((item) => {
            const active = isNavActive(pathname, item.href);
            const Icon = item.icon;
            const count = item.badge ? badges[item.badge] : 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-0 text-[8px] leading-none transition-colors",
                  active
                    ? "font-bold text-white"
                    : "font-medium text-neutral-400 hover:text-neutral-200",
                )}
              >
                <span className="relative inline-flex">
                  <Icon
                    size={22}
                    strokeWidth={active ? 2 : 1.7}
                    fill={active ? "currentColor" : "none"}
                    aria-hidden
                  />
                  {count > 0 ? (
                    <span className="absolute -right-2 -top-1.5 min-w-4 rounded-full bg-sky-500 px-1 text-center text-[9px] font-bold leading-4 text-white">
                      {count > 99 ? "99+" : count}
                    </span>
                  ) : null}
                </span>
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            aria-label="More navigation"
            aria-expanded={open}
            onClick={() => setOpen(true)}
            className="flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-0 text-[8px] font-medium leading-none text-neutral-400 transition-colors hover:text-neutral-200"
          >
            <Ellipsis size={22} strokeWidth={1.7} aria-hidden />
            <span>More</span>
          </button>
        </div>
      </nav>

      {open ? (
        <div
          className="fixed inset-0 z-[70] flex items-end bg-black/70 backdrop-blur-sm md:hidden"
          role="presentation"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="More navigation"
            onClick={(event) => event.stopPropagation()}
            className="w-full rounded-t-3xl border-t border-neutral-800 bg-neutral-950 px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 shadow-2xl"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-neutral-700" />
            <div className="flex items-center justify-between px-1">
              <h2 className="text-lg font-bold">More</h2>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-neutral-300 hover:bg-neutral-900"
              >
                <X size={18} aria-hidden />
              </button>
            </div>
            <div className="mt-2 grid gap-1">
              {MORE_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-semibold text-zinc-100 hover:bg-neutral-900"
                >
                  <item.icon size={19} aria-hidden />
                  {item.label}
                </Link>
              ))}
              <Link
                href="/notifications"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-semibold text-zinc-100 hover:bg-neutral-900"
              >
                <MessageSquare size={19} aria-hidden />
                Notifications
              </Link>
              <div className="my-1 border-t border-neutral-800" />
              <form action={signOut}>
                <button
                  type="submit"
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[15px] font-semibold text-red-300 hover:bg-neutral-900"
                >
                  <LogOut size={19} aria-hidden />
                  Sign out
                </button>
              </form>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
