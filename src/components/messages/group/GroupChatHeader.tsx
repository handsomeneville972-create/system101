"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import {
  Bell,
  BellOff,
  BookOpen,
  Check,
  ChevronLeft,
  Info,
  LogOut,
  MessageCircle,
  MoreVertical,
  Phone,
  Pin,
  Search,
  Users,
  Video,
  X,
} from "lucide-react";
import { useCall } from "@/components/calls/CallProvider";
import { useIsMobile } from "@/components/calls/use-is-mobile";
import {
  MobileChatHeader,
  MobileMenuItem,
} from "@/components/messages/mobile/MobileChatUi";
import {
  GROUP_SECTION_LABEL,
  type GroupMenuAction,
  type GroupSection,
} from "./group-types";
import { GroupAvatar, OnlineWeb, SpiderWeb } from "./group-ui";

const SECTION_ITEMS: {
  id: GroupSection;
  label: string;
  icon: React.ReactNode;
}[] = [
  { id: "chat", label: "Chat", icon: <MessageCircle size={18} /> },
  { id: "suggy", label: "Signals", icon: <SpiderWeb size={19} /> },
  { id: "members", label: "Members", icon: <Users size={18} /> },
  { id: "shelf", label: "Shelf", icon: <BookOpen size={18} /> },
];

export function GroupChatHeader({
  section,
  conversationId,
  groupName,
  roomLabel = null,
  roomPurpose = null,
  memberCount,
  onlineCount,
  searchOpen,
  query,
  onQueryChange,
  onToggleSearch,
  searchScope = "room",
  onSearchScopeChange,
  searchScopeVisible = false,
  menuOpen,
  onToggleMenu,
  onCloseMenu,
  onSelectSection,
  onAction,
  muted,
  embedded = false,
}: {
  section: GroupSection;
  embedded?: boolean;
  conversationId: string;
  groupName: string;
  roomLabel?: string | null;
  roomPurpose?: string | null;
  memberCount: number;
  onlineCount: number;
  searchOpen: boolean;
  query: string;
  onQueryChange: (value: string) => void;
  onToggleSearch: () => void;
  searchScope?: "room" | "parent";
  onSearchScopeChange?: (scope: "room" | "parent") => void;
  searchScopeVisible?: boolean;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  onSelectSection: (section: GroupSection) => void;
  onAction: (action: GroupMenuAction) => void;
  muted: boolean;
}) {
  const searchRef = useRef<HTMLInputElement>(null);
  const isMobile = useIsMobile();
  const { startCall, notify } = useCall();
  const startGroupCall = async (callType: "voice" | "video") => {
    const result = await startCall({ conversationId, callType });
    if (!result.ok && result.error) notify(result.error);
  };

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  const actions: {
    id: GroupMenuAction;
    label: string;
    icon: React.ReactNode;
  }[] = [
    { id: "info", label: "Group info", icon: <Info size={18} /> },
    { id: "pinned", label: "Pinned messages", icon: <Pin size={18} /> },
    {
      id: "mute",
      label: muted ? "Unmute notifications" : "Mute notifications",
      icon: muted ? <Bell size={18} /> : <BellOff size={18} />,
    },
    { id: "leave", label: "Leave group", icon: <LogOut size={18} /> },
  ];

  if (isMobile) {
    const subtitle = `${memberCount} ${memberCount === 1 ? "member" : "members"} · ${onlineCount} online`;
    return (
      <MobileChatHeader
        title={groupName}
        subtitle={subtitle}
        avatarName={groupName}
        group
        backHref={embedded ? "/groups" : "/messages"}
        backLabel={embedded ? "Back to groups" : "Back to messages"}
        onCall={() => void startGroupCall("voice")}
        callLabel={`Voice call ${groupName}`}
        onVideo={() => void startGroupCall("video")}
        videoLabel={`Video call ${groupName}`}
        menuOpen={menuOpen}
        onToggleMenu={onToggleMenu}
        onCloseMenu={onCloseMenu}
        menuLabel="Group menu"
        menu={
          <>
            <MobileMenuItem
              label="Search in conversation"
              icon={<Search size={17} aria-hidden />}
              onClick={() => {
                onCloseMenu();
                onToggleSearch();
              }}
            />
            <div className="mchat-menu-sep" />
            {SECTION_ITEMS.map((item) => (
              <MobileMenuItem
                key={item.id}
                label={section === item.id ? `${item.label} ✓` : item.label}
                icon={item.icon}
                onClick={() => onSelectSection(item.id)}
              />
            ))}
            <div className="mchat-menu-sep" />
            {actions.map((item) => (
              <MobileMenuItem
                key={item.id}
                label={item.label}
                icon={item.icon}
                onClick={() => onAction(item.id)}
              />
            ))}
          </>
        }
        search={
          searchOpen ? (
            <>
              <div className="mchat-search-row">
                <Search size={17} className="shrink-0 text-[#9da2a8]" aria-hidden />
                <input
                  ref={searchRef}
                  value={query}
                  type="search"
                  enterKeyHint="search"
                  onChange={(event) => onQueryChange(event.target.value)}
                  placeholder={
                    section === "chat" && searchScope === "room" && roomLabel
                      ? `Search ${roomLabel}`
                      : `Search ${GROUP_SECTION_LABEL[section]}`
                  }
                  aria-label={`Search ${GROUP_SECTION_LABEL[section]}`}
                />
                {query ? (
                  <button
                    type="button"
                    aria-label="Clear search"
                    className="mchat-search-clear"
                    onClick={() => {
                      onQueryChange("");
                      searchRef.current?.focus();
                    }}
                  >
                    <X size={17} aria-hidden />
                  </button>
                ) : null}
              </div>
              {searchScopeVisible && onSearchScopeChange ? (
                <div className="mchat-search-scope">
                  {(["room", "parent"] as const).map((scope) => (
                    <button
                      key={scope}
                      type="button"
                      aria-pressed={searchScope === scope}
                      onClick={() => onSearchScopeChange(scope)}
                    >
                      {scope === "room" ? "This room" : "Whole group"}
                    </button>
                  ))}
                </div>
              ) : null}
            </>
          ) : undefined
        }
      />
    );
  }

  return (
    <header className="relative z-20 shrink-0 px-3.5 pb-2 pt-1">
      <span
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden
      >
        <SpiderWeb
          size={150}
          strokeWidth={0.7}
          className="absolute -right-12 -top-14 text-white opacity-[0.1]"
        />
      </span>
      <div className="relative flex items-center gap-2.5">
        <Link
          href={embedded ? "/groups" : "/messages"}
          aria-label={embedded ? "Back to groups" : "Back to messages"}
          className={`-ml-1 flex h-9 w-7 shrink-0 items-center justify-center rounded-full text-white active:bg-[#1f1f1f] ${
            embedded ? "md:hidden" : ""
          }`}
        >
          <ChevronLeft size={26} strokeWidth={2.2} aria-hidden />
        </Link>
        <GroupAvatar size={44} />
        <div className="min-w-0 flex-1">
          <h1 className="flex min-w-0 items-baseline gap-1.5 text-[18px] font-bold leading-tight text-white">
            <span className="shrink-0 truncate">{groupName}</span>
            {roomLabel ? (
              <span className="min-w-0 truncate text-[15px] font-semibold text-[#a3a3a3]">
                / <span className="text-white">{roomLabel}</span>
              </span>
            ) : null}
          </h1>
          <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[#a3a3a3]">
            <span className="shrink-0">
              {memberCount} {memberCount === 1 ? "member" : "members"}
            </span>
            {onlineCount > 0 ? (
              <>
                <span aria-hidden>·</span>
                <OnlineWeb size={14} />
                <span className="shrink-0">{onlineCount} online</span>
              </>
            ) : (
              <>
                <span aria-hidden>·</span>
                <span className="shrink-0">0 online</span>
              </>
            )}
            {section !== "chat" ? (
              <span className="truncate">· {GROUP_SECTION_LABEL[section]}</span>
            ) : roomPurpose ? (
              <span className="truncate">· {roomPurpose}</span>
            ) : null}
          </p>
        </div>
        <button
          type="button"
          aria-label={`Voice call ${groupName}`}
          title="Group voice call"
          onClick={() => void startGroupCall("voice")}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white transition hover:bg-[#1f1f1f] active:bg-[#1f1f1f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:h-9 sm:w-9"
        >
          <Phone size={18} strokeWidth={2} aria-hidden />
        </button>
        <button
          type="button"
          aria-label={`Video call ${groupName}`}
          title="Group video call"
          onClick={() => void startGroupCall("video")}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white transition hover:bg-[#1f1f1f] active:bg-[#1f1f1f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:h-9 sm:w-9"
        >
          <Video size={19} strokeWidth={2} aria-hidden />
        </button>
        <button
          type="button"
          aria-label="Search"
          aria-pressed={searchOpen}
          onClick={onToggleSearch}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white active:bg-[#1f1f1f] sm:h-9 sm:w-9"
        >
          <Search size={19} aria-hidden />
        </button>
        <button
          type="button"
          aria-label="Group menu"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={onToggleMenu}
          className="-mr-1 flex h-9 w-8 shrink-0 items-center justify-center rounded-full text-white active:bg-[#1f1f1f]"
        >
          <MoreVertical size={20} aria-hidden />
        </button>
      </div>

      {searchOpen ? (
        <div className="gc-fade-in relative mt-2.5">
          <div className="flex items-center gap-2.5 rounded-full border border-[rgba(235,235,235,0.38)] bg-[#171717] px-4 py-2">
            <Search size={17} className="shrink-0 text-[#a3a3a3]" aria-hidden />
            <input
              ref={searchRef}
              value={query}
              type="search"
              enterKeyHint="search"
              onChange={(event) => onQueryChange(event.target.value)}
              placeholder={
                section === "chat" && searchScope === "room" && roomLabel
                  ? `Search ${roomLabel}`
                  : `Search ${GROUP_SECTION_LABEL[section]}`
              }
              aria-label={`Search ${GROUP_SECTION_LABEL[section]}`}
              className="min-w-0 flex-1 bg-transparent text-[15px] text-white"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  onQueryChange("");
                  searchRef.current?.focus();
                }}
                className="shrink-0 text-[#a3a3a3] active:scale-95"
              >
                <X size={17} aria-hidden />
              </button>
            ) : null}
          </div>
          {searchScopeVisible && onSearchScopeChange ? (
            <div className="mt-2 flex items-center gap-2 px-1">
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7d8288]">
                Scope
              </span>
              <div className="inline-flex rounded-full border border-white/10 bg-[#141416] p-0.5">
                {(["room", "parent"] as const).map((scope) => (
                  <button
                    key={scope}
                    type="button"
                    aria-pressed={searchScope === scope}
                    onClick={() => onSearchScopeChange(scope)}
                    className={`h-7 rounded-full px-2.5 text-[11px] font-bold transition ${
                      searchScope === scope
                        ? "bg-white text-black"
                        : "text-[#a3a3a3] hover:text-white"
                    }`}
                  >
                    {scope === "room" ? "This room" : "Whole group"}
                  </button>
                ))}
              </div>
              {roomLabel ? (
                <span className="ml-auto truncate text-[11px] text-[#7d8288]">
                  {searchScope === "room" ? roomLabel : "All rooms"}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {menuOpen ? (
        <>
          <button
            type="button"
            aria-label="Close menu"
            tabIndex={-1}
            onClick={onCloseMenu}
            className="fixed inset-0 z-10 cursor-default"
          />
          <div
            role="menu"
            aria-label="Group sections and actions"
            className="gc-fade-in absolute right-3.5 top-[calc(100%+2px)] z-20 w-64 overflow-hidden rounded-[16px] border border-[rgba(235,235,235,0.38)] bg-[#1f1f1f] py-1.5 shadow-2xl"
          >
            {SECTION_ITEMS.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  aria-current={active ? "page" : undefined}
                  onClick={() => onSelectSection(item.id)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left text-[14.5px] active:bg-[#2a2a2a]"
                  style={{
                    background: active ? "rgba(255,255,255,0.1)" : "transparent",
                    color: active ? "#ffffff" : "#a3a3a3",
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  <span className="flex w-5 shrink-0 items-center justify-center">
                    {item.icon}
                  </span>
                  <span className="flex-1">{item.label}</span>
                  {active ? (
                    <Check size={16} className="shrink-0" aria-hidden />
                  ) : null}
                </button>
              );
            })}
            <div className="mx-4 my-1.5 h-px bg-[rgba(235,235,235,0.14)]" />
            {actions.map((item) => (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                onClick={() => onAction(item.id)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-[14.5px] font-medium text-white active:bg-[#2a2a2a]"
              >
                <span className="flex w-5 shrink-0 items-center justify-center text-[#a3a3a3]">
                  {item.icon}
                </span>
                {item.label}
              </button>
            ))}
          </div>
        </>
      ) : null}
    </header>
  );
}
