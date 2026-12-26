"use client";

import { Phone, PhoneMissed, Video } from "lucide-react";
import { useCall } from "@/components/calls/CallProvider";
import {
  callHistoryTitle,
  type CallHistoryMeta,
  type CallType,
} from "@/lib/calls";
import { cn } from "@/lib/cn";

function parseMeta(meta: Record<string, unknown> | undefined): CallHistoryMeta | null {
  if (!meta || typeof meta.callId !== "string") return null;
  const callType: CallType = meta.callType === "video" ? "video" : "voice";
  const scope = meta.scope === "group" ? "group" : "direct";
  const outcome =
    meta.outcome === "missed" ||
    meta.outcome === "declined" ||
    meta.outcome === "cancelled"
      ? meta.outcome
      : "answered";
  return {
    callId: meta.callId,
    callType,
    scope,
    outcome,
    status: (typeof meta.status === "string" ? meta.status : "ended") as CallHistoryMeta["status"],
    initiatorId: typeof meta.initiatorId === "string" ? meta.initiatorId : null,
    initiatorName: typeof meta.initiatorName === "string" ? meta.initiatorName : "Member",
    durationSeconds: Number(meta.durationSeconds ?? 0),
    startedAt: String(meta.startedAt ?? ""),
    endedAt: String(meta.endedAt ?? ""),
    conversationId: String(meta.conversationId ?? ""),
  };
}

export function CallHistoryCard({
  meta,
  viewerId,
  conversationId,
  peerId,
  participantCount = 0,
  compact = false,
}: {
  meta: Record<string, unknown> | undefined;
  viewerId: string;
  conversationId?: string | null;
  peerId?: string | null;
  participantCount?: number;
  compact?: boolean;
}) {
  const parsed = parseMeta(meta);
  const { startCall } = useCall();
  if (!parsed) return null;
  const { title, detail, tone } = callHistoryTitle(parsed, viewerId, participantCount);
  const isVideo = parsed.callType === "video";
  const missed = tone === "missed";
  const Icon = isVideo ? Video : missed ? PhoneMissed : Phone;

  const redial = () => {
    void startCall({
      conversationId: parsed.conversationId || conversationId || null,
      peerId: parsed.scope === "direct" ? peerId ?? null : null,
      callType: parsed.callType,
    });
  };

  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-2xl border px-3.5 py-2.5",
        compact ? "max-w-full" : "mx-auto my-1 w-fit max-w-[min(100%,360px)]",
        missed
          ? "border-red-400/20 bg-red-500/[0.06]"
          : "border-white/[0.08] bg-[#141414]",
      )}
      role="group"
      aria-label={`${title}. ${detail}`}
    >
      <span
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
          missed ? "bg-red-500/15 text-red-300" : "bg-white/[0.06] text-zinc-200",
        )}
      >
        <Icon size={17} strokeWidth={2} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            "block truncate text-[13.5px] font-semibold",
            missed ? "text-red-200" : "text-zinc-100",
          )}
        >
          {title}
        </span>
        <span className="mt-0.5 block truncate text-[11.5px] text-zinc-500">
          {detail}
          {parsed.scope === "group" && parsed.initiatorName
            ? ` · ${parsed.initiatorId === viewerId ? "You" : parsed.initiatorName}`
            : ""}
        </span>
      </span>
      <button
        type="button"
        onClick={redial}
        aria-label={`Call back: ${title}`}
        title="Call again"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-200 transition hover:bg-white/[0.1] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
      >
        {isVideo ? <Video size={16} aria-hidden /> : <Phone size={16} aria-hidden />}
      </button>
    </div>
  );
}
