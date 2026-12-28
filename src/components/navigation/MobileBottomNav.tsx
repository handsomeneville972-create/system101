"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Ellipsis,
  Lightbulb,
  Settings,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import {
  AccountActionsInline,
  type AccountMenuAccount,
} from "@/components/account/AccountMenu";
import { cn } from "@/lib/cn";
import { OctIcon } from "@/components/shell/oct-icon";
import { OctAvatar } from "@/components/messages/messages-ui";
import {
  useLiveUnreadCount,
  useSeenSidebarSections,
} from "@/components/shell/sidebar-seen";
import { isNavActive, MOBILE_NAV, SHEET_LINKS } from "./nav-items";

type MobileBottomNavProps = {
  userId?: string;
  email?: string | null;
  accounts?: AccountMenuAccount[];
  unreadMessages?: number;
  unreadNotifications?: number;
  user?: {
    name: string;
    handle?: string;
    avatarUrl: string | null;
  };
};

export function MobileBottomNav({
  userId,
  email = null,
  accounts,
  unreadMessages = 0,
  unreadNotifications = 0,
  user,
}: MobileBottomNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const currentAccount: AccountMenuAccount = {
    userId: userId ?? "",
    name: user?.name ?? "Member",
    handle: user?.handle ?? "@member",
    email,
    avatarUrl: user?.avatarUrl ?? null,
    isCurrent: true,
  };
  const accountOptions = accounts?.length ? accounts : [currentAccount];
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
    const onOpen = () => {
      setOpen(true);
      setAccountOpen(false);
    };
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

  const createPost = () => {
    setOpen(false);
    window.dispatchEvent(new Event("ds:open-create-post"));
  };

  const createSuggy = () => {
    setOpen(false);
    router.push("/suggy");
  };

  return (
    <>
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-50 flex flex-col border-t border-neutral-800 bg-black/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <div className="flex h-16 items-stretch justify-around">
          {MOBILE_NAV.map((item) => {
            const active = isNavActive(pathname, item.href);
            const Icon = item.icon;
            const count =
              item.badge === "messages" || item.badge === "notifications"
                ? badges[item.badge]
                : 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-0 text-[9px] leading-none transition-colors",
                  active
                    ? "font-bold text-white"
                    : "font-medium text-neutral-400 hover:text-neutral-200",
                )}
              >
                <span className="relative inline-flex">
                  {item.avatar ? (
                    <span aria-hidden="true" className="inline-flex">
                      <OctAvatar
                        src={user?.avatarUrl ?? undefined}
                        name={user?.name ?? "Profile"}
                        size={24}
                      />
                    </span>
                  ) : (
                    <Icon
                      size={22}
                      strokeWidth={active ? 2 : 1.7}
                      fill={active ? "currentColor" : "none"}
                      aria-hidden
                    />
                  )}
                  {count > 0 ? (
                    <span className="absolute -right-2 -top-1.5 min-w-4 rounded-full bg-white px-1 text-center text-[9px] font-bold leading-4 text-black">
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
            aria-label="More"
            aria-expanded={open}
            onClick={() => {
              setOpen(true);
              setAccountOpen(false);
            }}
            className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-0 text-[9px] font-medium leading-none text-neutral-400 transition-colors hover:text-neutral-200"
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
            className="max-h-[85dvh] w-full overflow-y-auto rounded-t-3xl border-t border-neutral-800 bg-neutral-950 px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 shadow-2xl"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-neutral-700" />
            <div className="flex items-center justify-between px-1">
              <h2 className="text-lg font-bold">Upload &amp; more</h2>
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
              <button
                type="button"
                onClick={createPost}
                className="flex items-center gap-3 rounded-xl px-3 py-3 text-left text-[15px] font-semibold text-zinc-100 hover:bg-neutral-900"
              >
                <OctIcon size={34}>
                  <Upload size={17} aria-hidden />
                </OctIcon>
                <span>
                  Upload
                  <span className="block text-xs font-normal text-neutral-500">
                    Create a post on Home
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={createSuggy}
                className="flex items-center gap-3 rounded-xl px-3 py-3 text-left text-[15px] font-semibold text-zinc-100 hover:bg-neutral-900"
              >
                <OctIcon size={34}>
                  <Lightbulb size={17} aria-hidden />
                </OctIcon>
                <span>
                  Create Signal
                  <span className="block text-xs font-normal text-neutral-500">
                    Send a signal to a group
                  </span>
                </span>
              </button>
              <div className="my-1 border-t border-neutral-800" />
              {SHEET_LINKS.map((item) => (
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
                href="/settings"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-semibold text-zinc-100 hover:bg-neutral-900"
              >
                <Settings size={19} aria-hidden />
                Settings
              </Link>
              <div className="my-1 border-t border-neutral-800" />
              <button
                type="button"
                aria-expanded={accountOpen}
                onClick={() => setAccountOpen((value) => !value)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[15px] font-semibold text-zinc-100 hover:bg-neutral-900"
              >
                <UserRound size={19} aria-hidden />
                Account
                <span className="ml-auto truncate text-xs font-medium text-zinc-500">
                  {currentAccount.name}
                </span>
              </button>
              {accountOpen ? (
                <div className="rounded-2xl border border-neutral-800 bg-black/50 p-1.5">
                  <AccountActionsInline
                    current={currentAccount}
                    accounts={accountOptions}
                    onDone={() => setOpen(false)}
                  />
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
