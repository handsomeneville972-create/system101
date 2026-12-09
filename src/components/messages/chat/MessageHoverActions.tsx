"use client";

import {
  Check,
  Copy,
  MoreHorizontal,
  Pencil,
  Pin,
  PinOff,
  Reply,
  SmilePlus,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

const QUICK_REACTIONS = [
  "👍",
  "❤️",
  "😂",
  "🔥",
  "👏",
  "🎯",
  "✅",
  "👀",
  "🙏",
  "💯",
  "😮",
  "🚀",
] as const;

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = value;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand("copy");
      textarea.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

type MessageHoverActionsProps = {
  mine: boolean;
  text: string;
  hasBody: boolean;
  canEdit: boolean;
  canPin: boolean;
  pinned: boolean;
  canDelete: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRequestDelete: () => void;
  onReply: () => void;
  onEdit: () => void;
  onPin: () => void;
  onReact: (emoji: string) => void;
  align?: "start" | "end";
};

export function MessageHoverActions({
  mine,
  text,
  hasBody,
  canEdit,
  canPin,
  pinned,
  canDelete,
  open,
  onOpenChange,
  onRequestDelete,
  onReply,
  onEdit,
  onPin,
  onReact,
  align,
}: MessageHoverActionsProps) {
  const [copied, setCopied] = useState(false);
  const [reactOpen, setReactOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open && !reactOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        onOpenChange(false);
        setReactOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onOpenChange(false);
        setReactOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [onOpenChange, open, reactOpen]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const copy = async () => {
    if (!hasBody) return;
    const ok = await copyText(text);
    if (!ok) return;
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1_500);
    onOpenChange(false);
  };

  const hasMenu = canEdit || canPin || canDelete;
  const side = align ?? (mine ? "start" : "end");
  const popoverSide = mine ? "end" : "start";

  return (
    <div
      ref={rootRef}
      className={cn(
        "absolute bottom-full z-30 mb-1.5 flex items-center gap-0.5 rounded-lg border border-[#2E2E2E] bg-[#181818]/95 p-0.5 shadow-lg backdrop-blur transition-opacity",
        side === "start" ? "left-0" : "right-0",
        open || reactOpen
          ? "pointer-events-auto opacity-100"
          : "pointer-events-none opacity-0 group-focus-within/msg:pointer-events-auto group-focus-within/msg:opacity-100 group-hover/msg:pointer-events-auto group-hover/msg:opacity-100"
      )}
      role="toolbar"
      aria-label="Message actions"
    >
      <button
        type="button"
        onClick={() => {
          onOpenChange(false);
          setReactOpen((value) => !value);
        }}
        aria-label="Add reaction"
        aria-expanded={reactOpen}
        title="React"
        className={cn(
          "flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
          reactOpen && "bg-white/[0.08] text-white"
        )}
      >
        <SmilePlus className="h-3.5 w-3.5" aria-hidden />
      </button>

      <button
        type="button"
        onClick={() => {
          onOpenChange(false);
          setReactOpen(false);
          onReply();
        }}
        aria-label="Reply to message"
        title="Reply"
        className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
      >
        <Reply className="h-3.5 w-3.5" aria-hidden />
      </button>

      {hasBody && (
        <button
          type="button"
          onClick={() => void copy()}
          aria-label={copied ? "Copied" : "Copy message text"}
          title={copied ? "Copied" : "Copy text"}
          className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden />
          )}
        </button>
      )}

      {hasMenu && (
        <button
          type="button"
          onClick={() => {
            setReactOpen(false);
            onOpenChange(!open);
          }}
          aria-label="More message actions"
          aria-expanded={open}
          aria-haspopup="menu"
          title="More"
          className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <MoreHorizontal className="h-3.5 w-3.5" aria-hidden />
        </button>
      )}

      {reactOpen && (
        <div
          role="group"
          aria-label="Quick reactions"
          className={cn(
            "absolute top-full mt-1 grid w-[13.5rem] grid-cols-6 gap-0.5 rounded-lg border border-[#2E2E2E] bg-[#181818] p-1 shadow-2xl",
            popoverSide === "start" ? "left-0" : "right-0"
          )}
        >
          {QUICK_REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => {
                setReactOpen(false);
                onReact(emoji);
              }}
              aria-label={`React with ${emoji}`}
              className="flex h-8 w-8 items-center justify-center rounded-md text-base transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {open && (
        <div
          role="menu"
          className={cn(
            "absolute top-full mt-1 w-44 overflow-hidden rounded-lg border border-[#2E2E2E] bg-[#181818] py-1 shadow-2xl",
            popoverSide === "start" ? "left-0" : "right-0"
          )}
        >
          {canEdit && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onOpenChange(false);
                onEdit();
              }}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden />
              Edit message
            </button>
          )}
          {canPin && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onOpenChange(false);
                onPin();
              }}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              {pinned ? (
                <PinOff className="h-3.5 w-3.5" aria-hidden />
              ) : (
                <Pin className="h-3.5 w-3.5" aria-hidden />
              )}
              {pinned ? "Unpin message" : "Pin message"}
            </button>
          )}
          {hasBody && (
            <button
              type="button"
              role="menuitem"
              onClick={() => void copy()}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden />
              Copy text
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onOpenChange(false);
                onRequestDelete();
              }}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-red-300 transition-colors hover:bg-red-500/10 hover:text-red-200"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden />
              Delete message
            </button>
          )}
        </div>
      )}
    </div>
  );
}
