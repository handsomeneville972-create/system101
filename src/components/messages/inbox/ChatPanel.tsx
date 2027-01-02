"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  Flag,
  MoreHorizontal,
  Pause,
  PanelRightClose,
  PanelRightOpen,
  Phone,
  Search,
  UserRound,
  Video,
  VolumeX,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { supabaseBrowser } from "@/lib/supabase-browser";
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
import {
  roomComposerPlaceholder,
  roomLabel,
  type ChatRoom,
  type RoomsBundle,
} from "@/lib/chat-rooms";
import { RoomSystemLine } from "@/components/messages/rooms/RoomSystemLine";
import { RoomEmptyHero } from "@/components/messages/rooms/RoomEmptyHero";
import { RoomVoiceStage } from "@/components/messages/rooms/RoomVoiceStage";
import {
  MobileRoomsBar,
  MobileRoomsDrawer,
  otherRoomsUnread,
} from "@/components/messages/rooms/MobileRoomsDrawer";
import { useIsMobile } from "@/components/calls/use-is-mobile";
import {
  MobileChatEmpty,
  MobileChatHeader,
  MobileChatScreen,
  MobileDmMessageList,
  MobileMenuItem,
  useMobileConversationSignal,
  useMobileStickyBottom,
} from "@/components/messages/mobile/MobileChatUi";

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
  viewerName,
  onSend,
  onCreateSuggy,
  onOpenGif,
  onToast,
  onDeleteMessage,
  onReactMessage,
  onForwarded,
  activeRoom = null,
  roomsBundle = null,
  onOpenRoom,
  onRoomsBundleChange,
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
  viewerName: string;
  onSend: (payload: ComposerPayload) => Promise<ComposerResult>;
  onCreateSuggy: (draft: string) => void;
  onOpenGif: () => void;
  onToast: (message: string) => void;
  onDeleteMessage: (messageId: string) => void | Promise<void>;
  onReactMessage: (messageId: string, emoji: string) => void;
  onForwarded?: () => void;
  activeRoom?: ChatRoom | null;
  roomsBundle?: RoomsBundle | null;
  onOpenRoom?: (roomId: string) => void;
  onRoomsBundleChange?: (
    next: RoomsBundle,
    opts?: { openRoomId?: string },
  ) => void;
}) {
  const now = useClock();
  const isMobile = useIsMobile();
  useMobileConversationSignal(Boolean(isMobile && mobileActive));
  const roomUi = activeRoom;
  const bundleUi = roomsBundle;
  const [mobileRoomsOpen, setMobileRoomsOpen] = useState(false);
  const [draftInsert, setDraftInsert] = useState<{ text: string; nonce: number } | null>(null);
  const [typingUsers, setTypingUsers] = useState<Map<string, { name: string; at: number }>>(() => new Map());
  const typingChannelRef = useRef<ReturnType<ReturnType<typeof supabaseBrowser>["channel"]> | null>(null);
  const typingSubscribedRef = useRef(false);
  const typingSentAtRef = useRef(0);
  const typingStopTimerRef = useRef<number | null>(null);
  const roomPaused = roomUi?.status === "paused";
  const insertRoomDraft = (text: string) => {
    setDraftInsert((prev) => ({ text, nonce: (prev?.nonce ?? 0) + 1 }));
  };
  const [activeActionsId, setActiveActionsId] = useState<string | null>(null);
  const [replyTarget, setReplyTarget] = useState<ChatMsg | null>(null);
  const {
    callForConversation,
    joinCall,
    session: activeCallSession,
    incoming,
  } = useCall();
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileQuery, setMobileQuery] = useState("");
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
  }, [view.key, messageCount, isMobile, mobileActive]);

  useMobileStickyBottom(scrollRef, isMobile && mobileActive ? view.key : null);

  const visibleMobileMessages = view.messages.filter((message) => {
    const needle = mobileQuery.trim().toLowerCase();
    if (!needle) return true;
    if (message.deletedAt) return false;
    return [message.text, message.filename ?? "", message.name].some((value) =>
      value.toLowerCase().includes(needle),
    );
  });

  const typingNames = useMemo(
    () => Array.from(typingUsers.values()).map((entry) => entry.name),
    [typingUsers]
  );

  const stopTyping = useCallback(() => {
    typingSentAtRef.current = 0;
    if (typingStopTimerRef.current !== null) {
      window.clearTimeout(typingStopTimerRef.current);
      typingStopTimerRef.current = null;
    }
    const channel = typingChannelRef.current;
    if (!channel || !typingSubscribedRef.current || !view.conversationId) return;
    void channel.send({
      type: "broadcast",
      event: "typing",
      payload: { userId: viewerId, name: viewerName, typing: false },
    });
  }, [view.conversationId, viewerId, viewerName]);

  const broadcastTyping = useCallback(() => {
    if (!view.conversationId) return;
    const channel = typingChannelRef.current;
    if (!channel || !typingSubscribedRef.current) return;
    const stamp = Date.now();
    if (stamp - typingSentAtRef.current > 1800) {
      typingSentAtRef.current = stamp;
      void channel.send({
        type: "broadcast",
        event: "typing",
        payload: { userId: viewerId, name: viewerName, typing: true },
      });
    }
    if (typingStopTimerRef.current !== null) window.clearTimeout(typingStopTimerRef.current);
    typingStopTimerRef.current = window.setTimeout(() => stopTyping(), 3200);
  }, [stopTyping, view.conversationId, viewerId, viewerName]);

  const handleDraftChange = useCallback(
    (value: string) => {
      if (value.trim().length > 0) broadcastTyping();
      else stopTyping();
    },
    [broadcastTyping, stopTyping]
  );

  useEffect(() => {
    const conversationId = view.conversationId;
    if (!conversationId) return;
    const sb = supabaseBrowser();
    const channel = sb
      .channel(`dm:${conversationId}`)
      .on("broadcast", { event: "typing" }, (event) => {
        const payload = event.payload as {
          userId?: string;
          name?: string;
          typing?: boolean;
        };
        if (!payload.userId || payload.userId === viewerId) return;
        if (view.realPeerId && payload.userId !== view.realPeerId) return;
        setTypingUsers((prev) => {
          const next = new Map(prev);
          if (payload.typing) {
            next.set(payload.userId as string, {
              // Direct conversations only have one peer; use the server-provided
              // name for that peer rather than trusting broadcast payload text.
              name: view.name,
              at: Date.now(),
            });
          } else {
            next.delete(payload.userId as string);
          }
          return next;
        });
      })
      .subscribe((status) => {
        const live = status === "SUBSCRIBED";
        typingSubscribedRef.current = live;
        typingChannelRef.current = live ? channel : null;
      });
    const interval = window.setInterval(() => {
      const cutoff = Date.now() - 4500;
      setTypingUsers((prev) => {
        if (prev.size === 0) return prev;
        let changed = false;
        const next = new Map(prev);
        for (const [id, entry] of next) {
          if (entry.at < cutoff) {
            next.delete(id);
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 1500);
    return () => {
      window.clearInterval(interval);
      if (typingStopTimerRef.current !== null) {
        window.clearTimeout(typingStopTimerRef.current);
        typingStopTimerRef.current = null;
      }
      typingSubscribedRef.current = false;
      typingChannelRef.current = null;
      setTypingUsers((prev) => (prev.size === 0 ? prev : new Map()));
      void sb.removeChannel(channel);
    };
  }, [view.conversationId, view.name, view.realPeerId, viewerId]);

  const activeReplyTarget =
    replyTarget &&
    view.messages.some(
      (message) => message.id === replyTarget.id && !message.deletedAt
    )
      ? replyTarget
      : null;

  const sendWithReply = async (payload: ComposerPayload): Promise<ComposerResult> => {
    if (roomPaused) return { ok: false, error: "This room is paused. Resume it before sending." };
    const result = await onSend({
      ...payload,
      replyToId: activeReplyTarget?.id ?? null,
    });
    if (result.ok) {
      setReplyTarget(null);
      stopTyping();
    }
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

  if (isMobile) {
    if (!mobileActive) return null;
    const mobileOnline = view.presence === "active" || view.activeNow;
    return (
      <MobileChatScreen>
        <MobileChatHeader
          title={view.name}
          subtitle={view.handle}
          avatarName={view.name}
          avatarUrl={view.avatar}
          online={mobileOnline}
          onBack={onBack}
          backLabel="Back to conversations"
          onCall={() => onCall("voice")}
          callLabel={`Call ${view.name}`}
          onVideo={() => onCall("video")}
          videoLabel={`Video call ${view.name}`}
          menuOpen={moreOpen}
          onToggleMenu={() => setMoreOpen((open) => !open)}
          onCloseMenu={() => setMoreOpen(false)}
          menuLabel={`More actions for ${view.name}`}
          menu={
            <>
              <MobileMenuItem
                label="Search in conversation"
                icon={<Search size={17} aria-hidden="true" />}
                onClick={() => {
                  setMoreOpen(false);
                  if (mobileSearchOpen) {
                    setMobileSearchOpen(false);
                    setMobileQuery("");
                  } else {
                    setMobileSearchOpen(true);
                  }
                }}
              />
              <div className="mchat-menu-sep" />
              <MobileMenuItem
                label="View profile"
                icon={<UserRound size={17} aria-hidden="true" />}
                onClick={() => {
                  setMoreOpen(false);
                  onOpenProfile();
                }}
              />
              <MobileMenuItem
                label={view.muted ? "Unmute notifications" : "Mute notifications"}
                icon={<VolumeX size={17} aria-hidden="true" />}
                onClick={() => {
                  setMoreOpen(false);
                  onMute();
                }}
              />
              <div className="mchat-menu-sep" />
              <MobileMenuItem
                label={view.blocked ? "Unblock" : "Block"}
                icon={<Flag size={17} aria-hidden="true" />}
                onClick={() => {
                  setMoreOpen(false);
                  onBlock();
                }}
              />
            </>
          }
          search={
            mobileSearchOpen ? (
              <>
                <div className="mchat-search-row">
                  <Search size={17} className="shrink-0 text-[#9da2a8]" aria-hidden />
                  <input
                    value={mobileQuery}
                    type="search"
                    enterKeyHint="search"
                    autoFocus
                    onChange={(event) => setMobileQuery(event.target.value)}
                    placeholder="Search conversation"
                    aria-label="Search conversation"
                  />
                  {mobileQuery ? (
                    <button
                      type="button"
                      aria-label="Clear search"
                      className="mchat-search-clear"
                      onClick={() => setMobileQuery("")}
                    >
                      <X size={17} aria-hidden />
                    </button>
                  ) : null}
                </div>
              </>
            ) : undefined
          }
        />

        {roomsBundle ? (
          <MobileRoomsBar
            room={roomUi}
            unread={otherRoomsUnread(roomsBundle, roomUi?.id ?? null)}
            onOpen={() => setMobileRoomsOpen(true)}
          />
        ) : null}

        {showOngoingCall ? (
          <div className="mchat-call-banner-wrap">
            <div className="mchat-call-banner">
              <span className="mchat-call-banner-icon">
                {ongoingCall.callType === "video" ? (
                  <Video size={15} aria-hidden />
                ) : (
                  <Phone size={15} aria-hidden />
                )}
              </span>
              <span className="mchat-call-banner-text">
                <span className="mchat-call-banner-title">
                  Ongoing {ongoingCall.callType === "video" ? "video" : "voice"} call
                </span>
                <span className="mchat-call-banner-sub">
                  {ongoingCall.initiatorName} started this call
                </span>
              </span>
              <button
                type="button"
                onClick={() => void joinCall(ongoingCall.id)}
                className="mchat-call-banner-btn"
              >
                Join call
              </button>
            </div>
          </div>
        ) : null}

        <div className="mchat-body">
          <div
            ref={scrollRef}
            className="mchat-scroll"
            aria-label={`Messages with ${view.name}`}
          >
            <div className="mchat-thread">
              {visibleMobileMessages.length === 0 ? (
                <MobileChatEmpty
                  text={
                    mobileQuery.trim()
                      ? "No matches in this chat"
                      : "No messages yet. Say the first signal."
                  }
                />
              ) : null}
              {visibleMobileMessages.length > 0 ? (
                <MobileDmMessageList
                  messages={visibleMobileMessages}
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
                  onOpenRoom={onOpenRoom}
                  ownSeen={(message) => message.receipt === "read"}
                />
              ) : null}
            </div>
          </div>
        </div>

        <MessageComposer
          key={`${view.key}:${roomUi?.id ?? "main"}`}
          placeholder={
            roomUi ? roomComposerPlaceholder(roomUi) : `Message ${view.name}`
          }
          onSend={sendWithReply}
          onCreateSuggy={onCreateSuggy}
          onOpenGif={onOpenGif}
          onToast={onToast}
          blockedName={!roomPaused && view.blocked ? view.name : null}
          readOnlyNote={
            roomPaused && roomUi
              ? `${roomLabel(roomUi)} is paused. The composer is disabled until an admin resumes it.`
              : null
          }
          autoFocus={false}
          draftInsert={draftInsert}
          replyingTo={
            activeReplyTarget
              ? {
                  name: activeReplyTarget.own ? "You" : activeReplyTarget.name,
                  text: replySnippet(activeReplyTarget),
                }
              : null
          }
          onCancelReply={() => setReplyTarget(null)}
          draftKey={`${viewerId}:${view.key}:${roomUi?.id ?? "main"}`}
          onDraftChange={handleDraftChange}
        />

        {mobileRoomsOpen && roomsBundle ? (
          <MobileRoomsDrawer
            bundle={roomsBundle}
            activeRoomId={roomUi?.id ?? roomsBundle.activeRoomId}
            onSelectRoom={(roomId) => {
              onOpenRoom?.(roomId);
            }}
            onBundleChange={(next, opts) => {
              onRoomsBundleChange?.(next, opts);
            }}
            onToast={onToast}
            onClose={() => setMobileRoomsOpen(false)}
          />
        ) : null}
      </MobileChatScreen>
    );
  }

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
          <h2 className="flex min-w-0 items-baseline gap-1.5 text-[17px] font-bold leading-tight tracking-tight">
            <span className="shrink-0 truncate">{view.name}</span>
            {roomUi ? (
              <span className="hidden min-w-0 truncate text-[14px] font-semibold text-[var(--muted)] md:inline">
                / <span className="text-white">{roomLabel(roomUi)}</span>
              </span>
            ) : null}
          </h2>
          <p className="truncate text-[12px] text-[var(--silver)]">
            {status ? `${status} · ` : ""}
            {view.handle}
            {roomUi?.purpose ? <span className="hidden md:inline"> · {roomUi.purpose}</span> : null}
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

      {roomUi?.status === "paused" ? (
        <div
          role="status"
          data-testid="room-paused-banner"
          className="flex shrink-0 items-center gap-2.5 border-b border-amber-300/15 bg-amber-300/[0.07] px-4 py-2.5 text-[12.5px] text-amber-100 sm:px-5"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-300/15 text-amber-200">
            <Pause size={14} fill="currentColor" aria-hidden />
          </span>
          <p className="min-w-0 flex-1 leading-snug">
            <span className="font-extrabold">{roomLabel(roomUi)} is paused</span>
            {" · "}
            {roomUi.pausedByName ? `${roomUi.pausedByName} paused this room.` : "An admin paused this room."}{" "}
            It is read-only until resumed.
          </p>
        </div>
      ) : null}

      {roomUi?.section === "voice" && !roomUi.isMain && bundleUi ? (
        <div className="hidden max-h-[50%] shrink-0 overflow-y-auto overscroll-contain pb-1 md:block">
          <RoomVoiceStage
            key={roomUi.id}
            room={roomUi}
            bundle={bundleUi}
            onToast={onToast}
            onInsertDraft={insertRoomDraft}
          />
        </div>
      ) : null}

      <div
        ref={scrollRef}
        className="chat-scroll flex min-h-0 min-w-0 max-w-full flex-1 flex-col gap-5 overflow-y-auto overflow-x-clip p-4 sm:p-6"
        aria-label={`Messages with ${view.name}`}
      >
        {view.messages.length === 0 ? (
          roomUi ? (
            roomUi.section === "voice" && !roomUi.isMain ? (
              <p className="py-8 text-center text-[13px] text-[var(--silver)]">
                Voice room above · text chat is open below.
              </p>
            ) : (
              <RoomEmptyHero
                room={roomUi}
                parentName={view.name}
                parentAvatarUrl={view.avatar}
                viewerId={viewerId}
                onInsertDraft={insertRoomDraft}
              />
            )
          ) : (
            <p className="py-10 text-center text-[14px] text-[var(--silver)]">
              No messages yet. Say the first signal.
            </p>
          )
        ) : (
          view.messages.map((message) =>
            message.kind === "system" ? (
              <RoomSystemLine
                key={message.id}
                body={message.text}
                meta={message.meta}
                viewerId={viewerId}
                onOpenRoom={onOpenRoom}
              />
            ) : (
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
            ),
          )
        )}
      </div>

      <MessageComposer
        key={`${view.key}:${roomUi?.id ?? "main"}`}
        placeholder={
          roomUi
            ? roomComposerPlaceholder(roomUi)
            : `Message ${view.name}`
        }
        onSend={sendWithReply}
        onCreateSuggy={onCreateSuggy}
        onOpenGif={onOpenGif}
        onToast={onToast}
        blockedName={!roomPaused && view.blocked ? view.name : null}
        readOnlyNote={
          roomPaused && roomUi
            ? `${roomLabel(roomUi)} is paused. The composer is disabled until an admin resumes it.`
            : null
        }
        autoFocus={Boolean(roomUi) && !isMobile}
        draftInsert={draftInsert}
        replyingTo={
          activeReplyTarget
            ? {
                name: activeReplyTarget.own ? "You" : activeReplyTarget.name,
                text: replySnippet(activeReplyTarget),
              }
            : null
        }
        onCancelReply={() => setReplyTarget(null)}
        draftKey={`${viewerId}:${view.key}:${roomUi?.id ?? "main"}`}
        onDraftChange={handleDraftChange}
        typingNames={typingNames}
      />
    </section>
  );
}
