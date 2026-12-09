"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Check, ImagePlus, Loader2, Pencil, Reply, Send, Smile, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { CHAT_MAX_BODY } from "@/lib/chat";
import { TypingIndicator } from "./TypingIndicator";
import { CHAT_EMOJIS, formatBytes, mediaLabel } from "./chat-ui";

type ReplyTarget = {
  name: string;
  body: string;
  hasImage: boolean;
};

type MessageComposerProps = {
  groupName: string;
  text: string;
  onTextChange: (value: string) => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  onSend: () => void;
  sending: boolean;
  canSend: boolean;
  imageFile: File | null;
  imagePreview: string | null;
  onPickFile: (file: File) => void;
  onClearImage: () => void;
  error: string | null;
  typingNames: string[];
  onStopTyping: () => void;
  onEscape: () => void;
  editing: boolean;
  onCancelEdit: () => void;
  replyingTo: ReplyTarget | null;
  onCancelReply: () => void;
  onEditLast: () => void;
};

export function MessageComposer({
  groupName,
  text,
  onTextChange,
  textareaRef,
  onSend,
  sending,
  canSend,
  imageFile,
  imagePreview,
  onPickFile,
  onClearImage,
  error,
  typingNames,
  onStopTyping,
  onEscape,
  editing,
  onCancelEdit,
  replyingTo,
  onCancelReply,
  onEditLast,
}: MessageComposerProps) {
  const [emojiOpen, setEmojiOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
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
      if (!emojiRootRef.current?.contains(event.target as Node)) setEmojiOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [emojiOpen]);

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

  const replyPreview = replyingTo
    ? replyingTo.body.trim() || (replyingTo.hasImage ? "Photo" : "Message")
    : "";
  const placeholder = editing
    ? "Edit message"
    : replyingTo
      ? `Reply to ${replyingTo.name}`
      : `Message ${groupName}`;

  return (
    <div className="shrink-0 border-t border-[#1E1E1E] bg-[#0F0F0F] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 sm:px-4">
      <div className="mx-auto w-full max-w-3xl">
        {error && (
          <p role="alert" className="mb-1.5 text-xs text-red-400">
            {error}
          </p>
        )}

        <TypingIndicator names={typingNames} />

        {imagePreview && imageFile && (
          <div className="mb-2 flex items-center gap-2">
            <div className="relative h-16 w-16 overflow-hidden rounded-lg border border-[#2A2A2A] bg-[#0B0B0B]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imagePreview}
                alt="Selected image preview"
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={onClearImage}
                aria-label="Remove image"
                className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white transition-colors hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <X className="h-3 w-3" aria-hidden />
              </button>
              <span className="absolute inset-x-0 bottom-0 truncate bg-black/70 px-1 py-0.5 text-center text-[9px] text-zinc-200">
                {mediaLabel(imageFile.type)} · {formatBytes(imageFile.size)}
              </span>
            </div>
            <span className="truncate text-[11px] text-[#71717A]">
              Ready to send
            </span>
          </div>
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
                  {editing ? "Editing message" : `Replying to ${replyingTo?.name ?? "message"}`}
                </p>
                <p className="truncate text-xs text-zinc-400">
                  {editing ? "Press Esc to cancel" : replyPreview}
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

          <div className="flex items-end gap-1.5 p-1.5">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) onPickFile(file);
              }}
            />

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={sending || editing}
              aria-label="Attach an image"
              title={editing ? "Images cannot be added while editing" : "Attach an image"}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <ImagePlus className="h-[18px] w-[18px]" aria-hidden />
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
                <div className="absolute bottom-11 left-0 z-40 w-[min(16rem,calc(100vw-3rem))] rounded-xl border border-[#2E2E2E] bg-[#181818] p-2 shadow-2xl">
                  <div className="grid grid-cols-8 gap-0.5">
                    {CHAT_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => insertEmoji(emoji)}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-base transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <textarea
              ref={textareaRef}
              value={text}
              onChange={(event) => {
                onTextChange(event.target.value);
              }}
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
                  !imageFile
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
                  onPickFile(file);
                }
              }}
              onBlur={onStopTyping}
              rows={1}
              maxLength={CHAT_MAX_BODY}
              placeholder={placeholder}
              aria-label={placeholder}
              aria-describedby="chat-composer-hint"
              className="max-h-40 min-h-[44px] flex-1 resize-none bg-transparent px-1.5 py-2.5 text-sm leading-5 text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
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
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#0A0A0A] transition-colors hover:bg-zinc-200 disabled:bg-[#262626] disabled:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#141414]"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : editing ? (
                <Check className="h-4 w-4" aria-hidden />
              ) : (
                <Send className="h-4 w-4" aria-hidden />
              )}
            </button>
          </div>
        </div>

        <p id="chat-composer-hint" className="sr-only">
          Press Enter to send, Shift plus Enter for a new line. Press Up arrow
          in an empty composer to edit your last message. Attach a JPEG, PNG,
          WebP, or GIF image up to 5 MB.
        </p>
      </div>
    </div>
  );
}
