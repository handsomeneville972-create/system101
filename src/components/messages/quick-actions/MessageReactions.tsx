"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { ChatReaction } from "@/lib/data/messages";

/**
 * Reaction chips shown under a message. Clicking a chip toggles the viewer's
 * reaction and opens the people summary; selecting a different reaction from
 * the picker replaces the old one on the server.
 */
export function MessageReactions({
  reactions,
  align = "start",
  onToggle,
}: {
  reactions: ChatReaction[];
  align?: "start" | "end";
  onToggle: (emoji: string) => void;
}) {
  const [openEmoji, setOpenEmoji] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openEmoji) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpenEmoji(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenEmoji(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [openEmoji]);

  if (reactions.length === 0) return null;
  const open = reactions.find((reaction) => reaction.emoji === openEmoji) ?? null;

  return (
    <div
      ref={rootRef}
      className={cn(
        "relative mt-1 flex max-w-full flex-wrap gap-1",
        align === "end" ? "justify-end" : "justify-start"
      )}
    >
      {reactions.map((reaction) => {
        const names = reaction.users.map((user) => user.name).join(", ");
        return (
          <button
            key={reaction.emoji}
            type="button"
            onClick={() => {
              onToggle(reaction.emoji);
              setOpenEmoji((current) =>
                current === reaction.emoji ? null : reaction.emoji
              );
            }}
            onMouseEnter={() => setOpenEmoji(reaction.emoji)}
            onFocus={() => setOpenEmoji(reaction.emoji)}
            title={names ? `${reaction.emoji} ${names}` : reaction.emoji}
            aria-label={`${reaction.emoji} ${reaction.count}${
              reaction.mine ? ", including you" : ""
            }. ${reaction.mine ? "Remove" : "Add"} reaction.`}
            aria-pressed={reaction.mine}
            className={cn(
              "flex h-6 items-center gap-1 rounded-full border px-1.5 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
              reaction.mine
                ? "border-white/30 bg-white/[0.12] text-white hover:bg-white/[0.18]"
                : "border-[#2E2E2E] bg-[#181818] text-zinc-300 hover:border-[#52525B] hover:text-white"
            )}
          >
            <span className="text-[13px] leading-none" aria-hidden>
              {reaction.emoji}
            </span>
            <span className="tabular-nums">{reaction.count}</span>
          </button>
        );
      })}
      {open ? (
        <div
          role="dialog"
          aria-label={`People who reacted with ${open.emoji}`}
          className={cn(
            "absolute bottom-full z-50 mb-1.5 w-48 rounded-xl border border-white/10 bg-[#18181b] p-2.5 shadow-2xl",
            align === "end" ? "right-0" : "left-0"
          )}
        >
          <p className="flex items-center gap-1.5 text-[11px] font-bold text-zinc-200">
            <span aria-hidden>{open.emoji}</span>
            <span>{open.count}</span>
            <span className="font-medium text-zinc-500">reacted</span>
          </p>
          <ul className="mt-1.5 max-h-36 space-y-1 overflow-y-auto">
            {open.users.map((user) => (
              <li
                key={user.id}
                className="truncate text-[11.5px] text-zinc-300"
              >
                {user.name}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
