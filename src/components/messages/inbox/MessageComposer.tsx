"use client";

import { useEffect, useRef, useState } from "react";
import {
  FileText,
  Film,
  Image as ImageIcon,
  Plus,
  Reply,
  Send,
  Smile,
  X,
} from "lucide-react";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import { OctIcon } from "@/components/shell/oct-icon";
import {
  BulbIcon,
  MessagesMenuItem,
} from "@/components/messages/messages-ui";
import { validateDirectAttachment } from "@/components/messages/direct/direct-attachments";
import { TypingIndicator } from "@/components/messages/chat/TypingIndicator";
import { formatBytes } from "@/components/messages/chat/chat-ui";
import { useIsMobile } from "@/components/calls/use-is-mobile";
import {
  MobileAttachmentPreview,
  MobileChatComposer,
} from "@/components/messages/mobile/MobileChatUi";

export type ComposerAttachment = {
  kind: "pdf" | "image" | "gif";
  file: File;
  mime: string;
  filename: string;
  previewUrl: string | null;
  bytes: number;
};

export type ComposerPayload = {
  text: string;
  attachment: ComposerAttachment | null;
  replyToId?: string | null;
};

export type ComposerResult = { ok: true } | { ok: false; error?: string };

const EMOJI = ["🔥", "💡", "🕸️", "👏", "🚀", "❤️", "😂", "🙏", "⚡", "🎯"];

export function MessageComposer({
  placeholder,
  onSend,
  onCreateSuggy,
  onOpenGif,
  onToast,
  blockedName,
  readOnlyNote,
  draftInsert,
  autoFocus = false,
  replyingTo,
  onCancelReply,
  draftKey,
  onDraftChange,
  typingNames = [],
}: {
  placeholder: string;
  onSend: (payload: ComposerPayload) => Promise<ComposerResult>;
  onCreateSuggy: (draft: string) => void;
  onOpenGif: () => void;
  onToast: (message: string) => void;
  blockedName?: string | null;
  readOnlyNote?: string | null;
  draftInsert?: { text: string; nonce: number } | null;
  autoFocus?: boolean;
  replyingTo?: { name: string; text: string } | null;
  onCancelReply?: () => void;
  draftKey?: string;
  onDraftChange?: (value: string) => void;
  typingNames?: string[];
}) {
  const isMobile = useIsMobile();
  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState<ComposerAttachment | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const attachmentRef = useRef<ComposerAttachment | null>(null);
  const draftStorageKey = draftKey ? `ds.chat.draft:${draftKey}` : null;
  const draftReadyRef = useRef(false);

  useEffect(() => {
    attachmentRef.current = attachment;
  }, [attachment]);

  useEffect(() => {
    if (!draftStorageKey) {
      draftReadyRef.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem(draftStorageKey);
        if (saved) setText(saved);
      } catch {
        // Storage may be unavailable.
      }
      draftReadyRef.current = true;
    }, 0);
    return () => window.clearTimeout(timer);
  }, [draftStorageKey]);

  useEffect(() => {
    if (!draftStorageKey || !draftReadyRef.current) return;
    try {
      if (text) window.localStorage.setItem(draftStorageKey, text);
      else window.localStorage.removeItem(draftStorageKey);
    } catch {
      // Storage may be unavailable.
    }
  }, [draftStorageKey, text]);

  const changeText = (value: string) => {
    setText(value);
    onDraftChange?.(value);
  };

  useEffect(() => {
    return () => {
      const current = attachmentRef.current;
      if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl);
    };
  }, []);

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = "0px";
    const next = Math.min(Math.max(element.scrollHeight + 2, 44), 140);
    element.style.height = `${next}px`;
  }, [text]);

  useEffect(() => {
    if (!autoFocus) return;
    const frame = window.requestAnimationFrame(() => textareaRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [autoFocus]);

  useEffect(() => {
    if (!draftInsert) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setText(draftInsert.text);
    window.requestAnimationFrame(() => {
      const element = textareaRef.current;
      if (!element) return;
      element.focus();
      const end = draftInsert.text.length;
      element.setSelectionRange(end, end);
    });
  }, [draftInsert]);

  const clearAttachment = () => {
    setAttachment((current) => {
      if (current?.previewUrl) URL.revokeObjectURL(current.previewUrl);
      return null;
    });
  };

  const stageFile = (kind: "pdf" | "image" | "gif", file: File) => {
    const checked = validateDirectAttachment(kind, file);
    if (!checked.ok) {
      onToast(checked.error);
      return;
    }
    clearAttachment();
    const previewUrl =
      checked.kind === "pdf" ? null : URL.createObjectURL(checked.file);
    setAttachment({
      kind: checked.kind,
      file: checked.file,
      mime: checked.mime,
      filename: checked.filename,
      previewUrl,
      bytes: checked.file.size,
    });
    setEmojiOpen(false);
    window.requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const insertEmoji = (emoji: string) => {
    const element = textareaRef.current;
    const start = element?.selectionStart ?? text.length;
    const end = element?.selectionEnd ?? text.length;
    setText(`${text.slice(0, start)}${emoji}${text.slice(end)}`);
    window.requestAnimationFrame(() => {
      const node = textareaRef.current;
      if (!node) return;
      node.focus();
      const caret = start + emoji.length;
      node.setSelectionRange(caret, caret);
    });
  };

  const submit = async () => {
    if (blockedName || sending) return;
    const body = text.trim();
    if (!body && !attachment) {
      onToast("Write a message first");
      textareaRef.current?.focus();
      return;
    }
    const payload: ComposerPayload = { text: body, attachment };
    setSending(true);
    setText("");
    setAttachment(null);
    setEmojiOpen(false);
    setMenuOpen(false);
    const result = await onSend(payload);
    setSending(false);
    if (!result.ok) {
      setText(payload.text);
      setAttachment(payload.attachment);
      if (result.error) onToast(result.error);
      window.requestAnimationFrame(() => textareaRef.current?.focus());
      return;
    }
    if (payload.attachment?.previewUrl) {
      URL.revokeObjectURL(payload.attachment.previewUrl);
    }
    if (draftStorageKey) {
      try {
        window.localStorage.removeItem(draftStorageKey);
      } catch {
        // ignore
      }
    }
    window.requestAnimationFrame(() => textareaRef.current?.focus());
  };

  if (isMobile) {
    if (readOnlyNote) {
      return (
        <footer className="mchat-composer">
          <p role="status" data-testid="room-paused-composer" className="mchat-composer-note">
            {readOnlyNote}
          </p>
        </footer>
      );
    }
    if (blockedName) {
      return (
        <footer className="mchat-composer">
          <p className="mchat-composer-note">
            You blocked {blockedName}. Unblock from the conversation menu to message.
          </p>
        </footer>
      );
    }
    return (
      <MobileChatComposer
        text={text}
        onTextChange={changeText}
        textareaRef={textareaRef}
        placeholder={placeholder}
        canSend={!blockedName && !sending && (text.trim().length > 0 || !!attachment)}
        sending={sending}
        onSend={() => void submit()}
        onPickFile={(kind, file) => stageFile(kind, file)}
        onOpenGif={onOpenGif}
        onInsertEmoji={insertEmoji}
        onSignal={() => onCreateSuggy(text.trim())}
        replyingTo={
          replyingTo ? { author: replyingTo.name, text: replyingTo.text } : null
        }
        onCancelReply={onCancelReply}
        typingNames={typingNames}
        error={null}
        topContent={
          attachment ? (
            <MobileAttachmentPreview
              kind={attachment.kind}
              filename={attachment.filename}
              bytes={attachment.bytes}
              previewUrl={attachment.previewUrl}
              onClear={clearAttachment}
            />
          ) : null
        }
      />
    );
  }

  if (readOnlyNote) {
    return (
      <div className="shrink-0 border-t border-amber-300/15 bg-amber-300/[0.04] px-4 py-4 sm:px-5">
        <p
          role="status"
          data-testid="room-paused-composer"
          className="flex items-center justify-center gap-2 rounded-full border border-amber-300/20 bg-[#14120d] px-4 py-3 text-center text-[13px] font-semibold text-amber-100/90"
        >
          {readOnlyNote}
        </p>
      </div>
    );
  }

  if (blockedName) {
    return (
      <div className="shrink-0 border-t border-[var(--line)] px-4 py-4 sm:px-5">
        <p className="rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-4 py-3 text-center text-[13px] text-[var(--muted)]">
          You blocked {blockedName}. Unblock from the conversation menu to message.
        </p>
      </div>
    );
  }

  return (
    <div className="relative shrink-0 border-t border-[var(--line)] px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-3 sm:px-5">
      {typingNames.some(Boolean) ? (
        <div className="mb-1.5 px-1">
          <TypingIndicator names={typingNames} />
        </div>
      ) : null}
      {replyingTo ? (
        <div className="mb-2 flex items-center gap-2.5 rounded-[14px] border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2">
          <Reply size={14} className="shrink-0 text-zinc-400" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-semibold text-zinc-300">
              Replying to {replyingTo.name}
            </span>
            <span className="block truncate text-[12px] text-[var(--muted)]">
              {replyingTo.text}
            </span>
          </span>
          <button
            type="button"
            onClick={onCancelReply}
            aria-label="Cancel reply"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--surface-3)] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ) : null}
      {attachment ? (
        <div className="mb-2 flex items-center gap-2.5 rounded-[16px] border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2">
          {attachment.kind === "pdf" ? (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[var(--line)] bg-black/30 text-zinc-200">
              <FileText size={18} aria-hidden="true" />
            </span>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={attachment.previewUrl ?? undefined}
              alt={`Selected ${attachment.kind === "gif" ? "GIF" : "image"} preview`}
              className="h-10 w-10 shrink-0 rounded-[10px] border border-[var(--line)] object-cover"
            />
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium text-zinc-100">
              {attachment.filename}
            </span>
            <span className="block text-[11px] text-[var(--muted)]">
              {attachment.kind === "pdf"
                ? `PDF · ${formatBytes(attachment.bytes)}`
                : `${attachment.kind === "gif" ? "GIF" : "Image"} · ${formatBytes(attachment.bytes)}`}
            </span>
          </span>
          <button
            type="button"
            onClick={clearAttachment}
            aria-label="Remove attachment"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--surface-3)] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {emojiOpen ? (
        <div
          className="menu-in mb-2 flex flex-wrap gap-1 rounded-[18px] border border-[var(--line-strong)] bg-[var(--surface-2)] p-2"
          role="group"
          aria-label="Emoji"
        >
          {EMOJI.map((emoji) => (
            <button
              key={emoji}
              type="button"
              aria-label={`Add emoji ${emoji}`}
              onClick={() => insertEmoji(emoji)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[19px] transition hover:bg-[var(--surface-3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              {emoji}
            </button>
          ))}
        </div>
      ) : null}

      <div className="relative flex min-w-0 max-w-full items-center gap-2.5">
        <input
          ref={pdfInputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0] ?? null;
            event.target.value = "";
            if (file) stageFile("pdf", file);
          }}
        />
        <input
          ref={imageInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0] ?? null;
            event.target.value = "";
            if (file) stageFile("image", file);
          }}
        />

        <div className="relative shrink-0">
          <button
            type="button"
            aria-label="Attach"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => {
              setMenuOpen((open) => !open);
              setEmojiOpen(false);
            }}
            className="spin-hover inline-flex shrink-0 items-center justify-center rounded-full text-zinc-200 transition hover:bg-[var(--surface-3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <OctIcon size={38}>
              <Plus
                size={18}
                className={`transition-transform duration-200 ${menuOpen ? "rotate-45" : ""}`}
                aria-hidden="true"
              />
            </OctIcon>
          </button>
          {menuOpen ? (
            <AnchoredMenu
              label="Attach"
              className="bottom-[calc(100%+8px)] left-0 w-48"
              onClose={() => setMenuOpen(false)}
            >
              <MessagesMenuItem
                label="PDF"
                icon={<FileText size={16} aria-hidden="true" />}
                onClick={() => {
                  setMenuOpen(false);
                  pdfInputRef.current?.click();
                }}
              />
              <MessagesMenuItem
                label="Images"
                icon={<ImageIcon size={16} aria-hidden="true" />}
                onClick={() => {
                  setMenuOpen(false);
                  imageInputRef.current?.click();
                }}
              />
              <MessagesMenuItem
                label="GIF"
                icon={<Film size={16} aria-hidden="true" />}
                onClick={() => {
                  setMenuOpen(false);
                  onOpenGif();
                }}
              />
              <MessagesMenuItem
                label="Emoji"
                icon={<Smile size={16} aria-hidden="true" />}
                onClick={() => {
                  setMenuOpen(false);
                  setEmojiOpen((open) => !open);
                  textareaRef.current?.focus();
                }}
              />
            </AnchoredMenu>
          ) : null}
        </div>

        <button
          type="button"
          aria-label="Create Signal"
          title="Create Signal from this conversation"
          onClick={() => onCreateSuggy(text.trim())}
          className="spin-hover inline-flex shrink-0 items-center justify-center rounded-full text-zinc-200 transition hover:bg-[var(--surface-3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <OctIcon size={38}>
            <BulbIcon size={18} />
          </OctIcon>
        </button>

        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={(event) => changeText(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              void submit();
            }
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          className="chat-composer-input min-w-0 flex-1"
        />

        <button
          type="button"
          aria-label="Emoji"
          aria-expanded={emojiOpen}
          onClick={() => setEmojiOpen((open) => !open)}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface-2)] text-zinc-200 transition hover:bg-[var(--surface-3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <Smile size={19} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => void submit()}
          disabled={sending}
          aria-label="Send message"
          className="post-btn inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        >
          <Send size={18} fill="currentColor" className="plane" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
