"use client";

import { ArrowUpRight, Pause, Plus, RotateCcw, Trash2 } from "lucide-react";

const VERB: Record<string, string> = {
  room_created: "created",
  room_paused: "paused",
  room_resumed: "resumed",
  room_deleted: "deleted",
  room_restored: "restored",
};

/**
 * System line posted in Main for room lifecycle events. Clickable when the
 * referenced room still exists so everyone can jump straight to it.
 */
export function RoomSystemLine({
  body,
  meta,
  viewerId,
  onOpenRoom,
  className = "",
}: {
  body: string;
  meta?: Record<string, unknown> | null;
  viewerId: string;
  onOpenRoom?: (roomId: string) => void;
  className?: string;
}) {
  const event = typeof meta?.event === "string" ? meta.event : "";
  const roomId = typeof meta?.roomId === "string" ? meta.roomId : null;
  const roomEmoji = typeof meta?.roomEmoji === "string" ? meta.roomEmoji : "💬";
  const roomName = typeof meta?.roomName === "string" ? meta.roomName : "room";
  const actorId = typeof meta?.actorId === "string" ? meta.actorId : null;
  const actorName = typeof meta?.actorName === "string" ? meta.actorName : "Someone";
  const approvedBy = typeof meta?.approvedBy === "string" ? meta.approvedBy : null;
  const approvedByName =
    typeof meta?.approvedByName === "string" ? meta.approvedByName : "an admin";

  let text = body;
  if (event && VERB[event]) {
    const actorLabel = actorId === viewerId ? "You" : actorName;
    if (event === "room_created" && approvedBy) {
      const reviewerLabel = approvedBy === viewerId ? "You" : approvedByName;
      text = `${actorLabel} requested and ${reviewerLabel} approved ${roomEmoji} ${roomName}`;
    } else {
      text = `${actorLabel} ${VERB[event]} ${roomEmoji} ${roomName}`;
    }
  }

  const clickable = Boolean(roomId && onOpenRoom && event !== "room_deleted");
  const Icon =
    event === "room_paused"
      ? Pause
      : event === "room_deleted"
        ? Trash2
        : event === "room_restored"
          ? RotateCcw
          : event === "room_created"
            ? Plus
            : null;

  return (
    <div className={`flex justify-center ${className}`} data-room-system-event={event || "system"}>
      {clickable ? (
        <button
          type="button"
          onClick={() => onOpenRoom?.(roomId as string)}
          className="group inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.045] px-3 py-1.5 text-center text-[11.5px] font-medium text-[#9ca0a6] transition hover:border-white/20 hover:bg-white/[0.075] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35"
        >
          {Icon ? <Icon size={12} className="shrink-0" aria-hidden /> : null}
          <span className="min-w-0 truncate">{text}</span>
          <ArrowUpRight size={12} className="shrink-0 opacity-60 transition group-hover:opacity-100" aria-hidden />
        </button>
      ) : (
        <p className="inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1 text-center text-[11.5px] font-medium text-[#8b8f94]">
          {Icon ? <Icon size={12} className="shrink-0" aria-hidden /> : null}
          <span className="min-w-0">{text}</span>
        </p>
      )}
    </div>
  );
}
