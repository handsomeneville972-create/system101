"use client";

import { MessageSquarePlus } from "lucide-react";
import {
  starterDraftsFor,
  type ChatRoom,
} from "@/lib/chat-rooms";
import { HoneycombGlyph, MiniAvatar, RoomsOct } from "./RoomsOct";

/**
 * Empty-room hero shared by Messages and Group Chat. An empty Main explains
 * where rooms come from; an empty topic room offers starter draft chips.
 */
export function RoomEmptyHero({
  room,
  parentName,
  parentAvatarUrl,
  viewerId,
  onInsertDraft,
}: {
  room: ChatRoom | null;
  parentName: string;
  parentAvatarUrl: string | null;
  viewerId: string;
  onInsertDraft?: (draft: string) => void;
}) {
  if (!room || room.isMain) {
    return (
      <div className="mx-auto flex min-h-[42dvh] w-full max-w-[420px] flex-col items-center justify-center px-6 py-8 text-center">
        {parentAvatarUrl ? (
          <MiniAvatar src={parentAvatarUrl} name={parentName} size={62} />
        ) : (
          <RoomsOct size={62} fill="#17171b" ring="rgba(255,255,255,0.18)">
            <span className="text-white">
              <HoneycombGlyph size={30} />
            </span>
          </RoomsOct>
        )}
        <h3 className="mt-4 text-[18px] font-extrabold tracking-tight text-white">
          {parentName}
        </h3>
        <p className="mt-1 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#7d8288]">
          Main room
        </p>
        <p className="mt-2 max-w-[320px] text-[13px] leading-relaxed text-[#9ca0a6]">
          This is the start of the chat. Rooms can be created from the Rooms panel to keep topics from burying each other.
        </p>
        {onInsertDraft ? (
          <div className="mt-4 flex flex-wrap justify-center gap-1.5">
            {["Say hello", "Start the discussion"].map((draft) => (
              <button
                key={draft}
                type="button"
                onClick={() => onInsertDraft(draft)}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 text-[11.5px] font-semibold text-[#d4d4d8] transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35"
              >
                <MessageSquarePlus size={12} aria-hidden /> {draft}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    );
  }

  const drafts = starterDraftsFor(room);
  const creatorLabel = room.createdBy === viewerId ? "Created by you" : `Created by ${room.createdByName}`;
  return (
    <div className="mx-auto flex min-h-[46dvh] w-full max-w-[460px] flex-col items-center justify-center px-6 py-8 text-center">
      <RoomsOct size={92} fill="#141418" ring="rgba(255,255,255,0.2)">
        <span className="text-[44px] leading-none" aria-hidden>
          {room.emoji}
        </span>
      </RoomsOct>
      <h3 className="mt-4 text-[21px] font-extrabold lowercase tracking-tight text-white">
        {room.name}
      </h3>
      {room.purpose ? (
        <p className="mt-1.5 max-w-[330px] text-[13px] leading-relaxed text-[#b6bac0]">
          {room.purpose}
        </p>
      ) : null}
      <p className="mt-2 text-[11.5px] text-[#7d8288]">
        {room.section === "voice" ? "Voice room" : "Text room"} · {creatorLabel}
        {room.createdBy === viewerId ? "" : " · Be the first to say something."}
      </p>
      {room.section === "text" && onInsertDraft ? (
        <div className="mt-4 flex flex-wrap justify-center gap-1.5">
          {drafts.map((draft) => (
            <button
              key={draft}
              type="button"
              onClick={() => onInsertDraft(draft)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 text-[11.5px] font-semibold text-[#d4d4d8] transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35"
            >
              <MessageSquarePlus size={12} aria-hidden /> {draft}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
