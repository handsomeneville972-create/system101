"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import {
  ArrowUp,
  Check,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Reply,
  Smile,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { CHAT_MAX_BODY } from "@/lib/chat";
import { CHAT_EMOJIS, formatBytes, mediaLabel } from "@/components/messages/chat/chat-ui";
import { TypingIndicator } from "@/components/messages/chat/TypingIndicator";
import type { AttachFileKind } from "../group/AttachSheet";

export type DirectAttachmentDraft = {
  kind: AttachFileKind;
  file: File;
  mime: string;
  filename: string;
  previewUrl: string | null;
  bytes: number;
};

export type DirectReplyPreview = { author: string; text: string };

type DirectComposerProps = {
  peerName: string;
  text: string;
  onTextChange: (value: string) => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  onSend: () => void;
  sending: boolean;
  canSend: boolean;
  editing: boolean;
  onCancelEdit: () => void;
  replyingTo: DirectReplyPreview | null;
  onCancelReply: () => void;
  typingNames: string[];
  error: string | null;
  attachment: DirectAttachmentDraft | null;
  onOpenAttach: () => void;
  onClearAttachment: () => void;
  onEscape: () => void;
  onEditLast: () => void;
  onStopTyping: () => void;
  onPasteImage: (file: File) => void;
};

function AttachmentPreview({
  attachment,
  onClear,
}: {
  attachment: DirectAttachmentDraft;
  onClear: () => void;
}) {
  if (attachment.kind === "pdf") {
    return (
      <div className="mb-2 flex items-center gap-2 rounded-xl border border-[#262626] bg-[#161616] px-3 py-2">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-zinc-300">
          <FileText className="h-4 w-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-medium text-zinc-100">
            {attachment.filename}
          </span>
          <span className="block text-[11px] text-zinc-500">
            PDF · {formatBytes(attachment.bytes)}
          </span>
        </span>
        <button
          type="button"
          onClick={onClear}
          aria-label="Remove PDF attachment"
          title="Remove"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>
    );
  }

  return (
    <div className="mb-2 flex items-center gap-2">
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[#2A2A2A] bg-[#0B0B0B]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={attachment.previewUrl ?? ""}
          alt={`Selected ${attachment.kind === "gif" ? "GIF" : "image"} preview`}
          className="h-full w-full object-cover"
        />
        <button
          type="button"
          onClick={onClear}
          aria-label="Remove attachment"
          title="Remove"
          className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white transition-colors hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          <X className="h-3 w-3" aria-hidden />
        </button>
        <span className="absolute inset-x-0 bottom-0 truncate bg-black/70 px-1 py-0.5 text-center text-[9px] text-zinc-200">
          {mediaLabel(attachment.mime)} · {formatBytes(attachment.bytes)}
        </span>
      </div>
      <span className="min-w-0 truncate text-[11px] text-[#71717A]">
        {attachment.filename}
      </span>
    </div>
  );
}

export function DirectComposer({
  peerName,
  text,
  onTextChange,
  textareaRef,
  onSend,
  sending,
  canSend,
  editing,
  onCancelEdit,
  replyingTo,
  onCancelReply,
  typingNames,
  error,
  attachment,
  onOpenAttach,
  onClearAttachment,
  onEscape,
  onEditLast,
  onStopTyping,
  onPasteImage,
}: DirectComposerProps) {
  const [emojiOpen, setEmojiOpen] = useState(false);
  const emojiRootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = "0px";
    element.style.height = `${Math.min(element.scrollHeight, 160)}px`;
  }, [text, textareaRef]);

  useEffect(() => {
    if (!emojiOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!emojiRootRef.current?.contains(event.target as Node)) {
        setEmojiOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setEmojiOpen(false);
        textareaRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [emojiOpen, textareaRef]);

  const insertEmoji = (emoji: string) => {
    const element = textareaRef.current;
    const start = element?.selectionStart ?? text.length;
    const end = element?.selectionEnd ?? text.length;
    const next = `${text.slice(0, start)}${emoji}${text.slice(end)}`;
    onTextChange(next);
    setEmojiOpen(false);
    window.requestAnimationFrame(() => {
      const node = textareaRef.current;
      if (!node) return;
      node.focus();
      const caret = start + emoji.length;
      node.setSelectionRange(caret, caret);
    });
  };

  const placeholder = editing
    ? "Edit message"
    : replyingTo
      ? `Reply to ${replyingTo.author}`
      : `Message ${peerName}`;

  return (
    <div className="shrink-0 border-t border-[#1E1E1E] bg-[#0F0F0F] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 sm:px-6">
      <div className="mx-auto w-full max-w-2xl">
        <TypingIndicator names={typingNames} />

        {error && (
          <p
            role="alert"
            className="mb-2 rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-300"
          >
            {error}
          </p>
        )}

        {attachment && (
          <AttachmentPreview attachment={attachment} onClear={onClearAttachment} />
        )}

        <div className="rounded-2xl border border-[#262626] bg-[#141414] transition-colors focus-within:border-[#52525B] focus-within:ring-1 focus-within:ring-white/5">
          {(editing || replyingTo) && (
            <div className="flex items-center gap-2 border-b border-[#262626] px-2.5 py-1.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/[0.06] text-zinc-400">
                {editing ? (
                  <Pencil className="h-3.5 w-3.5" aria-hidden />
                ) : (
                  <Reply className="h-3.5 w-3.5" aria-hidden />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                  {editing
                    ? "Editing message"
                    : `Replying to ${replyingTo?.author ?? "message"}`}
                </p>
                <p className="truncate text-xs text-zinc-400">
                  {editing ? "Press Esc to cancel" : replyingTo?.text}
                </p>
              </div>
              <button
                type="button"
                onClick={editing ? onCancelEdit : onCancelReply}
                aria-label={editing ? "Cancel edit" : "Cancel reply"}
                title="Cancel"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          )}

          <div className="flex items-end gap-1 p-1.5">
            <button
              type="button"
              onClick={onOpenAttach}
              disabled={sending || editing}
              aria-label="Attach a PDF, image, GIF, or emoji"
              title={editing ? "Attachments cannot be added while editing" : "Attach"}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <Plus className="h-5 w-5" aria-hidden />
            </button>

            <div ref={emojiRootRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setEmojiOpen((value) => !value)}
                disabled={sending}
                aria-label="Insert emoji"
                aria-expanded={emojiOpen}
                title="Emoji"
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
                  emojiOpen && "bg-white/[0.08] text-white"
                )}
              >
                <Smile className="h-[18px] w-[18px]" aria-hidden />
              </button>

              {emojiOpen && (
                <div className="absolute bottom-11 left-0 z-40 w-[min(17rem,calc(100vw-2.5rem))] rounded-xl border border-[#2E2E2E] bg-[#181818] p-2 shadow-2xl">
                  <div className="grid grid-cols-8 gap-0.5">
                    {CHAT_EMOJIS.map((emoji, index) => (
                      <button
                        key={`${emoji}-${index}`}
                        type="button"
                        onClick={() => insertEmoji(emoji)}
                        aria-label={`Insert emoji ${emoji}`}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-base transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                      >
                        <span aria-hidden>{emoji}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <textarea
              ref={textareaRef}
              value={text}
              onChange={(event) => onTextChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  if (emojiOpen) {
                    event.preventDefault();
                    event.stopPropagation();
                    setEmojiOpen(false);
                    return;
                  }
                  onEscape();
                  return;
                }
                if (
                  event.key === "ArrowUp" &&
                  !event.shiftKey &&
                  !editing &&
                  text.length === 0 &&
                  !attachment
                ) {
                  event.preventDefault();
                  onEditLast();
                  return;
                }
                if (
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  if (canSend) onSend();
                }
              }}
              onPaste={(event) => {
                if (editing) return;
                const file = Array.from(event.clipboardData.files).find((item) =>
                  item.type.startsWith("image/")
                );
                if (file) {
                  event.preventDefault();
                  onPasteImage(file);
                }
              }}
              onBlur={onStopTyping}
              rows={1}
              maxLength={CHAT_MAX_BODY}
              placeholder={placeholder}
              aria-label={placeholder}
              className="max-h-40 min-h-9 flex-1 resize-none bg-transparent py-2 text-sm leading-5 text-zinc-100 outline-none placeholder:text-zinc-600"
            />

            <button
              type="button"
              onClick={() => {
                textareaRef.current?.focus();
                onSend();
              }}
              disabled={!canSend || sending}
              aria-label={editing ? "Save edit" : "Send message"}
              title={editing ? "Save edit" : "Send"}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-black transition-opacity disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : editing ? (
                <Check className="h-4 w-4" aria-hidden />
              ) : (
                <ArrowUp className="h-4 w-4" aria-hidden />
              )}
            </button>
          </div>
        </div>
        <p className="mt-1 text-right text-[10px] text-zinc-600">
          Enter sends · Shift+Enter new line
        </p>
      </div>
    </div>
  );
}
