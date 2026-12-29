"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  Bell,
  Bookmark,
  BookOpen,
  Compass,
  House,
  LayoutGrid,
  MessageCircle,
  Settings as GearIcon,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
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
      strokeWidth="1.75"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M9.5 18.5h5M10.5 21h3" />
      <path d="M12 3a6 6 0 0 1 3.6 10.8c-.7.6-1.1 1.3-1.3 2.2H9.7c-.2-.9-.6-1.6-1.3-2.2A6 6 0 0 1 12 3Z" />
    </svg>
  );
}

export const DEFAULT_BADGES: Badges = {};

function buildNav(): NavEntry[] {
  return [
    { view: "home", label: "Home", icon: (size) => <House size={size} strokeWidth={1.75} /> },
    {
      view: "profile",
      label: "Profile",
      icon: (size) => <UserRound size={size} strokeWidth={1.75} />,
    },
    {
      view: "findem",
      label: "Guilds",
      icon: (size) => <Compass size={size} strokeWidth={1.75} />,
    },
    { view: "suggy", label: "Signals", icon: (size) => <BulbIcon size={size} /> },
    {
      view: "group",
      label: "Group Chat",
      icon: (size) => (
        <UsersRound size={size} strokeWidth={1.75} />
      ),
    },
    {
      view: "messages",
      label: "Messages",
      icon: (size) => <MessageCircle size={size} strokeWidth={1.75} />,
    },
    {
      view: "notifications",
      label: "Inbox",
      icon: (size) => <Bell size={size} strokeWidth={1.75} />,
    },
    {
      view: "ebooku",
      label: "Shelf",
      icon: (size) => <BookOpen size={size} strokeWidth={1.75} />,
    },
    { view: "apps", label: "Apps", icon: (size) => <LayoutGrid size={size} strokeWidth={1.75} /> },
    { view: "bookmarks", label: "Bookmarks", icon: (size) => <Bookmark size={size} strokeWidth={1.75} /> },
  ];
}

function SidebarNavList({
  badges,
  onNavigate,
  onClose,
}: {
  badges: Badges;
  onNavigate?: (view: SettingsViewName) => void;
  onClose: () => void;
}) {
  const nav = buildNav();
  return (
    <nav
      aria-label="De'System projects"
      className="no-scrollbar flex min-h-0 w-full flex-1 flex-col gap-1.5 overflow-y-auto"
    >
      {nav.map((item) => {
        const badge = badges[item.view] ?? 0;
        return (
          <button
            key={item.view}
            type="button"
            onClick={() => {
              onClose();
              onNavigate?.(item.view);
            }}
            aria-label={badge ? `${item.label}, ${badge} unread` : item.label}
            className="group relative flex h-11 shrink-0 items-center gap-4 rounded-full px-2.5 text-left text-[15px] font-normal tracking-tight text-zinc-200 transition hover:bg-white/[0.05] hover:text-white"
          >
            <span className="shrink-0" aria-hidden="true">
              {item.icon(26)}
            </span>
            <span className="fade-in truncate text-[15px] tracking-tight">
              {item.label}
            </span>
            {badge > 0 ? (
              <span
                aria-hidden="true"
                className="ml-auto min-w-[20px] shrink-0 rounded-full bg-[var(--accent)] px-1.5 text-center text-[11px] font-bold leading-[20px] text-[var(--accent-text)]"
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
  onSettingsClick,
  onAccount,
  onLegal,
  onClose,
}: {
  onSettingsClick: () => void;
  onAccount: () => void;
  onLegal: (kind: LegalKind) => void;
  onClose: () => void;
}) {
  const entries = [
    {
      label: "Settings",
      active: true,
      icon: (size: number) => (
        <GearIcon
          size={size}
          strokeWidth={1.75}
          fill="currentColor"
          aria-hidden="true"
        />
      ),
      onClick: onSettingsClick,
    },
    {
      label: "Account",
      active: false,
      icon: (size: number) => (
        <UserRound size={size} strokeWidth={1.75} aria-hidden="true" />
      ),
      onClick: onAccount,
    },
  ] as const;

  return (
    <div className="relative border-t border-[var(--line)] pt-3">
      <div className="flex flex-col gap-1.5">
        {entries.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.onClick}
            aria-label={item.label}
            aria-current={item.active ? "page" : undefined}
            className={`group relative flex h-11 shrink-0 items-center gap-4 rounded-full px-2.5 text-left text-[15px] tracking-tight transition ${
              item.active
                ? "font-bold text-white"
                : "font-normal text-zinc-200 hover:bg-white/[0.05] hover:text-white"
            }`}
          >
            <span className="shrink-0" aria-hidden="true">
              {item.icon(26)}
            </span>
            <span className="fade-in truncate text-[15px] tracking-tight">
              {item.label}
            </span>
          </button>
        ))}
        <footer className="px-2.5 pb-1 pt-2.5" aria-label="Legal">
          <nav className="flex flex-wrap gap-x-3 gap-y-1" aria-label="Legal links">
            {(
              [
                ["Terms", "terms"],
                ["Privacy", "privacy"],
                ["About", "about"],
                ["Help", "help"],
              ] as const
            ).map(([label, kind]) => {
              const route =
                kind === "terms"
                  ? "/legal/terms"
                  : kind === "privacy"
                    ? "/privacy"
                    : kind === "about"
                      ? "/about"
                      : null;
              return route ? (
                <Link
                  key={kind}
                  href={route}
                  onClick={onClose}
                  className="text-[11px] font-medium leading-4 text-[var(--muted)] transition hover:text-zinc-200"
                >
                  {label}
                </Link>
              ) : (
                <button
                  key={kind}
                  type="button"
                  onClick={() => {
                    onClose();
                    onLegal(kind);
                  }}
                  className="text-[11px] font-medium leading-4 text-[var(--muted)] transition hover:text-zinc-200"
                >
                  {label}
                </button>
              );
            })}
          </nav>
          <p className="mt-1.5 text-[11px] leading-4 text-zinc-600">
            © 2026 De&apos;System
          </p>
        </footer>
      </div>
    </div>
  );
}

export function SettingsMobileDrawer({
  open,
  onClose,
  badges = DEFAULT_BADGES,
  logoUrl = SETTINGS_LOGO,
  onNavigate,
  onSettingsClick,
  onAccount,
  onLegal,
}: {
  open: boolean;
  onClose: () => void;
  badges?: Badges;
  logoUrl?: string;
  onNavigate?: (view: SettingsViewName) => void;
  onSettingsClick: () => void;
  onAccount: () => void;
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
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--silver)] transition hover:bg-white/[0.06]"
            >
              <X size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
          <div className="mt-6 flex min-h-0 flex-1 flex-col">
            <SidebarNavList
              badges={badges}
              onNavigate={onNavigate}
              onClose={onClose}
            />
          </div>
          <div className="mt-auto pt-6">
            <SidebarBottom
              onSettingsClick={onSettingsClick}
              onAccount={onAccount}
              onLegal={onLegal}
              onClose={onClose}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
