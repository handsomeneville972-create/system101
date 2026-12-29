"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createPortal } from "react-dom";
import {
  Bell,
  BookOpen,
  Compass,
  House,
  LayoutGrid,
  Lightbulb,
  LogOut,
  MessageSquare,
  Settings,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { MESSAGES_LOGO } from "@/lib/messages-reference";
import {
  AccountMenuButton,
  type AccountMenuAccount,
} from "@/components/account/AccountMenu";
import { useSidebar } from "@/components/shell/sidebar-context";
import { isStandaloneShellPath } from "@/components/shell/shell-visibility";
import { useGroupChatUnread } from "@/components/shell/groupchat-unread";
import {
  useLiveUnreadCount,
  useSeenSidebarSections,
} from "@/components/shell/sidebar-seen";

type SidebarProps = {
  profileHref: string;
  userId?: string;
  avatarUrl?: string | null;
  userName?: string;
  accounts?: AccountMenuAccount[];
  unreadMessages: number;
  unreadNotifications: number;
  signedIn: boolean;
};

const LEGAL_LINKS = [
  { href: "/legal/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
  { href: "/about", label: "About" },
  { href: "/how-it-works", label: "Help" },
];

function matchesPath(pathname: string, href: string) {
  if (href === "/home") return pathname === "/home";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function rowClass(active: boolean, collapsed: boolean, compact = false) {
  const collapsedHeight = compact ? "md:h-[42px]" : "md:h-[48px]";
  return cn(
    "spin-hover group relative flex h-11 w-full shrink-0 items-center gap-4 rounded-full px-2.5 text-left text-[15px] tracking-tight transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
    active
      ? "font-bold text-white"
      : "font-normal text-zinc-200 hover:bg-white/[0.05] hover:text-white",
    collapsed &&
      cn(
        "rail-tile md:mx-0 md:w-full md:justify-center md:gap-0 md:rounded-none md:px-0",
        collapsedHeight
      ),
    collapsed && !active && "md:text-zinc-200 md:hover:text-white",
    collapsed && active && "md:bg-transparent md:text-white md:shadow-none"
  );
}

function RowBody({
  label,
  active,
  collapsed,
  icon,
  expandedIcon,
  collapsedIcon,
  badge = 0,
}: {
  label: string;
  active: boolean;
  collapsed: boolean;
  icon: ReactNode;
  expandedIcon?: ReactNode;
  collapsedIcon?: ReactNode;
  badge?: number;
}) {
  return (
    <>
      <span className={cn("shrink-0", collapsed && "md:hidden")}>
        {expandedIcon ?? icon}
      </span>
      {collapsed ? (
        <span className="hidden shrink-0 md:inline-flex">
          {collapsedIcon ?? icon}
        </span>
      ) : null}
      <span className={cn("truncate whitespace-nowrap", collapsed && "md:hidden")}>
        {label}
      </span>
      {badge > 0 ? (
        <span
          className={cn(
            "ml-auto min-w-5 rounded-full bg-white px-1.5 text-center text-[11px] font-bold leading-5 text-black",
            collapsed && "md:hidden"
          )}
        >
          {badge > 99 ? "99+" : badge}
        </span>
      ) : null}
      {badge > 0 && !active && collapsed ? (
        <span className="absolute right-1.5 top-1.5 hidden h-1.5 w-1.5 rounded-full bg-white md:block" />
      ) : null}
    </>
  );
}

function Tooltip({
  label,
  left,
  top,
}: {
  label: string;
  left: number;
  top: number;
}) {
  return createPortal(
    <span
      role="tooltip"
      className="pointer-events-none fixed z-[110] -translate-y-1/2 whitespace-nowrap rounded-full border border-[var(--line-strong)] bg-[#1a1a1e] px-3 py-1.5 text-[12px] font-medium text-white shadow-2xl"
      style={{ left, top }}
    >
      {label}
    </span>,
    document.body
  );
}

function SidebarLinkRow({
  href,
  label,
  active,
  collapsed,
  showTooltip,
  icon,
  expandedIcon,
  collapsedIcon,
  badge = 0,
  compact = false,
  onNavigate,
}: {
  href: string;
  label: string;
  active: boolean;
  collapsed: boolean;
  showTooltip: boolean;
  icon: ReactNode;
  expandedIcon?: ReactNode;
  collapsedIcon?: ReactNode;
  badge?: number;
  compact?: boolean;
  onNavigate?: () => void;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ left: number; top: number } | null>(null);
  const show = () => {
    if (!showTooltip) return;
    const rect = rowRef.current?.getBoundingClientRect();
    if (!rect) return;
    setCoords({ left: rect.right + 12, top: rect.top + rect.height / 2 });
  };
  const hide = () => setCoords(null);
  return (
    <div
      ref={rowRef}
      className="relative w-full"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        data-active={active && collapsed ? "true" : undefined}
        onClick={onNavigate}
        className={rowClass(active, collapsed, compact)}
      >
        <RowBody
          label={label}
          active={active}
          collapsed={collapsed}
          icon={icon}
          expandedIcon={expandedIcon}
          collapsedIcon={collapsedIcon}
          badge={badge}
        />
      </Link>
      {coords ? (
        <Tooltip label={label} left={coords.left} top={coords.top} />
      ) : null}
    </div>
  );
}

function SidebarAccountRow({
  collapsed,
  current,
  accounts,
}: {
  collapsed: boolean;
  current: AccountMenuAccount;
  accounts: AccountMenuAccount[];
}) {
  return (
    <div className="relative w-full">
      <AccountMenuButton
        current={current}
        accounts={accounts}
        className={rowClass(false, collapsed, true)}
        iconOnly={collapsed}
        iconSize={26}
        glyphSize={26}
      />
    </div>
  );
}

export function AppSidebar({
  profileHref,
  userId,
  avatarUrl,
  userName,
  accounts,
  unreadMessages,
  unreadNotifications,
  signedIn,
}: SidebarProps) {
  const {
    collapsed,
    mounted,
    mobileOpen,
    isDesktop,
    closeMobile,
  } = useSidebar();
  const pathname = usePathname();
  const closeRef = useRef<HTMLButtonElement>(null);
  const groupChatUnread = useGroupChatUnread();
  const liveMessages = useLiveUnreadCount("messages", unreadMessages);
  const liveNotifications = useLiveUnreadCount(
    "notifications",
    unreadNotifications,
  );
  const seenSections = useSeenSidebarSections(userId);
  const groupBadge = seenSections.has("group") ? 0 : groupChatUnread;

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => {
      if (previous && document.contains(previous)) previous.focus();
    };
  }, [mobileOpen]);

  if (isStandaloneShellPath(pathname)) return null;

  const settingsActive =
    pathname === "/settings" || pathname.startsWith("/settings/");
  const profileActive =
    profileHref.startsWith("/@") &&
    (pathname === profileHref || pathname.startsWith(`${profileHref}/`));
  const showTooltip = collapsed && isDesktop;
  const brandLabel = isDesktop ? "De'System" : "Close navigation";
  const handleBrandClick = () => {
    if (!isDesktop) closeMobile();
  };

  const navIcon = (Icon: typeof House, active: boolean) => (
    <Icon
      size={26}
      strokeWidth={1.75}
      fill={active ? "currentColor" : "none"}
      className="shrink-0"
      aria-hidden
    />
  );
  const homeActive = matchesPath(pathname, "/home");
  const guildsActive = matchesPath(pathname, "/findem");
  const signalsActive = matchesPath(pathname, "/suggy");
  const groupActive = matchesPath(pathname, "/groups");
  const messagesActive = matchesPath(pathname, "/messages");
  const inboxActive = matchesPath(pathname, "/notifications");
  const shelfActive = matchesPath(pathname, "/ebooku");
  const appsActive = matchesPath(pathname, "/apps");

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!mobileOpen || event.key !== "Tab") return;
    const focusable = event.currentTarget.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <>
      <div
        aria-hidden="true"
        onClick={closeMobile}
        className={cn(
          "fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px] transition-opacity duration-200 md:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      />
      <aside
        id="app-sidebar"
        suppressHydrationWarning
        aria-label="Main navigation"
        role={mobileOpen ? "dialog" : undefined}
        aria-modal={mobileOpen ? true : undefined}
        inert={!isDesktop && !mobileOpen ? true : undefined}
        data-collapsed={collapsed ? "true" : "false"}
        onKeyDown={handleKeyDown}
        onClickCapture={(event) => {
          if ((event.target as Element).closest("a[href]")) closeMobile();
        }}
        onSubmitCapture={closeMobile}
        className={cn(
          "sidebar-surface fixed inset-y-0 left-0 z-50 flex h-dvh w-[284px] max-w-[85vw] flex-col overflow-hidden border-r border-[var(--line)] text-[var(--text)] md:max-w-none",
          "max-md:transition-transform max-md:duration-300 max-md:ease-[cubic-bezier(0.4,0,0.2,1)]",
          mounted
            ? "md:transition-[width] md:duration-300 md:ease-out"
            : "md:transition-none",
          collapsed ? "md:w-[64px] lg:w-[76px]" : "md:w-[248px]",
          mobileOpen ? "max-md:translate-x-0" : "max-md:-translate-x-full"
        )}
      >
        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
          <div
            className={cn(
              "relative flex h-[88px] shrink-0 items-start px-4 pt-5",
              collapsed && "md:justify-center md:px-0"
            )}
          >
            {!collapsed ? (
              <button
                type="button"
                suppressHydrationWarning
                onClick={handleBrandClick}
                aria-expanded={!collapsed}
                aria-controls="app-sidebar"
                aria-label={brandLabel}
                className="flex min-w-0 items-center gap-3 rounded-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[12px] bg-black">
                  <Image
                    src={MESSAGES_LOGO}
                    alt=""
                    width={88}
                    height={88}
                    className="h-full w-full object-cover"
                    priority
                  />
                </span>
                <span className="truncate text-[20px] font-bold tracking-tight text-white">
                  De&apos;System
                </span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  suppressHydrationWarning
                  onClick={handleBrandClick}
                  aria-expanded={!collapsed}
                  aria-controls="app-sidebar"
                  aria-label={brandLabel}
                  title="Expand sidebar"
                  className="hidden min-w-0 items-center gap-3 rounded-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 md:flex"
                >
                  <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[12px] bg-black">
                    <Image
                      src={MESSAGES_LOGO}
                      alt=""
                      width={96}
                      height={96}
                      className="h-full w-full object-cover"
                      priority
                    />
                  </span>
                </button>
                <button
                  type="button"
                  suppressHydrationWarning
                  onClick={handleBrandClick}
                  aria-label={brandLabel}
                  className="flex min-w-0 items-center gap-3 rounded-[12px] md:hidden"
                >
                  <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[12px] bg-black">
                    <Image
                      src={MESSAGES_LOGO}
                      alt=""
                      width={88}
                      height={88}
                      className="h-full w-full object-cover"
                      priority
                    />
                  </span>
                  <span className="truncate text-[20px] font-bold tracking-tight text-white">
                    De&apos;System
                  </span>
                </button>
              </>
            )}
            <button
              ref={closeRef}
              type="button"
              onClick={closeMobile}
              aria-label="Close navigation"
              className="absolute right-3 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full text-zinc-300 hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 md:hidden"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>

          <div className="sidebar-scroll flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden">
            <nav
              aria-label="Primary"
              className={cn("shrink-0 px-4 md:px-3", collapsed && "md:px-0")}
            >
              <ul className={cn("flex flex-col gap-1.5")}>
                <li>
                  <SidebarLinkRow
                    href="/home"
                    label="Home"
                    active={homeActive}
                    collapsed={collapsed}
                    showTooltip={showTooltip}
                    icon={navIcon(House, homeActive)}
                    onNavigate={closeMobile}
                  />
                </li>
                <li>
                  <SidebarLinkRow
                    href={profileHref}
                    label="Profile"
                    active={profileActive}
                    collapsed={collapsed}
                    showTooltip={showTooltip}
                    icon={navIcon(UserRound, profileActive)}
                    onNavigate={closeMobile}
                  />
                </li>
                <li>
                  <SidebarLinkRow
                    href="/findem"
                    label="Guilds"
                    active={guildsActive}
                    collapsed={collapsed}
                    showTooltip={showTooltip}
                    icon={navIcon(Compass, guildsActive)}
                    onNavigate={closeMobile}
                  />
                </li>
                <li>
                  <SidebarLinkRow
                    href="/suggy"
                    label="Signals"
                    active={signalsActive}
                    collapsed={collapsed}
                    showTooltip={showTooltip}
                    icon={navIcon(Lightbulb, signalsActive)}
                    onNavigate={closeMobile}
                  />
                </li>
                <li>
                  <SidebarLinkRow
                    href="/groups"
                    label="Group Chat"
                    active={groupActive}
                    collapsed={collapsed}
                    showTooltip={showTooltip}
                    icon={navIcon(UsersRound, groupActive)}
                    badge={groupBadge}
                    onNavigate={closeMobile}
                  />
                </li>
                <li>
                  <SidebarLinkRow
                    href="/messages"
                    label="Messages"
                    active={messagesActive}
                    collapsed={collapsed}
                    showTooltip={showTooltip}
                    icon={navIcon(MessageSquare, messagesActive)}
                    badge={liveMessages}
                    onNavigate={closeMobile}
                  />
                </li>
                <li>
                  <SidebarLinkRow
                    href="/notifications"
                    label="Inbox"
                    active={inboxActive}
                    collapsed={collapsed}
                    showTooltip={showTooltip}
                    icon={navIcon(Bell, inboxActive)}
                    badge={liveNotifications}
                    onNavigate={closeMobile}
                  />
                </li>
                <li>
                  <SidebarLinkRow
                    href="/ebooku"
                    label="Shelf"
                    active={shelfActive}
                    collapsed={collapsed}
                    showTooltip={showTooltip}
                    icon={navIcon(BookOpen, shelfActive)}
                    onNavigate={closeMobile}
                  />
                </li>
                <li>
                  <SidebarLinkRow
                    href="/apps"
                    label="Apps"
                    active={appsActive}
                    collapsed={collapsed}
                    showTooltip={showTooltip}
                    icon={navIcon(LayoutGrid, appsActive)}
                    onNavigate={closeMobile}
                  />
                </li>
              </ul>
            </nav>
          </div>

          <div
            className={cn(
              "shrink-0 px-4 pb-[max(28px,env(safe-area-inset-bottom))]",
              collapsed && "md:px-0 md:pb-4"
            )}
          >
            <ul className={cn("flex flex-col gap-2", collapsed && "md:gap-1.5")}>
              <li>
                <SidebarLinkRow
                  href="/settings"
                  label="Settings"
                  active={settingsActive}
                  collapsed={collapsed}
                  showTooltip={showTooltip}
                  compact
                  icon={navIcon(Settings, settingsActive)}
                  onNavigate={closeMobile}
                />
              </li>
              <li>
                {signedIn ? (
                  <SidebarAccountRow
                    collapsed={collapsed}
                    current={{
                      userId: userId ?? "",
                      name: userName ?? "Member",
                      handle: `@${(userName ?? "member").toLowerCase().replace(/\s+/g, "")}`,
                      email: null,
                      avatarUrl: avatarUrl ?? null,
                      isCurrent: true,
                    }}
                    accounts={
                      accounts?.length
                        ? accounts
                        : [
                            {
                              userId: userId ?? "",
                              name: userName ?? "Member",
                              handle: `@${(userName ?? "member").toLowerCase().replace(/\s+/g, "")}`,
                              email: null,
                              avatarUrl: avatarUrl ?? null,
                              isCurrent: true,
                            },
                          ]
                    }
                  />
                ) : (
                  <SidebarLinkRow
                    href="/auth/sign-in"
                    label="Sign in"
                    active={false}
                    collapsed={collapsed}
                    showTooltip={showTooltip}
                    compact
                    icon={navIcon(LogOut, false)}
                    onNavigate={closeMobile}
                  />
                )}
              </li>
            </ul>

            <nav
              aria-label="Company"
              className={cn("mt-3", collapsed && "md:hidden")}
            >
              <ul className="flex items-center justify-between px-1.5 text-[11px] font-medium text-[var(--muted)]">
                {LEGAL_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={closeMobile}
                      className="rounded-sm transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-2.5 px-1.5 text-[11px] text-[var(--muted)]">
                © 2026 De&apos;System
              </p>
            </nav>
          </div>
        </div>
      </aside>
    </>
  );
}
