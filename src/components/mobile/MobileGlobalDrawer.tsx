"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Bookmark,
  BookOpen,
  Compass,
  House,
  LayoutGrid,
  Lightbulb,
  MessageCircle,
  Settings,
  Sparkles,
  User,
  UsersRound,
  X,
} from "lucide-react";
import {
  AccountActionsInline,
  type AccountMenuAccount,
} from "@/components/account/AccountMenu";
import { OctAvatar } from "./octagon";
import { isProfileRoutePath } from "@/components/shell/shell-visibility";

const LINKS = [
  { href: "/home", label: "Home", icon: House },
  { href: "/profile", label: "Profile", icon: User },
  { href: "/findem", label: "Guilds", icon: Compass },
  { href: "/suggy", label: "Signals", icon: Lightbulb },
  { href: "/keenlea", label: "Keenlea", icon: Sparkles, logo: "/keenlea/keenlea-mark.png" },
  { href: "/groups", label: "Group Chat", icon: UsersRound },
  { href: "/messages", label: "Messages", icon: MessageCircle },
  { href: "/notifications", label: "Inbox", icon: Bell },
  { href: "/ebooku", label: "Shelf", icon: BookOpen },
  { href: "/apps", label: "Apps", icon: LayoutGrid },
  { href: "/bookmarks", label: "Bookmarks", icon: Bookmark },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

/** Mobile drawer for the Menu buttons on routes other than /home. */
export function MobileGlobalDrawer({
  user,
  accounts,
  userId,
  email,
}: {
  user?: { name: string; handle?: string; avatarUrl: string | null };
  accounts?: AccountMenuAccount[];
  userId?: string;
  email?: string | null;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onClose = () => setOpen(false);
    window.addEventListener("ds:open-mobile-nav", onOpen);
    window.addEventListener("ds:close-mobile-nav", onClose);
    return () => {
      window.removeEventListener("ds:open-mobile-nav", onOpen);
      window.removeEventListener("ds:close-mobile-nav", onClose);
    };
  }, []);

  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  const name = user?.name || "Member";
  const handle = user?.handle || "@member";
  const currentAccount: AccountMenuAccount =
    accounts?.find((account) => account.isCurrent) ?? {
      userId: userId ?? "",
      name,
      handle,
      email: email ?? null,
      avatarUrl: user?.avatarUrl ?? null,
      isCurrent: true,
    };
  const accountOptions = accounts?.length ? accounts : [currentAccount];

  return (
    <div
      className="fixed inset-0 z-[75] md:hidden"
      style={{ pointerEvents: open ? "auto" : "none" }}
    >
      <button
        type="button"
        aria-label="Close navigation"
        tabIndex={open ? 0 : -1}
        onClick={() => setOpen(false)}
        className="absolute inset-0 bg-black/60"
        style={{ opacity: open ? 1 : 0, transition: "opacity 240ms ease" }}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Navigation drawer"
        aria-hidden={!open}
        className="absolute inset-y-0 left-0 flex w-[78%] max-w-[300px] flex-col overflow-hidden border-r border-[#2f3336] bg-black text-white"
        style={{
          transform: open ? "translateX(0)" : "translateX(-105%)",
          visibility: open ? "visible" : "hidden",
          transition: `transform 280ms cubic-bezier(0.32,0.9,0.35,1), visibility 0s linear ${
            open ? "0s" : "280ms"
          }`,
        }}
      >
        <div className="flex items-center gap-3 border-b border-[#2f3336] px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))]">
          <OctAvatar
            src={user?.avatarUrl}
            name={name}
            size={44}
            hue="#3a3226"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[16px] font-extrabold text-white">{name}</p>
            <p className="truncate text-[13px] text-[#71767b]">{handle}</p>
          </div>
          <button
            type="button"
            aria-label="Close navigation"
            tabIndex={open ? 0 : -1}
            onClick={() => setOpen(false)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#71767b] transition hover:bg-white/10 hover:text-white"
          >
            <X size={22} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
        <nav
          aria-label="Mobile navigation links"
          className="no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto px-2 py-1.5"
        >
          {LINKS.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/home" && pathname?.startsWith(`${item.href}/`)) ||
              (item.href === "/profile" && isProfileRoutePath(pathname));
            return (
              <Link
                key={item.href}
                href={item.href}
                tabIndex={open ? 0 : -1}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[48px] items-center gap-4 rounded-full px-3 py-2 text-left text-[15.5px] transition ${
                  active
                    ? "font-bold text-white"
                    : "font-normal text-zinc-200 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                {"logo" in item && item.logo ? (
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
                      aria-hidden="true"
                    />
                  </span>
                ) : (
                  <Icon
                    size={26}
                    strokeWidth={1.75}
                    fill={active ? "currentColor" : "none"}
                    className="shrink-0"
                    aria-hidden="true"
                  />
                )}
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="relative shrink-0 border-t border-[#2f3336] p-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="relative rounded-2xl border border-[#2f3336] bg-black/80 p-1.5">
            <AccountActionsInline
              current={currentAccount}
              accounts={accountOptions}
              onDone={() => setOpen(false)}
            />
          </div>
        </div>
      </aside>
    </div>
  );
}
