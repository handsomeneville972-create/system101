"use client";

import {
  useState,
  type ReactNode,
  type RefObject,
  type SyntheticEvent,
} from "react";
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
import { OctIcon } from "@/components/shell/oct-icon";
import { Honeycomb } from "@/components/ui/honeycomb";
import {
  SETTINGS_LOGO,
  type LegalKind,
  type SettingsViewName,
} from "./settingsData";

type Badges = Partial<Record<SettingsViewName, number>>;

type NavEntry = {
  view: SettingsViewName;
  label: string;
  icon: (size: number) => ReactNode;
};

function BulbIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M9.5 18.5h5M10.5 21h3" />
      <path d="M12 3a6 6 0 0 1 3.6 10.8c-.7.6-1.1 1.3-1.3 2.2H9.7c-.2-.9-.6-1.6-1.3-2.2A6 6 0 0 1 12 3Z" />
      <path
        d="M12 6.2v5.6M9.2 7.6l5.6 3.2M14.8 7.6l-5.6 3.2"
        strokeWidth="0.9"
        opacity="0.85"
      />
      <path
        d="M10.2 7.4h3.6M9.6 9.2h4.8M10.4 11h3.2"
        strokeWidth="0.9"
        opacity="0.85"
      />
    </svg>
  );
}

export const DEFAULT_BADGES: Badges = {};

function initialsOf(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]!.toUpperCase()).join("") || "U";
}

function buildNav(ownAvatar: string | null | undefined, ownName = "Member"): NavEntry[] {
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
          <img src={ownAvatar} alt={ownName} draggable={false} className="oct rail-avatar object-cover" style={{ width: px, height: px }} />
        ) : (
          <span aria-label={ownName} className="oct rail-avatar flex items-center justify-center bg-[#1e1e22] font-extrabold text-white" style={{ width: px, height: px, fontSize: Math.max(9, px * 0.34) }}>
            {initialsOf(ownName)}
          </span>
        );
      },
    },
    {
      view: "findem",
      label: "Find'em",
      icon: (size) => <Compass size={size} />,
    },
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
    {
      view: "ebooku",
      label: "Ebooku",
      icon: (size) => <BookOpen size={size} />,
    },
    { view: "apps", label: "Apps", icon: (size) => <LayoutGrid size={size} /> },
  ];
}

type RailTip = { label: string; left: number; top: number };

function SidebarNavList({
  withNames,
  badges,
  ownAvatar,
  ownName,
  onNavigate,
  onRequestCloseMenus,
  onShowTip,
  onHideTip,
}: {
  withNames: boolean;
  badges: Badges;
  ownAvatar?: string | null;
  ownName?: string;
  onNavigate?: (view: SettingsViewName) => void;
  onRequestCloseMenus?: () => void;
  onShowTip?: (
    label: string
  ) => (event: SyntheticEvent<HTMLButtonElement>) => void;
  onHideTip?: () => void;
}) {
  const nav = buildNav(ownAvatar, ownName);
  return (
    <nav
      aria-label="De'System projects"
      onScroll={withNames ? undefined : onHideTip}
      className={`no-scrollbar flex min-h-0 w-full flex-1 flex-col overflow-y-auto ${
        withNames ? "gap-1.5" : "justify-between gap-[7px]"
      }`}
    >
      {nav.map((item) => {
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
            className={
              withNames
                ? "spin-hover group relative flex h-11 shrink-0 items-center gap-3 rounded-full px-2.5 text-left text-zinc-200 transition hover:bg-[var(--surface-3)]"
                : "spin-hover rail-tile group relative mx-2 flex min-h-[48px] max-h-[84px] w-[calc(100%-16px)] flex-[1_1_48px] items-center justify-center text-zinc-200 hover:text-white"
            }
          >
            {withNames ? (
              <OctIcon size={34}>{item.icon(19)}</OctIcon>
            ) : item.view === "profile" ? (
              item.icon(27)
            ) : (
              <OctIcon size={46}>{item.icon(27)}</OctIcon>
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
  onSettingsClick,
  onSignOut,
  onLegal,
  onRequestCloseMenus,
  onShowTip,
  onHideTip,
}: {
  withNames: boolean;
  onSettingsClick: () => void;
  onSignOut: () => void;
  onLegal: (kind: LegalKind) => void;
  onRequestCloseMenus?: () => void;
  onShowTip?: (
    label: string
  ) => (event: SyntheticEvent<HTMLButtonElement>) => void;
  onHideTip?: () => void;
}) {
  const entries = [
    {
      label: "Settings",
      active: true,
      icon: (size: number) => <GearIcon size={size} />,
      onClick: onSettingsClick,
    },
    {
      label: "Sign out",
      active: false,
      icon: (size: number) => <LogOut size={size} />,
      onClick: onSignOut,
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
                  ["Terms", "terms"],
                  ["Privacy", "privacy"],
                  ["About", "about"],
                  ["Help", "help"],
                ] as const
              ).map(([label, kind]) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => {
                    onRequestCloseMenus?.();
                    onLegal(kind);
                  }}
                  className="text-[11px] font-medium leading-4 text-[var(--muted)] transition hover:text-zinc-200"
                >
                  {label}
                </button>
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

export function SettingsDesktopSidebar({
  asideRef,
  expanded,
  onToggleExpanded,
  badges = DEFAULT_BADGES,
  logoUrl = SETTINGS_LOGO,
  ownAvatar = null,
  ownName,
  onNavigate,
  onSettingsClick,
  onSignOut,
  onLegal,
  onRequestCloseMenus,
}: {
  asideRef?: RefObject<HTMLElement | null>;
  expanded: boolean;
  onToggleExpanded: () => void;
  badges?: Badges;
  logoUrl?: string;
  ownAvatar?: string | null;
  ownName?: string;
  onNavigate?: (view: SettingsViewName) => void;
  onSettingsClick: () => void;
  onSignOut: () => void;
  onLegal: (kind: LegalKind) => void;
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
      style={{
        background: "linear-gradient(180deg, var(--sidebar), transparent 92%)",
      }}
      className={`settings-sidebar relative z-40 hidden h-full min-h-0 shrink-0 flex-col overflow-hidden rounded-b-[24px] transition-[width,padding] duration-300 md:flex ${
        expanded ? "w-[248px] px-1 py-5" : "w-16 px-0 py-2 lg:w-[76px]"
      }`}
    >
      {expanded ? (
        <div
          aria-hidden="true"
          className="settings-honey-sidebar pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[360px] overflow-hidden"
        >
          <Honeycomb cell={34} className="inset-0 h-full w-full opacity-70" />
        </div>
      ) : null}

      <div className="relative z-10 flex h-full min-h-0 flex-col">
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
            src={logoUrl}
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
            onSettingsClick={() => {
              hideRailTip();
              onRequestCloseMenus?.();
              onSettingsClick();
            }}
            onSignOut={onSignOut}
            onLegal={onLegal}
            onRequestCloseMenus={onRequestCloseMenus}
            onShowTip={showRailTip}
            onHideTip={hideRailTip}
          />
        </div>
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

export function SettingsMobileDrawer({
  open,
  onClose,
  badges = DEFAULT_BADGES,
  logoUrl = SETTINGS_LOGO,
  ownAvatar = null,
  ownName,
  onNavigate,
  onSettingsClick,
  onSignOut,
  onLegal,
}: {
  open: boolean;
  onClose: () => void;
  badges?: Badges;
  logoUrl?: string;
  ownAvatar?: string | null;
  ownName?: string;
  onNavigate?: (view: SettingsViewName) => void;
  onSettingsClick: () => void;
  onSignOut: () => void;
  onLegal: (kind: LegalKind) => void;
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
        <div
          aria-hidden="true"
          className="settings-honey-sidebar pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[360px] overflow-hidden"
        >
          <Honeycomb cell={34} className="inset-0 h-full w-full opacity-70" />
        </div>
        <div className="relative z-10 flex min-h-0 flex-1 flex-col px-4 pb-6 pt-[max(1rem,env(safe-area-inset-top))]">
          <div className="flex items-center gap-3 px-1">
            {/* Local reference logo asset; not a fit for next/image. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoUrl}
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
              onSettingsClick={() => {
                onSettingsClick();
                onClose();
              }}
              onSignOut={() => {
                onClose();
                onSignOut();
              }}
              onLegal={(kind) => {
                onClose();
                onLegal(kind);
              }}
              onRequestCloseMenus={onClose}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
