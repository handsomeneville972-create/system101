"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  Flag,
  MoreHorizontal,
  PanelRightClose,
  PanelRightOpen,
  Phone,
  UserRound,
  Video,
  VolumeX,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useCall } from "@/components/calls/CallProvider";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import { OctIcon } from "@/components/shell/oct-icon";
import {
  Honeycomb,
  MessagesMenuItem,
  OctAvatar,
  WebGraphic,
} from "@/components/messages/messages-ui";
import { presenceText, type ChatMsg } from "@/lib/messages-reference";
import { MessageBubble } from "./MessageBubble";
import {
  MessageComposer,
  type ComposerPayload,
  type ComposerResult,
} from "./MessageComposer";
import type { ConversationView } from "./types";

function useClock(): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 250);
    const interval = window.setInterval(tick, 20_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(interval);
    };
  }, []);
  return now;
}

export function EmptyChatPanel() {
  return (
    <section
      aria-label="No profile selected"
      className="relative hidden min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden rounded-[24px] border border-[var(--line)] bg-[var(--surface)] px-6 md:flex"
    >
      <Honeycomb
        cell={34}
        className="-right-4 -top-8 h-[260px] w-[235px] opacity-70"
      />
      <Honeycomb
        cell={34}
        className="-bottom-10 -left-6 h-[230px] w-[245px] opacity-50"
      />
      <div className="relative flex max-w-[360px] flex-col items-center text-center">
        <span className="spin-hover inline-flex">
          <OctIcon size={84}>
            <WebGraphic size={54} />
          </OctIcon>
        </span>
        <h2 className="mt-5 text-[22px] font-bold tracking-tight">
          Select a profile to chat
        </h2>
        <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--muted)]">
          Choose a conversation from the list to start messaging.
        </p>
      </div>
    </section>
  );
}

export function ChatPanel({
  view,
  mobileActive,
  rightOpen,
  onBack,
  onToggleDetails,
  onOpenProfile,
  onMute,
  onBlock,
  onCall,
  viewerId,
  onSend,
  onCreateSuggy,
  onOpenGif,
  onToast,
  onDeleteMessage,
  onReactMessage,
  onForwarded,
}: {
  view: ConversationView;
  mobileActive: boolean;
  rightOpen: boolean;
  onBack: () => void;
  onToggleDetails: () => void;
  onOpenProfile: () => void;
  onMute: () => void;
  onBlock: () => void;
  onCall: (mode: "voice" | "video") => void;
  viewerId: string;
  onSend: (payload: ComposerPayload) => Promise<ComposerResult>;
  onCreateSuggy: (draft: string) => void;
  onOpenGif: () => void;
  onToast: (message: string) => void;
  onDeleteMessage: (messageId: string) => void | Promise<void>;
  onReactMessage: (messageId: string, emoji: string) => void;
  onForwarded?: () => void;
}) {
  const now = useClock();
  const [activeActionsId, setActiveActionsId] = useState<string | null>(null);
  const [replyTarget, setReplyTarget] = useState<ChatMsg | null>(null);
  const {
    callForConversation,
    joinCall,
    session: activeCallSession,
    incoming,
  } = useCall();
  const [moreOpen, setMoreOpen] = useState(false);
  const ongoingCall = callForConversation(view.conversationId);
  const showOngoingCall =
    ongoingCall &&
    ongoingCall.id !== activeCallSession?.id &&
    incoming?.id !== ongoingCall.id;
  const scrollRef = useRef<HTMLDivElement>(null);
  const messageCount = view.messages.length;
  const presence = presenceText(view, now);
  const status = [
    presence,
    view.muted ? "muted" : null,
    view.blocked ? "blocked" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [view.key, messageCount]);

  const activeReplyTarget =
    replyTarget &&
    view.messages.some(
      (message) => message.id === replyTarget.id && !message.deletedAt
    )
      ? replyTarget
      : null;

  const sendWithReply = async (payload: ComposerPayload): Promise<ComposerResult> => {
    const result = await onSend({
      ...payload,
      replyToId: activeReplyTarget?.id ?? null,
    });
    if (result.ok) setReplyTarget(null);
    return result;
  };

  const replySnippet = (message: ChatMsg): string => {
    if (message.deletedAt) return "Message removed";
    if (message.text.trim()) return message.text.trim();
    if (message.kind === "pdf") return "PDF";
    if (message.kind === "image" || message.kind === "gif") {
      return message.kind === "gif" ? "GIF" : "Photo";
    }
    return "Message";
  };

  const headerButton =
    "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface-2)] text-zinc-100 transition hover:bg-[var(--surface-3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40";

  return (
    <section
      aria-label={`Conversation with ${view.name}`}
      className={`min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-none border-0 bg-[var(--bg)] md:flex md:rounded-[24px] md:border md:border-[var(--line)] md:bg-[var(--surface)] ${
        mobileActive ? "flex" : "hidden"
      }`}
    >
      <header className="relative z-30 flex h-16 shrink-0 items-center gap-1.5 border-b border-[var(--line)] px-2 sm:gap-2.5 sm:px-3 md:h-[76px] md:px-5">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to conversations"
          className={cn(headerButton, "md:hidden")}
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <OctAvatar src={view.avatar} name={view.name} size={38} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[17px] font-bold leading-tight tracking-tight">
            {view.name}
          </h2>
          <p className="truncate text-[12px] text-[var(--silver)]">
            {status ? `${status} · ` : ""}
            {view.handle}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            aria-label={`Call ${view.name}`}
            title="Voice call"
            onClick={() => onCall("voice")}
            className={cn(headerButton, "max-[380px]:h-10 max-[380px]:w-10")}
          >
            <Phone size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={`Video call ${view.name}`}
            title="Video call"
            onClick={() => onCall("video")}
            className={cn(headerButton, "max-[380px]:h-10 max-[380px]:w-10")}
          >
            <Video size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onToggleDetails}
            aria-label={
              rightOpen ? "Hide profile details" : "Show profile details"
            }
            aria-expanded={rightOpen}
            aria-controls="messages-details-panel"
            title={rightOpen ? "Hide profile details" : "Show profile details"}
            className={cn(
              headerButton,
              "max-[380px]:h-10 max-[380px]:w-10",
              rightOpen && "bg-[var(--surface-3)]"
            )}
          >
            {rightOpen ? (
              <PanelRightClose size={18} aria-hidden="true" />
            ) : (
              <PanelRightOpen size={18} aria-hidden="true" />
            )}
          </button>
          <div className="relative shrink-0">
            <button
              type="button"
              aria-label={`More actions for ${view.name}`}
              aria-haspopup="menu"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen((open) => !open)}
              className={cn(headerButton, "max-[380px]:h-10 max-[380px]:w-10")}
            >
              <MoreHorizontal size={19} aria-hidden="true" />
            </button>
            {moreOpen ? (
              <AnchoredMenu
                label={`${view.name} actions`}
                className="right-0 top-[calc(100%+6px)] w-56"
                onClose={() => setMoreOpen(false)}
              >
                <MessagesMenuItem
                  label="View profile"
                  icon={<UserRound size={16} aria-hidden="true" />}
                  onClick={() => {
                    setMoreOpen(false);
                    onOpenProfile();
                  }}
                />
                <MessagesMenuItem
                  label={
                    view.muted ? "Unmute notifications" : "Mute notifications"
                  }
                  icon={<VolumeX size={16} aria-hidden="true" />}
                  onClick={() => {
                    setMoreOpen(false);
                    onMute();
                  }}
                />
                <div className="mx-2 my-1.5 border-t border-[var(--line)]" />
                <MessagesMenuItem
                  label={view.blocked ? "Unblock" : "Block"}
                  icon={<Flag size={16} aria-hidden="true" />}
                  danger
                  onClick={() => {
                    setMoreOpen(false);
                    onBlock();
                  }}
                />
              </AnchoredMenu>
            ) : null}
          </div>
        </div>
      </header>

      {showOngoingCall ? (
        <div className="flex shrink-0 items-center gap-2.5 border-b border-emerald-400/15 bg-emerald-500/[0.07] px-4 py-2">
          <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
            <span className="absolute inset-0 animate-ping rounded-full border border-emerald-400/30" />
            {ongoingCall.callType === "video" ? (
              <Video size={15} aria-hidden />
            ) : (
              <Phone size={15} aria-hidden />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-semibold text-emerald-100">
              Ongoing {ongoingCall.callType === "video" ? "video" : "voice"} call
            </p>
            <p className="truncate text-[11px] text-emerald-200/60">
              {ongoingCall.initiatorName} started this call
            </p>
          </div>
          <button
            type="button"
            onClick={() => void joinCall(ongoingCall.id)}
            className="shrink-0 rounded-full bg-emerald-400 px-3.5 py-1.5 text-[12px] font-bold text-zinc-950 transition hover:bg-emerald-300"
          >
            Join call
          </button>
        </div>
      ) : null}

      <div
        ref={scrollRef}
        className="chat-scroll flex min-h-0 min-w-0 max-w-full flex-1 flex-col gap-5 overflow-y-auto overflow-x-clip p-4 sm:p-6"
        aria-label={`Messages with ${view.name}`}
      >
        {view.messages.map((message) => (
          <MessageBubble
            key={message.id}
            msg={message}
            viewerId={viewerId}
            peerId={view.realPeerId}
            activeActionsId={activeActionsId}
            onActiveActionsChange={setActiveActionsId}
            onReply={(target) => {
              setActiveActionsId(null);
              setReplyTarget(target);
            }}
            onDelete={async (target) => {
              await onDeleteMessage(target.id);
            }}
            onReact={(target, emoji) => onReactMessage(target.id, emoji)}
            onForwarded={onForwarded}
            onNotify={onToast}
          />
        ))}
        {view.messages.length === 0 ? (
          <p className="py-10 text-center text-[14px] text-[var(--silver)]">
            No messages yet. Say the first signal.
          </p>
        ) : null}
      </div>

      <MessageComposer
        key={view.key}
        placeholder={`Message ${view.name}`}
        onSend={sendWithReply}
        onCreateSuggy={onCreateSuggy}
        onOpenGif={onOpenGif}
        onToast={onToast}
        blockedName={view.blocked ? view.name : null}
        replyingTo={
          activeReplyTarget
            ? {
                name: activeReplyTarget.own ? "You" : activeReplyTarget.name,
                text: replySnippet(activeReplyTarget),
              }
            : null
        }
        onCancelReply={() => setReplyTarget(null)}
      />
    </section>
  );
}
