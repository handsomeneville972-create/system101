"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, FileText, Loader2, Phone, Pin, Search, UserRound, Video, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { CHAT_MAX_BODY, chatMessageTime } from "@/lib/chat";
import type { ChatMsg } from "@/lib/messages-reference";
import { profilePath } from "@/lib/urls";
import type {
  ChatMessage,
  ChatReplyPreview,
  PinnedMessage,
} from "@/lib/data/messages";
import type { DirectMessage, DirectPeer } from "@/lib/data/direct-messages";
import {
  loadOlderDirectMessagesAction,
  markDirectConversationRead,
  openDirectThreadAction,
  refreshDirectChat,
  sendDirectMessage,
  startDirectConversation,
  syncDirectMessages,
  type DirectAttachmentInput,
  type RefreshDirectChatResult,
} from "@/lib/actions/direct-messages";
import { selectChatRoomAction } from "@/lib/actions/chat-rooms";
import {
  roomComposerPlaceholder,
  roomLabel,
  type RoomsBundle,
} from "@/lib/chat-rooms";
import { RoomsPanel } from "@/components/messages/rooms/RoomsPanel";
import {
  MobileRoomsBar,
  MobileRoomsDrawer,
  otherRoomsUnread,
} from "@/components/messages/rooms/MobileRoomsDrawer";
import { RoomEmptyHero } from "@/components/messages/rooms/RoomEmptyHero";
import { RoomVoiceStage } from "@/components/messages/rooms/RoomVoiceStage";
import { RoomSystemLine } from "@/components/messages/rooms/RoomSystemLine";
import { useIsMobile } from "@/components/calls/use-is-mobile";
import {
  deleteChatMessage,
  editChatMessage,
  pinChatMessage,
  toggleChatReaction,
} from "@/lib/actions/messages";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { Avatar } from "@/components/ui/avatar";
import { useCall } from "@/components/calls/CallProvider";
import { ImageLightbox } from "../chat/ImageLightbox";
import { MessageGroup } from "../chat/MessageGroup";
import { PinnedPanel } from "../chat/PinnedPanel";
import {
  buildTimeline,
  formatBytes,
  imageSize,
  newId,
} from "../chat/chat-ui";
import { AttachSheet, type AttachFileKind } from "../group/AttachSheet";
import {
  MobileAttachmentPreview,
  MobileChatComposer,
  MobileChatEmpty,
  MobileChatHeader,
  MobileChatScreen,
  MobileDmMessageList,
  MobileMenuItem,
  useMobileStickyBottom,
} from "@/components/messages/mobile/MobileChatUi";
import { isExternalChatMedia } from "@/lib/chat-media";
import type { GiphyMedia } from "@/lib/giphy-types";
import {
  DirectComposer,
  type DirectAttachmentDraft,
  type DirectReplyPreview,
} from "./DirectComposer";
import {
  applyDirectReaction,
  directAsDeleted,
  directMessageFromRow,
  directPinnedFromRow,
  directToPinned,
  mergeDirectMessages,
  replyPreviewFromMessage,
  replySnippet,
  sortDirectMessages,
  type RealtimeDirectRow,
} from "./direct-chat-model";
import {
  directUploadErrorMessage,
  validateDirectAttachment,
} from "./direct-attachments";

type PendingDirect = {
  id: string;
  kind: DirectMessage["kind"];
  body: string;
  createdAt: string;
  previewUrl: string | null;
  filename: string | null;
  bytes: number | null;
  replyTo: DirectReplyPreview | null;
};

type ReactionEventRow = {
  message_id: string;
  conversation_id: string;
  user_id: string;
  emoji: string;
};

type DirectChatProps = {
  conversationId: string | null;
  peer: DirectPeer;
  me: { id: string; name: string };
  initialMessages: DirectMessage[];
  initialHasMore: boolean;
  initialPinned: PinnedMessage[];
  initialLastReadAt: string | null;
  peerLastReadAt: string | null;
  initialRoomId?: string | null;
  initialRooms?: RoomsBundle | null;
};

const TYPING_THROTTLE_MS = 1_800;
const TYPING_TTL_MS = 3_000;

export function DirectChat({
  conversationId: initialConversationId,
  peer,
  me,
  initialMessages,
  initialHasMore,
  initialPinned,
  initialLastReadAt,
  peerLastReadAt,
  initialRoomId = null,
  initialRooms = null,
}: DirectChatProps) {
  const router = useRouter();
  const isMobile = useIsMobile();
  const {
    startCall,
    joinCall,
    session: activeCallSession,
    incoming,
    callForConversation,
  } = useCall();
  const [conversationId, setConversationId] = useState(initialConversationId);
  const [rooms, setRooms] = useState<RoomsBundle | null>(initialRooms);
  const [activeRoomId, setActiveRoomId] = useState<string>(
    initialRoomId ?? initialRooms?.activeRoomId ?? "",
  );
  const [roomLoading, setRoomLoading] = useState(false);
  const roomSwitchSeqRef = useRef(0);
  const activeRoomIdRef = useRef(activeRoomId);
  const roomsRef = useRef(rooms);
  const openRoomByIdRef = useRef<((roomId: string) => Promise<void>) | null>(null);
  const [messages, setMessages] = useState<DirectMessage[]>(initialMessages);
  const [pending, setPending] = useState<PendingDirect[]>([]);
  const [pinned, setPinned] = useState<PinnedMessage[]>(initialPinned);
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [olderLoading, setOlderLoading] = useState(false);
  const [olderError, setOlderError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<DirectMessage | null>(null);
  const [editing, setEditing] = useState<DirectMessage | null>(null);
  const [attachment, setAttachment] = useState<DirectAttachmentDraft | null>(null);
  const [attachOpen, setAttachOpen] = useState(false);
  const [attachTab, setAttachTab] = useState<"images" | "gif">("images");
  const [attachError, setAttachError] = useState<string | null>(null);
  const [attachBusyLabel, setAttachBusyLabel] = useState<string | null>(null);
  const [composerError, setComposerError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [peerReadAt, setPeerReadAt] = useState(peerLastReadAt);
  const [connected, setConnected] = useState(false);
  const [peerOnline, setPeerOnline] = useState(false);
  const [typingUsers, setTypingUsers] = useState<
    Map<string, { name: string; at: number }>
  >(() => new Map());
  const [lightbox, setLightbox] = useState<ChatMessage | null>(null);
  const [activeActionsId, setActiveActionsId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ key: number; text: string } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileRoomsOpen, setMobileRoomsOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileQuery, setMobileQuery] = useState("");

  const activeRoom =
    rooms?.rooms.find((room) => room.id === activeRoomId) ?? rooms?.rooms[0] ?? null;
  const roomUi = activeRoom;
  const roomPaused = roomUi?.status === "paused";

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const conversationRef = useRef(conversationId);
  const meRef = useRef(me);
  const peerRef = useRef(peer);
  const attachOpenRef = useRef(attachOpen);
  const attachBusyRef = useRef(false);
  const messagesRef = useRef<DirectMessage[]>(initialMessages);
  const hasMoreRef = useRef(initialHasMore);
  const loadedOlderRef = useRef(false);
  const nearBottomRef = useRef(true);
  const totalRef = useRef(initialMessages.length);
  const prependGuardUntilRef = useRef(0);
  const scrollGateRef = useRef(0);
  const olderLoadingRef = useRef(false);
  const latestIsoRef = useRef<string | null>(
    initialMessages.at(-1)?.createdAt ?? null
  );
  const readTimerRef = useRef<number | null>(null);
  const channelRef = useRef<ReturnType<
    ReturnType<typeof supabaseBrowser>["channel"]
  > | null>(null);
  const subscribedRef = useRef(false);
  const typingSentAtRef = useRef(0);
  const sendingRef = useRef(false);
  const busyMutationsRef = useRef(0);
  const objectUrlsRef = useRef<Set<string>>(new Set());
  const syncingRef = useRef(false);
  const refreshingRef = useRef(false);
  const toastSeqRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    conversationRef.current = conversationId;
  }, [conversationId]);

  useEffect(() => {
    activeRoomIdRef.current = activeRoomId;
  }, [activeRoomId]);

  useEffect(() => {
    roomsRef.current = rooms;
  }, [rooms]);

  useEffect(() => {
    meRef.current = me;
  }, [me]);

  useEffect(() => {
    peerRef.current = peer;
  }, [peer]);

  useEffect(() => {
    attachOpenRef.current = attachOpen;
  }, [attachOpen]);

  useEffect(() => {
    messagesRef.current = messages;
    const last = messages.at(-1);
    if (!last) return;
    const lastMs = Date.parse(last.createdAt);
    const latestMs = latestIsoRef.current
      ? Date.parse(latestIsoRef.current)
      : NaN;
    if (!Number.isFinite(latestMs) || lastMs > latestMs) {
      latestIsoRef.current = last.createdAt;
    }
  }, [messages]);

  useEffect(() => {
    hasMoreRef.current = hasMore;
  }, [hasMore]);

  /* ---------------------------------------------------------------------- */
  /* Small helpers                                                          */
  /* ---------------------------------------------------------------------- */

  const showToast = useCallback((value: string) => {
    toastSeqRef.current += 1;
    setToast({ key: toastSeqRef.current, text: value });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToast(null);
    }, 2600);
  }, []);

  const startDirectCall = useCallback(
    async (callType: "voice" | "video") => {
      const result = await startCall({
        conversationId: conversationRef.current ?? conversationId,
        peerId: peer.id,
        callType,
      });
      if (!result.ok && result.error) showToast(result.error);
    },
    [conversationId, peer.id, showToast, startCall],
  );

  const trackUrl = useCallback((url: string) => {
    objectUrlsRef.current.add(url);
    return url;
  }, []);

  const revokeUrl = useCallback((url: string | null | undefined) => {
    if (!url) return;
    if (objectUrlsRef.current.delete(url)) URL.revokeObjectURL(url);
  }, []);

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  /* ---------------------------------------------------------------------- */
  /* Read receipts                                                          */
  /* ---------------------------------------------------------------------- */

  const scheduleRead = useCallback(() => {
    const id = conversationRef.current;
    if (!id) return;
    if (readTimerRef.current !== null) {
      window.clearTimeout(readTimerRef.current);
    }
    readTimerRef.current = window.setTimeout(() => {
      readTimerRef.current = null;
      if (document.visibilityState !== "visible") return;
      void markDirectConversationRead(id, activeRoomIdRef.current || null)
        .then(() => {
          window.dispatchEvent(new Event("ds:messages-read"));
        })
        .catch(() => {});
    }, 400);
  }, []);

  useEffect(() => {
    if (!conversationId) return;
    scheduleRead();
    return () => {
      if (readTimerRef.current === null) return;
      window.clearTimeout(readTimerRef.current);
      readTimerRef.current = null;
      const id = conversationRef.current;
      if (!id || document.visibilityState !== "visible") return;
      void markDirectConversationRead(id, activeRoomIdRef.current || null)
        .then(() => {
          window.dispatchEvent(new Event("ds:messages-read"));
        })
        .catch(() => {});
    };
  }, [conversationId, scheduleRead]);

  /* ---------------------------------------------------------------------- */
  /* Realtime sync, presence and typing                                     */
  /* ---------------------------------------------------------------------- */

  const applySnapshot = useCallback(
    (snapshot: Extract<RefreshDirectChatResult, { ok: true }>) => {
      const meId = meRef.current.id;
      const existingIds = new Set(messagesRef.current.map((item) => item.id));
      const incomingFromPeer = snapshot.messages.some(
        (item) =>
          !existingIds.has(item.id) &&
          item.senderId !== meId &&
          !item.deletedAt
      );

      setMessages((prev) => mergeDirectMessages(prev, snapshot.messages));
      setPinned(snapshot.pinned);
      setPeerReadAt((prev) => {
        if (!snapshot.peerLastReadAt) return prev;
        if (!prev) return snapshot.peerLastReadAt;
        return Date.parse(snapshot.peerLastReadAt) >= Date.parse(prev)
          ? snapshot.peerLastReadAt
          : prev;
      });
      if (!loadedOlderRef.current) {
        hasMoreRef.current = snapshot.hasMore;
        setHasMore(snapshot.hasMore);
      }
      if (incomingFromPeer && document.visibilityState === "visible") {
        scheduleRead();
      }
    },
    [scheduleRead]
  );

  const refreshNow = useCallback(async () => {
    const id = conversationRef.current;
    if (
      !id ||
      refreshingRef.current ||
      syncingRef.current ||
      sendingRef.current
    ) {
      return;
    }
    refreshingRef.current = true;
    try {
      const result = await refreshDirectChat(id, activeRoomIdRef.current || null);
      if (!result.ok) return;
      if (busyMutationsRef.current > 0 || sendingRef.current) return;
      applySnapshot(result);
    } catch {
      // A later reconnect, focus event, or poll will retry.
    } finally {
      refreshingRef.current = false;
    }
  }, [applySnapshot]);

  const syncNow = useCallback(async () => {
    const id = conversationRef.current;
    if (!id || syncingRef.current) return;
    syncingRef.current = true;
    try {
      const incoming = await syncDirectMessages(
        id,
        latestIsoRef.current,
        activeRoomIdRef.current || null,
      );
      if (incoming.length > 0 && busyMutationsRef.current === 0) {
        const meId = meRef.current.id;
        const existingIds = new Set(messagesRef.current.map((item) => item.id));
        const incomingFromPeer = incoming.some(
          (item) =>
            !existingIds.has(item.id) &&
            item.senderId !== meId &&
            !item.deletedAt
        );
        setMessages((prev) => mergeDirectMessages(prev, incoming));
        if (incomingFromPeer && document.visibilityState === "visible") {
          scheduleRead();
        }
      }
    } catch {
      // Reconnect, focus, or the poll retries later.
    } finally {
      syncingRef.current = false;
    }
  }, [scheduleRead]);

  const receive = useCallback(
    async (row: RealtimeDirectRow, mode: "insert" | "update" = "insert") => {
      if (activeRoomIdRef.current && row.room_id && row.room_id !== activeRoomIdRef.current) {
        return;
      }
      const { id: meId, name: meName } = meRef.current;
      const peerNow = peerRef.current;
      const senderName = row.sender_id === meId ? meName : peerNow.name;
      const exists = messagesRef.current.some((item) => item.id === row.id);

      const applyPinned = () => {
        setPinned((prev) => {
          if (row.deleted_at || !row.pinned_at) {
            return prev.some((item) => item.id === row.id)
              ? prev.filter((item) => item.id !== row.id)
              : prev;
          }
          const next = directPinnedFromRow(row, senderName);
          return prev.some((item) => item.id === row.id)
            ? prev.map((item) => (item.id === row.id ? next : item))
            : [next, ...prev];
        });
      };

      // Updates for messages outside the loaded history still settle pins.
      if (mode === "update" && !exists) {
        applyPinned();
        if (row.deleted_at) {
          setLightbox((prev) => (prev?.id === row.id ? null : prev));
        }
        return;
      }

      let attachmentUrl: string | null = null;
      if (!row.deleted_at && row.attachment_path) {
        if (isExternalChatMedia(row.attachment_path)) {
          attachmentUrl = row.attachment_path;
        } else {
          try {
            const { data } = await supabaseBrowser()
              .storage.from("chat")
              .createSignedUrl(row.attachment_path, 3600);
            attachmentUrl = data?.signedUrl ?? null;
          } catch {
            // The next refresh signs it.
          }
        }
      }

      let replyTo: ChatReplyPreview | null = null;
      if (!row.deleted_at && row.reply_to_id) {
        const local = messagesRef.current.find(
          (item) => item.id === row.reply_to_id
        );
        if (local) {
          replyTo = replyPreviewFromMessage(local);
        } else {
          try {
            const { data } = await supabaseBrowser()
              .from("messages")
              .select(
                "id, sender_id, body, attachment_path, attachment_mime, deleted_at"
              )
              .eq("id", row.reply_to_id)
              .maybeSingle();
            if (data) {
              const deleted = !!data.deleted_at;
              replyTo = {
                id: data.id as string,
                senderName: data.sender_id === meId ? meName : peerNow.name,
                body: deleted ? "" : (data.body as string),
                hasImage: !deleted && !!data.attachment_path,
                deleted,
                mediaMime: deleted
                  ? null
                  : ((data.attachment_mime as string | null) ?? null),
              };
            }
          } catch {
            // Reply previews are optional; the message still appears.
          }
        }
      }

      const message = directMessageFromRow(row, {
        meId,
        meName,
        peer: peerNow,
        attachmentUrl,
        replyTo,
      });

      setMessages((prev) => {
        const existing = prev.find((item) => item.id === message.id);
        const incoming =
          existing &&
          existing.reactions.length > 0 &&
          message.reactions.length === 0
            ? { ...message, reactions: existing.reactions }
            : message;
        return mergeDirectMessages(prev, [incoming]);
      });

      applyPinned();
      if (row.deleted_at) {
        setLightbox((prev) => (prev?.id === row.id ? null : prev));
      }
      if (
        mode === "insert" &&
        row.sender_id !== meId &&
        !row.deleted_at
      ) {
        scheduleRead();
      }
    },
    [scheduleRead]
  );

  const applyReactionRow = useCallback(
    (row: ReactionEventRow, add: boolean) => {
      const { id: meId, name: meName } = meRef.current;
      const name = row.user_id === meId ? meName : peerRef.current.name;
      setMessages((prev) =>
        prev.map((item) =>
          item.id === row.message_id
            ? applyDirectReaction(
                item,
                row.user_id,
                name,
                row.emoji,
                add,
                meId
              )
            : item
        )
      );
    },
    []
  );

  const broadcastTyping = useCallback(() => {
    const channel = channelRef.current;
    if (!channel || !subscribedRef.current) return;
    const stamp = Date.now();
    if (stamp - typingSentAtRef.current < TYPING_THROTTLE_MS) return;
    typingSentAtRef.current = stamp;
    const { id, name } = meRef.current;
    void channel.send({
      type: "broadcast",
      event: "typing",
      payload: { userId: id, name, typing: true },
    });
  }, []);

  const stopTyping = useCallback(() => {
    typingSentAtRef.current = 0;
    const channel = channelRef.current;
    if (!channel || !subscribedRef.current) return;
    const { id, name } = meRef.current;
    void channel.send({
      type: "broadcast",
      event: "typing",
      payload: { userId: id, name, typing: false },
    });
  }, []);

  useEffect(() => {
    if (!conversationId) return;
    const sb = supabaseBrowser();
    const channel = sb
      .channel(`dm:${conversationId}`, {
        config: { presence: { key: meRef.current.id } },
      })
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          void receive(payload.new as RealtimeDirectRow);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          void receive(payload.new as RealtimeDirectRow, "update");
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "message_reactions",
        },
        (payload) => {
          applyReactionRow(payload.new as ReactionEventRow, true);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "message_reactions",
        },
        (payload) => {
          applyReactionRow(payload.old as ReactionEventRow, false);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "conversation_reads",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const row = payload.new as {
            user_id?: string;
            last_read_at?: string;
          };
          if (!row?.user_id || !row.last_read_at) return;
          if (row.user_id !== meRef.current.id) setPeerReadAt(row.last_read_at);
        }
      )
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState() as Record<
          string,
          Array<{ user_id?: string }>
        >;
        let peerThere = false;
        for (const entries of Object.values(state)) {
          for (const entry of entries) {
            if (entry.user_id === peerRef.current.id) peerThere = true;
          }
        }
        setPeerOnline(peerThere);
        if (!peerThere) {
          setTypingUsers((prev) => (prev.size === 0 ? prev : new Map()));
        }
      })
      .on("broadcast", { event: "typing" }, (event) => {
        const payload = event.payload as {
          userId?: string;
          name?: string;
          typing?: boolean;
        };
        if (!payload.userId || payload.userId === meRef.current.id) return;
        if (payload.userId !== peerRef.current.id) return;
        setTypingUsers((prev) => {
          const next = new Map(prev);
          if (payload.typing) {
            next.set(payload.userId as string, {
              name: payload.name || peerRef.current.name,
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
        setConnected(live);
        subscribedRef.current = live;
        channelRef.current = live ? channel : null;
        if (live) {
          const { id, name } = meRef.current;
          void channel.track({ user_id: id, name });
          void refreshNow();
        }
      });

    return () => {
      subscribedRef.current = false;
      channelRef.current = null;
      void sb.removeChannel(channel);
    };
  }, [applyReactionRow, conversationId, receive, refreshNow]);

  // Polling fallback; while connected it refreshes the recent page and pins.
  useEffect(() => {
    if (!conversationId) return;
    const id = window.setInterval(
      () => {
        if (document.visibilityState !== "visible") return;
        if (connected) void refreshNow();
        else void syncNow();
      },
      connected ? 30_000 : 15_000
    );
    return () => window.clearInterval(id);
  }, [connected, conversationId, refreshNow, syncNow]);

  useEffect(() => {
    if (!conversationId) return;
    let timer: number | null = null;
    let attempts = 0;
    const run = () => {
      attempts += 1;
      void refreshNow();
      if (attempts < 3) timer = window.setTimeout(run, 600);
    };
    const onCallEnded = () => {
      if (timer !== null) window.clearTimeout(timer);
      attempts = 0;
      timer = window.setTimeout(run, 350);
    };
    window.addEventListener("ds:call-ended", onCallEnded);
    return () => {
      if (timer !== null) window.clearTimeout(timer);
      window.removeEventListener("ds:call-ended", onCallEnded);
    };
  }, [conversationId, refreshNow]);

  useEffect(() => {
    if (!conversationId) return;
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      scheduleRead();
      if (connected) void refreshNow();
      else void syncNow();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [connected, conversationId, refreshNow, scheduleRead, syncNow]);

  // Expire a typing indicator if the stop event never arrives.
  useEffect(() => {
    const id = window.setInterval(() => {
      setTypingUsers((prev) => {
        if (prev.size === 0) return prev;
        const stamp = Date.now();
        let changed = false;
        const next = new Map(prev);
        for (const [userId, entry] of next) {
          if (stamp - entry.at > TYPING_TTL_MS) {
            next.delete(userId);
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 1_000);
    return () => window.clearInterval(id);
  }, []);

  /* ---------------------------------------------------------------------- */
  /* Scrolling and older history                                            */
  /* ---------------------------------------------------------------------- */

  const scrollToBottom = useCallback((smooth = false) => {
    const element = scrollRef.current;
    if (!element) return;
    element.scrollTo({
      top: element.scrollHeight,
      behavior: smooth ? "smooth" : "auto",
    });
    nearBottomRef.current = true;
  }, []);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    element.scrollTop = element.scrollHeight;
    nearBottomRef.current = true;
  }, [conversationId]);

  useEffect(() => {
    const total = messages.length + pending.length;
    const previous = totalRef.current;
    totalRef.current = total;
    if (total <= previous) return;
    if (Date.now() < prependGuardUntilRef.current) return;
    const latest = messages.at(-1);
    const own = pending.length > 0 || latest?.senderId === me.id;
    if (own || nearBottomRef.current) scrollToBottom(true);
  }, [me.id, messages, pending, scrollToBottom]);

  const loadOlder = useCallback(async () => {
    if (olderLoadingRef.current || !hasMoreRef.current) return;
    const list = messagesRef.current;
    const id = conversationRef.current;
    if (list.length === 0 || !id) return;
    const oldest = list[0];
    olderLoadingRef.current = true;
    setOlderLoading(true);
    setOlderError(null);
    const element = scrollRef.current;
    const previousHeight = element?.scrollHeight ?? 0;
    const previousTop = element?.scrollTop ?? 0;

    try {
      const result = await loadOlderDirectMessagesAction(
        id,
        {
          createdAt: oldest.createdAt,
          id: oldest.id,
        },
        activeRoomIdRef.current || null,
      );
      if (!result.ok) {
        setOlderError(result.error);
        return;
      }
      loadedOlderRef.current = true;
      hasMoreRef.current = result.hasMore;
      setHasMore(result.hasMore);
      const knownIds = new Set(messagesRef.current.map((item) => item.id));
      const additions = result.messages.filter(
        (item) => !knownIds.has(item.id)
      );
      if (additions.length > 0) {
        prependGuardUntilRef.current = Date.now() + 250;
        setMessages((prev) => {
          const ids = new Set(prev.map((item) => item.id));
          const fresh = additions.filter((item) => !ids.has(item.id));
          return fresh.length > 0
            ? sortDirectMessages([...prev, ...fresh])
            : prev;
        });
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            const node = scrollRef.current;
            if (!node) return;
            node.scrollTop =
              node.scrollHeight - previousHeight + previousTop;
            scrollGateRef.current = Date.now() + 250;
          });
        });
      }
    } catch {
      setOlderError("Could not load older messages.");
    } finally {
      olderLoadingRef.current = false;
      setOlderLoading(false);
      scrollGateRef.current = Math.max(
        scrollGateRef.current,
        Date.now() + 250
      );
    }
  }, []);

  const handleScroll = useCallback(() => {
    const element = scrollRef.current;
    if (!element) return;
    const distance =
      element.scrollHeight - element.scrollTop - element.clientHeight;
    nearBottomRef.current = distance < 100;
    if (olderError || !hasMoreRef.current) return;
    if (
      element.scrollTop < 120 &&
      distance > 400 &&
      Date.now() >= scrollGateRef.current
    ) {
      void loadOlder();
    }
  }, [loadOlder, olderError]);

  /* ---------------------------------------------------------------------- */
  /* Composer state and actions                                             */
  /* ---------------------------------------------------------------------- */

  const clearAttachment = useCallback(() => {
    setAttachment((prev) => {
      if (prev?.previewUrl) revokeUrl(prev.previewUrl);
      return null;
    });
    setAttachError(null);
    window.requestAnimationFrame(() => textareaRef.current?.focus());
  }, [revokeUrl]);

  const applyPickedFile = useCallback(
    (kind: AttachFileKind, file: File, fromSheet: boolean) => {
      const validation = validateDirectAttachment(kind, file);
      if (!validation.ok) {
        if (fromSheet) setAttachError(validation.error);
        else setComposerError(validation.error);
        return;
      }
      const previewUrl =
        validation.kind === "pdf"
          ? null
          : trackUrl(URL.createObjectURL(validation.file));
      const draft: DirectAttachmentDraft = {
        kind: validation.kind,
        file: validation.file,
        mime: validation.mime,
        filename: validation.filename,
        previewUrl,
        bytes: validation.file.size,
      };
      setAttachment((prev) => {
        if (prev?.previewUrl) revokeUrl(prev.previewUrl);
        return draft;
      });
      setComposerError(null);
      if (fromSheet) {
        setAttachError(null);
        setAttachOpen(false);
      }
      window.requestAnimationFrame(() => textareaRef.current?.focus());
    },
    [revokeUrl, trackUrl]
  );

  /** A GIF or sticker from the picker is a reference, not an upload. */
  const handlePickGiphy = useCallback(
    async (media: GiphyMedia) => {
      if (attachBusyRef.current) return;
      if (roomPaused) {
        setAttachError("This room is paused. Resume it before sending.");
        return;
      }
      attachBusyRef.current = true;
      setAttachBusyLabel("Sending…");
      setAttachError(null);
      try {
        // A fresh conversation only exists after its first message is sent.
        let activeId = conversationRef.current;
        if (!activeId) {
          try {
            const started = await startDirectConversation(peerRef.current.id);
            if (!started.ok) {
              setAttachError(started.error);
              return;
            }
            activeId = started.conversationId;
            conversationRef.current = activeId;
            setConversationId(activeId);
          } catch {
            setAttachError("Could not start this conversation. Try again.");
            return;
          }
        }
        const result = await sendDirectMessage({
          conversationId: activeId,
          roomId: activeRoomIdRef.current || null,
          body: "",
          giphy: {
            id: media.id,
            url: media.url,
            surface: media.surface,
            width: media.width,
            height: media.height,
          },
        });
        if (!result.ok) {
          setAttachError(result.error);
          return;
        }
        setMessages((prev) => mergeDirectMessages(prev, [result.message]));
        setAttachOpen(false);
        setAttachError(null);
        router.refresh();
        window.requestAnimationFrame(() => textareaRef.current?.focus());
      } catch {
        setAttachError("Could not send that GIF. Try again.");
      } finally {
        attachBusyRef.current = false;
        setAttachBusyLabel(null);
      }
    },
    [roomPaused, router, textareaRef],
  );

  const handlePickFile = useCallback(
    (kind: AttachFileKind, file: File) => {
      setAttachError(null);
      applyPickedFile(kind, file, true);
    },
    [applyPickedFile]
  );

  const handlePasteImage = useCallback(
    (file: File) => {
      applyPickedFile(file.type === "image/gif" ? "gif" : "image", file, false);
    },
    [applyPickedFile]
  );

  const handleSheetEmoji = useCallback((emoji: string) => {
    setText((prev) => (prev + emoji).slice(0, CHAT_MAX_BODY));
    setComposerError(null);
    setAttachError(null);
    setAttachOpen(false);
    window.requestAnimationFrame(() => textareaRef.current?.focus());
  }, []);

  const openAttach = useCallback(() => {
    if (editing || sendingRef.current) return;
    setAttachError(null);
    setAttachTab("images");
    setAttachOpen(true);
  }, [editing]);

  const closeAttach = useCallback(() => {
    setAttachOpen(false);
    setAttachError(null);
  }, []);

  const handleTextChange = useCallback(
    (value: string) => {
      setText(value);
      if (composerError) setComposerError(null);
      if (editing) return;
      if (value.trim().length > 0) broadcastTyping();
      else stopTyping();
    },
    [broadcastTyping, composerError, editing, stopTyping]
  );

  const startReply = useCallback(
    (raw: ChatMessage) => {
      if (raw.deletedAt) return;
      setReplyTo(raw as DirectMessage);
      if (editing) {
        setEditing(null);
        setText("");
      }
      setComposerError(null);
      window.requestAnimationFrame(() => textareaRef.current?.focus());
    },
    [editing]
  );

  const cancelReply = useCallback(() => {
    setReplyTo(null);
    window.requestAnimationFrame(() => textareaRef.current?.focus());
  }, []);

  const startEdit = useCallback(
    (raw: ChatMessage) => {
      if (!raw.canEdit || raw.deletedAt || raw.kind !== "text") return;
      const message = raw as DirectMessage;
      setEditing(message);
      setReplyTo(null);
      setComposerError(null);
      setText(message.body);
      clearAttachment();
    },
    [clearAttachment]
  );

  const cancelEdit = useCallback(() => {
    setEditing(null);
    setText("");
    setComposerError(null);
  }, []);

  const editLast = useCallback(() => {
    const own = [...messagesRef.current]
      .reverse()
      .find(
        (item) =>
          item.senderId === meRef.current.id &&
          item.canEdit &&
          !item.deletedAt &&
          item.kind === "text"
      );
    if (own) startEdit(own);
  }, [startEdit]);

  const handleEscape = useCallback(() => {
    if (attachOpenRef.current) {
      setAttachOpen(false);
      setAttachError(null);
      return;
    }
    if (lightbox) return;
    if (editing) {
      cancelEdit();
      return;
    }
    if (replyTo) {
      setReplyTo(null);
      return;
    }
    if (activeActionsId) setActiveActionsId(null);
  }, [activeActionsId, cancelEdit, editing, lightbox, replyTo]);

  const handleSend = useCallback(async () => {
    if (sendingRef.current) return;
    if (roomPaused) {
      setComposerError("This room is paused. Resume it before sending.");
      return;
    }
    const body = text.trim();

    if (editing) {
      if (!body) return;
      if (body.length > CHAT_MAX_BODY) {
        setComposerError(
          `Messages are limited to ${CHAT_MAX_BODY.toLocaleString()} characters.`
        );
        return;
      }
      stopTyping();
      sendingRef.current = true;
      setSending(true);
      setComposerError(null);
      try {
        const result = await editChatMessage(editing.id, body);
        if (!result.ok) {
          setComposerError(result.error);
          return;
        }
        const editedAt = result.editedAt ?? new Date().toISOString();
        setMessages((prev) =>
          prev.map((item) => {
            if (item.id === editing.id) {
              return { ...item, body, editedAt };
            }
            if (item.replyToId === editing.id && item.replyTo) {
              return {
                ...item,
                replyTo: { ...item.replyTo, body, deleted: false },
              };
            }
            return item;
          })
        );
        setPinned((prev) =>
          prev.map((item) =>
            item.id === editing.id ? { ...item, body } : item
          )
        );
        setEditing(null);
        setText("");
        window.requestAnimationFrame(() => textareaRef.current?.focus());
      } catch {
        setComposerError("Could not save your edit. Try again.");
      } finally {
        sendingRef.current = false;
        setSending(false);
      }
      return;
    }

    const staged = attachment;
    const reply = replyTo;
    if (!body && !staged) return;
    if (body.length > CHAT_MAX_BODY) {
      setComposerError(
        `Messages are limited to ${CHAT_MAX_BODY.toLocaleString()} characters.`
      );
      return;
    }

    sendingRef.current = true;
    setSending(true);
    setComposerError(null);

    let activeId = conversationRef.current;
    if (!activeId) {
      try {
        const started = await startDirectConversation(peerRef.current.id);
        if (!started.ok) {
          setComposerError(started.error);
          return;
        }
        activeId = started.conversationId;
        conversationRef.current = activeId;
        setConversationId(activeId);
      } catch {
        setComposerError("Could not start this conversation. Try again.");
        return;
      } finally {
        if (!activeId) {
          sendingRef.current = false;
          setSending(false);
        }
      }
    }
    if (!activeId) return;

    const tempId = `pending-${newId()}`;
    const replyId = reply && !reply.deletedAt ? reply.id : null;
    const originalText = text;
    const pendingReply: DirectReplyPreview | null = reply
      ? {
          author: reply.senderId === me.id ? "You" : reply.senderName,
          text: replySnippet(replyPreviewFromMessage(reply)),
        }
      : null;

    setPending((prev) => [
      ...prev,
      {
        id: tempId,
        kind: staged?.kind ?? "text",
        body,
        createdAt: new Date().toISOString(),
        previewUrl: staged?.previewUrl ?? null,
        filename: staged?.filename ?? null,
        bytes: staged?.bytes ?? null,
        replyTo: pendingReply,
      },
    ]);
    setText("");
    setReplyTo(null);
    setAttachment(null);
    stopTyping();

    let uploadedPath: string | null = null;
    try {
      let attachmentInput: DirectAttachmentInput | null = null;
      if (staged) {
        const ext =
          staged.mime === "image/jpeg"
            ? "jpg"
            : staged.mime === "application/pdf"
              ? "pdf"
              : staged.mime.split("/")[1];
        const path = `${activeId}/${me.id}/${newId()}.${ext}`;
        const sb = supabaseBrowser();
        const { error: uploadError } = await sb.storage
          .from("chat")
          .upload(path, staged.file, {
            contentType: staged.mime,
            cacheControl: "3600",
            upsert: false,
          });
        if (uploadError) {
          throw new Error(
            directUploadErrorMessage(uploadError.message, staged.kind)
          );
        }
        uploadedPath = path;
        let width: number | null = null;
        let height: number | null = null;
        if (staged.kind !== "pdf") {
          const size = await imageSize(staged.file);
          width = size.width;
          height = size.height;
        }
        attachmentInput = {
          kind: staged.kind,
          path,
          mime: staged.mime,
          bytes: staged.bytes,
          width,
          height,
          filename: staged.filename,
        };
      }

      const result = await sendDirectMessage({
        conversationId: activeId,
        roomId: activeRoomIdRef.current || null,
        body,
        replyToId: replyId,
        attachment: attachmentInput,
      });
      if (!result.ok) throw new Error(result.error);

      setPending((prev) => prev.filter((item) => item.id !== tempId));
      revokeUrl(staged?.previewUrl ?? null);
      setMessages((prev) => mergeDirectMessages(prev, [result.message]));
      router.refresh();
      window.requestAnimationFrame(() => textareaRef.current?.focus());
    } catch (cause) {
      if (uploadedPath) {
        void supabaseBrowser()
          .storage.from("chat")
          .remove([uploadedPath])
          .catch(() => {});
      }
      setPending((prev) => prev.filter((item) => item.id !== tempId));
      setText((current) =>
        current.trim().length > 0 ? current : originalText
      );
      setReplyTo((current) => current ?? reply);
      if (staged) setAttachment((current) => current ?? staged);
      setComposerError(
        cause instanceof Error && cause.message
          ? cause.message
          : "Could not send your message."
      );
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }, [attachment, editing, me.id, replyTo, revokeUrl, roomPaused, router, stopTyping, text]);

  /* ---------------------------------------------------------------------- */
  /* Message actions                                                        */
  /* ---------------------------------------------------------------------- */

  const handleReact = useCallback(
    async (raw: ChatMessage, emoji: string) => {
      if (raw.deletedAt) return;
      if (roomUi?.status === "paused") {
        showToast("This room is paused. Reactions are off until it resumes.");
        return;
      }
      const current = messagesRef.current.find((item) => item.id === raw.id);
      if (!current) return;
      const { id: meId, name: meName } = meRef.current;
      const mine = current.reactions.some(
        (group) =>
          group.emoji === emoji &&
          group.users.some((user) => user.id === meId)
      );
      const add = !mine;

      busyMutationsRef.current += 1;
      setMessages((prev) =>
        prev.map((item) =>
          item.id === current.id
            ? applyDirectReaction(item, meId, meName, emoji, add, meId)
            : item
        )
      );

      try {
        const result = await toggleChatReaction(current.id, emoji);
        if (!result.ok) {
          setMessages((prev) =>
            prev.map((item) =>
              item.id === current.id
                ? applyDirectReaction(item, meId, meName, emoji, !add, meId)
                : item
            )
          );
          showToast(result.error);
          return;
        }
        if (result.added !== add) {
          setMessages((prev) =>
            prev.map((item) =>
              item.id === current.id
                ? applyDirectReaction(
                    item,
                    meId,
                    meName,
                    emoji,
                    result.added,
                    meId
                  )
                : item
            )
          );
        }
      } catch {
        setMessages((prev) =>
          prev.map((item) =>
            item.id === current.id
              ? applyDirectReaction(item, meId, meName, emoji, !add, meId)
              : item
          )
        );
        showToast("Could not update that reaction. Try again.");
      } finally {
        busyMutationsRef.current = Math.max(0, busyMutationsRef.current - 1);
      }
    },
    [roomUi?.status, showToast]
  );

  const handlePin = useCallback(
    async (raw: ChatMessage) => {
      if (raw.deletedAt) return;
      const message = raw as DirectMessage;
      const wasPinned = !!message.pinnedAt;
      const optimisticAt = wasPinned ? null : new Date().toISOString();
      const previousPinned = pinned;

      busyMutationsRef.current += 1;
      setMessages((prev) =>
        prev.map((item) =>
          item.id === message.id
            ? {
                ...item,
                pinnedAt: optimisticAt,
                pinnedBy: wasPinned ? null : meRef.current.id,
              }
            : item
        )
      );
      setPinned((prev) =>
        wasPinned
          ? prev.filter((item) => item.id !== message.id)
          : [
              directToPinned({ ...message, pinnedAt: optimisticAt }),
              ...prev.filter((item) => item.id !== message.id),
            ]
      );

      const rollback = () => {
        setMessages((prev) =>
          prev.map((item) =>
            item.id === message.id
              ? {
                  ...item,
                  pinnedAt: message.pinnedAt,
                  pinnedBy: message.pinnedBy,
                }
              : item
          )
        );
        setPinned(previousPinned);
      };

      try {
        const result = await pinChatMessage(message.id, !wasPinned);
        if (!result.ok) {
          rollback();
          showToast(result.error);
          return;
        }
        const finalPinnedAt = wasPinned
          ? null
          : (result.pinnedAt ?? optimisticAt);
        setMessages((prev) =>
          prev.map((item) =>
            item.id === message.id
              ? {
                  ...item,
                  pinnedAt: finalPinnedAt,
                  pinnedBy: wasPinned ? null : meRef.current.id,
                }
              : item
          )
        );
        if (wasPinned) {
          setPinned((prev) => prev.filter((item) => item.id !== message.id));
        }
      } catch {
        rollback();
        showToast("Could not update the pin. Try again.");
      } finally {
        busyMutationsRef.current = Math.max(0, busyMutationsRef.current - 1);
      }
    },
    [pinned, showToast]
  );

  const handleDeleted = useCallback((id: string) => {
    setMessages((prev) => {
      let changed = false;
      const next = prev.map((item) => {
        if (item.id === id && !item.deletedAt) {
          changed = true;
          return directAsDeleted(item);
        }
        if (
          item.replyToId === id &&
          item.replyTo &&
          !item.replyTo.deleted
        ) {
          changed = true;
          return {
            ...item,
            replyTo: {
              ...item.replyTo,
              body: "",
              hasImage: false,
              deleted: true,
              mediaMime: null,
            },
          };
        }
        return item;
      });
      return changed ? next : prev;
    });
    setPinned((prev) =>
      prev.some((item) => item.id === id)
        ? prev.filter((item) => item.id !== id)
        : prev
    );
    setLightbox((prev) => (prev?.id === id ? null : prev));
  }, []);

  const openLightbox = useCallback((message: ChatMessage) => {
    if (!message.attachmentUrl || message.attachmentMime === "application/pdf") {
      return;
    }
    setLightbox(message);
  }, []);

  const jumpToMessage = useCallback(
    (messageId: string) => {
      setPinnedOpen(false);
      window.requestAnimationFrame(() => {
        const node = document.getElementById(`message-${messageId}`);
        if (node) {
          node.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }
        showToast("That message isn’t in the loaded history yet.");
      });
    },
    [showToast]
  );

  /* ---------------------------------------------------------------------- */
  /* Derived values                                                         */
  /* ---------------------------------------------------------------------- */

  const openRoomById = useCallback(
    async (roomId: string) => {
      const id = conversationRef.current;
      if (!id || !roomId) return;
      const seq = ++roomSwitchSeqRef.current;
      activeRoomIdRef.current = roomId;
      setActiveRoomId(roomId);
      setRoomLoading(true);
      setPending([]);
      setText("");
      setReplyTo(null);
      setEditing(null);
      setAttachment(null);
      setComposerError(null);
      setOlderError(null);
      window.history.replaceState(
        null,
        "",
        `/messages/dm/${encodeURIComponent(peerRef.current.username ?? peerRef.current.id)}?room=${encodeURIComponent(roomId)}`,
      );
      try {
        const [opened, selected] = await Promise.all([
          openDirectThreadAction(peerRef.current.id, roomId),
          selectChatRoomAction({ parentType: "conversation", parentId: id, roomId }),
        ]);
        if (seq !== roomSwitchSeqRef.current) return;
        setRoomLoading(false);
        if (!opened.ok) {
          showToast(opened.error);
          if (selected.ok) {
            setRooms(selected.bundle);
            roomsRef.current = selected.bundle;
            const fallback = selected.roomId || selected.bundle.rooms[0]?.id;
            if (fallback && fallback !== roomId) {
              activeRoomIdRef.current = fallback;
              setActiveRoomId(fallback);
              window.setTimeout(() => {
                void openRoomByIdRef.current?.(fallback);
              }, 0);
            }
          }
          return;
        }
        const thread = opened.thread;
        setMessages(thread.messages);
        messagesRef.current = thread.messages;
        setPinned(thread.pinned);
        setHasMore(thread.hasMore);
        hasMoreRef.current = thread.hasMore;
        setPeerReadAt(thread.peerLastReadAt);
        latestIsoRef.current = thread.messages.at(-1)?.createdAt ?? null;
        totalRef.current = thread.messages.length;
        olderLoadingRef.current = false;
        setOlderLoading(false);
        setOlderError(null);
        setActiveActionsId(null);
        setLightbox(null);
        loadedOlderRef.current = false;
        nearBottomRef.current = true;
        if (selected.ok) {
          setRooms(selected.bundle);
          roomsRef.current = selected.bundle;
        } else if (thread.rooms) {
          setRooms(thread.rooms);
          roomsRef.current = thread.rooms;
        }
        window.requestAnimationFrame(() => {
          const node = scrollRef.current;
          if (node) node.scrollTop = node.scrollHeight;
          if (!isMobile) textareaRef.current?.focus();
        });
      } catch {
        if (seq !== roomSwitchSeqRef.current) return;
        setRoomLoading(false);
        showToast("Could not open that room. Try again.");
      }
    },
    [isMobile, showToast],
  );

  useEffect(() => {
    openRoomByIdRef.current = openRoomById;
  }, [openRoomById]);

  const handleSelectRoom = useCallback(
    (roomId: string) => {
      if (!roomId || roomId === activeRoomIdRef.current) return;
      void openRoomById(roomId);
    },
    [openRoomById],
  );

  const handleRoomsBundle = useCallback(
    (next: RoomsBundle, opts?: { openRoomId?: string; deletedRoomId?: string }) => {
      const previousBundle = roomsRef.current;
      const current = activeRoomIdRef.current;
      const previous = previousBundle?.rooms.find((room) => room.id === current);
      roomsRef.current = next;
      setRooms(next);
      if (opts?.openRoomId) {
        if (opts.openRoomId !== activeRoomIdRef.current) void openRoomById(opts.openRoomId);
        return;
      }
      if (current && !next.rooms.some((room) => room.id === current)) {
        const target =
          next.activeRoomId && next.rooms.some((room) => room.id === next.activeRoomId)
            ? next.activeRoomId
            : next.rooms.find((room) => room.isMain)?.id ?? next.rooms[0]?.id;
        if (target && target !== current) {
          showToast(
            opts?.deletedRoomId === current || previous
              ? `${previous ? roomLabel(previous) : "This room"} is no longer available. Moved to Main.`
              : "Moved to Main room.",
          );
          void openRoomById(target);
        }
      }
    },
    [openRoomById, showToast],
  );

  useEffect(() => {
    if (!activeRoomId) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("room") !== activeRoomId) {
      window.history.replaceState(
        null,
        "",
        `/messages/dm/${encodeURIComponent(peer.username ?? peer.id)}?room=${encodeURIComponent(activeRoomId)}`,
      );
    }
  }, [activeRoomId, peer.username, peer.id]);

  const typingNames = useMemo(
    () =>
      Array.from(typingUsers.values())
        .map((entry) => entry.name)
        .filter(Boolean),
    [typingUsers]
  );

  const lastOwnId = useMemo(() => {
    let best: DirectMessage | null = null;
    for (const message of messages) {
      if (message.senderId !== me.id || message.deletedAt) continue;
      if (!best || Date.parse(message.createdAt) >= Date.parse(best.createdAt)) {
        best = message;
      }
    }
    return best?.id ?? null;
  }, [me.id, messages]);

  const seenLabel = useMemo(() => {
    if (!lastOwnId || !peerReadAt) return null;
    const own = messages.find((item) => item.id === lastOwnId);
    if (!own) return null;
    return Date.parse(peerReadAt) >= Date.parse(own.createdAt) ? "Seen" : null;
  }, [lastOwnId, messages, peerReadAt]);

  const replyingToPreview = useMemo<DirectReplyPreview | null>(
    () =>
      replyTo
        ? {
            author: replyTo.senderId === me.id ? "You" : replyTo.senderName,
            text: replySnippet(replyPreviewFromMessage(replyTo)),
          }
        : null,
    [me.id, replyTo]
  );

  const unreadAfter = initialLastReadAt;
  const timeline = useMemo(
    () => buildTimeline(messages, me.id, unreadAfter),
    [me.id, messages, unreadAfter]
  );

  const canSend =
    !sending &&
    text.length <= CHAT_MAX_BODY &&
    (editing
      ? text.trim().length > 0
      : text.trim().length > 0 || !!attachment);

  const profileHref = peer.username ? profilePath(peer.username) : null;
  const statusLine = peer.username ? `@${peer.username}` : "Direct message";
  const ongoingCall = callForConversation(conversationId);
  const showOngoingCall =
    ongoingCall &&
    ongoingCall.id !== activeCallSession?.id &&
    incoming?.id !== ongoingCall.id;

  const mobileMessages = useMemo<ChatMsg[]>(() => {
    const persisted = messages.map((message) => {
      const own = message.senderId === me.id;
      const deleted = Boolean(message.deletedAt);
      const filename =
        message.meta && typeof message.meta.filename === "string"
          ? message.meta.filename
          : null;
      return {
        id: message.id,
        own,
        name: own ? "You" : message.senderName || peer.name,
        avatar: message.senderAvatarUrl ?? peer.avatarUrl ?? "",
        text: deleted ? "Message deleted" : message.body,
        time: chatMessageTime(message.createdAt),
        kind: message.kind as ChatMsg["kind"],
        attachmentUrl: deleted ? null : message.attachmentUrl,
        attachmentMime: deleted ? null : message.attachmentMime,
        filename,
        createdAt: message.createdAt,
        pending: false,
        meta: message.meta,
        conversationId: message.conversationId,
        peerId: peer.id,
        senderId: message.senderId,
        reactions: deleted ? [] : message.reactions,
        canDelete: !deleted && message.canDelete,
        canEdit: !deleted && message.canEdit,
        deletedAt: message.deletedAt,
        editedAt: message.editedAt,
        pinnedAt: message.pinnedAt,
        replyToId: message.replyToId,
        roomId: message.roomId ?? null,
        replyTo: message.replyTo
          ? `${message.replyTo.senderName}: ${replySnippet(message.replyTo)}`
          : undefined,
      } satisfies ChatMsg;
    });
    const pendingMessages = pending.map((item) => ({
      id: item.id,
      own: true,
      name: "You",
      avatar: "",
      text: item.body,
      time: chatMessageTime(item.createdAt),
      kind: (item.kind === "call" || item.kind === "system"
        ? "text"
        : item.kind) as ChatMsg["kind"],
      attachmentUrl: item.previewUrl,
      attachmentMime: null,
      filename: item.filename,
      createdAt: item.createdAt,
      pending: true,
      senderId: me.id,
      peerId: peer.id,
      roomId: activeRoomId || null,
      replyTo: item.replyTo
        ? `${item.replyTo.author}: ${item.replyTo.text}`
        : undefined,
    } satisfies ChatMsg));
    return [...persisted, ...pendingMessages];
  }, [
    activeRoomId,
    me.id,
    messages,
    peer.avatarUrl,
    peer.id,
    peer.name,
    pending,
  ]);

  const mobileSeen = useCallback(
    (message: ChatMsg) => {
      if (!peerReadAt || !message.createdAt) return false;
      return Date.parse(peerReadAt) >= Date.parse(message.createdAt);
    },
    [peerReadAt],
  );

  const visibleMobileMessages = useMemo(() => {
    const needle = mobileQuery.trim().toLowerCase();
    if (!needle) return mobileMessages;
    return mobileMessages.filter((message) => {
      if (message.deletedAt) return false;
      return [message.text, message.filename ?? "", message.name].some((value) =>
        value.toLowerCase().includes(needle),
      );
    });
  }, [mobileMessages, mobileQuery]);

  useMobileStickyBottom(
    scrollRef,
    isMobile ? `${conversationId ?? "new"}:${activeRoomId}` : null,
  );

  const handleMobileDelete = useCallback(
    async (message: ChatMsg) => {
      const result = await deleteChatMessage(message.id);
      if (!result.ok) {
        showToast(result.error);
        throw new Error(result.error);
      }
      handleDeleted(message.id);
    },
    [handleDeleted, showToast],
  );

  if (isMobile) {
    return (
      <MobileChatScreen signalConversation={false}>
        <MobileChatHeader
          title={peer.name}
          subtitle={statusLine}
          avatarName={peer.name}
          avatarUrl={peer.avatarUrl}
          online={peerOnline}
          backHref="/messages"
          backLabel="Back to messages"
          onCall={() => void startDirectCall("voice")}
          callLabel={`Voice call ${peer.name}`}
          onVideo={() => void startDirectCall("video")}
          videoLabel={`Video call ${peer.name}`}
          menuOpen={menuOpen}
          onToggleMenu={() => setMenuOpen((open) => !open)}
          onCloseMenu={() => setMenuOpen(false)}
          menuLabel="Conversation menu"
          menu={
            <>
              <MobileMenuItem
                label="Search in conversation"
                icon={<Search size={17} aria-hidden />}
                onClick={() => {
                  setMenuOpen(false);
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
                label={pinnedOpen ? "Hide pinned messages" : "Pinned messages"}
                icon={<Pin size={17} aria-hidden />}
                onClick={() => {
                  setMenuOpen(false);
                  setPinnedOpen((open) => !open);
                }}
              />
              {profileHref ? (
                <MobileMenuItem
                  label="View profile"
                  icon={<UserRound size={17} aria-hidden />}
                  onClick={() => {
                    setMenuOpen(false);
                    router.push(profileHref);
                  }}
                />
              ) : null}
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

        {rooms ? (
          <MobileRoomsBar
            room={activeRoom}
            unread={otherRoomsUnread(rooms, activeRoomId || activeRoom?.id || null)}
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

        {pinnedOpen ? (
          <div className="mchat-pin-panel">
            <PinnedPanel
              pinned={pinned}
              onClose={() => setPinnedOpen(false)}
              onJump={jumpToMessage}
              emptyHint="No pinned messages yet. Pin a message from its action menu and it will stay here."
            />
          </div>
        ) : null}

        <div className="mchat-body">
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="mchat-scroll"
            aria-label={`Messages with ${peer.name}`}
          >
            <div className="mchat-thread">
              {olderLoading ? (
                <p role="status" aria-live="polite" className="mchat-older-status">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                  Loading older messages…
                </p>
              ) : null}
              {olderError ? (
                <div role="alert" className="mchat-older-error">
                  <span>{olderError}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setOlderError(null);
                      void loadOlder();
                    }}
                  >
                    Try again
                  </button>
                </div>
              ) : null}
              {hasMore && mobileMessages.length > 0 && !olderLoading && !olderError ? (
                <div className="flex justify-center pb-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void loadOlder()}
                    className="mchat-older-btn"
                  >
                    Load older messages
                  </button>
                </div>
              ) : null}
              {!roomLoading && visibleMobileMessages.length === 0 ? (
                <MobileChatEmpty
                  text={
                    mobileQuery.trim()
                      ? "No matches in this chat"
                      : "No messages yet. Say the first signal."
                  }
                />
              ) : null}
              {!roomLoading ? (
                <MobileDmMessageList
                  messages={visibleMobileMessages}
                  viewerId={me.id}
                  peerId={peer.id}
                  activeActionsId={activeActionsId}
                  onActiveActionsChange={setActiveActionsId}
                  onReply={(message) => {
                    const found = messagesRef.current.find((item) => item.id === message.id);
                    if (found) startReply(found);
                  }}
                  onDelete={handleMobileDelete}
                  onReact={(message, emoji) => {
                    const found = messagesRef.current.find((item) => item.id === message.id);
                    if (found) void handleReact(found, emoji);
                  }}
                  onPin={(message) => {
                    const found = messagesRef.current.find((item) => item.id === message.id);
                    if (found) void handlePin(found);
                  }}
                  onEdit={(message) => {
                    const found = messagesRef.current.find((item) => item.id === message.id);
                    if (found) startEdit(found);
                  }}
                  onForwarded={() => {
                    window.setTimeout(() => void refreshNow(), 350);
                  }}
                  onNotify={showToast}
                  onOpenImage={(message) => {
                    const found = messagesRef.current.find((item) => item.id === message.id);
                    if (found) openLightbox(found);
                  }}
                  onOpenRoom={(roomId) => void openRoomById(roomId)}
                  onJumpTo={jumpToMessage}
                  ownSeen={mobileSeen}
                  isLeader
                />
              ) : null}
            </div>
          </div>
        </div>

        {roomUi?.status === "paused" ? (
          <footer className="mchat-composer">
            <p role="status" className="mchat-composer-note">
              {roomLabel(roomUi)} is paused. The composer is disabled until an admin resumes it.
            </p>
          </footer>
        ) : (
          <MobileChatComposer
            text={text}
            onTextChange={handleTextChange}
            onTextBlur={stopTyping}
            textareaRef={textareaRef}
            placeholder={
              editing
                ? "Edit message"
                : roomUi
                  ? roomComposerPlaceholder(roomUi)
                  : `Message ${peer.name}`
            }
            canSend={canSend}
            sending={sending}
            onSend={() => void handleSend()}
            onPickFile={(kind, file) => applyPickedFile(kind, file, false)}
            onOpenGif={() => {
              if (editing || sendingRef.current) return;
              setAttachError(null);
              setAttachTab("gif");
              setAttachOpen(true);
            }}
            onInsertEmoji={handleSheetEmoji}
            editing={!!editing}
            onCancelEdit={cancelEdit}
            replyingTo={replyingToPreview}
            onCancelReply={cancelReply}
            typingNames={typingNames}
            error={composerError}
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
        )}

        {attachOpen ? (
          <AttachSheet
            onClose={closeAttach}
            onPickFile={handlePickFile}
            onPickGiphy={handlePickGiphy}
            onEmoji={handleSheetEmoji}
            busyLabel={attachBusyLabel}
            error={attachError}
            pdfHint="PDF up to your plan limit (10 MB Basic, 50 MB Pro, 200 MB Plus)."
            initialTab={attachTab}
          />
        ) : null}

        {toast ? (
          <div
            key={toast.key}
            role="status"
            aria-live="polite"
            className="mchat-toast pointer-events-none fixed bottom-24 left-1/2 z-50 max-w-[calc(100%-2rem)] -translate-x-1/2 truncate rounded-full border border-white/10 bg-[#17191c] px-4 py-2 text-xs font-medium text-white"
          >
            {toast.text}
          </div>
        ) : null}

        {lightbox ? (
          <ImageLightbox message={lightbox} onClose={() => setLightbox(null)} />
        ) : null}

        {mobileRoomsOpen && rooms ? (
          <MobileRoomsDrawer
            bundle={rooms}
            activeRoomId={activeRoomId || rooms.activeRoomId}
            onSelectRoom={handleSelectRoom}
            onBundleChange={handleRoomsBundle}
            onToast={showToast}
            onClose={() => setMobileRoomsOpen(false)}
          />
        ) : null}
      </MobileChatScreen>
    );
  }

  return (
    <div className="gc-root flex h-dvh w-full min-w-0 overflow-hidden bg-[#0F0F0F] text-[#f4f4f5]">
      {rooms && conversationId ? (
        <RoomsPanel
          bundle={rooms}
          activeRoomId={activeRoomId || rooms.activeRoomId}
          onSelectRoom={handleSelectRoom}
          onBundleChange={handleRoomsBundle}
          onToast={showToast}
        />
      ) : null}
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#0F0F0F]">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-[#1E1E1E] bg-[#0F0F0F]/90 px-2 backdrop-blur sm:px-4">
        <Link
          href="/messages"
          aria-label="Back to messages"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-300 hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </Link>
        <Avatar name={peer.name} src={peer.avatarUrl} size={32} />
        <div className="min-w-0 flex-1">
          {profileHref ? (
            <Link
              href={profileHref}
              className="flex min-w-0 items-baseline gap-1.5 text-sm font-semibold hover:underline"
            >
              <span className="shrink-0 truncate">{peer.name}</span>
              {roomUi ? (
                <span className="hidden min-w-0 truncate text-[12px] font-medium text-zinc-400 md:inline">
                  / <span className="text-white">{roomLabel(roomUi)}</span>
                </span>
              ) : null}
            </Link>
          ) : (
            <p className="truncate text-sm font-semibold">{peer.name}</p>
          )}
          <p className="flex items-center gap-1.5 truncate text-[11px] text-zinc-500">
            <span className="truncate">{statusLine}</span>
            {peerOnline && (
              <>
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400"
                  aria-hidden
                />
                <span className="shrink-0 text-emerald-400/90">Online</span>
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void startDirectCall("voice")}
          aria-label={`Voice call ${peer.name}`}
          title="Voice call"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <Phone className="h-[18px] w-[18px]" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => void startDirectCall("video")}
          aria-label={`Video call ${peer.name}`}
          title="Video call"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <Video className="h-[18px] w-[18px]" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => setPinnedOpen((open) => !open)}
          aria-label={
            pinnedOpen ? "Hide pinned messages" : "Show pinned messages"
          }
          aria-pressed={pinnedOpen}
          title="Pinned messages"
          className={cn(
            "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
            pinnedOpen && "bg-white/[0.08] text-white"
          )}
        >
          <Pin className="h-[18px] w-[18px]" aria-hidden />
          {pinned.length > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[9px] font-bold tabular-nums text-black">
              {pinned.length > 9 ? "9+" : pinned.length}
            </span>
          )}
        </button>
      </header>

      {showOngoingCall ? (
        <div className="flex shrink-0 items-center gap-2.5 border-b border-emerald-400/15 bg-emerald-500/[0.07] px-3 py-2 sm:px-6">
          <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
            <span className="absolute inset-0 animate-ping rounded-full border border-emerald-400/30" />
            {ongoingCall.callType === "video" ? <Video size={15} aria-hidden /> : <Phone size={15} aria-hidden />}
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
          className="flex shrink-0 items-center gap-2.5 border-b border-amber-300/15 bg-amber-300/[0.07] px-3 py-2.5 text-[12.5px] text-amber-100 sm:px-6"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-300/15 text-amber-200">
            <span aria-hidden>⏸</span>
          </span>
          <p className="min-w-0 flex-1 leading-snug">
            <span className="font-extrabold">{roomLabel(roomUi)} is paused</span>
            {" · "}
            {roomUi.pausedByName ? `${roomUi.pausedByName} paused this room.` : "An admin paused this room."}{" "}
            It is read-only until resumed.
          </p>
        </div>
      ) : null}

      {roomUi?.section === "voice" && !roomUi.isMain && rooms ? (
        <div className="hidden max-h-[50%] shrink-0 overflow-y-auto overscroll-contain pb-1 md:block">
          <RoomVoiceStage
            key={roomUi.id}
            room={roomUi}
            bundle={rooms}
            onToast={showToast}
            onInsertDraft={(draft) => {
              setText(draft);
              window.requestAnimationFrame(() => textareaRef.current?.focus());
            }}
          />
        </div>
      ) : null}

      {pinnedOpen && (
        <PinnedPanel
          pinned={pinned}
          onClose={() => setPinnedOpen(false)}
          onJump={jumpToMessage}
          emptyHint="No pinned messages yet. Pin a message from its action menu and it will stay here."
        />
      )}

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4 pt-4 sm:px-6"
      >
        <div className="mx-auto flex w-full max-w-2xl flex-col">
          {olderLoading && (
            <p
              role="status"
              aria-live="polite"
              className="flex items-center justify-center gap-2 py-2 text-[11px] text-zinc-500"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
              Loading older messages…
            </p>
          )}
          {olderError && (
            <div
              role="alert"
              className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-red-500/20 bg-red-500/[0.06] px-2.5 py-1.5 text-[11px] text-red-300"
            >
              <span>{olderError}</span>
              <button
                type="button"
                onClick={() => {
                  setOlderError(null);
                  void loadOlder();
                }}
                className="shrink-0 font-medium text-red-200 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                Try again
              </button>
            </div>
          )}
          {hasMore && messages.length > 0 && !olderLoading && !olderError && (
            <div className="flex justify-center pb-1 pt-1">
              <button
                type="button"
                onClick={() => void loadOlder()}
                className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[11px] font-medium text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                Load older messages
              </button>
            </div>
          )}

          {roomLoading ? (
            <p role="status" aria-live="polite" className="flex items-center justify-center gap-2 py-6 text-xs text-zinc-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> Opening room…
            </p>
          ) : null}

          {!roomLoading && messages.length === 0 && pending.length === 0 && (
            roomUi ? (
              roomUi.section === "voice" && !roomUi.isMain ? (
                <p className="py-10 text-center text-xs text-zinc-500">
                  Voice room above · text chat is open below.
                </p>
              ) : (
                <RoomEmptyHero
                  room={roomUi}
                  parentName={peer.name}
                  parentAvatarUrl={peer.avatarUrl}
                  viewerId={me.id}
                  onInsertDraft={(draft) => {
                    setText(draft);
                    window.requestAnimationFrame(() => textareaRef.current?.focus());
                  }}
                />
              )
            ) : (
              <div className="flex min-h-[45dvh] flex-col items-center justify-center px-6 text-center">
                <Avatar name={peer.name} src={peer.avatarUrl} size={56} />
                <p className="mt-4 text-sm font-medium text-zinc-200">
                  {peer.name}
                </p>
                <p className="mt-1 max-w-xs text-xs text-zinc-500">
                  This is the start of your private conversation. Only the two of
                  you can read it.
                </p>
              </div>
            )
          )}

          {!roomLoading && timeline.map((entry) => {
            if (entry.kind === "day") {
              return (
                <div
                  key={entry.key}
                  className="my-3 flex items-center gap-3"
                >
                  <span className="h-px flex-1 bg-white/[0.06]" aria-hidden />
                  <span className="text-[11px] font-medium text-zinc-500">
                    {entry.label}
                  </span>
                  <span className="h-px flex-1 bg-white/[0.06]" aria-hidden />
                </div>
              );
            }
            if (entry.kind === "unread") {
              return (
                <div
                  key={entry.key}
                  className="my-3 flex items-center gap-3"
                >
                  <span className="h-px flex-1 bg-white/15" aria-hidden />
                  <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-200">
                    New
                  </span>
                  <span className="h-px flex-1 bg-white/15" aria-hidden />
                </div>
              );
            }
            const systemMessages = entry.cluster.messages.filter(
              (message) => message.kind === "system" && !message.deletedAt,
            );
            const regularMessages = entry.cluster.messages.filter(
              (message) => message.kind !== "system" || message.deletedAt,
            );
            return (
              <div key={entry.key}>
                {systemMessages.map((message) => (
                  <RoomSystemLine
                    key={message.id}
                    body={message.body}
                    meta={message.meta}
                    viewerId={me.id}
                    onOpenRoom={(roomId) => {
                      if (roomId !== activeRoomIdRef.current) void openRoomById(roomId);
                    }}
                    className="my-2"
                  />
                ))}
                {regularMessages.length > 0 ? (
                  <MessageGroup
                    cluster={{ ...entry.cluster, messages: regularMessages }}
                    highlight=""
                    lastOwnId={lastOwnId}
                    seenLabel={seenLabel}
                    isLeader
                    viewerId={me.id}
                    peerId={peer.id}
                    onOpenImage={openLightbox}
                    onDeleted={handleDeleted}
                    onReply={startReply}
                    onEdit={startEdit}
                    onReact={handleReact}
                    onPin={handlePin}
                    onJumpTo={jumpToMessage}
                    activeActionsId={activeActionsId}
                    onActiveActionsChange={setActiveActionsId}
                    onNotify={showToast}
                    onForwarded={() => {
                      window.setTimeout(() => void refreshNow(), 350);
                    }}
                  />
                ) : null}
              </div>
            );
          })}

          {!roomLoading && pending.map((item) => (
            <div key={item.id} className="mt-4 flex justify-end">
              <div className="flex max-w-[85%] flex-col items-end gap-1 sm:max-w-[75%]">
                <div
                  className={cn(
                    "w-fit max-w-full overflow-hidden rounded-2xl rounded-br-md bg-[#F4F4F5]/85 text-[#09090B]",
                    item.kind === "text" ? "px-3.5 py-2.5" : "p-1.5"
                  )}
                >
                  {item.replyTo && (
                    <div className="mb-1.5 rounded-md border-l-2 border-black/30 bg-black/[0.06] px-2 py-1 text-left">
                      <p className="truncate text-[11px] font-semibold leading-4 text-black/75">
                        {item.replyTo.author}
                      </p>
                      <p className="truncate text-[11px] leading-4 text-black/60">
                        {item.replyTo.text}
                      </p>
                    </div>
                  )}
                  {item.kind === "pdf" ? (
                    <div className="flex w-[240px] max-w-full items-center gap-2.5 rounded-xl bg-[#151515] px-3 py-2.5 text-white">
                      <FileText
                        className="h-4 w-4 shrink-0 text-zinc-300"
                        aria-hidden
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-medium">
                          {item.filename ?? "Document.pdf"}
                        </span>
                        <span className="block text-[10px] text-zinc-400">
                          PDF
                          {typeof item.bytes === "number"
                            ? ` · ${formatBytes(item.bytes)}`
                            : ""}
                        </span>
                      </span>
                    </div>
                  ) : item.previewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.previewUrl}
                      alt=""
                      className="block max-h-80 max-w-full rounded-xl object-contain"
                    />
                  ) : null}
                  {item.kind !== "text" && item.body && (
                    <p className="whitespace-pre-wrap break-words px-1.5 pb-1 pt-1.5 text-sm">
                      {item.body}
                    </p>
                  )}
                  {item.kind === "text" && item.body && (
                    <p className="whitespace-pre-wrap break-words text-sm">
                      {item.body}
                    </p>
                  )}
                </div>
                <p className="pr-1 text-[10px] text-zinc-500">Sending…</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {roomUi?.status === "paused" ? (
        <footer className="relative z-10 shrink-0 border-t border-amber-300/15 bg-amber-300/[0.04] px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-3">
          <p
            role="status"
            data-testid="room-paused-composer"
            className="mx-auto flex max-w-2xl items-center justify-center gap-2 rounded-full border border-amber-300/20 bg-[#14120d] px-4 py-3 text-center text-[12.5px] font-semibold text-amber-100/90"
          >
            {roomLabel(roomUi)} is paused. The composer is disabled until an admin resumes it.
          </p>
        </footer>
      ) : (
        <DirectComposer
          peerName={roomUi ? roomComposerPlaceholder(roomUi).replace(/^Message /, "") : peer.name}
          text={text}
          onTextChange={handleTextChange}
          textareaRef={textareaRef}
          onSend={() => void handleSend()}
          sending={sending}
          canSend={canSend}
          editing={!!editing}
          onCancelEdit={cancelEdit}
          replyingTo={replyingToPreview}
          onCancelReply={cancelReply}
          typingNames={typingNames}
          error={composerError}
          attachment={attachment}
          onOpenAttach={openAttach}
          onClearAttachment={clearAttachment}
          onEscape={handleEscape}
          onEditLast={editLast}
          onStopTyping={stopTyping}
          onPasteImage={handlePasteImage}
        />
      )}

      {attachOpen && (
        <AttachSheet
          onClose={closeAttach}
          onPickFile={handlePickFile}
          onPickGiphy={handlePickGiphy}
          onEmoji={handleSheetEmoji}
          busyLabel={attachBusyLabel}
          error={attachError}
          pdfHint="PDF up to your plan limit (10 MB Basic, 50 MB Pro, 200 MB Plus)."
        />
      )}

      {toast && (
        <div
          key={toast.key}
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-28 left-1/2 z-50 max-w-[calc(100%-2rem)] -translate-x-1/2 truncate rounded-full border border-white/10 bg-[#1f1f1f] px-4 py-2 text-xs font-medium text-white shadow-2xl"
        >
          {toast.text}
        </div>
      )}

      {lightbox && (
        <ImageLightbox message={lightbox} onClose={() => setLightbox(null)} />
      )}
      </div>
    </div>
  );
}
