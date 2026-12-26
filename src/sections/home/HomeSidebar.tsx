"use client";

import { useState, type ReactNode, type RefObject, type SyntheticEvent } from "react";
import {
  Bell,
  BookOpen,
  Compass,
  House,
  LayoutGrid,
  LogOut,
  MessageCircle,
  Settings as GearIcon,
  Users,
  X,
} from "lucide-react";
import { HoneycombBackdrop } from "./HoneycombBackdrop";
import { BulbIcon, OctIcon } from "./homeShared";
import {
  HOME_LOGO,
  type HomeSection,
  type HomeSheetKind,
} from "./homeData";

type Badges = Partial<Record<HomeSection, number>>;

type NavEntry = {
  view: HomeSection;
  label: string;
  icon: (size: number) => ReactNode;
};

function initialsOf(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]!.toUpperCase())
      .join("") || "U"
  );
}

function buildNav(ownAvatar?: string | null, ownName = "Member"): NavEntry[] {
  return [
  { view: "home", label: "Home", icon: (size) => <House size={size} /> },
  {
    view: "profile",
    label: "Profile",
    icon: (size) => {
      const px = size > 19 ? 38 : 22;
      return ownAvatar ? (
        // Signed Supabase URLs are short-lived, so next/image is not a fit.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={ownAvatar}
          alt={ownName}
          draggable={false}
          className="oct rail-avatar object-cover"
          style={{ width: px, height: px }}
        />
      ) : (
        <span
          aria-label={ownName}
          className="oct rail-avatar flex items-center justify-center bg-[#1e1e22] font-extrabold text-white"
          style={{ width: px, height: px, fontSize: Math.max(9, px * 0.34) }}
        >
          {initialsOf(ownName)}
        </span>
      );
    },
  },
  { view: "findem", label: "Find'em", icon: (size) => <Compass size={size} /> },
  { view: "suggy", label: "Suggy", icon: (size) => <BulbIcon size={size} /> },
  {
    view: "group",
    label: "Group Chat",
    icon: (size) => (
      <span className="relative inline-flex">
        <Users size={size} />
        <MessageCircle
          size={Math.max(11, Math.round(size * 0.52))}
          className="absolute -bottom-1 -right-1.5 rounded-full"
          style={{ background: "var(--surface-2)" }}
        />
      </span>
    ),
  },
  {
    view: "messages",
    label: "Messages",
    icon: (size) => <MessageCircle size={size} />,
  },
  {
    view: "notifications",
    label: "Notifications",
    icon: (size) => <Bell size={size} />,
  },
  { view: "ebooku", label: "Ebooku", icon: (size) => <BookOpen size={size} /> },
  { view: "apps", label: "Apps", icon: (size) => <LayoutGrid size={size} /> },
  ];
}

type RailTip = { label: string; left: number; top: number };

function SidebarNavList({
  withNames,
  active,
  badges,
  ownAvatar,
  ownName,
  onNavigate,
  onRequestCloseMenus,
  onShowTip,
  onHideTip,
}: {
  withNames: boolean;
  active: HomeSection;
  badges: Badges;
  ownAvatar?: string | null;
  ownName?: string;
  onNavigate?: (section: HomeSection) => void;
  onRequestCloseMenus?: () => void;
  onShowTip?: (label: string) => (event: SyntheticEvent<HTMLButtonElement>) => void;
  onHideTip?: () => void;
}) {
  return (
    <nav
      aria-label="De'System projects"
      onScroll={withNames ? undefined : onHideTip}
      className={`no-scrollbar flex min-h-0 w-full flex-1 flex-col overflow-y-auto ${
        withNames ? "gap-1.5" : "justify-between gap-[7px]"
      }`}
    >
      {buildNav(ownAvatar, ownName).map((item) => {
        const isActive = active === item.view;
        const badge = badges[item.view] ?? 0;
        return (
          <button
            key={item.view}
            type="button"
            onClick={() => {
              onHideTip?.();
              onRequestCloseMenus?.();
              onNavigate?.(item.view);
            }}
            onMouseEnter={withNames ? undefined : onShowTip?.(item.label)}
            onMouseLeave={withNames ? undefined : onHideTip}
            onFocus={withNames ? undefined : onShowTip?.(item.label)}
            onBlur={withNames ? undefined : onHideTip}
            aria-label={badge ? `${item.label}, ${badge} unread` : item.label}
            aria-current={isActive ? "page" : undefined}
            data-active={!withNames && isActive ? "true" : undefined}
            className={
              withNames
                ? `spin-hover group relative flex h-11 shrink-0 items-center gap-3 rounded-full px-2.5 text-left transition ${
                    isActive
                      ? "bg-white text-zinc-950 shadow-[0_8px_24px_rgba(255,255,255,.18)]"
                      : "text-zinc-200 hover:bg-[var(--surface-3)]"
                  }`
                : `spin-hover rail-tile group relative mx-2 flex min-h-[48px] max-h-[84px] w-[calc(100%-16px)] flex-[1_1_48px] items-center justify-center ${
                    isActive
                      ? "text-[var(--accent)]"
                      : "text-zinc-200 hover:text-white"
                  }`
            }
          >
            {!withNames && isActive ? (
              <span
                aria-hidden="true"
                className="absolute left-0 top-1/2 z-10 h-9 w-[3px] -translate-y-1/2 rounded-full bg-[var(--accent)]"
              />
            ) : null}
            {withNames ? (
              <OctIcon size={34} light={isActive}>
                {item.icon(19)}
              </OctIcon>
            ) : item.view === "profile" ? (
              item.icon(27)
            ) : (
              <OctIcon size={46} accent={isActive}>
                {item.icon(27)}
              </OctIcon>
            )}
            {withNames ? (
              <span className="fade-in truncate text-[15px] font-semibold tracking-tight">
                {item.label}
              </span>
            ) : null}
            {badge > 0 ? (
              <span
                aria-hidden="true"
                className={
                  withNames
                    ? "ml-auto min-w-[20px] shrink-0 rounded-full bg-[var(--accent)] px-1.5 text-center text-[11px] font-bold leading-[20px] text-[var(--accent-text)]"
                    : "absolute right-1.5 top-1.5 z-10 min-w-[18px] rounded-full bg-[var(--accent)] px-1 text-center text-[10px] font-bold leading-[18px] text-[var(--accent-text)]"
                }
              >
                {badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </nav>
  );
}

function SidebarBottom({
  withNames,
  onNavigate,
  onOpenSheet,
  onRequestCloseMenus,
  onShowTip,
  onHideTip,
}: {
  withNames: boolean;
  onNavigate?: (section: HomeSection) => void;
  onOpenSheet?: (kind: HomeSheetKind) => void;
  onRequestCloseMenus?: () => void;
  onShowTip?: (label: string) => (event: SyntheticEvent<HTMLButtonElement>) => void;
  onHideTip?: () => void;
}) {
  const entries = [
    {
      label: "Settings",
      active: false,
      icon: (size: number) => <GearIcon size={size} />,
      onClick: () => {
        onRequestCloseMenus?.();
        onNavigate?.("settings");
      },
    },
    {
      label: "Sign out",
      active: false,
      icon: (size: number) => <LogOut size={size} />,
      onClick: () => {
        onRequestCloseMenus?.();
        onOpenSheet?.("signout");
      },
    },
  ] as const;

  return (
    <div className="relative">
      <div
        className={`relative flex flex-col border-t border-[var(--line)] ${
          withNames ? "gap-1.5 pt-3" : "mx-2 gap-[7px] pt-[7px]"
        }`}
      >
        {entries.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => {
              onHideTip?.();
              item.onClick();
            }}
            aria-label={item.label}
            onMouseEnter={withNames ? undefined : onShowTip?.(item.label)}
            onMouseLeave={withNames ? undefined : onHideTip}
            onFocus={withNames ? undefined : onShowTip?.(item.label)}
            onBlur={withNames ? undefined : onHideTip}
            aria-current={item.active ? "page" : undefined}
            data-active={!withNames && item.active ? "true" : undefined}
            className={
              withNames
                ? `spin-hover group relative flex h-11 shrink-0 items-center gap-3 rounded-full px-2.5 text-left transition ${
                    item.active
                      ? "bg-white text-zinc-950 shadow-[0_8px_24px_rgba(255,255,255,.18)]"
                      : "text-zinc-200 hover:bg-[var(--surface-3)]"
                  }`
                : `spin-hover rail-tile group relative flex h-[54px] w-full shrink-0 items-center justify-center ${
                    item.active
                      ? "text-[var(--accent)]"
                      : "text-zinc-200 hover:text-white"
                  }`
            }
          >
            {!withNames && item.active ? (
              <span
                aria-hidden="true"
                className="absolute left-0 top-1/2 z-10 h-8 w-[3px] -translate-y-1/2 rounded-full bg-[var(--accent)]"
              />
            ) : null}
            {withNames ? (
              <OctIcon size={34} light={item.active}>
                {item.icon(19)}
              </OctIcon>
            ) : (
              <OctIcon size={42} accent={item.active}>
                {item.icon(25)}
              </OctIcon>
            )}
            {withNames ? (
              <span className="fade-in truncate text-[15px] font-semibold tracking-tight">
                {item.label}
              </span>
            ) : null}
          </button>
        ))}
        {withNames ? (
          <footer className="px-2.5 pb-1 pt-2.5" aria-label="Legal">
            <nav
              className="flex flex-wrap gap-x-3 gap-y-1"
              aria-label="Legal links"
            >
              {(
                [
                  ["Terms", "/terms"],
                  ["Privacy", "/privacy"],
                  ["About", "/about"],
                  ["Help", "/how-it-works"],
                ] as const
              ).map(([label, href]) => (
                <a
                  key={href}
                  href={href}
                  onClick={onRequestCloseMenus}
                  className="text-[11px] font-medium leading-4 text-[var(--muted)] transition hover:text-zinc-200"
                >
                  {label}
                </a>
              ))}
            </nav>
            <p className="mt-1.5 text-[11px] leading-4 text-zinc-600">
              © 2026 De&apos;System
            </p>
          </footer>
        ) : null}
      </div>
    </div>
  );
}

export function HomeDesktopSidebar({
  asideRef,
  expanded,
  onToggleExpanded,
  active,
  badges,
  ownAvatar,
  ownName,
  onNavigate,
  onOpenSheet,
  onRequestCloseMenus,
}: {
  asideRef?: RefObject<HTMLElement | null>;
  expanded: boolean;
  onToggleExpanded: () => void;
  active: HomeSection;
  badges: Badges;
  ownAvatar?: string | null;
  ownName?: string;
  onNavigate?: (section: HomeSection) => void;
  onOpenSheet?: (kind: HomeSheetKind) => void;
  onRequestCloseMenus?: () => void;
}) {
  const [railTip, setRailTip] = useState<RailTip | null>(null);
  const withNames = expanded;
  const showRailTip =
    (label: string) => (event: SyntheticEvent<HTMLButtonElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      setRailTip({
        label,
        left: Math.min(rect.right + 10, window.innerWidth - 140),
        top: Math.min(
          Math.max(rect.top + rect.height / 2, 28),
          window.innerHeight - 28
        ),
      });
    };
  const hideRailTip = () => setRailTip(null);

  return (
    <aside
      ref={asideRef}
      aria-label="De'System sections"
      style={{ background: "linear-gradient(180deg, var(--sidebar), transparent 92%)" }}
      className={`z-40 hidden h-full min-h-0 shrink-0 flex-col rounded-b-[24px] transition-[width,padding] duration-300 md:flex ${
        expanded ? "w-[248px] px-1 py-5" : "w-16 px-0 py-2 lg:w-[76px]"
      }`}
    >
      <button
        type="button"
        onClick={() => {
          setRailTip(null);
          onRequestCloseMenus?.();
          onToggleExpanded();
        }}
        aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
        onMouseEnter={expanded ? undefined : showRailTip("Expand sidebar")}
        onMouseLeave={expanded ? undefined : hideRailTip}
        onFocus={expanded ? undefined : showRailTip("Expand sidebar")}
        onBlur={expanded ? undefined : hideRailTip}
        className={
          expanded
            ? "flex shrink-0 items-center gap-3 rounded-2xl px-1 py-1 text-left"
            : "rail-tile relative mx-2 flex h-[60px] w-[calc(100%-16px)] shrink-0 items-center justify-center"
        }
      >
        {/* Local reference logo asset; not a fit for next/image. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={HOME_LOGO}
          alt="De'System"
          draggable={false}
          className={`shrink-0 rounded-xl object-cover mix-blend-screen transition-[width,height] duration-300 ${
            expanded ? "h-11 w-11" : "h-12 w-12"
          }`}
        />
        {expanded ? (
          <span className="fade-in truncate text-[20px] font-bold tracking-tight">
            De&apos;System
          </span>
        ) : null}
      </button>

      <div className={`flex min-h-0 flex-1 ${expanded ? "mt-6" : "mt-2"}`}>
        <SidebarNavList
          withNames={withNames}
          active={active}
          badges={badges}
          ownAvatar={ownAvatar}
          ownName={ownName}
          onNavigate={onNavigate}
          onRequestCloseMenus={onRequestCloseMenus}
          onShowTip={showRailTip}
          onHideTip={hideRailTip}
        />
      </div>

      <div className={`shrink-0 ${expanded ? "mt-3" : "mt-2"}`}>
        <SidebarBottom
          withNames={withNames}
          onNavigate={onNavigate}
          onOpenSheet={onOpenSheet}
          onRequestCloseMenus={onRequestCloseMenus}
          onShowTip={showRailTip}
          onHideTip={hideRailTip}
        />
      </div>

      {railTip && !expanded ? (
        <div
          role="tooltip"
          style={{ left: railTip.left, top: railTip.top }}
          className="fade-in pointer-events-none fixed z-[95] -translate-y-1/2 whitespace-nowrap rounded-full bg-[#1c1c20] px-3 py-1.5 text-xs font-semibold text-white shadow-2xl ring-1 ring-[var(--line-strong)]"
        >
          {railTip.label}
        </div>
      ) : null}
    </aside>
  );
}

export function HomeMobileDrawer({
  open,
  onClose,
  active,
  badges,
  ownAvatar,
  ownName,
  onNavigate,
  onOpenSheet,
}: {
  open: boolean;
  onClose: () => void;
  active: HomeSection;
  badges: Badges;
  ownAvatar?: string | null;
  ownName?: string;
  onNavigate?: (section: HomeSection) => void;
  onOpenSheet?: (kind: HomeSheetKind) => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fade-in fixed inset-0 z-[70] bg-black/60 md:hidden"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="drawer-in relative flex h-full w-[284px] max-w-[85vw] flex-col overflow-hidden border-r border-[var(--line-strong)] bg-[var(--sidebar)]"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
      >
        <HoneycombBackdrop zone="drawer" />
        <div className="relative z-10 flex min-h-0 flex-1 flex-col px-4 pb-6 pt-[max(1rem,env(safe-area-inset-top))]">
          <div className="flex items-center gap-3 px-1">
            {/* Local reference logo asset; not a fit for next/image. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={HOME_LOGO}
              alt="De'System"
              draggable={false}
              className="h-11 w-11 rounded-xl object-cover mix-blend-screen"
            />
            <span className="flex-1 text-[20px] font-bold tracking-tight">
              De&apos;System
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-3)] text-[var(--silver)]"
            >
              <X size={17} aria-hidden="true" />
            </button>
          </div>
          <div className="mt-6 flex min-h-0 flex-1 flex-col">
            <SidebarNavList
              withNames
              active={active}
              badges={badges}
              ownAvatar={ownAvatar}
              ownName={ownName}
              onNavigate={onNavigate}
              onRequestCloseMenus={onClose}
            />
          </div>
          <div className="mt-auto pt-6">
            <SidebarBottom
              withNames
              onNavigate={onNavigate}
              onOpenSheet={onOpenSheet}
              onRequestCloseMenus={onClose}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
