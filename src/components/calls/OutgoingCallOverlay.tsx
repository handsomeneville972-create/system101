"use client";

import { Phone, PhoneOff, Video } from "lucide-react";
import type { CallSession } from "@/lib/calls";
import { OctAvatar } from "@/components/messages/messages-ui";

export function OutgoingCallOverlay({
  call,
  onCancel,
}: {
  call: CallSession;
  onCancel: () => void;
}) {
  const isVideo = call.callType === "video";
  const isGroup = call.scope === "group";
  const title = isGroup ? call.conversationTitle : call.peerName ?? call.conversationTitle;
  const avatarUrl = isGroup ? null : call.initiatorAvatarUrl;

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-[115] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={`${isVideo ? "Video" : "Voice"} call to ${title}`}
        className="call-ring-in w-full max-w-[340px] rounded-[28px] border border-white/12 bg-[#111113] p-6 text-center text-white shadow-[0_30px_120px_rgba(0,0,0,0.8)]"
      >
        <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
          <span className="absolute inset-0 animate-ping rounded-full border border-white/20" />
          <span className="absolute inset-[-10px] animate-pulse rounded-full border border-white/10" />
          {isGroup ? (
            <span className="flex h-20 w-20 items-center justify-center rounded-full border border-white/15 bg-gradient-to-br from-zinc-700 to-zinc-950 text-2xl font-bold">
              {title.slice(0, 2).toUpperCase()}
            </span>
          ) : (
            <OctAvatar src={avatarUrl} name={title} size={80} />
          )}
        </div>
        <h2 className="mt-5 truncate text-[20px] font-bold tracking-tight">{title}</h2>
        <p className="mt-1.5 inline-flex items-center justify-center gap-2 text-[13px] font-medium text-zinc-300">
          {isVideo ? <Video size={15} aria-hidden /> : <Phone size={15} aria-hidden />}
          {isGroup ? "Starting group" : "Calling"}
          <span className="inline-flex items-center gap-1" aria-hidden>
            <span className="h-1 w-1 animate-bounce rounded-full bg-white [animation-delay:0ms]" />
            <span className="h-1 w-1 animate-bounce rounded-full bg-white [animation-delay:120ms]" />
            <span className="h-1 w-1 animate-bounce rounded-full bg-white [animation-delay:240ms]" />
          </span>
        </p>
        <p className="mt-1 text-[12px] text-zinc-500">
          {isGroup
            ? `${call.participants.length} invited · Waiting for someone to join`
            : "Ringing…"}
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-red-500 text-[15px] font-bold text-white transition hover:bg-red-400 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300/60"
        >
          <PhoneOff size={18} aria-hidden />
          Cancel call
        </button>
      </section>
    </div>
  );
}
