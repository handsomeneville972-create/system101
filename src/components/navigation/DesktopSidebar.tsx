"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
} from "lucide-react";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import { signOut } from "@/lib/actions/auth";
import { MESSAGES_LOGO } from "@/lib/messages-reference";
import { cn } from "@/lib/cn";
import {
  useLiveUnreadCount,
  useSeenSidebarSections,
} from "@/components/shell/sidebar-seen";
import { isNavActive, initialsOf, PRIMARY_NAV } from "./nav-items";

export type NavigationUser = {
  name: string;
  handle: string;
  avatarUrl: string | null;
};

type DesktopSidebarProps = {
  user: NavigationUser;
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

function UserAvatar({
  src,
  name,
  size = 40,
}: {
  src?: string | null;
  name: string;
  size?: number;
}) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-neutral-800 text-sm font-bold text-white"
      style={{ width: size, height: size }}
    >
      {showImage ? (
        // Signed Supabase URLs are short-lived, so next/image is not a fit.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src ?? ""}
          alt=""
          draggable={false}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        initialsOf(name)
      )}
    </span>
  );
}

export function DesktopSidebar({
  user,
  userId,
  unreadMessages = 0,
  unreadNotifications = 0,
}: DesktopSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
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

  const openComposer = () => {
    if (pathname === "/home") {
      const composer = document.getElementById("home-composer");
      composer?.scrollIntoView({ behavior: "smooth", block: "center" });
      composer?.querySelector<HTMLTextAreaElement>("textarea")?.focus();
      return;
    }
    router.push("/home#composer");
  };

  const itemClass = (active: boolean) =>
    cn(
      "flex w-full items-center gap-4 whitespace-nowrap rounded-full px-4 py-3 text-left text-xl transition-colors hover:bg-neutral-900",
      active ? "font-bold text-white" : "font-normal text-zinc-200",
    );

  return (
    <aside
      aria-label="Primary navigation"
      className="sticky top-0 hidden h-screen w-[275px] shrink-0 flex-col justify-between border-r border-neutral-800 px-3 py-4 md:flex"
    >
      <div className="flex min-h-0 flex-1 flex-col">
        <Link
          href="/home"
          aria-label="De'System home"
          className="mb-3 inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-neutral-900"
        >
          <Image
            src={MESSAGES_LOGO}
            alt="De'System"
            width={44}
            height={44}
            priority
            className="h-11 w-11 rounded-full object-cover"
          />
        </Link>

        <nav aria-label="Primary" className="flex flex-col gap-1">
          {PRIMARY_NAV.map((item) => {
            const active = isNavActive(pathname, item.href);
            const Icon = item.icon;
            const count = item.badge ? badges[item.badge] : 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={itemClass(active)}
              >
                <span className="relative inline-flex shrink-0 items-center justify-center">
                  <Icon
                    size={26}
                    strokeWidth={active ? 2 : 1.7}
                    fill={active ? "currentColor" : "none"}
                    aria-hidden
                  />
                  {count > 0 ? (
                    <span className="absolute -right-1.5 -top-1.5 min-w-4 rounded-full bg-sky-500 px-1 text-center text-[10px] font-bold leading-4 text-white">
                      {count > 99 ? "99+" : count}
                    </span>
                  ) : null}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}

          <div className="relative">
            <button
              type="button"
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              onClick={() => setMoreOpen((value) => !value)}
              className={itemClass(false)}
            >
              <Ellipsis size={26} strokeWidth={1.7} aria-hidden />
              <span>More</span>
            </button>
            {moreOpen ? (
              <AnchoredMenu
                label="More navigation"
                className="left-0 top-[calc(100%+6px)] w-64"
                innerClassName="rounded-2xl border border-neutral-800 bg-neutral-950 p-1.5 shadow-2xl"
                onClose={() => setMoreOpen(false)}
              >
                {MORE_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold text-zinc-100 transition-colors hover:bg-neutral-900"
                  >
                    <item.icon size={18} aria-hidden />
                    {item.label}
                  </Link>
                ))}
                <div className="my-1.5 border-t border-neutral-800" />
                <form action={signOut}>
                  <button
                    type="submit"
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] font-semibold text-red-300 transition-colors hover:bg-neutral-900"
                  >
                    <LogOut size={18} aria-hidden />
                    Sign out
                  </button>
                </form>
              </AnchoredMenu>
            ) : null}
          </div>
        </nav>

        <button
          type="button"
          onClick={openComposer}
          className="mt-4 w-full rounded-full bg-sky-500 py-3.5 text-center font-bold text-white transition hover:bg-sky-600"
        >
          Post
        </button>
      </div>

      <div className="relative mt-auto pt-4">
        <button
          type="button"
          aria-expanded={profileOpen}
          aria-haspopup="menu"
          onClick={() => setProfileOpen((value) => !value)}
          className="mt-auto flex w-full cursor-pointer items-center justify-between gap-2 rounded-full p-3 text-left transition-colors hover:bg-neutral-900"
        >
          <span className="flex min-w-0 items-center gap-3">
            <UserAvatar src={user.avatarUrl} name={user.name} />
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-bold text-white">
                {user.name}
              </span>
              <span className="block truncate text-sm text-neutral-500">
                {user.handle}
              </span>
            </span>
          </span>
          <Ellipsis size={18} className="shrink-0 text-neutral-400" aria-hidden />
        </button>
        {profileOpen ? (
          <AnchoredMenu
            label="Account menu"
            className="bottom-[calc(100%+6px)] left-0 w-64"
            innerClassName="rounded-2xl border border-neutral-800 bg-neutral-950 p-1.5 shadow-2xl"
            onClose={() => setProfileOpen(false)}
          >
            <Link
              href="/profile"
              onClick={() => setProfileOpen(false)}
              className="block rounded-xl px-3 py-2.5 text-[15px] font-semibold text-zinc-100 hover:bg-neutral-900"
            >
              View profile
            </Link>
            <Link
              href="/messages"
              onClick={() => setProfileOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold text-zinc-100 hover:bg-neutral-900"
            >
              <MessageSquare size={18} aria-hidden />
              Messages
            </Link>
            <Link
              href="/settings"
              onClick={() => setProfileOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold text-zinc-100 hover:bg-neutral-900"
            >
              <Settings size={18} aria-hidden />
              Settings
            </Link>
            <div className="my-1.5 border-t border-neutral-800" />
            <form action={signOut}>
              <button
                type="submit"
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] font-semibold text-red-300 hover:bg-neutral-900"
              >
                <LogOut size={18} aria-hidden />
                Sign out
              </button>
            </form>
          </AnchoredMenu>
        ) : null}
      </div>
    </aside>
  );
}
