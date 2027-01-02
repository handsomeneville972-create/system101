"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Archive,
  ArchiveRestore,
  Check,
  Mail,
  MessageCircle,
  MoreHorizontal,
  Pin,
  PinOff,
  Plus,
  Search,
  Star,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import type { DirectPeer } from "@/lib/data/direct-messages";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import { OctIcon } from "@/components/shell/oct-icon";
import { MenuButton } from "@/components/shell/MenuButton";
import {
  MessagesMenuItem,
  OctAvatar,
} from "@/components/messages/messages-ui";
import type { InboxFilter } from "@/lib/conversation-types";
import type { ConversationView } from "./types";

export function ConversationList({
  entries,
  activeKey,
  query,
  onQueryChange,
  hiddenOnMobile,
  onSelect,
  filter,
  counts,
  onFilterChange,
  onMarkRead,
  onMarkUnread,
  onToggleMute,
  onTogglePin,
  onToggleFavorite,
  onArchive,
  onOpenProfile,
  candidates,
  startingPeerId,
  onNewConversationPick,
}: {
  entries: ConversationView[];
  activeKey: string | null;
  query: string;
  onQueryChange: (value: string) => void;
  hiddenOnMobile: boolean;
  filter: InboxFilter;
  counts: Record<InboxFilter, number>;
  onFilterChange: (filter: InboxFilter) => void;
  onSelect: (key: string) => void;
  onMarkRead: (key: string) => void;
  onMarkUnread: (key: string) => void;
  onToggleMute: (key: string) => void;
  onTogglePin: (key: string) => void;
  onToggleFavorite: (key: string) => void;
  onArchive: (key: string) => void;
  onOpenProfile?: (key: string) => void;
  candidates: DirectPeer[];
  startingPeerId: string | null;
  onNewConversationPick: (peer: DirectPeer) => void;
}) {
  const [openRowMenu, setOpenRowMenu] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <section
      aria-label="Previous conversations"
      className={cn(
        "w-full min-w-0 flex-1 flex-col px-4 pb-3 pt-3 md:w-[320px] md:flex-none md:shrink-0 md:p-0 xl:w-[380px]",
        hiddenOnMobile ? "hidden md:flex" : "flex"
      )}
    >
      <header className="z-30 shrink-0 bg-[var(--bg)] pb-3 max-md:bg-transparent">
        <div className="flex h-[52px] items-center gap-2.5 px-1">
          <MenuButton className="-ml-1.5 md:hidden" />
          <h1 className="min-w-0 flex-1 truncate text-[22px] font-bold tracking-tight">
            Messages
          </h1>
          <div className="relative shrink-0">
            <button
              type="button"
              aria-label="New message"
              aria-haspopup="menu"
              aria-expanded={pickerOpen}
              onClick={() => setPickerOpen((open) => !open)}
              className="spin-hover inline-flex items-center justify-center rounded-full text-zinc-100 transition hover:bg-[var(--surface-3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <OctIcon size={40}>
                <Plus size={19} aria-hidden="true" />
              </OctIcon>
            </button>
            {pickerOpen ? (
              <AnchoredMenu
                label="New message"
                className="right-0 top-[calc(100%+6px)] w-64"
                onClose={() => setPickerOpen(false)}
              >
                <p className="px-3 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
                  Profiles
                </p>
                <div className="max-h-[min(360px,60dvh)] overflow-y-auto">
                  {candidates.length === 0 ? (
                    <div className="px-3 py-5 text-center">
                      <p className="text-[13px] text-[var(--silver)]">
                        No profiles to message yet.
                      </p>
                      <Link
                        href="/findem"
                        onClick={() => setPickerOpen(false)}
                        className="mt-3 inline-flex rounded-full bg-white px-4 py-2 text-[12px] font-bold text-zinc-950"
                      >
                        Find your people
                      </Link>
                    </div>
                  ) : (
                    candidates.map((peer) => (
                      <button
                        key={peer.id}
                        type="button"
                        role="menuitem"
                        disabled={startingPeerId !== null}
                        onClick={() => {
                          setPickerOpen(false);
                          onNewConversationPick(peer);
                        }}
                        className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-[var(--surface-3)] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                      >
                        <OctAvatar
                          src={peer.avatarUrl}
                          name={peer.name}
                          size={32}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14px] font-semibold text-zinc-100">
                            {peer.name}
                          </span>
                          <span className="block truncate text-[11px] text-[var(--muted)]">
                            @{peer.username}
                          </span>
                        </span>
                        {startingPeerId === peer.id ? (
                          <span className="shrink-0 text-[11px] text-[var(--muted)]">
                            Opening…
                          </span>
                        ) : (
                          <MessageCircle
                            size={15}
                            className="shrink-0 text-[var(--muted)]"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    ))
                  )}
                </div>
              </AnchoredMenu>
            ) : null}
          </div>
        </div>

        <label className="mt-1 flex h-11 items-center gap-2.5 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-4 transition focus-within:border-[var(--line-strong)]">
          <Search
            size={16}
            className="shrink-0 text-[var(--muted)]"
            aria-hidden="true"
          />
          <input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search conversations"
            aria-label="Search conversations"
            className="w-full min-w-0 bg-transparent text-[14px] text-zinc-100 outline-none placeholder:text-[var(--muted)]"
          />
          {query ? (
            <button
              type="button"
              aria-label="Clear conversation search"
              onClick={() => onQueryChange("")}
              className="shrink-0 rounded-full p-0.5 text-[var(--muted)] transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <X size={15} aria-hidden="true" />
            </button>
          ) : null}
        </label>
      </header>

      <div
        className="no-scrollbar -mx-1 mb-2 flex shrink-0 gap-1.5 overflow-x-auto px-1 pb-1"
        role="tablist"
        aria-label="Conversation filters"
      >
        {(
          [
            ["all", "All"],
            ["unread", "Unread"],
            ["favorites", "Favorites"],
            ["archived", "Archived"],
          ] as const
        ).map(([id, label]) => {
          const selected = filter === id;
          const count = counts[id] ?? 0;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onFilterChange(id)}
              className={cn(
                "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
                selected
                  ? "bg-white text-zinc-950"
                  : "border border-[var(--line-strong)] bg-[var(--surface-2)] text-[var(--silver)] hover:text-white"
              )}
            >
              {label}
              {count > 0 ? (
                <span
                  className={cn(
                    "tabular-nums text-[11px] font-semibold",
                    selected ? "text-zinc-600" : "text-[var(--muted)]"
                  )}
                >
                  {count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <ul className="chat-scroll card flex min-h-0 min-w-0 max-w-full flex-1 flex-col gap-1 overflow-y-auto overflow-x-clip p-2">
        {entries.map((entry) => {
          const active = entry.key === activeKey;
          return (
            <li key={entry.key} className="relative">
              <div
                className={cn(
                  "flex items-stretch gap-2 rounded-[16px] px-3 py-3 transition-colors",
                  active
                    ? "bg-white text-zinc-950"
                    : "hover:bg-[var(--surface-3)]"
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelect(entry.key)}
                  aria-current={active ? "true" : undefined}
                  aria-label={`Open conversation with ${entry.name}`}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-[12px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                >
                  <OctAvatar
                    src={entry.avatar}
                    name={entry.name}
                    size={44}
                    badge={entry.activeNow}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span
                        className={cn(
                          "card-title block min-w-0 truncate text-[15px] font-bold leading-tight",
                          active ? "text-zinc-950" : "text-white"
                        )}
                      >
                        {entry.name}
                      </span>
                      {entry.pinned ? (
                        <Pin
                          size={12}
                          aria-label="Pinned"
                          className={cn("shrink-0", active ? "text-zinc-700" : "text-zinc-300")}
                        />
                      ) : null}
                      {entry.favorite ? (
                        <Star
                          size={12}
                          aria-label="Favorite"
                          fill="currentColor"
                          className={cn("shrink-0", active ? "text-amber-600" : "text-amber-300")}
                        />
                      ) : null}
                      {entry.muted ? (
                        <VolumeX
                          size={12}
                          aria-label="Muted"
                          className={cn("shrink-0", active ? "text-zinc-600" : "text-[var(--muted)]")}
                        />
                      ) : null}
                    </span>
                    <span
                      className={cn(
                        "mt-1 block truncate text-[13px] leading-snug",
                        active ? "text-zinc-600" : "text-[var(--muted)]"
                      )}
                    >
                      {entry.lastRoomEmoji || entry.lastRoomName ? (
                        <span className={active ? "font-bold text-zinc-900" : "font-bold text-zinc-200"}>
                          {entry.lastRoomEmoji ?? "💬"} {entry.lastRoomName ?? "Main"}
                          <span className={active ? "mx-1 text-zinc-400" : "mx-1 text-zinc-600"}>·</span>
                        </span>
                      ) : null}
                      {entry.preview}
                    </span>
                  </span>
                </button>

                <div className="flex w-[58px] shrink-0 flex-col items-end justify-between gap-1">
                  <span
                    className={cn(
                      "whitespace-nowrap pt-0.5 text-[11px] font-semibold leading-none",
                      active ? "text-zinc-500" : "text-[var(--muted)]"
                    )}
                  >
                    {entry.time}
                  </span>
                  <span className="flex flex-1 flex-col items-end justify-between">
                    {entry.unread > 0 ? (
                      <span
                        aria-label={`${entry.unread} unread`}
                        className={cn(
                          "inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold leading-none",
                          active
                            ? "bg-zinc-950 text-white"
                            : "bg-white text-zinc-950"
                        )}
                      >
                        {entry.unread}
                      </span>
                    ) : (
                      <span aria-hidden="true" />
                    )}
                    <div className="relative">
                      <button
                        type="button"
                        aria-label={`Conversation actions for ${entry.name}`}
                        aria-haspopup="menu"
                        aria-expanded={openRowMenu === entry.key}
                        onClick={() =>
                          setOpenRowMenu((current) =>
                            current === entry.key ? null : entry.key
                          )
                        }
                        className={cn(
                          "inline-flex h-6 w-7 items-center justify-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50",
                          active
                            ? "text-zinc-700 hover:bg-black/5"
                            : "text-[var(--muted)] hover:bg-[var(--surface-3)] hover:text-white"
                        )}
                      >
                        <MoreHorizontal size={16} aria-hidden="true" />
                      </button>
                      {openRowMenu === entry.key ? (
                        <AnchoredMenu
                          label={`${entry.name} conversation actions`}
                          className="right-0 top-[calc(100%+4px)] w-56"
                          onClose={() => setOpenRowMenu(null)}
                        >
                          {entry.unread > 0 ? (
                            <MessagesMenuItem
                              label="Mark as read"
                              icon={<Check size={16} aria-hidden="true" />}
                              onClick={() => {
                                setOpenRowMenu(null);
                                onMarkRead(entry.key);
                              }}
                            />
                          ) : (
                            <MessagesMenuItem
                              label="Mark as unread"
                              icon={<Mail size={16} aria-hidden="true" />}
                              onClick={() => {
                                setOpenRowMenu(null);
                                onMarkUnread(entry.key);
                              }}
                            />
                          )}
                          <MessagesMenuItem
                            label={entry.pinned ? "Unpin conversation" : "Pin conversation"}
                            icon={
                              entry.pinned ? (
                                <PinOff size={16} aria-hidden="true" />
                              ) : (
                                <Pin size={16} aria-hidden="true" />
                              )
                            }
                            onClick={() => {
                              setOpenRowMenu(null);
                              onTogglePin(entry.key);
                            }}
                          />
                          <MessagesMenuItem
                            label={
                              entry.favorite
                                ? "Remove from favorites"
                                : "Add to favorites"
                            }
                            icon={
                              <Star
                                size={16}
                                fill={entry.favorite ? "currentColor" : "none"}
                                aria-hidden="true"
                              />
                            }
                            onClick={() => {
                              setOpenRowMenu(null);
                              onToggleFavorite(entry.key);
                            }}
                          />
                          <MessagesMenuItem
                            label={
                              entry.muted
                                ? "Unmute notifications"
                                : "Mute notifications"
                            }
                            icon={
                              entry.muted ? (
                                <Volume2 size={16} aria-hidden="true" />
                              ) : (
                                <VolumeX size={16} aria-hidden="true" />
                              )
                            }
                            onClick={() => {
                              setOpenRowMenu(null);
                              onToggleMute(entry.key);
                            }}
                          />
                          <MessagesMenuItem
                            label={
                              entry.archived
                                ? "Unarchive conversation"
                                : "Archive conversation"
                            }
                            icon={
                              entry.archived ? (
                                <ArchiveRestore size={16} aria-hidden="true" />
                              ) : (
                                <Archive size={16} aria-hidden="true" />
                              )
                            }
                            onClick={() => {
                              setOpenRowMenu(null);
                              onArchive(entry.key);
                            }}
                          />
                          {entry.realProfileHref && onOpenProfile ? (
                            <MessagesMenuItem
                              label="View profile"
                              icon={<UserRound size={16} aria-hidden="true" />}
                              onClick={() => {
                                setOpenRowMenu(null);
                                onOpenProfile(entry.key);
                              }}
                            />
                          ) : null}
                        </AnchoredMenu>
                      ) : null}
                    </div>
                  </span>
                </div>
              </div>
            </li>
          );
        })}
        {entries.length === 0 ? (
          <li className="px-3 py-10 text-center text-[14px] text-[var(--silver)]">
            {query.trim()
              ? "No conversations match your search"
              : filter === "archived"
                ? "No archived conversations"
                : filter === "unread"
                  ? "No unread conversations"
                  : filter === "favorites"
                    ? "No favorite conversations yet"
                    : "No conversations found"}
          </li>
        ) : null}
      </ul>
    </section>
  );
}
