"use client";

import { ArrowUpRight, Pause, Plus, RotateCcw, Trash2 } from "lucide-react";

function SystemWebGlyph() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinejoin="round"
      aria-hidden="true"
      className="mchat-system-icon"
    >
      <polygon points="12,1.8 19.2,6 19.2,18 12,22.2 4.8,18 4.8,6" />
      <polygon points="12,6 15.7,8.1 15.7,15.9 12,18 8.3,15.9 8.3,8.1" />
      <path d="M12 1.8v4.2M19.2 6l-3.5 2.1M19.2 18l-3.5-2.1M12 22.2V18M4.8 18l3.5-2.1M4.8 6l3.5 2.1M12 6v12M8.3 8.1l7.4 7.8M15.7 8.1l-7.4 7.8" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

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
  mobile = false,
}: {
  body: string;
  meta?: Record<string, unknown> | null;
  viewerId: string;
  onOpenRoom?: (roomId: string) => void;
  className?: string;
  mobile?: boolean;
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

  if (mobile) {
    return (
      <div className={`mchat-system-wrap ${className}`} data-room-system-event={event || "system"}>
        {clickable ? (
          <button
            type="button"
            onClick={() => onOpenRoom?.(roomId as string)}
            className="mchat-system mchat-system--button"
          >
            <SystemWebGlyph />
            <span className="min-w-0">{text}</span>
          </button>
        ) : (
          <p className="mchat-system">
            <SystemWebGlyph />
            <span className="min-w-0">{text}</span>
          </p>
        )}
      </div>
    );
  }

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
