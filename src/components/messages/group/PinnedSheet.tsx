"use client";

import { Check, Pin, X } from "lucide-react";
import { chatDayLabel, chatMessageTime } from "@/lib/chat";
import type { PinnedMessage } from "@/lib/data/messages";
import type { GroupChatSignal } from "@/lib/data/group-chat";
import { BottomSheet } from "./BottomSheet";
import {
  EmptyWeb,
  Honeycomb,
  OctFrame,
  SpiderWeb,
  endsInLabel,
} from "./group-ui";

export function PinnedSheet({
  signal,
  actuallyPinned,
  pinned,
  now,
  onClose,
  onJumpSignal,
  onJumpMessage,
}: {
  signal: GroupChatSignal | null;
  actuallyPinned: boolean;
  pinned: PinnedMessage[];
  now: number;
  onClose: () => void;
  onJumpSignal: (signalId: string) => void;
  onJumpMessage: (messageId: string) => void;
}) {
  const messages = pinned.filter((item) => !item.deletedAt);
  const showSignal = !!signal && actuallyPinned;
  const status = signal
    ? signal.status === "published"
      ? "Passed"
      : signal.status === "rejected"
        ? "Ended"
        : `Ends in ${endsInLabel(signal.deadline, now)}`
    : "";

  return (
    <BottomSheet
      kind="group"
      titleId="gc-pinned-title"
      onClose={onClose}
    >
      <div className="relative">
        <Honeycomb
          from="right"
          className="pointer-events-none absolute -right-5 -top-3 h-28 w-56 opacity-30"
        />
        <div className="relative flex items-center gap-3">
          <h2
            id="gc-pinned-title"
            className="min-w-0 flex-1 text-[24px] font-bold leading-tight text-white"
          >
            Pinned messages
          </h2>
          <button
            type="button"
            aria-label="Close pinned messages"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[rgba(235,235,235,0.38)] text-white active:scale-95"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        <div className="relative mt-5 flex flex-col gap-2.5">
          {showSignal && signal ? (
            <button
              type="button"
              onClick={() => onJumpSignal(signal.id)}
              aria-label={`Jump to pinned signal ${signal.title}`}
              className="flex items-center gap-3.5 rounded-[16px] border border-[rgba(235,235,235,0.38)] bg-[#171717] p-3.5 text-left active:scale-[0.99]"
            >
              <OctFrame size={44} fill="#202020">
                <SpiderWeb size={24} className="text-white" />
              </OctFrame>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#a3a3a3]">
                  <Pin size={12} aria-hidden /> Pinned signal · {status}
                </span>
                <span className="mt-1 block truncate text-[15px] font-bold text-white">
                  {signal.title}
                </span>
              </span>
              <Check size={17} className="shrink-0 text-white" aria-hidden />
            </button>
          ) : null}

          {messages.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onJumpMessage(item.id)}
              aria-label={`Jump to pinned message from ${item.senderName}`}
              className="rounded-[16px] border border-[rgba(235,235,235,0.38)] bg-[#171717] p-3.5 text-left active:scale-[0.99]"
            >
              <span className="flex items-baseline gap-2">
                <span className="truncate text-[13.5px] font-bold text-white">
                  {item.senderName}
                </span>
                <span className="shrink-0 text-[11.5px] text-[#a3a3a3]">
                  {chatDayLabel(item.createdAt)} ·{" "}
                  {chatMessageTime(item.createdAt)}
                </span>
                <Pin size={13} className="ml-auto shrink-0 text-[#a3a3a3]" />
              </span>
              <span className="mt-1.5 block whitespace-pre-wrap text-[14px] leading-relaxed text-[#f5f5f4] [overflow-wrap:anywhere]">
                {item.body.trim() ||
                  (item.hasImage ? "Photo" : "Message unavailable")}
              </span>
            </button>
          ))}

          {!showSignal && messages.length === 0 ? (
            <EmptyWeb label="No pinned messages yet" />
          ) : null}
        </div>
      </div>
    </BottomSheet>
  );
}
