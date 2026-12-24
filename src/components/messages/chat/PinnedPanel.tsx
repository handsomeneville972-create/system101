"use client";

import { Pin, X } from "lucide-react";
import type { PinnedMessage } from "@/lib/data/messages";
import { chatFullTime, chatMessageTime } from "@/lib/chat";

type PinnedPanelProps = {
  pinned: PinnedMessage[];
  onClose: () => void;
  onJump: (id: string) => void;
  emptyHint?: string;
};

export function PinnedPanel({
  pinned,
  onClose,
  onJump,
  emptyHint,
}: PinnedPanelProps) {
  return (
    <div className="shrink-0 border-b border-[#1E1E1E] bg-[#121212]">
      <div className="mx-auto w-full max-w-3xl px-3 py-2 sm:px-6">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            <Pin className="h-3.5 w-3.5" aria-hidden />
            Pinned messages
            {pinned.length > 0 && (
              <span className="rounded-full border border-[#2E2E2E] px-1.5 text-[10px] tabular-nums text-zinc-400">
                {pinned.length}
              </span>
            )}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close pinned messages"
            title="Close"
            className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>

        {pinned.length === 0 ? (
          <p className="px-1 py-3 text-xs text-[#71717A]">
            {emptyHint ??
              "No pinned messages yet. The group leader can pin a message from its action menu."}
          </p>
        ) : (
          <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto overscroll-contain pb-1">
            {pinned.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onJump(item.id)}
                  className="flex w-full items-start gap-2 rounded-lg border border-[#262626] bg-[#161616] px-2.5 py-2 text-left transition-colors hover:border-[#3A3A3A] hover:bg-[#1C1C1C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                >
                  <span className="mt-0.5 shrink-0 text-[#71717A]" aria-hidden>
                    <Pin className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-xs font-medium text-zinc-200">
                        {item.senderName}
                      </span>
                      <time
                        dateTime={item.createdAt}
                        title={chatFullTime(item.createdAt)}
                        suppressHydrationWarning
                        className="shrink-0 text-[10px] tabular-nums text-[#71717A]"
                      >
                        {chatMessageTime(item.createdAt)}
                      </time>
                    </span>
                    <span
                      className={
                        item.deletedAt
                          ? "mt-0.5 block truncate text-xs italic text-zinc-500"
                          : "mt-0.5 block truncate text-xs text-zinc-400"
                      }
                    >
                      {item.deletedAt
                        ? "Message removed"
                        : item.body.trim() || (item.hasImage ? "Photo" : "Message")}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
