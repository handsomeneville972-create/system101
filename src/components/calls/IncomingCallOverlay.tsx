"use client";

import { Phone, PhoneOff, Video } from "lucide-react";
import type { CallSession } from "@/lib/calls";
import { OctAvatar } from "@/components/messages/messages-ui";

export function IncomingCallOverlay({
  call,
  onAccept,
  onDecline,
}: {
  call: CallSession;
  onAccept: () => void;
  onDecline: () => void;
}) {
  const isVideo = call.callType === "video";
  const isGroup = call.scope === "group";
  const title = isGroup ? call.conversationTitle : call.initiatorName;
  const avatarUrl = isGroup ? null : call.initiatorAvatarUrl;
  const otherParticipants = call.participants.filter(
    (entry) => entry.status === "joined" || entry.status === "invited",
  ).length;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[120] flex justify-center px-3 md:inset-x-auto md:right-5 md:top-5 md:justify-end">
      <section
        role="dialog"
        aria-modal="false"
        aria-label={`Incoming ${isGroup ? "group " : ""}${isVideo ? "video" : "voice"} call from ${title}`}
        className="call-ring-in pointer-events-auto w-full max-w-[360px] overflow-hidden rounded-[24px] border border-white/15 bg-[#111113]/95 p-4 text-white shadow-[0_24px_80px_rgba(0,0,0,0.7)] backdrop-blur-xl"
      >
        <div className="flex items-center gap-3.5">
          <div className="relative shrink-0">
            <span className="absolute inset-[-6px] animate-ping rounded-full border border-emerald-400/40" />
            <span className="relative inline-flex">
              {isGroup ? (
                <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-gradient-to-br from-zinc-700 to-zinc-950 text-lg font-bold">
                  {title.slice(0, 2).toUpperCase()}
                </span>
              ) : (
                <OctAvatar src={avatarUrl} name={title} size={56} />
              )}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-300">
              {isVideo ? <Video size={13} aria-hidden /> : <Phone size={13} aria-hidden />}
              Incoming {isGroup ? "group " : ""}
              {isVideo ? "video" : "voice"} call
            </p>
            <h2 className="mt-1 truncate text-[18px] font-bold leading-tight text-white">{title}</h2>
            <p className="mt-0.5 truncate text-[12px] text-zinc-400">
              {isGroup
                ? `${call.initiatorName} started a call · ${otherParticipants} ${
                    otherParticipants === 1 ? "participant" : "participants"
                  }`
                : isVideo
                  ? "Video call"
                  : "Voice call"}
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onDecline}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-red-400/25 bg-red-500/15 text-[14px] font-bold text-red-200 transition hover:bg-red-500/25 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300/50"
          >
            <PhoneOff size={16} aria-hidden />
            Decline
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-emerald-400 text-[14px] font-bold text-zinc-950 transition hover:bg-emerald-300 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/60"
          >
            {isVideo ? <Video size={16} aria-hidden /> : <Phone size={16} aria-hidden />}
            Accept
          </button>
        </div>
      </section>
    </div>
  );
}
