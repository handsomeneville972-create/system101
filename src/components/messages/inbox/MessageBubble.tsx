"use client";

import { Check, CheckCheck, FileText } from "lucide-react";
import type { ChatMsg } from "@/lib/messages-reference";
import { CallHistoryCard } from "@/components/calls/CallHistoryCard";
import { OctAvatar } from "@/components/messages/messages-ui";
import { MessageActionWrapper } from "@/components/messages/quick-actions/MessageActionWrapper";
import { MessageReactions } from "@/components/messages/quick-actions/MessageReactions";

function forwardedName(msg: ChatMsg): string | null {
  const forwarded = msg.meta?.forwarded;
  if (!forwarded || typeof forwarded !== "object" || Array.isArray(forwarded)) {
    return null;
  }
  const name = (forwarded as { senderName?: unknown }).senderName;
  return typeof name === "string" && name.trim() ? name.trim() : null;
}

export function MessageBubble({
  msg,
  viewerId,
  peerId,
  activeActionsId,
  onActiveActionsChange,
  onReply,
  onDelete,
  onReact,
  onForwarded,
  onNotify,
}: {
  msg: ChatMsg;
  viewerId?: string;
  peerId?: string | null;
  activeActionsId?: string | null;
  onActiveActionsChange?: (id: string | null) => void;
  onReply?: (msg: ChatMsg) => void;
  onDelete?: (msg: ChatMsg) => void | Promise<void>;
  onReact?: (msg: ChatMsg, emoji: string) => void;
  onForwarded?: () => void;
  onNotify?: (message: string) => void;
}) {
  if (msg.kind === "call" && viewerId) {
    return (
      <div className="flex justify-center">
        <CallHistoryCard
          meta={msg.meta}
          viewerId={viewerId}
          conversationId={msg.conversationId}
          peerId={peerId ?? msg.peerId ?? null}
          participantCount={1}
        />
      </div>
    );
  }
  const hasMedia =
    (msg.kind === "image" || msg.kind === "gif") && Boolean(msg.attachmentUrl);
  const hasPdf = msg.kind === "pdf";
  const deleted = !!msg.deletedAt || msg.text === "Message deleted";
  const isMediaOnly = !deleted && (hasMedia || hasPdf) && !msg.text.trim();
  const hasBody = !deleted && msg.text.trim().length > 0;
  const forwarded = forwardedName(msg);
  const actionsDisabled =
    deleted || Boolean(msg.pending) || !onReact || !onDelete;

  return (
    <div
      className={`flex min-w-0 max-w-full items-start gap-2.5 ${
        msg.own ? "flex-row-reverse" : ""
      }`}
    >
      <OctAvatar src={msg.avatar} name={msg.name} size={36} />
      <div
        className={`min-w-0 max-w-[78%] sm:max-w-[68%] ${
          msg.own ? "text-right" : "text-left"
        }`}
      >
        {msg.replyTo ? (
          <p className="mb-1 truncate rounded-xl border border-[var(--line)] bg-black/40 px-3 py-1.5 text-left text-[12px] text-[var(--muted)]">
            Replying to: {msg.replyTo}
          </p>
        ) : null}
        <MessageActionWrapper
          messageId={msg.id}
          mine={msg.own}
          text={deleted ? "" : msg.text}
          hasBody={hasBody}
          kind={msg.kind}
          canDelete={(msg.canDelete ?? msg.own) && msg.own}
          createdAt={msg.createdAt}
          senderName={msg.own ? "You" : msg.name}
          editedAt={msg.editedAt}
          pinnedAt={msg.pinnedAt}
          reactions={msg.reactions ?? []}
          active={activeActionsId === msg.id}
          setActive={(open) => onActiveActionsChange?.(open ? msg.id : null)}
          onReply={() => onReply?.(msg)}
          onDelete={() => onDelete?.(msg)}
          onReact={(emoji) => onReact?.(msg, emoji)}
          onNotify={onNotify}
          onForwarded={onForwarded}
          disabled={actionsDisabled}
          className="inline-block"
        >
          <div
            className={`relative inline-block max-w-full break-words rounded-[20px] text-left align-top text-[15px] leading-relaxed [overflow-wrap:anywhere] ${
              isMediaOnly ? "p-1.5" : "px-4 py-2.5"
            } ${
              msg.own
                ? "bubble-own rounded-br-md border border-zinc-300/70 text-white"
                : "bubble-other rounded-bl-md border border-[var(--line)] text-zinc-100"
            } ${msg.failed ? "opacity-60" : ""}`}
          >
            {forwarded ? (
              <p className="mb-1 text-[11px] font-medium text-zinc-500">
                Forwarded from {forwarded}
              </p>
            ) : null}
            {hasMedia ? (
              // Signed Supabase URLs and local blob previews are short-lived.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={msg.attachmentUrl ?? undefined}
                alt={msg.kind === "gif" ? "GIF" : "Shared image"}
                loading="lazy"
                draggable={false}
                className="block max-h-[320px] max-w-full rounded-[14px] object-cover"
              />
            ) : null}
            {hasPdf ? (
              msg.attachmentUrl ? (
                <a
                  href={msg.attachmentUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 rounded-[12px] px-1 py-1 text-[14px] font-medium text-zinc-100 underline-offset-4 hover:underline"
                >
                  <FileText size={16} className="shrink-0" aria-hidden="true" />
                  <span className="min-w-0 truncate">{msg.filename ?? "PDF"}</span>
                </a>
              ) : (
                <span className="flex items-center gap-2 px-1 py-1 text-[14px] font-medium text-zinc-100">
                  <FileText size={16} className="shrink-0" aria-hidden="true" />
                  <span className="min-w-0 truncate">{msg.filename ?? "PDF"}</span>
                </span>
              )
            ) : null}
            {msg.text.trim() ? (
              <p
                className={`${
                  hasMedia || hasPdf ? "mt-2 px-1" : ""
                } whitespace-pre-wrap`}
              >
                {msg.text}
              </p>
            ) : null}
          </div>
        </MessageActionWrapper>
        {!deleted ? (
          <MessageReactions
            reactions={msg.reactions ?? []}
            align={msg.own ? "end" : "start"}
            onToggle={(emoji) => onReact?.(msg, emoji)}
          />
        ) : null}
        <p className="mt-1 flex items-center gap-1 px-1 text-[11px] text-[var(--muted)]">
          {msg.failed ? "Not sent \u00b7 " : ""}
          {msg.pending ? "Sending\u2026 \u00b7 " : ""}
          {msg.time}
          {msg.own && msg.receipt && !msg.pending && !msg.failed ? (
            msg.receipt === "read" ? (
              <CheckCheck size={13} className="text-sky-300" aria-label="Read" />
            ) : (
              <Check size={13} aria-hidden="true" />
            )
          ) : null}
          {msg.own && msg.receipt === "sent" && !msg.pending && !msg.failed ? (
            <span className="sr-only">Sent</span>
          ) : null}
        </p>
      </div>
    </div>
  );
}
