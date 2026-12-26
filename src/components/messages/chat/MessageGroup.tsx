"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";
import type { ChatMessage } from "@/lib/data/messages";
import { Avatar } from "@/components/ui/avatar";
import { CHAT_SENDER_AVATAR, type MessageCluster } from "./chat-ui";
import { CallHistoryCard } from "@/components/calls/CallHistoryCard";
import { MessageBubble } from "./MessageBubble";

type MessageGroupProps = {
  cluster: MessageCluster;
  highlight: string;
  lastOwnId: string | null;
  seenLabel: string | null;
  isLeader: boolean;
  viewerId: string;
  peerId?: string | null;
  onOpenImage: (message: ChatMessage) => void;
  onDeleted: (id: string) => void;
  onReply: (message: ChatMessage) => void;
  onEdit: (message: ChatMessage) => void;
  onReact: (message: ChatMessage, emoji: string) => void;
  onPin: (message: ChatMessage) => void;
  onJumpTo: (id: string) => void;
  activeActionsId: string | null;
  onActiveActionsChange: (id: string | null) => void;
  onNotify?: (message: string) => void;
  onForwarded?: () => void;
};

export function MessageGroup({
  cluster,
  highlight,
  lastOwnId,
  seenLabel,
  isLeader,
  viewerId,
  peerId,
  onOpenImage,
  onDeleted,
  onReply,
  onEdit,
  onReact,
  onPin,
  onJumpTo,
  activeActionsId,
  onActiveActionsChange,
  onNotify,
  onForwarded,
}: MessageGroupProps) {
  const firstMessage = cluster.messages[0];
  if (!firstMessage) return null;

  return (
    <div
      className={cn(
        "mt-4 flex min-w-0 items-start gap-2",
        cluster.mine && "justify-end"
      )}
    >
      {!cluster.mine && (
        <Avatar
          name={firstMessage.senderName}
          src={firstMessage.senderAvatarUrl}
          href={`/u/${firstMessage.senderId}`}
          ariaLabel={firstMessage.senderName}
          size={CHAT_SENDER_AVATAR}
          className="mt-0.5"
        />
      )}

      <div
        className={cn(
          "flex min-w-0 flex-col gap-1",
          cluster.mine
            ? "ml-auto max-w-[85%] items-end sm:max-w-[75%]"
            : "max-w-[calc(100%-42px)] items-start sm:max-w-[75%]"
        )}
      >
        {!cluster.mine && (
          <Link
            href={`/u/${firstMessage.senderId}`}
            className="mb-0.5 max-w-full truncate text-xs font-semibold leading-4 text-[#A1A1AA] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            {firstMessage.senderName}
          </Link>
        )}

        {cluster.messages.map((message, index) =>
          message.kind === "call" && !message.deletedAt ? (
            <CallHistoryCard
              key={message.id}
              meta={message.meta}
              viewerId={viewerId}
              conversationId={message.conversationId}
              peerId={peerId}
            />
          ) : (
            <MessageBubble
              key={message.id}
              message={message}
              mine={cluster.mine}
              first={index === 0}
              last={index === cluster.messages.length - 1}
              highlight={highlight}
              showSeen={message.id === lastOwnId}
              seenLabel={seenLabel}
              isLeader={isLeader}
              onOpenImage={onOpenImage}
              onDeleted={onDeleted}
              onReply={onReply}
              onEdit={onEdit}
              onReact={onReact}
              onPin={onPin}
              onJumpTo={onJumpTo}
              actionsOpen={activeActionsId === message.id}
              onActionsOpenChange={(open) =>
                onActiveActionsChange(open ? message.id : null)
              }
              onNotify={onNotify}
              onForwarded={onForwarded}
            />
          ),
        )}
      </div>
    </div>
  );
}
