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
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import { OctIcon } from "@/components/shell/oct-icon";
import {
  Honeycomb,
  MessagesMenuItem,
  OctAvatar,
  WebGraphic,
} from "@/components/messages/messages-ui";
import { presenceText } from "@/lib/messages-reference";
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
  onSend,
  onCreateSuggy,
  onOpenGif,
  onToast,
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
  onSend: (payload: ComposerPayload) => Promise<ComposerResult>;
  onCreateSuggy: (draft: string) => void;
  onOpenGif: () => void;
  onToast: (message: string) => void;
}) {
  const now = useClock();
  const [moreOpen, setMoreOpen] = useState(false);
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
            className={cn(headerButton, "hidden sm:inline-flex")}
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

      <div
        ref={scrollRef}
        className="chat-scroll flex min-h-0 min-w-0 max-w-full flex-1 flex-col gap-5 overflow-y-auto overflow-x-clip p-4 sm:p-6"
        aria-label={`Messages with ${view.name}`}
      >
        {view.messages.map((message) => (
          <MessageBubble key={message.id} msg={message} />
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
        onSend={onSend}
        onCreateSuggy={onCreateSuggy}
        onOpenGif={onOpenGif}
        onToast={onToast}
        blockedName={view.blocked ? view.name : null}
      />
    </section>
  );
}
