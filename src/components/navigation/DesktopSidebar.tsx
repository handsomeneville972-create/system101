"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Lightbulb,
  Send,
  Settings as GearIcon,
} from "lucide-react";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import {
  AccountMenuButton,
  type AccountMenuAccount,
} from "@/components/account/AccountMenu";
import { MESSAGES_LOGO } from "@/lib/messages-reference";
import { cn } from "@/lib/cn";
import { isProfileRoutePath } from "@/components/shell/shell-visibility";
import { useGroupChatUnread } from "@/components/shell/groupchat-unread";
import {
  useLiveUnreadCount,
  useSeenSidebarSections,
} from "@/components/shell/sidebar-seen";
import { isNavActive, PRIMARY_NAV } from "./nav-items";

export type NavigationUser = {
  name: string;
  handle: string;
  avatarUrl: string | null;
};

type DesktopSidebarProps = {
  user: NavigationUser;
  userId?: string;
  email?: string | null;
  accounts?: AccountMenuAccount[];
  unreadMessages?: number;
  unreadNotifications?: number;
};

const LEGAL_LINKS = [
  ["Terms", "/legal/terms"],
  ["Privacy", "/privacy"],
  ["About", "/about"],
  ["Help", "/help"],
] as const;

export function DesktopSidebar({
  user,
  userId,
  email = null,
  accounts,
  unreadMessages = 0,
  unreadNotifications = 0,
}: DesktopSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [uploadOpen, setUploadOpen] = useState(false);
  const currentAccount: AccountMenuAccount = {
    userId: userId ?? "",
    name: user.name,
    handle: user.handle,
    email,
    avatarUrl: user.avatarUrl,
    isCurrent: true,
  };
  const accountOptions = accounts?.length ? accounts : [currentAccount];
  const seen = useSeenSidebarSections(userId);
  const groupChatUnread = useGroupChatUnread();
  const liveMessages = useLiveUnreadCount("messages", unreadMessages);
  const liveNotifications = useLiveUnreadCount(
    "notifications",
    unreadNotifications,
  );
  const badges = {
    messages: seen.has("messages") ? 0 : liveMessages,
    notifications: seen.has("notifications") ? 0 : liveNotifications,
    group: seen.has("group") ? 0 : groupChatUnread,
  };

  const activeFor = (href: string) =>
    isNavActive(pathname, href) ||
    (href === "/profile" && isProfileRoutePath(pathname));

  const rowClass = (active: boolean) =>
    cn(
      "group relative flex h-11 w-full shrink-0 items-center gap-4 whitespace-nowrap rounded-full px-2.5 text-left text-[15px] tracking-tight transition",
      active
        ? "font-bold text-white"
        : "font-normal text-zinc-200 hover:bg-white/[0.05] hover:text-white",
    );

  const openCreatePost = () => {
    setUploadOpen(false);
    window.dispatchEvent(new Event("ds:open-create-post"));
  };

  const openCreateSuggy = () => {
    setUploadOpen(false);
    router.push("/suggy");
  };

  return (
    <aside
      aria-label="Primary navigation"
      data-ds-sidebar="true"
      className="ds-sidebar hidden shrink-0 flex-col overflow-hidden border-r border-neutral-800 bg-black px-3 py-4 md:flex"
    >
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <Link
          href="/home"
          aria-label="De'System home"
          className="mb-5 flex shrink-0 items-center gap-3 rounded-2xl px-1 py-1"
        >
          <Image
            src={MESSAGES_LOGO}
            alt=""
            width={44}
            height={44}
            priority
            className="h-11 w-11 shrink-0 rounded-xl object-cover mix-blend-screen"
          />
          <span className="truncate text-[20px] font-bold tracking-tight text-white">
            De&apos;System
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="sidebar-scroll flex min-h-0 flex-col gap-1.5 overflow-x-hidden overflow-y-auto pr-0.5"
          style={{ scrollbarGutter: "stable" }}
        >
          {PRIMARY_NAV.map((item) => {
            const active = activeFor(item.href);
            const Icon = item.icon;
            const count = item.badge ? badges[item.badge] : 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className={rowClass(active)}
              >
                {item.logo ? (
                  <span
                    className={`flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-white p-[2px] ${
                      active ? "ring-2 ring-white/70" : ""
                    }`}
                  >
                    <Image
                      src={item.logo}
                      alt=""
                      width={26}
                      height={26}
                      className="h-full w-full object-contain"
                      aria-hidden
                    />
                  </span>
                ) : (
                  <Icon
                    size={26}
                    strokeWidth={1.75}
                    fill={active ? "currentColor" : "none"}
                    className="shrink-0"
                    aria-hidden
                  />
                )}
                <span>{item.label}</span>
                {count > 0 ? (
                  <span
                    aria-label={`${count} unread`}
                    className={cn(
                      "ml-auto min-w-5 shrink-0 rounded-full px-1.5 text-center text-[11px] font-bold leading-5",
                      active
                        ? "bg-zinc-950 text-white"
                        : "bg-white text-zinc-950",
                    )}
                  >
                    {count > 99 ? "99+" : count}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="relative mt-3 shrink-0">
          <button
            type="button"
            aria-expanded={uploadOpen}
            aria-haspopup="menu"
            onClick={() => setUploadOpen((value) => !value)}
            className="flex h-11 w-full justify-center items-center whitespace-nowrap rounded-full border border-[#a66a3a]/60 bg-[#5c361f] px-3 text-[15px] font-semibold tracking-tight text-[#ffead8] transition hover:bg-[#704326]"
          >
            <span>Upload</span>
          </button>
          {uploadOpen ? (
            <AnchoredMenu
              label="Create"
              className="top-[calc(100%+8px)] left-0 w-[270px]"
              innerClassName="rounded-2xl border border-[var(--line-strong)] bg-[#111113] p-1.5 shadow-2xl"
              onClose={() => setUploadOpen(false)}
            >
              <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--muted)]">
                Create
              </p>
              <button
                type="button"
                role="menuitem"
                onClick={openCreateSuggy}
                className="spin-hover flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-[var(--surface-3)]"
              >
                <Lightbulb size={22} strokeWidth={1.75} className="shrink-0 text-zinc-200" aria-hidden />
                <span className="min-w-0">
                  <span className="block text-[15px] font-bold leading-tight text-zinc-100">
                    Create Signal
                  </span>
                  <span className="block text-[12px] leading-snug text-[var(--muted)]">
                    Pushed to a selected group for voting
                  </span>
                </span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={openCreatePost}
                className="spin-hover flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-[var(--surface-3)]"
              >
                <Send size={22} strokeWidth={1.75} className="shrink-0 text-zinc-200" aria-hidden />
                <span className="min-w-0">
                  <span className="block text-[15px] font-bold leading-tight text-zinc-100">
                    Create Post
                  </span>
                  <span className="block text-[12px] leading-snug text-[var(--muted)]">
                    Pushed to Home feed
                  </span>
                </span>
              </button>
            </AnchoredMenu>
          ) : null}
        </div>

        <div className="mt-auto shrink-0 border-t border-[var(--line)] pt-3">
          <Link
            href="/settings"
            aria-current={
              activeFor("/settings") ? "page" : undefined
            }
            className={cn(rowClass(activeFor("/settings")), "mt-1")}
          >
            <GearIcon
              size={26}
              strokeWidth={1.75}
              fill={activeFor("/settings") ? "currentColor" : "none"}
              className="shrink-0"
              aria-hidden
            />
            <span>Settings</span>
          </Link>

          <div className="mt-1">
            <AccountMenuButton
              current={currentAccount}
              accounts={accountOptions}
              className={rowClass(false)}
              iconSize={26}
              glyphSize={26}
            />
          </div>

          <footer className="px-2.5 pb-1 pt-2" aria-label="Legal">
            <nav className="flex flex-wrap gap-x-3 gap-y-1" aria-label="Legal links">
              {LEGAL_LINKS.map(([label, href]) => (
                <Link
                  key={href}
                  href={href}
                  className="text-[11px] font-medium leading-4 text-[var(--muted)] transition hover:text-zinc-200"
                >
                  {label}
                </Link>
              ))}
            </nav>
            <p className="mt-1.5 text-[11px] leading-4 text-zinc-600">
              © 2026 De&apos;System
            </p>
          </footer>
        </div>
      </div>
    </aside>
  );
}
