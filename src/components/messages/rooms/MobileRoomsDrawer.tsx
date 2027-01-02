"use client";

import { useEffect } from "react";
import { ChevronDown, MessageSquare } from "lucide-react";
import type { ChatRoom, RoomsBundle } from "@/lib/chat-rooms";
import { RoomsPanel } from "./RoomsPanel";

/**
 * Mobile-only room switcher pill. Sits under the chat header and opens the
 * rooms drawer.
 */
export function MobileRoomsBar({
  room,
  unread = 0,
  onOpen,
}: {
  room: Pick<ChatRoom, "emoji" | "name" | "isMain"> | null;
  unread?: number;
  onOpen: () => void;
}) {
  const label = room ? (room.isMain ? "Main room" : room.name) : "Main room";
  const emoji = room ? (room.isMain ? "💬" : room.emoji) : "💬";
  return (
    <div className="shrink-0 px-3 pb-2 pt-0.5">
      <button
        type="button"
        onClick={onOpen}
        aria-haspopup="dialog"
        aria-label={`Rooms, current room ${label}${unread > 0 ? `, ${unread} unread in other rooms` : ""}`}
        className="flex h-10 w-full items-center gap-2 rounded-full border border-white/15 bg-[#141416] px-3 text-left text-white transition active:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35"
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center text-[15px] leading-none" aria-hidden>
          {room?.isMain ? <MessageSquare size={16} /> : emoji}
        </span>
        <span className="min-w-0 flex-1 truncate text-[13px] font-bold">{label}</span>
        {unread > 0 ? (
          <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-white px-1.5 text-[10px] font-extrabold leading-none text-black">
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
        <span className="shrink-0 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#8b8f94]">
          Rooms
        </span>
        <ChevronDown size={16} className="shrink-0 text-[#a6abb1]" aria-hidden />
      </button>
    </div>
  );
}

/**
 * Mobile room drawer. Renders the full rooms panel (switch, create, request,
 * edit) in a left slide-over sheet sized for phones.
 */
export function MobileRoomsDrawer({
  bundle,
  activeRoomId,
  onSelectRoom,
  onBundleChange,
  onToast,
  onClose,
}: {
  bundle: RoomsBundle;
  activeRoomId: string;
  onSelectRoom: (roomId: string) => void | Promise<void>;
  onBundleChange: (next: RoomsBundle, opts?: { openRoomId?: string }) => void;
  onToast?: (message: string) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const selectedId =
    bundle.rooms.find((room) => room.id === activeRoomId)?.id ??
    bundle.activeRoomId ??
    bundle.rooms[0]?.id ??
    "";

  return (
    <div
      className="fixed inset-0 z-[95] flex md:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Rooms"
    >
      <button
        type="button"
        aria-label="Close rooms"
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
      />
      <div className="relative z-10 flex h-full w-[88%] max-w-[340px] flex-col overflow-hidden border-r border-[var(--dsr-line)] bg-[#060607] shadow-2xl">
        <RoomsPanel
          inDrawer
          onSheetClose={onClose}
          bundle={bundle}
          activeRoomId={selectedId}
          onSelectRoom={(roomId) => {
            void onSelectRoom(roomId);
            onClose();
          }}
          onBundleChange={(next, opts) => {
            onBundleChange(next, opts);
            if (opts?.openRoomId) onClose();
          }}
          onToast={onToast}
        />
      </div>
    </div>
  );
}

/** Sum of unread counts for rooms other than the active one. */
export function otherRoomsUnread(bundle: RoomsBundle | null | undefined, activeRoomId: string | null | undefined): number {
  if (!bundle) return 0;
  return bundle.rooms.reduce(
    (sum, room) => (room.id === activeRoomId ? sum : sum + room.unreadCount),
    0,
  );
}
