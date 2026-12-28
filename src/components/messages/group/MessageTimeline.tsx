"use client";

import { CheckCheck } from "lucide-react";
import { CallHistoryCard } from "@/components/calls/CallHistoryCard";
import { MessageActionWrapper } from "@/components/messages/quick-actions/MessageActionWrapper";
import { MessageReactions } from "@/components/messages/quick-actions/MessageReactions";
import { chatDayLabel, chatMessageTime } from "@/lib/chat";
import type {
  GroupChatMember,
  GroupChatMessage,
  GroupChatSignal,
  GroupShelfBook,
} from "@/lib/data/group-chat";
import { SignalCard } from "./SignalCard";
import { RoomSystemLine } from "@/components/messages/rooms/RoomSystemLine";
import { MobileChatAvatar, MobileChatEmpty } from "@/components/messages/mobile/MobileChatUi";
import {
  EbookuCard,
  GroupInviteCard,
  MediaCard,
  PdfCard,
  type EbookuCardData,
  type GroupInviteData,
} from "./RichCards";
import {
  EmptyWeb,
  OctAvatar,
  OwnAvatar,
  SpiderWeb,
} from "./group-ui";

export type PendingGroupSend = {
  id: string;
  kind: "text" | "image" | "gif" | "pdf";
  body: string;
  createdAt: string;
  previewUrl?: string | null;
  filename?: string | null;
  bytes?: number | null;
  replyTo?: { author: string; body: string } | null;
};


type BubbleKind = "text" | "image" | "gif" | "pdf";

type TimelineEntry =
  | {
      type: "bubble";
      id: string;
      createdAt: string;
      senderId: string;
      senderName: string;
      bubbleKind: BubbleKind;
      message: GroupChatMessage;
      text: string;
    }
  | {
      type: "pending";
      id: string;
      createdAt: string;
      senderId: string;
      senderName: string;
      bubbleKind: BubbleKind;
      pending: PendingGroupSend;
      text: string;
    }
  | {
      type: "system";
      id: string;
      createdAt: string;
      text: string;
      meta?: Record<string, unknown>;
    }
  | {
      type: "signal";
      id: string;
      createdAt: string;
      signal: GroupChatSignal;
    }
  | {
      type: "book";
      id: string;
      createdAt: string;
      data: EbookuCardData;
    }
  | {
      type: "invite";
      id: string;
      createdAt: string;
      data: GroupInviteData;
    }
  | {
      type: "call";
      id: string;
      createdAt: string;
      meta: Record<string, unknown>;
    };

function previewImageName(path: string | null | undefined): string {
  if (!path) return "Attachment";
  const clean = path.split("/").pop() || "Attachment";
  return clean.replace(/^[0-9a-f-]{36}\./i, "File.").slice(0, 96);
}

function textMatches(query: string, parts: (string | null | undefined)[]): boolean {
  if (!query) return true;
  return parts.some((part) => part?.toLowerCase().includes(query));
}

function entryMatches(entry: TimelineEntry, query: string): boolean {
  if (!query) return true;
  switch (entry.type) {
    case "system":
      return textMatches(query, [entry.text]);
    case "signal":
      return textMatches(query, [
        entry.signal.title,
        entry.signal.body,
        entry.signal.authorName,
        entry.signal.hashtags.join(" "),
      ]);
    case "book":
      return textMatches(query, [
        entry.data.title,
        entry.data.author,
        entry.data.format,
        entry.data.sharedBy,
        "shelf",
      ]);
    case "invite":
      return textMatches(query, [entry.data.groupName, entry.data.sharedBy]);
    case "call":
      return textMatches(query, ["call", "voice", "video", "missed"]);
    case "pending":
      return textMatches(query, [entry.text, entry.pending.filename, entry.senderName]);
    case "bubble": {
      const message = entry.message;
      return textMatches(query, [
        message.senderName,
        message.body,
        message.replyTo?.body,
        message.attachmentMime,
        entry.bubbleKind,
        entry.bubbleKind === "image" ? "photo" : undefined,
      ]);
    }
  }
}

type MessageTimelineProps = {
  messages: GroupChatMessage[];
  pending: PendingGroupSend[];
  me: { id: string; name: string };
  signals: GroupChatSignal[];
  shelf: GroupShelfBook[];
  onlineIds: Set<string>;
  now: number;
  query: string;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onReply: (message: GroupChatMessage) => void;
  onReact: (message: GroupChatMessage, emoji: string) => void;
  onEdit: (message: GroupChatMessage) => void;
  onDelete: (message: GroupChatMessage) => void;
  onPin: (message: GroupChatMessage) => void;
  isLeader: boolean;
  onVoteSignal: (signal: GroupChatSignal, side: "up" | "down") => void;
  voteBusy: { signalId: string; side: "up" | "down" } | null;
  onSignalPhoto: (urls: string[], index: number) => void;
  highlightedSignalId: string | null;
  onToggleShelf: (data: EbookuCardData) => void;
  shelfBusyId: string | null;
  onOpenLightbox: (url: string) => void;
  lastOwnId: string | null;
  seenLabel: string | null;
  onNotify?: (message: string) => void;
  onOpenRoom?: (roomId: string) => void;
  /** Mobile DM/group reference skin. Desktop rendering is untouched. */
  mobile?: boolean;
};

export function MessageTimeline({
  messages,
  pending,
  me,
  signals,
  shelf,
  onlineIds,
  now,
  query,
  selectedId,
  onSelect,
  onReply,
  onReact,
  onEdit,
  onDelete,
  onPin,
  isLeader,
  onVoteSignal,
  voteBusy,
  onSignalPhoto,
  highlightedSignalId,
  onToggleShelf,
  shelfBusyId,
  onOpenLightbox,
  lastOwnId,
  seenLabel,
  onNotify,
  onOpenRoom,
  mobile = false,
}: MessageTimelineProps) {
  const normalizedQuery = query.trim().toLowerCase();
  const signalById = new Map(signals.map((signal) => [signal.id, signal]));
  const shelfById = new Map(shelf.map((book) => [book.id, book]));

  const entries: TimelineEntry[] = [];
  for (const message of messages) {
    const meta = message.meta ?? {};
    if (message.deletedAt) {
      entries.push({
        type: "system",
        id: `deleted-${message.id}`,
        createdAt: message.createdAt,
        text: "This message was removed",
      });
      continue;
    }
    if (message.kind === "system") {
      entries.push({
        type: "system",
        id: message.id,
        createdAt: message.createdAt,
        text: message.body,
        meta,
      });
      continue;
    }
    if (message.kind === "suggy") {
      const signalId =
        typeof meta.signalId === "string" ? meta.signalId : "";
      const signal = signalById.get(signalId);
      if (signal) {
        entries.push({
          type: "signal",
          id: message.id,
          createdAt: message.createdAt,
          signal,
        });
      }
      continue;
    }
    if (message.kind === "book") {
      const ebookId = typeof meta.ebookId === "string" ? meta.ebookId : null;
      const shelfBook = ebookId ? shelfById.get(ebookId) : undefined;
      const title =
        shelfBook?.title ||
        (typeof meta.title === "string" ? meta.title : "") ||
        "Shared book";
      const author =
        shelfBook?.author ||
        (typeof meta.author === "string" ? meta.author : "") ||
        "Shelf author";
      const coverUrl =
        shelfBook?.coverUrl ??
        (typeof meta.coverUrl === "string" ? meta.coverUrl : null);
      const storedFormat =
        (typeof meta.format === "string" ? meta.format : "") ||
        shelfBook?.format ||
        "Shelf";
      const format = storedFormat === "Ebooku" ? "Shelf" : storedFormat;
      const pages =
        typeof meta.pages === "number" && Number.isFinite(meta.pages)
          ? meta.pages
          : null;
      entries.push({
        type: "book",
        id: message.id,
        createdAt: message.createdAt,
        data: {
          ebookId: ebookId ?? shelfBook?.id ?? null,
          title,
          author,
          coverUrl,
          format,
          pages,
          sharedBy: message.senderName,
          saved: !!ebookId && shelfById.has(ebookId),
        },
      });
      continue;
    }
    if (message.kind === "call") {
      entries.push({
        type: "call",
        id: message.id,
        createdAt: message.createdAt,
        meta,
      });
      continue;
    }
    if (message.kind === "group_invite") {
      const groupName =
        (typeof meta.groupName === "string" && meta.groupName) || "Group invite";
      const groupSlug =
        typeof meta.groupSlug === "string" && meta.groupSlug ? meta.groupSlug : null;
      const memberCount =
        typeof meta.memberCount === "number" ? meta.memberCount : null;
      entries.push({
        type: "invite",
        id: message.id,
        createdAt: message.createdAt,
        data: {
          groupName,
          groupSlug,
          memberCount,
          sharedBy: message.senderName,
        },
      });
      continue;
    }
    const bubbleKind: BubbleKind =
      message.kind === "image" || message.kind === "gif" || message.kind === "pdf"
        ? message.kind
        : message.attachmentMime === "application/pdf"
          ? "pdf"
          : message.attachmentMime?.startsWith("image/")
            ? message.attachmentMime === "image/gif"
              ? "gif"
              : "image"
            : "text";
    entries.push({
      type: "bubble",
      id: message.id,
      createdAt: message.createdAt,
      senderId: message.senderId,
      senderName: message.senderName,
      bubbleKind,
      message,
      text: message.body,
    });
  }

  for (const item of pending) {
    entries.push({
      type: "pending",
      id: item.id,
      createdAt: item.createdAt,
      senderId: me.id,
      senderName: me.name,
      bubbleKind: item.kind,
      pending: item,
      text: item.body,
    });
  }

  entries.sort((a, b) => {
    const diff = Date.parse(a.createdAt) - Date.parse(b.createdAt);
    if (diff !== 0) return diff;
    if (a.type === "pending" && b.type !== "pending") return 1;
    if (b.type === "pending" && a.type !== "pending") return -1;
    return a.id.localeCompare(b.id);
  });

  const visible = entries.filter((entry) => entryMatches(entry, normalizedQuery));
  if (visible.length === 0) {
    if (mobile) {
      return (
        <div className="mchat-msg-list">
          <MobileChatEmpty
            text={normalizedQuery ? "No matches in this chat" : "No messages yet"}
          />
        </div>
      );
    }
    return (
      <div className="flex flex-col gap-4 px-3.5 py-3">
        <EmptyWeb label={normalizedQuery ? "No matches in this chat" : "No messages yet"} />
      </div>
    );
  }

  const replyQuote = (message: GroupChatMessage) => {
    if (!message.replyToId) return null;
    const reply = message.replyTo;
    const author = reply?.senderName ?? "Member";
    const quote = reply?.deleted
      ? "Message removed"
      : reply?.body?.trim()
        ? reply.body
        : reply?.hasImage
          ? "Photo"
          : "Message unavailable";
    if (mobile) {
      return (
        <span className="mchat-quote">
          <span className="mchat-quote-label">{author}</span>
          <span className="mchat-quote-text">{quote}</span>
        </span>
      );
    }
    return (
      <span className="mb-2 block rounded-[10px] border-l-2 border-white/70 bg-black/35 px-2.5 py-1.5 text-left">
        <span className="block text-[11px] font-bold text-white">{author}</span>
        <span className="block truncate text-[12px] text-[#a3a3a3]">{quote}</span>
      </span>
    );
  };

  const ownReceipt = (createdAt: string, isLastOwn: boolean) => {
    if (mobile) {
      const read = isLastOwn && Boolean(seenLabel);
      return (
        <p className={`mchat-meta mchat-meta--own ${read ? "mchat-meta--read" : ""}`}>
          <span>{chatMessageTime(createdAt)}</span>
          <CheckCheck size={16} strokeWidth={2.2} aria-hidden />
        </p>
      );
    }
    return (
      <p className="mt-1.5 flex items-center gap-1.5 pr-1 text-[12px] text-[#a3a3a3]">
        <span>{chatMessageTime(createdAt)}</span>
        <CheckCheck size={16} className="text-white" aria-hidden />
        {isLastOwn && seenLabel ? <span>{seenLabel}</span> : null}
      </p>
    );
  };

  const forwardedFrom = (message: GroupChatMessage): string | null => {
    const forwarded = message.meta?.forwarded;
    if (!forwarded || typeof forwarded !== "object" || Array.isArray(forwarded)) {
      return null;
    }
    const name = (forwarded as { senderName?: unknown }).senderName;
    return typeof name === "string" && name.trim() ? name.trim() : null;
  };

  const forwardedLabel = (message: GroupChatMessage) => {
    const name = forwardedFrom(message);
    return name ? (
      <span className={mobile ? "mchat-forwarded" : "mb-1 block text-[11px] font-medium text-[#a3a3a3]"}>
        Forwarded from {name}
      </span>
    ) : null;
  };

  const bubbleBody = (
    message: GroupChatMessage,
    entry: Extract<TimelineEntry, { type: "bubble" }>,
    own: boolean
  ) => {
    const bKind = entry.bubbleKind;
    const bubbleTone = own ? "mchat-bubble--own" : "mchat-bubble--other";
    if (bKind === "text") {
      return (
        <div
          className={
            mobile
              ? `mchat-bubble ${bubbleTone}`
              : own
                ? "max-w-full rounded-[16px] bg-[#2b2b2b] px-4 py-3 text-left"
                : "block max-w-[88%] rounded-[16px] bg-[#1d1d1d] px-4 py-3 text-left"
          }
        >
          {forwardedLabel(message)}
          {replyQuote(message)}
          <span
            className={
              mobile
                ? "mchat-text block whitespace-pre-wrap [overflow-wrap:anywhere]"
                : "block whitespace-pre-wrap text-[15.5px] leading-[1.5] text-[#f5f5f4] [overflow-wrap:anywhere]"
            }
          >
            {entry.text || "\u00a0"}
          </span>
        </div>
      );
    }
    if (bKind === "pdf") {
      return (
        <div
          className={
            mobile
              ? `mchat-bubble ${bubbleTone} block max-w-full text-left`
              : "block max-w-full text-left"
          }
        >
          {forwardedLabel(message)}
          {replyQuote(message)}
          <PdfCard
            filename={
              typeof message.meta?.filename === "string"
                ? message.meta.filename
                : previewImageName(message.attachmentPath)
            }
            bytes={message.attachmentBytes ?? null}
            url={message.attachmentUrl}
          />
        </div>
      );
    }
    if (mobile) {
      return (
        <div
          className={
            entry.text
              ? `mchat-bubble ${bubbleTone} max-w-full text-left`
              : "mchat-media-wrap block max-w-full text-left"
          }
        >
          {forwardedLabel(message)}
          {replyQuote(message)}
          <MediaCard
            url={message.attachmentUrl}
            kind={bKind === "gif" ? "gif" : "image"}
            alt={own ? `Photo shared by ${me.name}` : `Photo shared by ${entry.senderName}`}
            onOpen={onOpenLightbox}
            className={entry.text ? "" : "mchat-media-card"}
          />
          {entry.text ? (
            <span className="mchat-text mt-1.5 block whitespace-pre-wrap [overflow-wrap:anywhere]">
              {entry.text}
            </span>
          ) : null}
        </div>
      );
    }
    return (
      <div className={own ? "max-w-full text-left" : "block max-w-full text-left"}>
        {forwardedLabel(message)}
        {replyQuote(message)}
        <MediaCard
          url={message.attachmentUrl}
          kind={bKind === "gif" ? "gif" : "image"}
          alt={own ? `Photo shared by ${me.name}` : `Photo shared by ${entry.senderName}`}
          onOpen={onOpenLightbox}
        />
        {entry.text ? (
          <span className="mt-1.5 block max-w-[240px] whitespace-pre-wrap text-[14px] leading-relaxed text-[#f5f5f4] [overflow-wrap:anywhere]">
            {entry.text}
          </span>
        ) : null}
      </div>
    );
  };

  const renderBubbleEntry = (
    entry: Extract<TimelineEntry, { type: "bubble" }>,
    firstOfGroup: boolean,
    isLastOwn: boolean
  ) => {
    const message = entry.message;
    const own = entry.senderId === me.id;
    const bKind = entry.bubbleKind;
    const otherOnline = !own && onlineIds.has(entry.senderId);
    const time = chatMessageTime(entry.createdAt);
    const actions = (
      <MessageActionWrapper
        messageId={message.id}
        mine={own}
        text={message.body}
        hasBody={message.body.trim().length > 0}
        kind={bKind}
        canEdit={message.canEdit && message.kind === "text"}
        canPin={isLeader}
        pinned={!!message.pinnedAt}
        canDelete={message.canDelete && own}
        createdAt={message.createdAt}
        senderName={own ? "You" : message.senderName}
        editedAt={message.editedAt}
        pinnedAt={message.pinnedAt}
        reactions={message.reactions}
        active={selectedId === message.id}
        setActive={(open) => {
          onSelect(open ? message.id : null);
        }}
        onReply={() => onReply(message)}
        onEdit={() => onEdit(message)}
        onPin={() => onPin(message)}
        onDelete={() => onDelete(message)}
        onReact={(emoji) => onReact(message, emoji)}
        onNotify={onNotify}
        className={
          mobile
            ? "mchat-action-wrap"
            : own
              ? undefined
              : bKind === "text"
                ? "max-w-[88%]"
                : "max-w-full"
        }
      >
        {bubbleBody(message, entry, own)}
      </MessageActionWrapper>
    );

    if (mobile) {
      if (own) {
        return (
          <div
            key={entry.id}
            id={`message-${entry.id}`}
            data-message-id={entry.id}
            className="mchat-group-msg mchat-group-msg--own"
          >
            <div className="mchat-group-content">
              {actions}
              <MessageReactions
                reactions={message.reactions ?? []}
                align="end"
                onToggle={(emoji) => onReact(message, emoji)}
              />
              {ownReceipt(entry.createdAt, isLastOwn)}
            </div>
          </div>
        );
      }
      return (
        <div
          key={entry.id}
          id={`message-${entry.id}`}
          data-message-id={entry.id}
          className="mchat-group-msg"
        >
          <MobileChatAvatar
            src={message.senderAvatarUrl}
            name={entry.senderName}
            size={38}
            className="mchat-group-avatar"
          />
          <div className="mchat-group-content">
            <p className="mchat-sender-row">
              <span className="mchat-sender-name">{entry.senderName}</span>
              <span className="mchat-sender-time">{time}</span>
            </p>
            {actions}
            {message.editedAt ? <span className="mchat-meta">edited</span> : null}
            <MessageReactions
              reactions={message.reactions ?? []}
              align="start"
              onToggle={(emoji) => onReact(message, emoji)}
            />
          </div>
        </div>
      );
    }

    if (own) {
      return (
        <div key={entry.id} id={`message-${entry.id}`}>
          <div className="flex items-start justify-end gap-3">
            <div className="flex min-w-0 max-w-[calc(100%-60px)] flex-col items-end">
              {firstOfGroup ? (
                <p className="mb-1.5 flex items-baseline gap-2.5 px-0.5">
                  <span className="text-[15.5px] font-semibold text-white">You</span>
                  <span className="text-[12.5px] text-[#a3a3a3]">{time}</span>
                </p>
              ) : null}
              {actions}
              <MessageReactions
                reactions={message.reactions ?? []}
                align="end"
                onToggle={(emoji) => onReact(message, emoji)}
              />
              {ownReceipt(entry.createdAt, isLastOwn)}
            </div>
            {firstOfGroup ? (
              <OwnAvatar name={me.name} size={48} />
            ) : (
              <span aria-hidden className="block w-12 shrink-0" />
            )}
          </div>
        </div>
      );
    }

    return (
      <div key={entry.id} id={`message-${entry.id}`}>
        <div className="flex gap-3">
          {firstOfGroup ? (
            <OctAvatar name={entry.senderName} size={50} online={otherOnline} />
          ) : (
            <span aria-hidden className="block w-[50px] shrink-0" />
          )}
          <div className="min-w-0 flex-1">
            {firstOfGroup ? (
              <p className="mb-1.5 flex items-baseline gap-2.5 px-0.5">
                <span className="text-[15.5px] font-bold text-white">
                  {entry.senderName}
                </span>
                <span className="text-[12.5px] text-[#a3a3a3]">{time}</span>
              </p>
            ) : null}
            {actions}
            {message.editedAt ? (
              <span className="mt-1 block text-[11.5px] text-[#737373]">edited</span>
            ) : null}
            <MessageReactions
              reactions={message.reactions ?? []}
              align="start"
              onToggle={(emoji) => onReact(message, emoji)}
            />
          </div>
        </div>
      </div>
    );
  };

  const renderPendingEntry = (
    entry: Extract<TimelineEntry, { type: "pending" }>,
    firstOfGroup: boolean
  ) => {
    const item = entry.pending;
    const time = chatMessageTime(entry.createdAt);
    if (mobile) {
      return (
        <div
          key={entry.id}
          className="mchat-group-msg mchat-group-msg--own opacity-80"
        >
          <div className="mchat-group-content">
            {item.kind === "text" ? (
              <div className="mchat-bubble mchat-bubble--own">
                {item.replyTo ? (
                  <span className="mchat-quote">
                    <span className="mchat-quote-label">{item.replyTo.author}</span>
                    <span className="mchat-quote-text">{item.replyTo.body}</span>
                  </span>
                ) : null}
                <span className="mchat-text block whitespace-pre-wrap [overflow-wrap:anywhere]">
                  {item.body || "\u00a0"}
                </span>
              </div>
            ) : item.kind === "pdf" ? (
              <div className="mchat-bubble mchat-bubble--own">
                <PdfCard
                  filename={item.filename || "Document.pdf"}
                  bytes={item.bytes ?? null}
                  url={null}
                />
              </div>
            ) : (
              <div className="mchat-media mchat-media--pending">
                {item.previewUrl ? (
                  <img
                    src={item.previewUrl}
                    alt="Uploading attachment"
                    className={item.kind === "gif" ? "gc-gif-zoom" : ""}
                  />
                ) : (
                  <div className="flex h-[140px] w-[220px] max-w-full items-center justify-center text-[12.5px] text-[#9aa0a6]">
                    Uploading...
                  </div>
                )}
                {item.kind === "gif" ? (
                  <span className="mchat-gif-label">GIF</span>
                ) : null}
              </div>
            )}
            <p className="mchat-meta mchat-meta--own">
              <span>{time}</span>
              <span
                className="mchat-send-spin h-3 w-3 animate-spin rounded-full border border-current border-t-transparent"
                aria-hidden
              />
              <span className="mchat-sending">Sending</span>
            </p>
          </div>
        </div>
      );
    }
    return (
      <div key={entry.id} className="opacity-80">
        <div className="flex items-start justify-end gap-3">
          <div className="flex min-w-0 max-w-[calc(100%-60px)] flex-col items-end">
            {firstOfGroup ? (
              <p className="mb-1.5 flex items-baseline gap-2.5 px-0.5">
                <span className="text-[15.5px] font-semibold text-white">You</span>
                <span className="text-[12.5px] text-[#a3a3a3]">{time}</span>
              </p>
            ) : null}
            {item.kind === "text" ? (
              <div className="max-w-full rounded-[16px] bg-[#2b2b2b] px-4 py-3">
                {item.replyTo ? (
                  <span className="mb-2 block rounded-[10px] border-l-2 border-white/70 bg-black/35 px-2.5 py-1.5">
                    <span className="block text-[11px] font-bold text-white">
                      {item.replyTo.author}
                    </span>
                    <span className="block truncate text-[12px] text-[#a3a3a3]">
                      {item.replyTo.body}
                    </span>
                  </span>
                ) : null}
                <span className="block whitespace-pre-wrap text-[15.5px] leading-[1.5] text-[#f5f5f4] [overflow-wrap:anywhere]">
                  {item.body || "\u00a0"}
                </span>
              </div>
            ) : item.kind === "pdf" ? (
              <PdfCard
                filename={item.filename || "Document.pdf"}
                bytes={item.bytes ?? null}
                url={null}
              />
            ) : (
              <div className="relative overflow-hidden rounded-[16px] border border-[rgba(235,235,235,0.14)]">
                {item.previewUrl ? (
                  <img
                    src={item.previewUrl}
                    alt="Uploading attachment"
                    className={`block h-auto w-[240px] max-w-full object-cover ${
                      item.kind === "gif" ? "gc-gif-zoom" : ""
                    }`}
                  />
                ) : (
                  <div className="flex h-[140px] w-[220px] items-center justify-center text-[12.5px] text-[#a3a3a3]">
                    Uploading…
                  </div>
                )}
                {item.kind === "gif" ? (
                  <span className="absolute bottom-2 left-2 rounded-[6px] bg-black/70 px-1.5 py-0.5 text-[10px] font-bold tracking-[0.14em] text-white">
                    GIF
                  </span>
                ) : null}
              </div>
            )}
            <p className="mt-1.5 flex items-center gap-1.5 pr-1 text-[12px] text-[#a3a3a3]">
              <span>{time}</span>
              <span
                className="h-3 w-3 animate-spin rounded-full border border-current border-t-transparent"
                aria-hidden
              />
              Sending
            </p>
          </div>
          {firstOfGroup ? (
            <OwnAvatar name={me.name} size={48} />
          ) : (
            <span aria-hidden className="block w-12 shrink-0" />
          )}
        </div>
      </div>
    );
  };

  let previousDay = "";
  let previousSender: string | null = null;
  const nodes: React.ReactNode[] = [];

  for (const entry of visible) {
    const createdAtMs = Date.parse(entry.createdAt);
    const day = new Date(Number.isFinite(createdAtMs) ? createdAtMs : now).toDateString();
    if (day !== previousDay) {
      previousDay = day;
      previousSender = null;
      nodes.push(
        mobile ? (
          <div key={`day-${day}`} className="mchat-date">
            <span className="mchat-date-line" aria-hidden />
            <span className="mchat-date-pill">{chatDayLabel(entry.createdAt)}</span>
            <span className="mchat-date-line" aria-hidden />
          </div>
        ) : (
          <div key={`day-${day}`} className="flex items-center gap-3.5">
            <span className="h-px flex-1 bg-[rgba(235,235,235,0.14)]" />
            <span className="rounded-full border border-[rgba(235,235,235,0.14)] bg-[#171717] px-3.5 py-1 text-[11.5px] font-semibold text-[#a3a3a3]">
              {chatDayLabel(entry.createdAt)}
            </span>
            <span className="h-px flex-1 bg-[rgba(235,235,235,0.14)]" />
          </div>
        )
      );
    }

    const bubbleLike = entry.type === "bubble" || entry.type === "pending";
    const firstOfGroup = !bubbleLike || previousSender !== entry.senderId;
    const consecutive = bubbleLike && previousSender === entry.senderId;
    const wrapperClass = !mobile && consecutive ? "-mt-2.5" : undefined;

    let node: React.ReactNode = null;
    if (entry.type === "system") {
      const metaEvent = typeof entry.meta?.event === "string" ? entry.meta.event : "";
      if (metaEvent.startsWith("room_")) {
        node = (
          <RoomSystemLine
            mobile={mobile}
            body={entry.text}
            meta={entry.meta}
            viewerId={me.id}
            onOpenRoom={onOpenRoom}
            className={mobile ? "" : "px-4 py-1"}
          />
        );
      } else if (mobile) {
        node = (
          <div className="mchat-system-wrap">
            <p className="mchat-system">
              <SpiderWeb size={15} className="mchat-system-icon" />
              <span className="min-w-0">{entry.text}</span>
            </p>
          </div>
        );
      } else {
        node = (
          <div className="flex items-center justify-center gap-2 px-6 py-1 text-center">
            <SpiderWeb size={15} className="shrink-0 text-[#737373]" />
            <span className="text-[12.5px] text-[#a3a3a3]">{entry.text}</span>
          </div>
        );
      }
    } else if (entry.type === "signal") {
      node = (
        <div className={mobile ? "mchat-rich" : "pl-[62px]"}>
          <SignalCard
            signal={entry.signal}
            now={now}
            highlighted={highlightedSignalId === entry.signal.id}
            busy={voteBusy?.signalId === entry.signal.id ? voteBusy.side : null}
            onVote={onVoteSignal}
            onPhoto={onSignalPhoto}
          />
        </div>
      );
    } else if (entry.type === "book") {
      node = (
        <div className={mobile ? "mchat-rich" : "pl-[62px]"}>
          <EbookuCard
            data={entry.data}
            busy={!!entry.data.ebookId && shelfBusyId === entry.data.ebookId}
            onToggleSave={onToggleShelf}
          />
        </div>
      );
    } else if (entry.type === "invite") {
      node = (
        <div className={mobile ? "mchat-rich" : "pl-[62px]"}>
          <GroupInviteCard data={entry.data} />
        </div>
      );
    } else if (entry.type === "call") {
      node = (
        <div className={mobile ? "mchat-call-line" : "flex justify-center py-0.5"}>
          <CallHistoryCard
            meta={entry.meta}
            viewerId={me.id}
            participantCount={entry.meta.scope === "group" ? 0 : 1}
          />
        </div>
      );
    } else if (entry.type === "pending") {
      node = renderPendingEntry(entry, firstOfGroup);
    } else {
      node = renderBubbleEntry(entry, firstOfGroup, entry.id === lastOwnId);
    }

    if (bubbleLike) {
      previousSender = entry.senderId;
    } else {
      previousSender = null;
    }

    nodes.push(
      wrapperClass ? (
        <div key={entry.id} className={wrapperClass}>
          {node}
        </div>
      ) : (
        <div key={entry.id} className="contents">
          {node}
        </div>
      )
    );
  }

  return (
    <div className={mobile ? "mchat-msg-list" : "flex flex-col gap-4 px-3.5 py-3"}>
      {nodes}
    </div>
  );
}

export function membersById(members: GroupChatMember[]): Map<string, GroupChatMember> {
  return new Map(members.map((member) => [member.id, member]));
}
