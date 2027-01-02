"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { useCall } from "@/components/calls/CallProvider";
import { useSidebar } from "@/components/shell/sidebar-context";
import { markSidebarSectionSeen } from "@/components/shell/sidebar-seen";
import { GiphyPicker } from "@/components/messages/giphy/GiphyPicker";
import {
  directUploadErrorMessage,
} from "@/components/messages/direct/direct-attachments";
import {
  imageSize,
  newId,
} from "@/components/messages/chat/chat-ui";
import { SuggestSheet } from "@/components/suggy/suggest-sheet";
import { supabaseBrowser } from "@/lib/supabase-browser";
import {
  startDirectConversation,
  sendDirectMessage,
  markDirectConversationRead,
  openDirectThreadAction,
  refreshDirectChat,
  type DirectAttachmentInput,
} from "@/lib/actions/direct-messages";
import { deleteChatMessage, toggleChatReaction } from "@/lib/actions/messages";
import { toggleUserBlock, updateConversationPreference } from "@/lib/actions/conversation-prefs";
import { DEFAULT_CONVERSATION_PREFERENCE, type ConversationPreference, type InboxFilter } from "@/lib/conversation-types";
import { selectChatRoomAction } from "@/lib/actions/chat-rooms";
import { RoomsPanel } from "@/components/messages/rooms/RoomsPanel";
import type { ChatRoom, RoomsBundle } from "@/lib/chat-rooms";
import {
  applyDirectReaction,
  directAsDeleted,
} from "@/components/messages/direct/direct-chat-model";
import type {
  DirectMessage,
  DirectPeer,
} from "@/lib/data/direct-messages";
import type { GiphyMedia } from "@/lib/giphy-types";
import {
  clockTime,
  lastThreadMessage,
  messagePreview,
  type ChatMsg,
} from "@/lib/messages-reference";
import { profilePath } from "@/lib/urls";
import { ConversationList } from "./ConversationList";
import { ChatPanel, EmptyChatPanel } from "./ChatPanel";
import { ProfileDetailsPanel } from "./ProfileDetailsPanel";
import type {
  ComposerPayload,
  ComposerResult,
  ComposerAttachment,
} from "./MessageComposer";
import type { ConversationView, RealThreadPayload } from "./types";

export type MessagesClientProps = {
  me: { id: string; name: string; avatarUrl?: string | null };
  initialRealThreads: RealThreadPayload[];
  initialKey?: string | null;
  candidates: DirectPeer[];
  groups: { id: string; name: string; slug: string }[];
  initialPreferences?: Record<string, ConversationPreference>;
  initialBlockedPeers?: string[];
};

type OutgoingPayload = ComposerPayload & { giphy?: GiphyMedia | null };
type SuggyContext = { title: string; body: string };

function realKeyOf(peer: { id: string; username: string | null }): string {
  return `real:${peer.username ?? peer.id}`;
}

function replyPreviewText(message: DirectMessage): string {
  if (message.deletedAt) return "Message removed";
  if (message.body.trim()) return message.body.trim();
  if (message.kind === "pdf") return "PDF";
  if (message.kind === "image" || message.kind === "gif") {
    return message.kind === "gif" ? "GIF" : "Photo";
  }
  return "Message";
}

function directToChatMsg(
  message: DirectMessage,
  peer: DirectPeer,
  meId: string,
  meAvatar?: string | null,
  peerLastReadAt?: string | null,
): ChatMsg {
  const pending = message.id.startsWith("pending-");
  const receipt: ChatMsg["receipt"] =
    message.senderId === meId && !message.deletedAt && !pending
      ? peerLastReadAt && Date.parse(peerLastReadAt) >= Date.parse(message.createdAt)
        ? "read"
        : "sent"
      : undefined;
  const mine = message.senderId === meId;
  const deleted = !!message.deletedAt;
  const kind: ChatMsg["kind"] = deleted
    ? "text"
    : message.kind === "image" ||
        message.kind === "gif" ||
        message.kind === "pdf" ||
        message.kind === "call" ||
        message.kind === "system"
      ? message.kind
      : "text";
  const filename =
    message.meta && typeof message.meta.filename === "string"
      ? message.meta.filename
      : null;
  return {
    id: message.id,
    own: mine,
    name: mine ? "You" : message.senderName || peer.name,
    avatar: mine ? meAvatar ?? "" : message.senderAvatarUrl ?? peer.avatarUrl ?? "",
    text: deleted ? "Message deleted" : message.body,
    time: clockTime(message.createdAt),
    kind,
    attachmentUrl: deleted ? null : message.attachmentUrl,
    attachmentMime: deleted ? null : message.attachmentMime,
    filename,
    createdAt: message.createdAt,
    pending,
    meta: message.meta,
    conversationId: message.conversationId,
    peerId: peer.id,
    senderId: message.senderId,
    reactions: deleted ? [] : message.reactions,
    canDelete: !deleted && message.canDelete,
    canEdit: !deleted && !pending && message.canEdit,
    receipt,
    deletedAt: message.deletedAt,
    editedAt: message.editedAt,
    pinnedAt: message.pinnedAt,
    replyToId: message.replyToId,
    roomId: message.roomId ?? null,
    replyTo: message.replyTo
      ? `${message.replyTo.senderName}: ${replyPreviewText(
          {
            ...message,
            body: message.replyTo.body,
            deletedAt: message.replyTo.deleted ? "deleted" : null,
            kind:
              message.replyTo.mediaMime === "application/pdf"
                ? "pdf"
                : message.replyTo.hasImage
                  ? message.replyTo.mediaMime === "image/gif"
                    ? "gif"
                    : "image"
                  : "text",
          } as DirectMessage
        )}`
      : undefined,
  };
}

function sortMessages(messages: DirectMessage[]): DirectMessage[] {
  return [...messages].sort(
    (left, right) => Date.parse(left.createdAt) - Date.parse(right.createdAt)
  );
}

async function uploadChatAttachment(
  conversationId: string,
  userId: string,
  attachment: ComposerAttachment
): Promise<{ input: DirectAttachmentInput; path: string }> {
  const ext =
    attachment.mime === "image/jpeg"
      ? "jpg"
      : attachment.mime === "application/pdf"
        ? "pdf"
        : attachment.mime.split("/")[1];
  const path = `${conversationId}/${userId}/${newId()}.${ext}`;
  const sb = supabaseBrowser();
  const { error } = await sb.storage.from("chat").upload(path, attachment.file, {
    contentType: attachment.mime,
    cacheControl: "3600",
    upsert: false,
  });
  if (error) {
    throw new Error(directUploadErrorMessage(error.message, attachment.kind));
  }
  let width: number | null = null;
  let height: number | null = null;
  if (attachment.kind !== "pdf") {
    const size = await imageSize(attachment.file);
    width = size.width;
    height = size.height;
  }
  return {
    path,
    input: {
      kind: attachment.kind,
      path,
      mime: attachment.mime,
      bytes: attachment.bytes,
      width,
      height,
      filename: attachment.filename,
    },
  };
}

export function MessagesClient({
  me,
  initialRealThreads,
  initialKey = null,
  candidates,
  groups,
  initialPreferences = {},
  initialBlockedPeers = [],
}: MessagesClientProps) {
  const router = useRouter();
  const { collapsed } = useSidebar();
  const { startCall } = useCall();
  const [realThreads, setRealThreads] = useState<Record<string, RealThreadPayload>>(
    () => Object.fromEntries(initialRealThreads.map((thread) => [thread.key, thread])),
  );
  const [realPending, setRealPending] = useState<Record<string, ChatMsg[]>>({});
  const [activeKey, setActiveKey] = useState<string | null>(initialKey);
  const initialThread = initialKey ? initialRealThreads.find((thread) => thread.key === initialKey) : undefined;
  const [activeRoomId, setActiveRoomId] = useState<string | null>(
    initialThread?.roomId ?? initialThread?.rooms?.activeRoomId ?? null,
  );
  const activeKeyRef = useRef(activeKey);
  const activeRoomRef = useRef(activeRoomId);
  useEffect(() => {
    activeKeyRef.current = activeKey;
  }, [activeKey]);
  useEffect(() => {
    activeRoomRef.current = activeRoomId;
  }, [activeRoomId]);
  const roomSwitchSeqRef = useRef(0);
  const [mobileThread, setMobileThread] = useState(Boolean(initialKey));
  const [query, setQuery] = useState("");
  const [preferences, setPreferences] = useState<Record<string, ConversationPreference>>(() => ({ ...initialPreferences }));
  const preferencesRef = useRef(preferences);
  useEffect(() => {
    preferencesRef.current = preferences;
  }, [preferences]);
  const [blockedPeers, setBlockedPeers] = useState<Set<string>>(() => new Set(initialBlockedPeers));
  const blockBusyRef = useRef<Set<string>>(new Set());
  const prefQueueRef = useRef<Map<string, Promise<unknown>>>(new Map());
  const [inboxFilter, setInboxFilter] = useState<InboxFilter>("all");
  const [rightOpen, setRightOpen] = useState(false);
  const [startingPeerId, setStartingPeerId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const [gifOpen, setGifOpen] = useState(false);
  const [gifBusy, setGifBusy] = useState(false);
  const [gifError, setGifError] = useState<string | null>(null);
  const [suggyContext, setSuggyContext] = useState<SuggyContext | null>(null);
  const [suggyKey, setSuggyKey] = useState(0);
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const realThreadsRef = useRef(realThreads);
  useEffect(() => {
    realThreadsRef.current = realThreads;
  }, [realThreads]);

  const setThreadMessage = useCallback(
    (key: string, messageId: string, updater: (current: DirectMessage) => DirectMessage, fallback?: DirectMessage) => {
      setRealThreads((previous) => {
        const thread = previous[key];
        if (!thread) return previous;
        let changed = false;
        const messages = thread.messages.map((message) => {
          if (message.id !== messageId) return message;
          const next = fallback && !thread.messages.some((item) => item.id === messageId)
            ? fallback
            : updater(message);
          if (next !== message) changed = true;
          return next;
        });
        return changed ? { ...previous, [key]: { ...thread, messages } } : previous;
      });
    },
    []
  );

  const handleInboxReact = useCallback(
    async (key: string, messageId: string, emoji: string) => {
      const thread = realThreadsRef.current[key];
      const current = thread?.messages.find((message) => message.id === messageId);
      if (!thread || !current || current.deletedAt) return;
      const activeRoomNow =
        thread.rooms?.rooms.find((room) => room.id === activeRoomRef.current) ?? null;
      if (key === activeKeyRef.current && activeRoomNow?.status === "paused") {
        showToast("This room is paused. Reactions are off until it resumes.");
        return;
      }
      const mine = current.reactions.some(
        (group) =>
          group.emoji === emoji &&
          group.users.some((user) => user.id === me.id)
      );
      const add = !mine;
      setThreadMessage(key, messageId, (item) =>
        applyDirectReaction(item, me.id, me.name, emoji, add, me.id)
      );
      try {
        const result = await toggleChatReaction(messageId, emoji);
        if (!result.ok) {
          setThreadMessage(key, messageId, () => current);
          showToast(result.error);
          return;
        }
        if (result.added !== add) {
          setThreadMessage(key, messageId, (item) =>
            applyDirectReaction(item, me.id, me.name, emoji, result.added, me.id)
          );
        }
      } catch {
        setThreadMessage(key, messageId, () => current);
        showToast("Could not update that reaction. Try again.");
      }
    },
    [me.id, me.name, setThreadMessage, showToast]
  );

  const handleInboxDelete = useCallback(
    async (key: string, messageId: string) => {
      const thread = realThreadsRef.current[key];
      const current = thread?.messages.find((message) => message.id === messageId);
      if (!thread || !current || !current.canDelete || current.deletedAt) return;
      setThreadMessage(key, messageId, () => directAsDeleted(current));
      try {
        const result = await deleteChatMessage(messageId);
        if (!result.ok) {
          setThreadMessage(key, messageId, () => current);
          showToast(result.error);
          throw new Error(result.error);
        }
        showToast("Message deleted");
      } catch (cause) {
        if (cause instanceof Error && cause.message) {
          throw cause;
        }
        setThreadMessage(key, messageId, () => current);
        showToast("Could not delete that message. Try again.");
        throw new Error("delete failed");
      }
    },
    [setThreadMessage, showToast]
  );

  const refreshInboxThread = useCallback(
    async (key: string, roomIdOverride?: string | null) => {
      const thread = realThreadsRef.current[key];
      if (!thread?.conversationId) return;
      const roomId = roomIdOverride ?? thread.roomId ?? null;
      try {
        const result = await refreshDirectChat(thread.conversationId, roomId);
        if (!result.ok) return;
        setRealThreads((previous) => {
          const existing = previous[key];
          if (!existing) return previous;
          return {
            ...previous,
            [key]: {
              ...existing,
              messages: result.messages,
              pinned: result.pinned,
              hasMore: result.hasMore,
              roomId,
              peerLastReadAt: result.peerLastReadAt,
            },
          };
        });
      } catch {
        // The next thread open or refresh will reconcile.
      }
    },
    [],
  );

  const openRoomForKey = useCallback(
    async (key: string, roomId: string) => {
      const thread = realThreadsRef.current[key];
      if (!thread?.conversationId || !roomId) return;
      const seq = ++roomSwitchSeqRef.current;
      activeRoomRef.current = roomId;
      setActiveRoomId(roomId);
      setRealPending((previous) => ({ ...previous, [key]: [] }));
      setRealThreads((previous) => {
        const existing = previous[key];
        if (!existing || !existing.rooms) return previous;
        return {
          ...previous,
          [key]: {
            ...existing,
            roomId,
            rooms: { ...existing.rooms, activeRoomId: roomId },
          },
        };
      });
      const username = thread.peer.username;
      if (username) {
        window.history.replaceState(
          null,
          "",
          `/messages?dm=${encodeURIComponent(username)}&room=${encodeURIComponent(roomId)}`,
        );
      }
      try {
        const [opened, selected] = await Promise.all([
          openDirectThreadAction(thread.peer.id, roomId),
          selectChatRoomAction({
            parentType: "conversation",
            parentId: thread.conversationId,
            roomId,
          }),
        ]);
        if (seq !== roomSwitchSeqRef.current || activeKeyRef.current !== key) return;
        if (!opened.ok) {
          showToast(opened.error);
          return;
        }
        const updated = opened.thread;
        const bundle = selected.ok ? selected.bundle : updated.rooms;
        setRealThreads((previous) => {
          const existing = previous[key];
          if (!existing) return previous;
          return {
            ...previous,
            [key]: {
              ...existing,
              conversationId: updated.conversationId,
              peer: updated.peer,
              me: { ...updated.me, avatarUrl: me.avatarUrl ?? null },
              messages: updated.messages,
              hasMore: updated.hasMore,
              pinned: updated.pinned,
              roomId: updated.roomId ?? roomId,
              peerLastReadAt: updated.peerLastReadAt ?? existing.peerLastReadAt,
              rooms: bundle ?? null,
              lastRoomEmoji: bundle?.rooms.find((room) => room.id === roomId)?.emoji ?? existing.lastRoomEmoji,
              lastRoomName: bundle?.rooms.find((room) => room.id === roomId)?.name ?? existing.lastRoomName,
              lastRoomId: roomId,
            },
          };
        });
        if (bundle) {
          activeRoomRef.current = bundle.activeRoomId || roomId;
          setActiveRoomId(bundle.activeRoomId || roomId);
        }
      } catch {
        if (seq === roomSwitchSeqRef.current) {
          showToast("Could not open that room. Try again.");
        }
      }
    },
    [me.avatarUrl, showToast],
  );

  const handleRoomsBundle = useCallback(
    (next: RoomsBundle, opts?: { openRoomId?: string; deletedRoomId?: string }) => {
      const key = activeKeyRef.current;
      if (!key) return;
      const thread = realThreadsRef.current[key];
      if (!thread) return;
      const currentRoomId = activeRoomRef.current;
      const previousRoom = thread.rooms?.rooms.find((room) => room.id === currentRoomId) ?? null;
      setRealThreads((previous) =>
        previous[key]
          ? {
              ...previous,
              [key]: {
                ...previous[key],
                rooms: next,
                lastRoomEmoji: previous[key].rooms?.rooms.find((room) => room.id === next.activeRoomId)?.emoji ?? previous[key].lastRoomEmoji,
                lastRoomName: previous[key].rooms?.rooms.find((room) => room.id === next.activeRoomId)?.name ?? previous[key].lastRoomName,
                lastRoomId: next.activeRoomId,
                totalUnread: next.rooms.reduce((sum, room) => sum + room.unreadCount, 0),
              },
            }
          : previous,
      );
      if (opts?.openRoomId) {
        if (opts.openRoomId !== currentRoomId) {
          void openRoomForKey(key, opts.openRoomId);
        }
        return;
      }
      const stillOpen = next.rooms.some((room) => room.id === currentRoomId);
      if (!stillOpen) {
        const target =
          next.activeRoomId && next.rooms.some((room) => room.id === next.activeRoomId)
            ? next.activeRoomId
            : next.rooms.find((room) => room.isMain)?.id ?? next.rooms[0]?.id;
        if (target && target !== currentRoomId) {
          const label = previousRoom ? `${previousRoom.emoji} ${previousRoom.name}` : "This room";
          showToast(
            opts?.deletedRoomId === currentRoomId || previousRoom
              ? `${label} is no longer available. Moved to Main.`
              : "Moved to Main room.",
          );
          void openRoomForKey(key, target);
        }
      }
    },
    [openRoomForKey, showToast],
  );

  // Realtime message refresh for the active conversation + room.
  const activeRealtimeConversationId = activeKey ? realThreads[activeKey]?.conversationId ?? null : null;
  const activeRealtimeRoomId = activeRoomId;
  useEffect(() => {
    if (!activeRealtimeConversationId || !activeKey || !activeRealtimeRoomId) return;
    const sb = supabaseBrowser();
    let timer: number | null = null;
    const channel = sb
      .channel(`inbox:messages:${activeRealtimeConversationId}:${activeRealtimeRoomId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${activeRealtimeConversationId}`,
        },
        (payload) => {
          const row = (payload.new ?? payload.old ?? {}) as {
            room_id?: string | null;
            sender_id?: string | null;
            deleted_at?: string | null;
          };
          if (row.room_id && activeRoomRef.current && row.room_id !== activeRoomRef.current) return;
          if (timer !== null) window.clearTimeout(timer);
          timer = window.setTimeout(() => {
            const key = activeKeyRef.current;
            const roomId = activeRoomRef.current;
            if (!key) return;
            void refreshInboxThread(key, roomId);
            if (row.sender_id && row.sender_id !== me.id && !row.deleted_at) {
              void markDirectConversationRead(activeRealtimeConversationId, roomId).catch(() => {});
            }
          }, 120);
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "conversation_reads",
          filter: `conversation_id=eq.${activeRealtimeConversationId}`,
        },
        (payload) => {
          const row = (payload.new ?? payload.old ?? {}) as {
            user_id?: string;
            last_read_at?: string;
          };
          if (!row.user_id || !row.last_read_at || row.user_id === me.id) return;
          setRealThreads((previous) => {
            const entry = Object.entries(previous).find(
              ([, thread]) => thread.conversationId === activeRealtimeConversationId
            );
            if (!entry) return previous;
            const [key, thread] = entry;
            if (
              thread.peerLastReadAt &&
              Date.parse(thread.peerLastReadAt) >= Date.parse(row.last_read_at!)
            ) {
              return previous;
            }
            return {
              ...previous,
              [key]: { ...thread, peerLastReadAt: row.last_read_at ?? null },
            };
          });
        },
      )
      .subscribe();
    return () => {
      if (timer !== null) window.clearTimeout(timer);
      void sb.removeChannel(channel);
    };
  }, [activeRealtimeConversationId, activeRealtimeRoomId, activeKey, me.id, refreshInboxThread]);

  useEffect(() => {
    const sb = supabaseBrowser();
    const applyReactionEvent = (
      row: {
        message_id?: string;
        conversation_id?: string;
        user_id?: string;
        emoji?: string;
      },
      add: boolean
    ) => {
      if (!row.message_id || !row.conversation_id || !row.user_id || !row.emoji) {
        return;
      }
      const entry = Object.entries(realThreadsRef.current).find(
        ([, thread]) => thread.conversationId === row.conversation_id
      );
      if (!entry) return;
      const [key, thread] = entry;
      const name = row.user_id === me.id ? me.name : thread.peer.name;
      setThreadMessage(key, row.message_id, (item) =>
        applyDirectReaction(item, row.user_id!, name, row.emoji!, add, me.id)
      );
    };
    const channel = sb
      .channel(`inbox:reactions:${me.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "message_reactions" },
        (payload) => applyReactionEvent(payload.new as Record<string, string>, true)
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "message_reactions" },
        (payload) => applyReactionEvent(payload.old as Record<string, string>, false)
      )
      .subscribe();
    return () => {
      void sb.removeChannel(channel);
    };
  }, [me.id, me.name, setThreadMessage]);

  // Viewing Messages clears the sidebar badge for both sidebars.
  useEffect(() => {
    markSidebarSectionSeen("messages", me.id);
  }, [me.id]);

  // Keep the Messages view locked to the viewport and above the mobile keyboard.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const update = () => {
      if (!window.visualViewport || window.innerWidth >= 768) {
        setViewportHeight(null);
        return;
      }
      setViewportHeight(Math.round(window.visualViewport.height));
    };
    const timer = window.setTimeout(update, 0);
    window.visualViewport?.addEventListener("resize", update);
    window.addEventListener("resize", update);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(timer);
      window.visualViewport?.removeEventListener("resize", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    if (!gifOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !gifBusy) setGifOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [gifOpen, gifBusy]);

  const realViews: ConversationView[] = Object.entries(realThreads)
    .map(([key, real]) => {
      const threadRoomId =
        key === activeKey ? activeRoomId : real.roomId ?? real.rooms?.activeRoomId ?? null;
      const persisted = real.messages.map((message) =>
        directToChatMsg(message, real.peer, real.me.id, me.avatarUrl, real.peerLastReadAt)
      );
      const pendingForRoom = (realPending[key] ?? []).filter(
        (item) => (item.roomId ?? null) === (threadRoomId ?? null),
      );
      const messages = [...persisted, ...pendingForRoom];
      const lastPersisted = lastThreadMessage(persisted);
      const lastPending = pendingForRoom.length ? pendingForRoom[pendingForRoom.length - 1] : undefined;
      const username = real.peer.username ?? real.peer.id;
      const roomList = real.rooms?.rooms ?? [];
      const sortedRooms = [...roomList].sort((a, b) => {
        const at = a.lastMessageAt ? Date.parse(a.lastMessageAt) : 0;
        const bt = b.lastMessageAt ? Date.parse(b.lastMessageAt) : 0;
        return bt - at;
      });
      const latestRoom = sortedRooms.find((room) => room.lastMessageAt) ?? null;
      const latestAt: string | null = latestRoom?.lastMessageAt ?? null;
      const activeRoomMeta = roomList.find((room) => room.id === threadRoomId) ?? null;
      const activeLastAt = lastPersisted?.createdAt ? Date.parse(lastPersisted.createdAt) : 0;
      const latestRoomAt = latestAt ? Date.parse(latestAt) : 0;
      let lastRoomEmoji: string | null = activeRoomMeta?.emoji ?? real.lastRoomEmoji ?? null;
      let lastRoomName: string | null = activeRoomMeta?.name ?? real.lastRoomName ?? null;
      let lastRoomId: string | null = threadRoomId ?? real.lastRoomId ?? null;
      let preview = lastPersisted ? messagePreview(lastPersisted) : "Start the conversation";
      let time = lastPersisted?.time ?? "";
      if (lastPending) {
        preview = messagePreview(lastPending);
        time = lastPending.time;
      } else if (latestRoom && latestRoom.id !== threadRoomId && latestRoomAt > activeLastAt) {
        lastRoomEmoji = latestRoom.emoji;
        lastRoomName = latestRoom.name;
        lastRoomId = latestRoom.id;
        const body = latestRoom.lastMessageBody?.trim() || (latestRoom.lastMessageHasAttachment ? "Attachment" : "Message");
        const own = latestRoom.lastMessageSenderId === real.me.id;
        preview = `${own ? "You: " : ""}${body}`;
        time = latestAt ? clockTime(latestAt) : "";
      }
      const unreadTotal = roomList.length
        ? roomList.reduce((sum, room) => sum + (room.hidden ? 0 : room.unreadCount), 0)
        : real.totalUnread ?? 0;
      const pref = real.conversationId ? preferences[real.conversationId] ?? DEFAULT_CONVERSATION_PREFERENCE : DEFAULT_CONVERSATION_PREFERENCE;
      return {
        key,
        kind: "real",
        id: real.peer.id,
        name: real.peer.name,
        handle: `@${username}`,
        username,
        avatar: real.peer.avatarUrl,
        note: "Direct message",
        presence: "hidden" as const,
        activeNow: false,
        unread: unreadTotal > 0 ? unreadTotal : pref.markedUnread ? 1 : 0,
        pinned: pref.pinned,
        favorite: pref.favorite,
        archived: pref.archived,
        markedUnread: pref.markedUnread,
        preview,
        time,
        muted: pref.muted,
        blocked: blockedPeers.has(real.peer.id),
        realProfileHref: real.peer.username
          ? profilePath(real.peer.username)
          : null,
        realPeerId: real.peer.id,
        conversationId: real.conversationId,
        messages,
        lastRoomEmoji,
        lastRoomName,
        lastRoomId,
      } satisfies ConversationView;
    });

  const allViews = realViews;
  const activeView = allViews.find((view) => view.key === activeKey) ?? null;
  const activeThreadPayload = activeKey ? realThreads[activeKey] ?? null : null;
  const activeRoomsBundle = activeThreadPayload?.rooms ?? null;
  const activeRoom: ChatRoom | null =
    activeRoomsBundle?.rooms.find((room) => room.id === activeRoomId) ??
    activeRoomsBundle?.rooms[0] ??
    null;
  const trimmedQuery = query.trim().toLowerCase();
  const counts = {
    all: allViews.filter((view) => !view.archived).length,
    unread: allViews.filter((view) => !view.archived && view.unread > 0).length,
    favorites: allViews.filter((view) => !view.archived && view.favorite).length,
    archived: allViews.filter((view) => view.archived).length,
  };
  const filteredViews = allViews
    .filter((view) => {
      if (inboxFilter === "archived") return view.archived;
      if (view.archived) return false;
      if (inboxFilter === "unread") return view.unread > 0;
      if (inboxFilter === "favorites") return view.favorite;
      return true;
    })
    .filter((view) => {
      if (!trimmedQuery) return true;
      return [view.name, view.handle, view.preview].some((field) =>
        field.toLowerCase().includes(trimmedQuery)
      );
    })
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  const visibleViews = filteredViews;

  const activeRealConversationId =
    activeView?.kind === "real" ? activeView.conversationId : null;
  useEffect(() => {
    if (!activeRealConversationId) return;
    if (activeRoomId) {
      void markDirectConversationRead(activeRealConversationId, activeRoomId).catch(() => {});
    } else {
      void markDirectConversationRead(activeRealConversationId).catch(() => {});
    }
    const current = preferencesRef.current[activeRealConversationId];
    if (current?.markedUnread) {
      const next = { ...current, markedUnread: false };
      preferencesRef.current = { ...preferencesRef.current, [activeRealConversationId]: next };
      setPreferences((prev) => ({ ...prev, [activeRealConversationId]: next }));
      void updateConversationPreference(activeRealConversationId, { markedUnread: false }).catch(() => {});
    }
  }, [activeRealConversationId, activeRoomId]);

  /* Keep the deep-linkable conversation + room URL in sync. */
  useEffect(() => {
    const thread = activeKey ? realThreads[activeKey] : null;
    if (!thread?.peer.username) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("dm") === thread.peer.username && (params.get("room") ?? null) === (activeRoomId ?? null)) {
      return;
    }
    const next = new URLSearchParams({ dm: thread.peer.username });
    if (activeRoomId) next.set("room", activeRoomId);
    window.history.replaceState(null, "", `/messages?${next.toString()}`);
  }, [activeKey, activeRoomId, realThreads]);

  const selectKey = (key: string) => {
    const thread = realThreadsRef.current[key];
    setActiveKey(key);
    activeKeyRef.current = key;
    setMobileThread(true);
    setRightOpen(false);
    const roomId = thread?.roomId ?? thread?.rooms?.activeRoomId ?? null;
    activeRoomRef.current = roomId;
    setActiveRoomId(roomId);
    if (thread?.peer.username) {
      const params = new URLSearchParams({ dm: thread.peer.username });
      if (roomId) params.set("room", roomId);
      window.history.replaceState(null, "", `/messages?${params.toString()}`);
    }
  };

  const markRead = async (key: string) => {
    const conversationId = realThreads[key]?.conversationId ?? null;
    if (conversationId) {
      try {
        const rooms = realThreads[key]?.rooms?.rooms ?? [];
        if (rooms.length > 0) {
          const results = await Promise.all(
            rooms.map((room) =>
              selectChatRoomAction({
                parentType: "conversation",
                parentId: conversationId,
                roomId: room.id,
              }),
            ),
          );
          const lastOk = [...results].reverse().find((result) => result.ok);
          if (lastOk && lastOk.ok) {
            setRealThreads((previous) =>
              previous[key]
                ? { ...previous, [key]: { ...previous[key], rooms: lastOk.bundle, totalUnread: 0 } }
                : previous,
            );
          }
        } else {
          await markDirectConversationRead(conversationId);
        }
      } catch {
        showToast("Could not mark this as read.");
        return;
      }
    }
    setRealThreads((previous) =>
      previous[key]
        ? { ...previous, [key]: { ...previous[key], totalUnread: 0 } }
        : previous,
    );
    const threadForPref = realThreadsRef.current[key];
    const cid = threadForPref?.conversationId ?? null;
    if (cid) {
      const current = preferencesRef.current[cid] ?? DEFAULT_CONVERSATION_PREFERENCE;
      const next = { ...current, markedUnread: false };
      preferencesRef.current = { ...preferencesRef.current, [cid]: next };
      setPreferences((prev) => ({ ...prev, [cid]: next }));
      void updateConversationPreference(cid, { markedUnread: false }).catch(() => {});
    }
    showToast("Marked as read");
  };

  const updatePreference = useCallback(
    async (key: string, patch: Partial<ConversationPreference>, message?: string) => {
      const thread = realThreadsRef.current[key];
      const cid = thread?.conversationId ?? null;
      if (!cid) {
        showToast("Start the conversation before changing this setting.");
        return false;
      }
      const previous = preferencesRef.current[cid] ?? DEFAULT_CONVERSATION_PREFERENCE;
      const next = { ...previous, ...patch };
      preferencesRef.current = { ...preferencesRef.current, [cid]: next };
      setPreferences((prev) => ({ ...prev, [cid]: next }));
      const applyRollback = () => {
        const current = preferencesRef.current[cid] ?? DEFAULT_CONVERSATION_PREFERENCE;
        const reverted = { ...current };
        for (const key of Object.keys(patch) as (keyof ConversationPreference)[]) {
          if (patch[key] !== undefined && current[key] === Boolean(patch[key])) {
            reverted[key] = previous[key];
          }
        }
        preferencesRef.current = { ...preferencesRef.current, [cid]: reverted };
        setPreferences((prev) => ({ ...prev, [cid]: reverted }));
      };
      // Serialize writes per conversation so quick taps (pin then favorite)
      // cannot land out of order and revert each other.
      const prior = prefQueueRef.current.get(cid) ?? Promise.resolve();
      const task = prior
        .catch(() => {})
        .then(async (): Promise<{ ok: true } | { ok: false; error: string }> => {
          try {
            const result = await updateConversationPreference(cid, patch);
            if (!result.ok) return { ok: false, error: result.error };
            return { ok: true };
          } catch {
            return { ok: false, error: "Could not save that conversation setting." };
          }
        });
      prefQueueRef.current.set(cid, task);
      const result = await task;
      if (result.ok) {
        if (message) showToast(message);
        return true;
      }
      applyRollback();
      showToast(result.error);
      return false;
    },
    [showToast]
  );

  const toggleMute = (key: string) => {
    const view = allViews.find((entry) => entry.key === key);
    if (!view) return;
    const willMute = !view.muted;
    void updatePreference(
      key,
      { muted: willMute },
      willMute
        ? `Notifications muted for ${view.name}`
        : `Notifications unmuted for ${view.name}`
    );
  };

  const togglePin = (key: string) => {
    const view = allViews.find((entry) => entry.key === key);
    if (!view) return;
    void updatePreference(
      key,
      { pinned: !view.pinned },
      view.pinned ? `${view.name} unpinned` : `${view.name} pinned`
    );
  };

  const toggleFavorite = (key: string) => {
    const view = allViews.find((entry) => entry.key === key);
    if (!view) return;
    void updatePreference(
      key,
      { favorite: !view.favorite },
      view.favorite
        ? `${view.name} removed from favorites`
        : `${view.name} added to favorites`
    );
  };

  const markUnread = (key: string) => {
    const view = allViews.find((entry) => entry.key === key);
    if (!view) return;
    if (activeKey === key) {
      setActiveKey(null);
      activeKeyRef.current = null;
      setActiveRoomId(null);
      activeRoomRef.current = null;
      setMobileThread(false);
      setRightOpen(false);
      window.history.replaceState(null, "", "/messages");
    }
    void updatePreference(key, { markedUnread: true }, "Marked as unread");
  };

  const archiveConversation = (key: string) => {
    const view = allViews.find((entry) => entry.key === key);
    if (!view) return;
    const archiving = !view.archived;
    if (archiving && activeKey === key) {
      setActiveKey(null);
      activeKeyRef.current = null;
      setActiveRoomId(null);
      activeRoomRef.current = null;
      setMobileThread(false);
      setRightOpen(false);
      window.history.replaceState(null, "", "/messages");
    }
    void updatePreference(
      key,
      { archived: archiving },
      archiving ? `${view.name} archived` : `${view.name} restored`
    );
  };

  const toggleBlock = async (key: string) => {
    const view = allViews.find((entry) => entry.key === key);
    const peerId = view?.realPeerId ?? null;
    if (!view || !peerId) {
      showToast("This member cannot be blocked from here.");
      return;
    }
    if (blockBusyRef.current.has(peerId)) return;
    blockBusyRef.current.add(peerId);
    const willBlock = !blockedPeers.has(peerId);
    setBlockedPeers((previous) => {
      const next = new Set(previous);
      if (willBlock) next.add(peerId);
      else next.delete(peerId);
      return next;
    });
    try {
      const result = await toggleUserBlock(peerId, willBlock);
      if (!result.ok) throw new Error(result.error);
      showToast(willBlock ? `${view.name} blocked` : `${view.name} unblocked`);
    } catch (cause) {
      setBlockedPeers((previous) => {
        const next = new Set(previous);
        if (willBlock) next.delete(peerId);
        else next.add(peerId);
        return next;
      });
      showToast(
        cause instanceof Error && cause.message
          ? cause.message
          : "Could not update block status."
      );
    } finally {
      blockBusyRef.current.delete(peerId);
    }
  };

  const openProfile = (view: ConversationView) => {
    if (view.realProfileHref) {
      router.push(view.realProfileHref);
      return;
    }
    setRightOpen(true);
    showToast(`Showing ${view.name}'s profile details`);
  };

  const sendReal = async (
    key: string,
    payload: OutgoingPayload
  ): Promise<ComposerResult> => {
    const data = realThreads[key];
    if (!data) return { ok: false, error: "Conversation not found." };
    const roomIdForSend =
      key === activeKeyRef.current
        ? activeRoomRef.current
        : data.roomId ?? data.rooms?.activeRoomId ?? null;
    const roomForSend = data.rooms?.rooms.find((room) => room.id === roomIdForSend) ?? null;
    if (roomForSend?.status === "paused") {
      return { ok: false, error: "This room is paused. Resume it before sending." };
    }
    let conversationId = data.conversationId;
    if (!conversationId) {
      try {
        const started = await startDirectConversation(data.peer.id);
        if (!started.ok) return { ok: false, error: started.error };
        conversationId = started.conversationId;
        setRealThreads((previous) =>
          previous[key]
            ? {
                ...previous,
                [key]: { ...previous[key], conversationId: conversationId as string },
              }
            : previous
        );
      } catch {
        return { ok: false, error: "Could not start this conversation. Try again." };
      }
    }
    const activeConversationId = conversationId;
    const pendingId = `pending-${newId()}`;
    const replyTarget = payload.replyToId
      ? data.messages.find((message) => message.id === payload.replyToId)
      : null;
    const pendingMessage: ChatMsg = {
      id: pendingId,
      own: true,
      name: data.me.name || me.name,
      avatar: me.avatarUrl ?? "",
      text: payload.text.trim(),
      time: clockTime(),
      kind: payload.giphy ? "gif" : payload.attachment?.kind ?? "text",
      attachmentUrl: payload.giphy?.url ?? payload.attachment?.previewUrl ?? null,
      attachmentMime: payload.giphy
        ? "image/gif"
        : payload.attachment?.mime ?? null,
      filename: payload.attachment?.filename ?? null,
      pending: true,
      roomId: roomIdForSend,
      replyTo: replyTarget ? replyPreviewText(replyTarget) : undefined,
    };
    setRealPending((previous) => ({
      ...previous,
      [key]: [...(previous[key] ?? []), pendingMessage],
    }));
    let uploadedPath: string | null = null;
    try {
      let attachmentInput: DirectAttachmentInput | null = null;
      if (payload.attachment) {
        const uploaded = await uploadChatAttachment(
          activeConversationId,
          data.me.id,
          payload.attachment
        );
        uploadedPath = uploaded.path;
        attachmentInput = uploaded.input;
      }
      const result = await sendDirectMessage({
        conversationId: activeConversationId,
        roomId: roomIdForSend,
        body: payload.text.trim(),
        replyToId: payload.replyToId ?? null,
        giphy: payload.giphy
          ? {
              id: payload.giphy.id,
              url: payload.giphy.url,
              surface: payload.giphy.surface,
              width: payload.giphy.width,
              height: payload.giphy.height,
            }
          : null,
        attachment: payload.giphy ? null : attachmentInput,
      });
      if (!result.ok) throw new Error(result.error);
      setRealPending((previous) => ({
        ...previous,
        [key]: (previous[key] ?? []).filter((item) => item.id !== pendingId),
      }));
      setRealThreads((previous) => {
        const existing = previous[key];
        if (!existing) return previous;
        const merged = sortMessages([
          ...existing.messages.filter((item) => item.id !== result.message.id),
          result.message,
        ]);
        return {
          ...previous,
          [key]: {
            ...existing,
            conversationId: activeConversationId,
            messages: merged,
          },
        };
      });
      return { ok: true };
    } catch (cause) {
      if (uploadedPath) {
        void supabaseBrowser()
          .storage.from("chat")
          .remove([uploadedPath])
          .catch(() => {});
      }
      setRealPending((previous) => ({
        ...previous,
        [key]: (previous[key] ?? []).filter((item) => item.id !== pendingId),
      }));
      return {
        ok: false,
        error:
          cause instanceof Error && cause.message
            ? cause.message
            : "Could not send your message. Try again.",
      };
    }
  };

  const handleSend = async (payload: ComposerPayload): Promise<ComposerResult> => {
    if (!activeView) return { ok: false, error: "Select a profile to chat." };
    if (activeView.kind !== "real") {
      return { ok: false, error: "This conversation is not available." };
    }
    if (activeRoom?.status === "paused") {
      return { ok: false, error: "This room is paused. Resume it before sending." };
    }
    return sendReal(activeView.key, payload);
  };

  const handleNewConversationPick = async (peer: DirectPeer) => {
    if (startingPeerId) return;
    setStartingPeerId(peer.id);
    showToast(`Opening conversation with ${peer.name}…`);
    try {
      const result = await openDirectThreadAction(peer.id);
      if (!result.ok) {
        showToast(result.error || "Could not open this conversation.");
        return;
      }
      const thread = result.thread;
      const key = realKeyOf(thread.peer);
      const initialRoom =
        thread.rooms?.rooms.find((room) => room.id === thread.roomId) ??
        thread.rooms?.rooms.find((room) => room.id === thread.rooms?.activeRoomId) ??
        null;
      setRealThreads((previous) => ({
        ...previous,
        [key]: {
          key,
          conversationId: thread.conversationId,
          peer: thread.peer,
          me: { ...thread.me, avatarUrl: me.avatarUrl ?? null },
          messages: thread.messages,
          hasMore: thread.hasMore,
          pinned: thread.pinned,
          roomId: thread.roomId,
          rooms: thread.rooms,
          peerLastReadAt: thread.peerLastReadAt,
          lastRoomEmoji: initialRoom?.emoji ?? null,
          lastRoomName: initialRoom?.name ?? null,
          lastRoomId: thread.roomId,
        },
      }));
      setActiveKey(key);
      activeKeyRef.current = key;
      setMobileThread(true);
      setRightOpen(false);
      const roomId = thread.roomId ?? thread.rooms?.activeRoomId ?? null;
      activeRoomRef.current = roomId;
      setActiveRoomId(roomId);
      if (thread.peer.username) {
        const params = new URLSearchParams({ dm: thread.peer.username });
        if (roomId) params.set("room", roomId);
        window.history.replaceState(null, "", `/messages?${params.toString()}`);
      }
      if (thread.conversationId) {
        void markDirectConversationRead(thread.conversationId, roomId).catch(() => {});
      }
    } catch {
      showToast("Could not open this conversation. Try again.");
    } finally {
      setStartingPeerId(null);
    }
  };

  const openGifPicker = () => {
    setGifError(null);
    setGifOpen(true);
  };

  const handleGifPick = async (media: GiphyMedia) => {
    if (!activeView || gifBusy) return;
    setGifBusy(true);
    setGifError(null);
    if (activeView.kind !== "real") {
      setGifBusy(false);
      setGifError("GIFs are available in direct messages.");
      return;
    }
    const result = await sendReal(activeView.key, {
      text: "",
      attachment: null,
      giphy: media,
    });
    setGifBusy(false);
    if (!result.ok) {
      setGifError(result.error ?? "Could not send that GIF.");
      return;
    }
    setGifOpen(false);
  };

  const openSuggySheet = (draft: string) => {
    if (!activeView) return;
    const last = lastThreadMessage(activeView.messages);
    const source = draft.trim() || last?.text.trim() || "";
    const cleaned = source.replace(/^You:\s*/i, "");
    const title = cleaned.slice(0, 80);
    const body = draft.trim()
      ? draft.trim()
      : cleaned
        ? `${cleaned}\n\nShared from my conversation with ${activeView.name} (${activeView.handle}).`
        : "";
    setSuggyContext({ title, body });
    setSuggyKey((key) => key + 1);
  };

  const openCall = async (mode: "voice" | "video") => {
    if (!activeView?.realPeerId) {
      showToast("This conversation cannot be called.");
      return;
    }
    const result = await startCall({
      conversationId: activeView.conversationId,
      peerId: activeView.realPeerId,
      callType: mode,
    });
    if (!result.ok && result.error) showToast(result.error);
  };

  return (
    <main
      className="messages-page relative flex h-dvh max-h-dvh w-full min-w-0 flex-1 flex-col overflow-hidden bg-[var(--bg)] text-[var(--text)]"
      style={viewportHeight ? { height: `${viewportHeight}px` } : undefined}
    >
      <div
        className={cn(
          "mx-auto flex min-h-0 min-w-0 w-full flex-1 gap-0 md:gap-3 md:p-3 xl:gap-6 xl:p-5",
          collapsed ? "max-w-[1580px]" : "max-w-[1460px]"
        )}
      >
        <ConversationList
          entries={visibleViews}
          activeKey={activeView?.key ?? null}
          query={query}
          onQueryChange={setQuery}
          hiddenOnMobile={Boolean(activeView && mobileThread)}
          filter={inboxFilter}
          counts={counts}
          onFilterChange={setInboxFilter}
          onSelect={selectKey}
          onMarkRead={(key) => void markRead(key)}
          onMarkUnread={markUnread}
          onToggleMute={toggleMute}
          onTogglePin={togglePin}
          onToggleFavorite={toggleFavorite}
          onArchive={archiveConversation}
          onOpenProfile={(key) => {
            const view = allViews.find((entry) => entry.key === key);
            if (view) openProfile(view);
          }}
          candidates={candidates}
          startingPeerId={startingPeerId}
          onNewConversationPick={(peer) => void handleNewConversationPick(peer)}
        />

        {activeView && activeRealConversationId && activeRoomsBundle ? (
          <RoomsPanel
            bundle={activeRoomsBundle}
            activeRoomId={activeRoomId ?? activeRoomsBundle.activeRoomId}
            onSelectRoom={(roomId) => {
              if (activeView) void openRoomForKey(activeView.key, roomId);
            }}
            onBundleChange={handleRoomsBundle}
            onToast={showToast}
          />
        ) : null}

        {activeView ? (
          <ChatPanel
            key={activeView.key}
            view={activeView}
            mobileActive={mobileThread}
            rightOpen={rightOpen}
            onBack={() => {
              setMobileThread(false);
              setActiveKey(null);
              activeKeyRef.current = null;
              setActiveRoomId(null);
              activeRoomRef.current = null;
              setRightOpen(false);
              window.history.replaceState(null, "", "/messages");
            }}
            onToggleDetails={() => setRightOpen((open) => !open)}
            onOpenProfile={() => openProfile(activeView)}
            onMute={() => toggleMute(activeView.key)}
            onBlock={() => toggleBlock(activeView.key)}
            onCall={(mode) => void openCall(mode)}
            viewerId={me.id}
            viewerName={me.name}
            onSend={handleSend}
            onCreateSuggy={openSuggySheet}
            onOpenGif={openGifPicker}
            onToast={showToast}
            onDeleteMessage={(messageId) =>
              activeView ? handleInboxDelete(activeView.key, messageId) : undefined
            }
            onReactMessage={(messageId, emoji) => {
              if (activeView) void handleInboxReact(activeView.key, messageId, emoji);
            }}
            onForwarded={() => {
              if (activeView?.kind === "real") {
                void refreshInboxThread(activeView.key, activeRoomId);
              }
            }}
            activeRoom={activeRoom}
            roomsBundle={activeRoomsBundle}
            onRoomsBundleChange={handleRoomsBundle}
            onOpenRoom={(roomId) => {
              if (!activeKey) return;
              if (roomId === activeRoomId) return;
              if (!activeRoomsBundle?.rooms.some((room) => room.id === roomId)) {
                showToast("That room is no longer available.");
                return;
              }
              void openRoomForKey(activeKey, roomId);
            }}
          />
        ) : (
          <EmptyChatPanel />
        )}

        {activeView && rightOpen ? (
          <ProfileDetailsPanel
            view={activeView}
            now={null}
            onClose={() => setRightOpen(false)}
            onMute={() => toggleMute(activeView.key)}
            onBlock={() => toggleBlock(activeView.key)}
          />
        ) : null}
      </div>

      {gifOpen ? (
        <div
          role="presentation"
          className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
          onClick={() => {
            if (!gifBusy) setGifOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Choose a GIF"
            onClick={(event) => event.stopPropagation()}
            className="sheet-in flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[24px] border border-[var(--line-strong)] bg-[#111113] sm:rounded-[24px]"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-[var(--line)] px-4 py-3">
              <h2 className="text-[15px] font-bold tracking-tight">GIF</h2>
              <button
                type="button"
                onClick={() => setGifOpen(false)}
                disabled={gifBusy}
                aria-label="Close GIF picker"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--silver)] transition hover:bg-[var(--surface-3)] hover:text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>
            <div className="chat-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-4">
              <GiphyPicker
                onPick={(media) => void handleGifPick(media)}
                busy={gifBusy}
                error={gifError}
              />
            </div>
          </div>
        </div>
      ) : null}

      {suggyContext ? (
        <SuggestSheet
          key={suggyKey}
          groups={groups}
          viewerId={me.id}
          initialTitle={suggyContext.title}
          initialBody={suggyContext.body}
          onClose={() => setSuggyContext(null)}
          onSent={(groupName) => {
            setSuggyContext(null);
            showToast(`Suggested to ${groupName} for voting`);
          }}
        />
      ) : null}

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-6 left-1/2 z-[95] max-w-[calc(100%-2rem)] -translate-x-1/2 truncate rounded-full border border-[var(--line-strong)] bg-[#1a1a1e] px-4 py-2 text-[13px] font-medium text-white shadow-2xl"
        >
          {toast}
        </div>
      ) : null}
    </main>
  );
}


