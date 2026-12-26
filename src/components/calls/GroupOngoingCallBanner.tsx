"use client";

import { Phone, Video } from "lucide-react";
import { useCall } from "./CallProvider";

export function GroupOngoingCallBanner({
  conversationId,
}: {
  conversationId: string;
}) {
  const {
    callForConversation,
    joinCall,
    session: activeCallSession,
    incoming,
  } = useCall();
  const ongoingCall = callForConversation(conversationId);
  if (
    !ongoingCall ||
    ongoingCall.id === activeCallSession?.id ||
    incoming?.id === ongoingCall.id
  ) {
    return null;
  }
  const joined = ongoingCall.participants.filter((entry) => entry.status === "joined").length;
  return (
    <div className="flex shrink-0 items-center gap-2.5 border-y border-emerald-400/15 bg-emerald-500/[0.07] px-4 py-2">
      <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
        <span className="absolute inset-0 animate-ping rounded-full border border-emerald-400/30" />
        {ongoingCall.callType === "video" ? <Video size={15} aria-hidden /> : <Phone size={15} aria-hidden />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12.5px] font-semibold text-emerald-100">
          Ongoing {ongoingCall.callType === "video" ? "video" : "voice"} call
        </p>
        <p className="truncate text-[11px] text-emerald-200/60">
          {ongoingCall.initiatorName} started · {joined} in call
        </p>
      </div>
      <button
        type="button"
        onClick={() => void joinCall(ongoingCall.id)}
        className="shrink-0 rounded-full bg-emerald-400 px-3.5 py-1.5 text-[12px] font-bold text-zinc-950 transition hover:bg-emerald-300"
      >
        Join call
      </button>
    </div>
  );
}
