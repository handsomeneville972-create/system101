"use client";

import { useState, type ReactNode } from "react";
import { CheckCheck, Pin } from "lucide-react";
import { cn } from "@/lib/cn";
import { chatFullTime, chatMessageTime } from "@/lib/chat";
import type { ChatMessage } from "@/lib/data/messages";
import { deleteChatMessage } from "@/lib/actions/messages";
import { MessageActionWrapper } from "../quick-actions/MessageActionWrapper";
import { MessageReactions } from "../quick-actions/MessageReactions";
import { MediaAttachment } from "./MediaAttachment";
import { PdfCard } from "../group/RichCards";

function forwardedFrom(message: ChatMessage): string | null {
  const forwarded = message.meta?.forwarded;
  if (!forwarded || typeof forwarded !== "object" || Array.isArray(forwarded)) {
    return null;
  }
  const name = (forwarded as { senderName?: unknown }).senderName;
  return typeof name === "string" && name.trim() ? name.trim() : null;
}

function bubbleRadius(mine: boolean, first: boolean, last: boolean): string {
  if (first && last) {
    return mine ? "rounded-2xl rounded-br-md" : "rounded-2xl rounded-bl-md";
  }
  if (mine) {
    return cn("rounded-2xl", !first && "rounded-tr-md", !last && "rounded-br-md");
  }
  return cn("rounded-2xl", !first && "rounded-tl-md", !last && "rounded-bl-md");
}

function replySnippet(reply: NonNullable<ChatMessage["replyTo"]>): string {
  if (reply.deleted) return "Message removed";
  const body = reply.body.trim();
  if (body) return body;
  if (reply.mediaMime === "application/pdf") return "PDF";
  if (reply.hasImage) {
    return reply.mediaMime === "image/gif" ? "GIF" : "Photo";
  }
  return "Message";
}

function pdfFileName(message: ChatMessage): string {
  const fromMeta =
    message.meta && typeof message.meta.filename === "string"
      ? message.meta.filename.trim()
      : "";
  if (fromMeta) return fromMeta.slice(0, 180);
  const clean = message.attachmentPath?.split("/").pop();
  if (clean) return clean.replace(/^[0-9a-f-]{36}\./i, "File.").slice(0, 96);
  return "Document.pdf";
}

function ReplyQuote({
  message,
  mine,
  onJumpTo,
}: {
  message: ChatMessage;
  mine: boolean;
  onJumpTo: (id: string) => void;
}) {
  const reply = message.replyTo;
  if (!reply) return null;

  return (
    <button
      type="button"
      onClick={() => onJumpTo(reply.id)}
      aria-label={`Jump to replied message from ${reply.senderName}`}
      title="Jump to message"
      className={cn(
        "flex w-full min-w-0 flex-col gap-0.5 rounded-md border-l-2 px-2 py-1 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
        mine
          ? "border-black/30 bg-black/[0.06] hover:bg-black/10"
          : "border-white/25 bg-white/[0.06] hover:bg-white/10"
      )}
    >
      <span
        className={cn(
          "truncate text-[11px] font-semibold leading-4",
          mine ? "text-black/75" : "text-zinc-300"
        )}
      >
        {reply.senderName}
      </span>
      <span
        className={cn(
          "truncate text-[11px] leading-4",
          mine ? "text-black/60" : "text-zinc-500",
          reply.deleted && "italic"
        )}
      >
        {replySnippet(reply)}
      </span>
    </button>
  );
}

function HighlightedText({
  text,
  query,
  mine,
}: {
  text: string;
  query: string;
  mine: boolean;
}) {
  const needle = query.trim().toLowerCase();
  if (!needle) return <>{text}</>;

  const parts: ReactNode[] = [];
  let cursor = 0;
  while (cursor < text.length) {
    const found = text.toLowerCase().indexOf(needle, cursor);
    if (found === -1) {
      parts.push(text.slice(cursor));
      break;
    }
    if (found > cursor) parts.push(text.slice(cursor, found));
    parts.push(
      <mark
        key={`${found}-${needle}`}
        className={cn(
          "rounded px-0.5 text-inherit",
          mine ? "bg-black/15" : "bg-white/20"
        )}
      >
        {text.slice(found, found + needle.length)}
      </mark>
    );
    cursor = found + needle.length;
  }
  return <>{parts}</>;
}

type MessageBubbleProps = {
  message: ChatMessage;
  mine: boolean;
  first: boolean;
  last: boolean;
  highlight: string;
  showSeen: boolean;
  seenLabel: string | null;
  isLeader: boolean;
  onOpenImage: (message: ChatMessage) => void;
  onDeleted: (id: string) => void;
  onReply: (message: ChatMessage) => void;
  onEdit: (message: ChatMessage) => void;
  onReact: (message: ChatMessage, emoji: string) => void;
  onPin: (message: ChatMessage) => void;
  onJumpTo: (id: string) => void;
  actionsOpen: boolean;
  onActionsOpenChange: (open: boolean) => void;
  onNotify?: (message: string) => void;
  onForwarded?: () => void;
};

export function MessageBubble({
  message,
  mine,
  first,
  last,
  highlight,
  showSeen,
  seenLabel,
  isLeader,
  onOpenImage,
  onDeleted,
  onReply,
  onEdit,
  onReact,
  onPin,
  onJumpTo,
  actionsOpen,
  onActionsOpenChange,
  onNotify,
  onForwarded,
}: MessageBubbleProps) {
  const [error, setError] = useState<string | null>(null);

  const deleted = !!message.deletedAt;
  const hasBody = message.body.trim().length > 0;
  const isPdf = message.attachmentMime === "application/pdf";
  const hasPdf =
    !deleted && isPdf && (!!message.attachmentPath || !!message.attachmentUrl);
  const hasImage = !deleted && !isPdf && !!message.attachmentUrl;
  const mediaOnly = hasImage && !hasBody;
  const hasActions = !deleted && message.kind !== "call";
  const forwardedName = forwardedFrom(message);
  const showSeenLabel = showSeen && !!seenLabel;
  const showMeta = last || !!message.editedAt || !!message.pinnedAt || showSeenLabel;

  const remove = async () => {
    setError(null);
    const result = await deleteChatMessage(message.id);
    if (result.ok) {
      onActionsOpenChange(false);
      onDeleted(message.id);
    } else {
      setError(result.error);
      throw new Error(result.error);
    }
  };

  return (
    <div
      id={`message-${message.id}`}
      data-message-id={message.id}
      role="article"
      aria-label={`Message from ${message.senderName}`}
      tabIndex={hasActions ? 0 : -1}
      className={cn(
        "group/msg flex w-full flex-col outline-none",
        mine ? "items-end" : "items-start",
        "focus-visible:ring-2 focus-visible:ring-white/20 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F0F0F]"
      )}
    >
      <MessageActionWrapper
        messageId={message.id}
        mine={mine}
        text={message.body}
        hasBody={hasBody}
        kind={message.kind}
        canEdit={message.canEdit && hasBody}
        canPin={isLeader}
        pinned={!!message.pinnedAt}
        canDelete={message.canDelete && mine}
        createdAt={message.createdAt}
        senderName={mine ? "You" : message.senderName}
        editedAt={message.editedAt}
        pinnedAt={message.pinnedAt}
        reactions={message.reactions}
        active={actionsOpen}
        setActive={onActionsOpenChange}
        onReply={() => onReply(message)}
        onEdit={() => onEdit(message)}
        onPin={() => onPin(message)}
        onDelete={remove}
        onReact={(emoji) => onReact(message, emoji)}
        onNotify={onNotify}
        onForwarded={onForwarded}
        disabled={!hasActions}
        className={cn(hasImage && "max-w-[320px]")}
      >
        {deleted ? (
          <div className="rounded-2xl border border-dashed border-white/10 px-3 py-2">
            <p className="text-xs italic text-zinc-500">Message removed</p>
          </div>
        ) : mediaOnly && !message.replyTo ? (
          <div className="relative">
            <MediaAttachment
              message={message}
              mine={mine}
              onOpen={onOpenImage}
            />
            {forwardedName ? (
              <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white">
                Forwarded from {forwardedName}
              </span>
            ) : null}
          </div>
        ) : hasImage ? (
          <div
            className={cn(
              "w-fit max-w-full overflow-hidden rounded-2xl border p-0",
              mine
                ? "border-black/10 bg-[#F4F4F5] text-[#09090B]"
                : "border-[#262626] bg-[#181818] text-[#F4F4F5]",
              bubbleRadius(mine, first, last)
            )}
          >
            {forwardedName ? (
              <p
                className={cn(
                  "px-3 pt-2 text-[11px] font-medium",
                  mine ? "text-black/55" : "text-zinc-500"
                )}
              >
                Forwarded from {forwardedName}
              </p>
            ) : null}
            {message.replyTo && (
              <div className="px-2 pt-2">
                <ReplyQuote message={message} mine={mine} onJumpTo={onJumpTo} />
              </div>
            )}
            <MediaAttachment message={message} mine={mine} bare onOpen={onOpenImage} />
            {hasBody && (
              <p className="whitespace-pre-wrap break-words px-3 pb-2.5 pt-2 text-[14px] leading-[1.5]">
                <HighlightedText text={message.body} query={highlight} mine={mine} />
              </p>
            )}
          </div>
        ) : hasPdf ? (
          <div
            className={cn(
              "w-fit max-w-full overflow-hidden rounded-2xl border p-1.5",
              mine
                ? "border-black/10 bg-[#F4F4F5] text-[#09090B]"
                : "border-[#262626] bg-[#181818] text-[#F4F4F5]",
              bubbleRadius(mine, first, last)
            )}
          >
            {forwardedName ? (
              <p
                className={cn(
                  "px-1.5 pt-1 text-[11px] font-medium",
                  mine ? "text-black/55" : "text-zinc-500"
                )}
              >
                Forwarded from {forwardedName}
              </p>
            ) : null}
            {message.replyTo && (
              <div className="px-0.5 pb-1.5 pt-0.5">
                <ReplyQuote message={message} mine={mine} onJumpTo={onJumpTo} />
              </div>
            )}
            <PdfCard
              filename={pdfFileName(message)}
              bytes={message.attachmentBytes ?? null}
              url={message.attachmentUrl}
            />
            {hasBody && (
              <p className="whitespace-pre-wrap break-words px-1.5 pb-1.5 pt-2 text-[14px] leading-[1.5]">
                <HighlightedText text={message.body} query={highlight} mine={mine} />
              </p>
            )}
          </div>
        ) : (
          <div
            className={cn(
              "w-fit max-w-full overflow-hidden px-3.5 py-2.5 text-[14px] leading-[1.5]",
              bubbleRadius(mine, first, last),
              mine
                ? "bg-[#F4F4F5] text-[#09090B]"
                : "border border-[#262626] bg-[#181818] text-[#F4F4F5]"
            )}
          >
            {forwardedName ? (
              <p
                className={cn(
                  "mb-1 text-[11px] font-medium",
                  mine ? "text-black/55" : "text-zinc-500"
                )}
              >
                Forwarded from {forwardedName}
              </p>
            ) : null}
            {message.replyTo && (
              <div className="mb-1.5">
                <ReplyQuote message={message} mine={mine} onJumpTo={onJumpTo} />
              </div>
            )}
            {hasBody ? (
              <p className="whitespace-pre-wrap break-words">
                <HighlightedText text={message.body} query={highlight} mine={mine} />
              </p>
            ) : (
              <p className="text-xs italic text-zinc-500">
                {message.attachmentPath ? "Loading image\u2026" : "Image unavailable"}
              </p>
            )}
          </div>
        )}
      </MessageActionWrapper>

      {!deleted && (
        <MessageReactions
          reactions={message.reactions}
          align={mine ? "end" : "start"}
          onToggle={(emoji) => onReact(message, emoji)}
        />
      )}

      {showMeta && (
        <div
          className={cn(
            "mt-1 flex items-center gap-1.5 px-1 text-[11px] text-[#71717A]"
          )}
        >
          {last && (
            <time
              dateTime={message.createdAt}
              title={chatFullTime(message.createdAt)}
              suppressHydrationWarning
              className="tabular-nums"
            >
              {chatMessageTime(message.createdAt)}
            </time>
          )}
          {message.editedAt && (
            <span title={chatFullTime(message.editedAt)} suppressHydrationWarning>
              edited
            </span>
          )}
          {message.pinnedAt && (
            <span className="inline-flex items-center" title="Pinned message">
              <Pin className="h-3 w-3" aria-hidden />
              <span className="sr-only">Pinned</span>
            </span>
          )}
          {showSeenLabel && (
            <span className="inline-flex items-center gap-1">
              <CheckCheck className="h-3 w-3" aria-hidden />
              {seenLabel}
            </span>
          )}
        </div>
      )}

      {error && <p className="mt-1 text-[11px] text-red-400">{error}</p>}
    </div>
  );
}
