"use client";

import Link from "next/link";
import { ArrowLeft, Pin, Search, Users } from "lucide-react";
import { cn } from "@/lib/cn";
import { Avatar } from "@/components/ui/avatar";
import { CHAT_GROUP_AVATAR } from "./chat-ui";

type ChatHeaderProps = {
  group: { name: string; active: boolean };
  memberCount: number;
  searchOpen: boolean;
  onToggleSearch: () => void;
  infoOpen: boolean;
  onToggleInfo: () => void;
  pinnedCount: number;
  pinnedOpen: boolean;
  onTogglePinned: () => void;
};

export function ChatHeader({
  group,
  memberCount,
  searchOpen,
  onToggleSearch,
  infoOpen,
  onToggleInfo,
  pinnedCount,
  pinnedOpen,
  onTogglePinned,
}: ChatHeaderProps) {
  const members = `${memberCount} ${memberCount === 1 ? "member" : "members"}`;

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-[#1E1E1E] bg-[#0F0F0F]/85 px-2 backdrop-blur-xl sm:px-4">
      <Link
        href="/messages"
        aria-label="Back to messages"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
      >
        <ArrowLeft className="h-5 w-5" aria-hidden />
      </Link>

      <Avatar name={group.name} size={CHAT_GROUP_AVATAR} />

      <div className="min-w-0 flex-1">
        <h1 className="truncate text-sm font-semibold text-[#F4F4F5]">{group.name}</h1>
        <button
          type="button"
          onClick={onToggleInfo}
          aria-label={`${members}, ${group.active ? "active" : "forming"}. Open group info.`}
          className="mt-0.5 inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#262626] bg-[#161616] px-2 py-0.5 text-[11px] text-[#8E8E93] transition-colors hover:border-[#3A3A3A] hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
        >
          <span className="relative flex h-1.5 w-1.5 shrink-0" aria-hidden="true">
            <span
              className={cn(
                "absolute inline-flex h-full w-full animate-ping rounded-full opacity-50",
                group.active ? "bg-emerald-400" : "bg-amber-400"
              )}
            />
            <span
              className={cn(
                "relative inline-flex h-1.5 w-1.5 rounded-full",
                group.active ? "bg-emerald-400" : "bg-amber-400"
              )}
            />
          </span>
          <span className="truncate">
            {members} · {group.active ? "active" : "forming"}
          </span>
        </button>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onToggleSearch}
          aria-label="Search in conversation"
          aria-pressed={searchOpen}
          title="Search"
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
            searchOpen && "bg-white/[0.08] text-white"
          )}
        >
          <Search className="h-[18px] w-[18px]" aria-hidden />
        </button>
        <button
          type="button"
          onClick={onTogglePinned}
          aria-label={
            pinnedCount > 0
              ? `Pinned messages (${pinnedCount})`
              : "Pinned messages"
          }
          aria-pressed={pinnedOpen}
          title="Pinned messages"
          className={cn(
            "relative flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
            pinnedOpen && "bg-white/[0.08] text-white"
          )}
        >
          <Pin className="h-[18px] w-[18px]" aria-hidden />
          {pinnedCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full border border-[#0F0F0F] bg-white px-1 text-[10px] font-semibold tabular-nums text-black">
              {pinnedCount > 9 ? "9+" : pinnedCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={onToggleInfo}
          aria-label="Group info"
          aria-pressed={infoOpen}
          title="Group info"
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
            infoOpen && "bg-white/[0.08] text-white"
          )}
        >
          <Users className="h-[18px] w-[18px]" aria-hidden />
        </button>
      </div>
    </header>
  );
}
