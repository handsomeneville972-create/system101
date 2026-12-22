"use client";

import { ChevronDown, ChevronUp, Pin } from "lucide-react";
import type { GroupChatSignal } from "@/lib/data/group-chat";
import { Honeycomb, endsInLabel } from "./group-ui";

export function PinnedSignalBar({
  signal,
  now,
  actuallyPinned,
  minimized,
  onExpand,
  onMinimize,
  onJump,
}: {
  signal: GroupChatSignal;
  now: number;
  actuallyPinned: boolean;
  minimized: boolean;
  onExpand: () => void;
  onMinimize: () => void;
  onJump: () => void;
}) {
  const title = actuallyPinned ? "Pinned signal" : "Group signal";
  const detail = [signal.title, signal.body.replace(/\s+/g, " ").trim()]
    .filter(Boolean)
    .join(" · ");
  const status =
    signal.status === "published"
      ? "Passed"
      : signal.status === "rejected"
        ? "Ended"
        : `Ends in ${endsInLabel(signal.deadline, now)}`;

  return (
    <div className="relative z-10 shrink-0 border-t border-[rgba(235,235,235,0.14)] px-3.5 pt-2.5">
      {minimized ? (
        <div className="relative flex h-9 w-full items-center overflow-hidden rounded-[12px] border border-[rgba(235,235,235,0.14)] bg-[#171717]">
          <Honeycomb
            from="left"
            className="pointer-events-none absolute left-0 top-0 h-full w-32 opacity-30"
          />
          <button
            type="button"
            onClick={onExpand}
            aria-expanded={false}
            aria-label={`Expand ${title}: ${signal.title}`}
            className="relative flex h-full min-w-0 flex-1 items-center gap-2.5 px-3.5 text-left active:bg-white/5"
          >
            <Pin size={15} className="relative shrink-0 text-white" aria-hidden />
            <span className="relative min-w-0 flex-1 truncate text-[13px] font-semibold text-white">
              {signal.title}
            </span>
            <span className="relative shrink-0 text-[11.5px] text-[#737373]">
              {status}
            </span>
            <ChevronDown
              size={17}
              className="relative shrink-0 text-[#a3a3a3]"
              aria-hidden
            />
          </button>
        </div>
      ) : (
        <div className="relative flex items-center gap-2 overflow-hidden rounded-[16px] border border-[rgba(235,235,235,0.14)] bg-[#171717] py-2.5 pl-4 pr-2">
          <Honeycomb
            from="left"
            className="pointer-events-none absolute left-0 top-0 h-full w-44 opacity-35"
          />
          <button
            type="button"
            onClick={onJump}
            aria-label={`Jump to ${title}: ${signal.title}`}
            className="relative flex min-w-0 flex-1 items-center gap-3 text-left active:scale-[0.99]"
          >
            <Pin size={18} className="shrink-0 text-white" aria-hidden />
            <span className="block min-w-0 flex-1">
              <span className="block text-[14.5px] font-semibold text-white">
                {title}
              </span>
              <span className="mt-0.5 block truncate text-[12.5px] text-[#a3a3a3]">
                {detail}
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={onMinimize}
            aria-expanded={true}
            aria-label={`Minimize ${title}`}
            className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#a3a3a3] active:bg-[#2a2a2a] active:text-white"
          >
            <ChevronUp size={18} aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
