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
  UsersRound,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { MESSAGES_LOGO } from "@/lib/messages-reference";
import { OctIcon } from "@/components/shell/oct-icon";
import { OctAvatar, Honeycomb } from "@/components/messages/messages-ui";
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
  { href: "/terms", label: "Terms" },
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
    "spin-hover group relative flex h-11 w-full shrink-0 items-center gap-3 rounded-full px-2.5 text-left text-[15px] font-semibold tracking-tight transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
    active
      ? "bg-white text-zinc-950 shadow-[0_8px_24px_rgba(255,255,255,.18)]"
      : "text-zinc-200 hover:bg-[var(--surface-3)]",
    collapsed &&
      cn(
        "rail-tile md:mx-0 md:w-full md:justify-center md:gap-0 md:rounded-none md:px-0",
        collapsedHeight
      ),
    collapsed && !active && "md:text-zinc-200 md:hover:text-white",
    collapsed && active && "md:bg-transparent md:text-[var(--accent)] md:shadow-none"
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
  compact = false,
}: {
  label: string;
  active: boolean;
  collapsed: boolean;
  icon: ReactNode;
  expandedIcon?: ReactNode;
  collapsedIcon?: ReactNode;
  badge?: number;
  compact?: boolean;
}) {
  return (
    <>
      {collapsed && active ? (
        <span
          aria-hidden="true"
          className="absolute left-0 top-1/2 z-10 hidden h-9 w-[3px] -translate-y-1/2 rounded-full bg-[var(--accent)] md:block"
        />
      ) : null}
      <span className={cn(collapsed && "md:hidden")}>
        {expandedIcon ?? (
          <OctIcon size={34} light={active}>
            {icon}
          </OctIcon>
        )}
      </span>
      {collapsed ? (
        <span
          className={cn(
            "hidden md:inline-flex",
            !collapsedIcon && "[&_svg]:!h-[26px] [&_svg]:!w-[26px]",
            !collapsedIcon && compact && "[&_svg]:!h-[19px] [&_svg]:!w-[19px]"
          )}
        >
          {collapsedIcon ?? (
            <OctIcon size={compact ? 34 : 46} accent={active}>
              {icon}
            </OctIcon>
          )}
        </span>
      ) : null}
      <span className={cn("truncate whitespace-nowrap", collapsed && "md:hidden")}>
        {label}
      </span>
      {badge > 0 ? (
        active ? (
          <span
            className={cn(
              "ml-auto text-[12px] font-bold leading-none text-zinc-900",
              collapsed && "md:hidden"
            )}
          >
            {badge > 99 ? "99+" : badge}
          </span>
        ) : (
          <span
            className={cn(
              "ml-auto min-w-5 rounded-full bg-white px-1.5 text-center text-[11px] font-bold leading-5 text-black",
              collapsed && "md:hidden"
            )}
          >
            {badge > 99 ? "99+" : badge}
          </span>
        )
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
          compact={compact}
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
        iconSize={collapsed ? 34 : 34}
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

  const iconClass = "h-[19px] w-[19px]";
  const navIcon = (Icon: typeof House) => (
    <Icon className={iconClass} strokeWidth={1.8} aria-hidden />
  );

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
        <div
          aria-hidden="true"
          className="honeycomb-wrap pointer-events-none absolute inset-x-0 bottom-0 h-[330px] overflow-hidden"
        >
          <Honeycomb cell={34} className="inset-0 h-full w-full opacity-90" />
        </div>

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
                    active={matchesPath(pathname, "/home")}
                    collapsed={collapsed}
                    showTooltip={showTooltip}
                    icon={navIcon(House)}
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
                    icon={null}
                    expandedIcon={
                      <OctAvatar
                        src={avatarUrl ?? undefined}
                        name={userName || "Profile"}
                        size={34}
                      />
                    }
                    collapsedIcon={
                      <OctAvatar
                        src={avatarUrl ?? undefined}
                        name={userName || "Profile"}
                        size={46}
                      />
                    }
                    onNavigate={closeMobile}
                  />
                </li>
                <li>
                  <SidebarLinkRow
                    href="/findem"
                    label="Guilds"
                    active={matchesPath(pathname, "/findem")}
                    collapsed={collapsed}
                    showTooltip={showTooltip}
                    icon={navIcon(Compass)}
                    onNavigate={closeMobile}
                  />
                </li>
                <li>
                  <SidebarLinkRow
                    href="/suggy"
                    label="Signals"
                    active={matchesPath(pathname, "/suggy")}
                    collapsed={collapsed}
                    showTooltip={showTooltip}
                    icon={navIcon(Lightbulb)}
                    onNavigate={closeMobile}
                  />
                </li>
                <li>
                  <SidebarLinkRow
                    href="/groups"
                    label="Group Chat"
                    active={matchesPath(pathname, "/groups")}
                    collapsed={collapsed}
                    showTooltip={showTooltip}
                    icon={navIcon(UsersRound)}
                    badge={groupBadge}
                    onNavigate={closeMobile}
                  />
                </li>
                <li>
                  <SidebarLinkRow
                    href="/messages"
                    label="Messages"
                    active={matchesPath(pathname, "/messages")}
                    collapsed={collapsed}
                    showTooltip={showTooltip}
                    icon={navIcon(MessageSquare)}
                    badge={liveMessages}
                    onNavigate={closeMobile}
                  />
                </li>
                <li>
                  <SidebarLinkRow
                    href="/notifications"
                    label="Inbox"
                    active={matchesPath(pathname, "/notifications")}
                    collapsed={collapsed}
                    showTooltip={showTooltip}
                    icon={navIcon(Bell)}
                    badge={liveNotifications}
                    onNavigate={closeMobile}
                  />
                </li>
                <li>
                  <SidebarLinkRow
                    href="/ebooku"
                    label="Shelf"
                    active={matchesPath(pathname, "/ebooku")}
                    collapsed={collapsed}
                    showTooltip={showTooltip}
                    icon={navIcon(BookOpen)}
                    onNavigate={closeMobile}
                  />
                </li>
                <li>
                  <SidebarLinkRow
                    href="/apps"
                    label="Apps"
                    active={matchesPath(pathname, "/apps")}
                    collapsed={collapsed}
                    showTooltip={showTooltip}
                    icon={navIcon(LayoutGrid)}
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
                  icon={navIcon(Settings)}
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
                    icon={navIcon(LogOut)}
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
