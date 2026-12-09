"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from "react";
import { ArrowDown, ImagePlus } from "lucide-react";
import {
  CHAT_MAX_BODY,
  CHAT_MAX_IMAGE_BYTES,
  chatImageExtension,
  isChatImageMime,
  type ChatImageMime,
} from "@/lib/chat";
import type {
  ChatMember,
  ChatMessage,
  ChatReaction,
  ChatRead,
  ChatReplyPreview,
  PinnedMessage,
} from "@/lib/data/messages";
import {
  editChatMessage,
  markConversationRead as markReadAction,
  pinChatMessage,
  sendChatMessage,
  syncChatMessages,
  toggleChatReaction,
} from "@/lib/actions/messages";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { ChatHeader } from "./chat/ChatHeader";
import { ChatSearch } from "./chat/ChatSearch";
import { DayDivider, UnreadDivider } from "./chat/ChatDividers";
import { GroupInfoDrawer } from "./chat/GroupInfoDrawer";
import { ImageLightbox } from "./chat/ImageLightbox";
import { MessageComposer } from "./chat/MessageComposer";
import { MessageGroup } from "./chat/MessageGroup";
import { PendingBubble } from "./chat/PendingBubble";
import { PinnedPanel } from "./chat/PinnedPanel";
import { buildTimeline, imageSize, newId, type PendingSend } from "./chat/chat-ui";

type MessageRow = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  attachment_path: string | null;
  attachment_mime: string | null;
  attachment_width: number | null;
  attachment_height: number | null;
  deleted_at: string | null;
  created_at: string;
  reply_to_id: string | null;
  edited_at: string | null;
  pinned_at: string | null;
  pinned_by: string | null;
};

type ReactionRow = {
  message_id: string;
  user_id: string;
  emoji: string;
};

type ReadRow = {
  user_id: string;
  last_read_at: string;
};

type ChatRoomProps = {
  conversationId: string;
  slug: string;
  group: { name: string; active: boolean };
  me: { id: string; name: string; avatarUrl: string | null };
  members: ChatMember[];
  initialMessages: ChatMessage[];
  initialReads: ChatRead[];
  initialPinned: PinnedMessage[];
  isLeader: boolean;
  lastReadAt: string | null;
};

function fromRow(
  row: MessageRow,
  memberById: Map<string, ChatMember>,
  meId: string,
  isLeader: boolean
): ChatMessage {
  const member = memberById.get(row.sender_id);
  const deleted = !!row.deleted_at;

  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    senderName: member?.name ?? "Member",
    senderAvatarUrl: member?.avatarUrl ?? null,
    body: deleted ? "" : row.body,
    attachmentPath: deleted ? null : row.attachment_path,
    attachmentUrl: null,
    attachmentMime: deleted ? null : row.attachment_mime,
    attachmentWidth: deleted ? null : row.attachment_width,
    attachmentHeight: deleted ? null : row.attachment_height,
    createdAt: row.created_at,
    deletedAt: row.deleted_at,
    editedAt: deleted ? null : row.edited_at,
    pinnedAt: deleted ? null : row.pinned_at,
    pinnedBy: deleted ? null : row.pinned_by,
    replyToId: deleted ? null : row.reply_to_id,
    replyTo: null,
    reactions: [],
    canEdit: !deleted && row.sender_id === meId,
    canDelete: !deleted && (row.sender_id === meId || isLeader),
  };
}

function asDeleted(message: ChatMessage): ChatMessage {
  return {
    ...message,
    body: "",
    attachmentPath: null,
    attachmentUrl: null,
    attachmentMime: null,
    attachmentWidth: null,
    attachmentHeight: null,
    deletedAt: message.deletedAt ?? new Date().toISOString(),
    editedAt: null,
    pinnedAt: null,
    pinnedBy: null,
    replyToId: null,
    replyTo: null,
    reactions: [],
    canEdit: false,
    canDelete: false,
  };
}

function toPinned(message: ChatMessage): PinnedMessage {
  return {
    id: message.id,
    senderId: message.senderId,
    senderName: message.senderName,
    body: message.body,
    hasImage: !!message.attachmentUrl,
    createdAt: message.createdAt,
    deletedAt: message.deletedAt,
  };
}

function toPinnedFromRow(
  row: MessageRow,
  memberById: Map<string, ChatMember>
): PinnedMessage {
  const member = memberById.get(row.sender_id);
  return {
    id: row.id,
    senderId: row.sender_id,
    senderName: member?.name ?? "Member",
    body: row.deleted_at ? "" : row.body,
    hasImage: !row.deleted_at && !!row.attachment_path,
    createdAt: row.created_at,
    deletedAt: row.deleted_at,
  };
}

function applyReaction(
  message: ChatMessage,
  userId: string,
  userName: string,
  emoji: string,
  add: boolean,
  meId: string
): ChatMessage {
  const groups: ChatReaction[] = message.reactions.map((group) => ({
    ...group,
    users: [...group.users],
  }));

  let group = groups.find((item) => item.emoji === emoji);
  if (add) {
    if (!group) {
      group = { emoji, count: 0, mine: false, users: [] };
      groups.push(group);
    }
    if (!group.users.some((user) => user.id === userId)) {
      group.users.push({ id: userId, name: userName });
      group.count = group.users.length;
    }
  } else if (group) {
    group.users = group.users.filter((user) => user.id !== userId);
    group.count = group.users.length;
  }

  const reactions = groups
    .filter((item) => item.count > 0)
    .map((item) => ({
      ...item,
      mine: item.users.some((user) => user.id === meId),
    }))
    .sort((a, b) => b.count - a.count || a.emoji.localeCompare(b.emoji));

  return { ...message, reactions };
}

export function ChatRoom({
  conversationId,
  slug,
  group,
  me,
  members,
  initialMessages,
  initialReads,
  initialPinned,
  isLeader,
  lastReadAt,
}: ChatRoomProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [pending, setPending] = useState<PendingSend[]>([]);
  const [reads, setReads] = useState<ChatRead[]>(initialReads);
  const [pinned, setPinned] = useState<PinnedMessage[]>(initialPinned);
  const [text, setText] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [connected, setConnected] = useState(false);
  const [newCount, setNewCount] = useState(0);
  const [scrollDistance, setScrollDistance] = useState(0);
  const [lightbox, setLightbox] = useState<ChatMessage | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchActive, setSearchActive] = useState(0);
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [editing, setEditing] = useState<ChatMessage | null>(null);
  const [onlineIds, setOnlineIds] = useState<Set<string>>(() => new Set());
  const [typingUsers, setTypingUsers] = useState<
    Map<string, { name: string; at: number }>
  >(() => new Map());

  const memberById = useMemo(
    () => new Map(members.map((member) => [member.id, member])),
    [members]
  );

  const scrollRef = useRef<HTMLDivElement>(null);
  const nearBottomRef = useRef(true);
  const totalRef = useRef(initialMessages.length);
  const readTimerRef = useRef<number | null>(null);
  const previewRef = useRef<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const latestIsoRef = useRef(initialMessages.at(-1)?.createdAt ?? null);
  const messagesRef = useRef(initialMessages);
  const syncingRef = useRef(false);
  const sendingRef = useRef(false);
  const channelRef = useRef<ReturnType<ReturnType<typeof supabaseBrowser>["channel"]> | null>(
    null
  );
  const subscribedRef = useRef(false);
  const typingSentAtRef = useRef(0);
  const dragDepthRef = useRef(0);

  const myLastReadAt = useMemo(
    () => reads.find((entry) => entry.userId === me.id)?.lastReadAt ?? lastReadAt,
    [lastReadAt, me.id, reads]
  );

  const timeline = useMemo(
    () => buildTimeline(messages, me.id, myLastReadAt),
    [messages, me.id, myLastReadAt]
  );

  const searchMatches = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return [] as string[];
    return messages
      .filter((message) => !message.deletedAt && message.body.toLowerCase().includes(query))
      .map((message) => message.id);
  }, [messages, searchQuery]);

  const typingNames = useMemo(
    () => Array.from(typingUsers.values()).map((entry) => entry.name).filter(Boolean),
    [typingUsers]
  );

  const lastOwnId = useMemo(
    () =>
      [...messages]
        .reverse()
        .find((message) => message.senderId === me.id && !message.deletedAt)?.id ?? null,
    [me.id, messages]
  );

  const seenLabel = useMemo(() => {
    const lastOwn = messages.find((message) => message.id === lastOwnId);
    if (!lastOwn) return null;
    const others = members.filter((member) => member.id !== me.id);
    if (others.length === 0) return null;

    const seen = others.filter((member) => {
      const read = reads.find((entry) => entry.userId === member.id);
      return read ? Date.parse(read.lastReadAt) >= Date.parse(lastOwn.createdAt) : false;
    }).length;

    if (seen === 0) return null;
    return seen >= others.length ? "Seen by all" : `Seen by ${seen}`;
  }, [lastOwnId, me.id, members, messages, reads]);

  const scrollToBottom = useCallback((smooth = true) => {
    const element = scrollRef.current;
    if (!element) return;
    element.scrollTo({ top: element.scrollHeight, behavior: smooth ? "smooth" : "auto" });
    nearBottomRef.current = true;
    setScrollDistance(0);
    setNewCount(0);
  }, []);

  const attachScroller = useCallback((node: HTMLDivElement | null) => {
    scrollRef.current = node;
    if (node) node.scrollTop = node.scrollHeight;
  }, []);

  const closeLightbox = useCallback(() => setLightbox(null), []);
  const closeInfo = useCallback(() => setInfoOpen(false), []);
  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setSearchQuery("");
    setSearchActive(0);
  }, []);

  const scheduleRead = useCallback(() => {
    if (readTimerRef.current !== null) window.clearTimeout(readTimerRef.current);
    readTimerRef.current = window.setTimeout(() => {
      readTimerRef.current = null;
      if (document.visibilityState !== "visible") return;
      void markReadAction(slug)
        .then(() => {
          const now = new Date().toISOString();
          setReads((prev) => [
            ...prev.filter((entry) => entry.userId !== me.id),
            { userId: me.id, lastReadAt: now },
          ]);
          window.dispatchEvent(new Event("ds:messages-read"));
        })
        .catch(() => {});
    }, 400);
  }, [me.id, slug]);

  const receive = useCallback(
    async (row: MessageRow) => {
      let replyTo: ChatReplyPreview | null = null;

      if (row.reply_to_id) {
        const local = messagesRef.current.find((item) => item.id === row.reply_to_id);
        if (local) {
          replyTo = {
            id: local.id,
            senderName: local.senderName,
            body: local.body,
            hasImage: !!local.attachmentUrl,
            deleted: !!local.deletedAt,
          };
        } else {
          const sb = supabaseBrowser();
          const { data } = await sb
            .from("messages")
            .select("id, sender_id, body, attachment_path, deleted_at")
            .eq("id", row.reply_to_id)
            .maybeSingle();
          if (data) {
            const member = memberById.get(data.sender_id);
            replyTo = {
              id: data.id,
              senderName: member?.name ?? "Member",
              body: data.deleted_at ? "" : data.body,
              hasImage: !data.deleted_at && !!data.attachment_path,
              deleted: !!data.deleted_at,
            };
          }
        }
      }

      const message: ChatMessage = {
        ...fromRow(row, memberById, me.id, isLeader),
        replyTo,
      };

      setMessages((prev) =>
        prev.some((item) => item.id === message.id) ? prev : [...prev, message]
      );
      if (row.sender_id !== me.id && !row.deleted_at) scheduleRead();

      if (message.attachmentPath) {
        const sb = supabaseBrowser();
        const { data } = await sb.storage
          .from("chat")
          .createSignedUrl(message.attachmentPath, 3600);
        const signedUrl = data?.signedUrl;
        if (signedUrl) {
          setMessages((prev) =>
            prev.map((item) =>
              item.id === message.id ? { ...item, attachmentUrl: signedUrl } : item
            )
          );
        }
      }
    },
    [isLeader, me.id, memberById, scheduleRead]
  );

  const syncNow = useCallback(async () => {
    if (syncingRef.current) return;
    syncingRef.current = true;
    try {
      const incoming = await syncChatMessages(slug, latestIsoRef.current);
      if (incoming.length === 0) return;

      setMessages((prev) => {
        const ids = new Set(prev.map((item) => item.id));
        const additions = incoming.filter((item) => !ids.has(item.id));
        return additions.length > 0 ? [...prev, ...additions] : prev;
      });

      if (
        document.visibilityState === "visible" &&
        incoming.some((item) => item.senderId !== me.id && !item.deletedAt)
      ) {
        scheduleRead();
      }
    } catch {
      // A later reconnect, focus event, or poll will retry.
    } finally {
      syncingRef.current = false;
    }
  }, [me.id, scheduleRead, slug]);

  const broadcastTyping = useCallback(() => {
    const channel = channelRef.current;
    if (!channel || !subscribedRef.current) return;
    const now = Date.now();
    if (now - typingSentAtRef.current < 1_800) return;
    typingSentAtRef.current = now;
    void channel.send({
      type: "broadcast",
      event: "typing",
      payload: { userId: me.id, name: me.name, typing: true },
    });
  }, [me.id, me.name]);

  const stopTyping = useCallback(() => {
    typingSentAtRef.current = 0;
    const channel = channelRef.current;
    if (!channel || !subscribedRef.current) return;
    void channel.send({
      type: "broadcast",
      event: "typing",
      payload: { userId: me.id, name: me.name, typing: false },
    });
  }, [me.id, me.name]);

  // Realtime subscription: messages, reactions, read markers, presence, typing.
  useEffect(() => {
    const sb = supabaseBrowser();
    const channel = sb
      .channel(`chat:${conversationId}`, {
        config: { presence: { key: me.id } },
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
          void receive(payload.new as MessageRow);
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
          const row = payload.new as MessageRow;
          const member = memberById.get(row.sender_id);

          setMessages((prev) =>
            prev.map((item) => {
              if (item.id === row.id) {
                if (row.deleted_at) return asDeleted(item);
                return {
                  ...item,
                  body: row.body,
                  attachmentPath: row.attachment_path,
                  attachmentMime: row.attachment_mime,
                  attachmentWidth: row.attachment_width,
                  attachmentHeight: row.attachment_height,
                  editedAt: row.edited_at,
                  pinnedAt: row.pinned_at,
                  pinnedBy: row.pinned_by,
                  replyToId: row.reply_to_id,
                };
              }
              if (item.replyToId === row.id && item.replyTo) {
                return {
                  ...item,
                  replyTo: row.deleted_at
                    ? { ...item.replyTo, body: "", hasImage: false, deleted: true }
                    : {
                        ...item.replyTo,
                        senderName: member?.name ?? item.replyTo.senderName,
                        body: row.body,
                        hasImage: !!row.attachment_path,
                        deleted: false,
                      },
                };
              }
              return item;
            })
          );

          setPinned((prev) => {
            if (row.deleted_at || !row.pinned_at) {
              return prev.filter((item) => item.id !== row.id);
            }
            const next = toPinnedFromRow(row, memberById);
            return prev.some((item) => item.id === row.id)
              ? prev.map((item) => (item.id === row.id ? next : item))
              : [next, ...prev];
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "message_reactions",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const row = payload.new as ReactionRow;
          const member = memberById.get(row.user_id);
          setMessages((prev) =>
            prev.map((item) =>
              item.id === row.message_id
                ? applyReaction(
                    item,
                    row.user_id,
                    member?.name ?? "Member",
                    row.emoji,
                    true,
                    me.id
                  )
                : item
            )
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "message_reactions",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const row = payload.old as ReactionRow;
          const member = memberById.get(row.user_id);
          setMessages((prev) =>
            prev.map((item) =>
              item.id === row.message_id
                ? applyReaction(
                    item,
                    row.user_id,
                    member?.name ?? "Member",
                    row.emoji,
                    false,
                    me.id
                  )
                : item
            )
          );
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
          const row = payload.new as ReadRow;
          if (!row?.user_id || !row.last_read_at) return;
          setReads((prev) => [
            ...prev.filter((entry) => entry.userId !== row.user_id),
            { userId: row.user_id, lastReadAt: row.last_read_at },
          ]);
        }
      )
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState() as Record<
          string,
          Array<{ user_id?: string; name?: string }>
        >;
        const ids = new Set<string>();
        for (const entries of Object.values(state)) {
          for (const entry of entries) {
            if (entry.user_id) ids.add(entry.user_id);
          }
        }
        setOnlineIds(ids);
        setTypingUsers((prev) => {
          if (prev.size === 0) return prev;
          let changed = false;
          const next = new Map(prev);
          for (const id of next.keys()) {
            if (!ids.has(id)) {
              next.delete(id);
              changed = true;
            }
          }
          return changed ? next : prev;
        });
      })
      .on("broadcast", { event: "typing" }, (event) => {
        const payload = event.payload as {
          userId?: string;
          name?: string;
          typing?: boolean;
        };
        if (!payload.userId || payload.userId === me.id) return;
        setTypingUsers((prev) => {
          const next = new Map(prev);
          if (payload.typing) {
            next.set(payload.userId as string, {
              name: payload.name || "Someone",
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
          void channel.track({ user_id: me.id, name: me.name });
          void syncNow();
        }
      });

    return () => {
      subscribedRef.current = false;
      channelRef.current = null;
      void sb.removeChannel(channel);
    };
  }, [conversationId, me.id, me.name, memberById, receive, syncNow]);

  // Polling fallback only while the socket is down.
  useEffect(() => {
    if (connected) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") void syncNow();
    }, 15_000);
    return () => window.clearInterval(id);
  }, [connected, syncNow]);

  // First open marks the conversation read; returning to the tab and new
  // incoming messages re-run the debounced mark.
  useEffect(() => {
    scheduleRead();
    return () => {
      if (readTimerRef.current !== null) {
        window.clearTimeout(readTimerRef.current);
        readTimerRef.current = null;
        void markReadAction(slug).catch(() => {});
      }
    };
  }, [scheduleRead, slug]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      scheduleRead();
      void syncNow();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [scheduleRead, syncNow]);

  useEffect(() => {
    messagesRef.current = messages;
    const last = messages.at(-1);
    if (last) latestIsoRef.current = last.createdAt;
  }, [messages]);

  // Expire typing indicators if a stop event never arrives.
  useEffect(() => {
    const id = window.setInterval(() => {
      setTypingUsers((prev) => {
        if (prev.size === 0) return prev;
        const now = Date.now();
        let changed = false;
        const next = new Map(prev);
        for (const [userId, entry] of next) {
          if (now - entry.at > 3_000) {
            next.delete(userId);
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 1_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const total = messages.length + pending.length;
    const previous = totalRef.current;
    if (total === previous) return;
    totalRef.current = total;
    if (total < previous) return;

    const latest = messages.at(-1);
    const own = pending.length > 0 || latest?.senderId === me.id;
    if (own || nearBottomRef.current) {
      scrollToBottom(true);
    } else {
      setNewCount((count) => count + (total - previous));
    }
  }, [me.id, messages, pending, scrollToBottom]);

  useEffect(() => {
    if (!searchOpen || searchMatches.length === 0) return;
    const id = searchMatches[Math.min(searchActive, searchMatches.length - 1)];
    if (!id) return;
    window.requestAnimationFrame(() => {
      document
        .getElementById(`message-${id}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }, [searchActive, searchMatches, searchOpen]);

  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  const handleScroll = () => {
    const element = scrollRef.current;
    if (!element) return;
    const distance = element.scrollHeight - element.scrollTop - element.clientHeight;
    setScrollDistance(distance);
    const near = distance < 100;
    nearBottomRef.current = near;
    if (near) setNewCount(0);
  };

  const pickImage = useCallback((file: File) => {
    setError(null);
    if (!isChatImageMime(file.type)) {
      setError("Choose a JPEG, PNG, WebP, or GIF image.");
      return;
    }
    if (file.size > CHAT_MAX_IMAGE_BYTES) {
      setError("Images must be 5 MB or smaller.");
      return;
    }
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const url = URL.createObjectURL(file);
    previewRef.current = url;
    setImageFile(file);
    setImagePreview(url);
  }, []);

  const clearImage = useCallback(() => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    setImageFile(null);
    setImagePreview(null);
  }, []);

  const handleDeleted = useCallback((id: string) => {
    setMessages((prev) =>
      prev.map((item) => {
        if (item.id === id) return asDeleted(item);
        if (item.replyToId === id && item.replyTo) {
          return {
            ...item,
            replyTo: { ...item.replyTo, body: "", hasImage: false, deleted: true },
          };
        }
        return item;
      })
    );
    setPinned((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const startReply = useCallback((message: ChatMessage) => {
    if (message.deletedAt) return;
    setReplyingTo(message);
    setEditing(null);
    setError(null);
    window.requestAnimationFrame(() => textareaRef.current?.focus());
  }, []);

  const cancelReply = useCallback(() => setReplyingTo(null), []);

  const startEdit = useCallback(
    (message: ChatMessage) => {
      if (!message.canEdit || message.deletedAt) return;
      setEditing(message);
      setReplyingTo(null);
      setError(null);
      setText(message.body);
      clearImage();
      window.requestAnimationFrame(() => textareaRef.current?.focus());
    },
    [clearImage]
  );

  const cancelEdit = useCallback(() => {
    setEditing(null);
    setText("");
  }, []);

  const handleEditLast = useCallback(() => {
    const last = [...messages]
      .reverse()
      .find(
        (message) =>
          message.canEdit && !message.deletedAt && message.body.trim().length > 0
      );
    if (last) startEdit(last);
  }, [messages, startEdit]);

  const handleReact = useCallback(
    async (message: ChatMessage, emoji: string) => {
      const mine = message.reactions.some(
        (group) => group.emoji === emoji && group.users.some((user) => user.id === me.id)
      );
      const add = !mine;

      setMessages((prev) =>
        prev.map((item) =>
          item.id === message.id
            ? applyReaction(item, me.id, me.name, emoji, add, me.id)
            : item
        )
      );

      const result = await toggleChatReaction(message.id, emoji);
      if (!result.ok) {
        setMessages((prev) =>
          prev.map((item) =>
            item.id === message.id
              ? applyReaction(item, me.id, me.name, emoji, !add, me.id)
              : item
          )
        );
        setError(result.error);
      }
    },
    [me.id, me.name]
  );

  const handlePin = useCallback(
    async (message: ChatMessage) => {
      if (!isLeader) return;
      const wasPinned = !!message.pinnedAt;
      const optimisticAt = wasPinned ? null : new Date().toISOString();

      setMessages((prev) =>
        prev.map((item) =>
          item.id === message.id ? { ...item, pinnedAt: optimisticAt } : item
        )
      );
      setPinned((prev) =>
        wasPinned
          ? prev.filter((item) => item.id !== message.id)
          : [toPinned({ ...message, pinnedAt: optimisticAt }), ...prev.filter((item) => item.id !== message.id)]
      );

      const result = await pinChatMessage(message.id, !wasPinned);
      if (!result.ok) {
        setMessages((prev) =>
          prev.map((item) =>
            item.id === message.id ? { ...item, pinnedAt: message.pinnedAt } : item
          )
        );
        setPinned((prev) =>
          wasPinned
            ? [toPinned(message), ...prev.filter((item) => item.id !== message.id)]
            : prev.filter((item) => item.id !== message.id)
        );
        setError(result.error);
        return;
      }

      setMessages((prev) =>
        prev.map((item) =>
          item.id === message.id ? { ...item, pinnedAt: result.pinnedAt } : item
        )
      );
    },
    [isLeader]
  );

  const handleJumpTo = useCallback((id: string) => {
    setPinnedOpen(false);
    window.requestAnimationFrame(() => {
      document
        .getElementById(`message-${id}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }, []);

  const handleSend = useCallback(async () => {
    const body = text.trim();
    if (sendingRef.current) return;

    if (editing) {
      if (!body || body.length > CHAT_MAX_BODY) return;
      stopTyping();
      sendingRef.current = true;
      setSending(true);
      setError(null);

      const result = await editChatMessage(editing.id, body);
      sendingRef.current = false;
      setSending(false);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      setMessages((prev) =>
        prev.map((item) => {
          if (item.id === editing.id) {
            return { ...item, body, editedAt: result.editedAt };
          }
          if (item.replyToId === editing.id && item.replyTo) {
            return { ...item, replyTo: { ...item.replyTo, body } };
          }
          return item;
        })
      );
      setPinned((prev) =>
        prev.map((item) => (item.id === editing.id ? { ...item, body } : item))
      );
      setEditing(null);
      setText("");
      window.requestAnimationFrame(() => textareaRef.current?.focus());
      return;
    }

    if ((!body && !imageFile) || body.length > CHAT_MAX_BODY) return;

    stopTyping();
    sendingRef.current = true;
    const file = imageFile;
    const preview = imagePreview;
    const replyToId = replyingTo?.id ?? null;
    const tempId = `pending-${newId()}`;

    setError(null);
    setSending(true);
    setPending((prev) => [
      ...prev,
      { id: tempId, body, previewUrl: preview, createdAt: new Date().toISOString() },
    ]);
    setText("");
    setImageFile(null);
    setImagePreview(null);
    previewRef.current = null;

    let uploadedPath: string | null = null;

    try {
      let attachment:
        | {
            path: string;
            mime: string;
            bytes: number;
            width: number | null;
            height: number | null;
          }
        | null = null;

      if (file) {
        const size = await imageSize(file);
        const extension = chatImageExtension(file.type as ChatImageMime);
        const path = `${conversationId}/${me.id}/${newId()}.${extension}`;
        const sb = supabaseBrowser();
        const { error: uploadError } = await sb.storage
          .from("chat")
          .upload(path, file, {
            contentType: file.type,
            cacheControl: "3600",
            upsert: false,
          });

        if (uploadError) throw new Error("Could not upload that image. Try again.");
        uploadedPath = path;
        attachment = {
          path,
          mime: file.type,
          bytes: file.size,
          width: size.width,
          height: size.height,
        };
      }

      const result = await sendChatMessage({ slug, body, replyToId, attachment });
      if (!result.ok) throw new Error(result.error);

      if (preview) URL.revokeObjectURL(preview);
      setPending((prev) => prev.filter((item) => item.id !== tempId));
      setMessages((prev) => {
        const existing = prev.find((item) => item.id === result.message.id);
        if (existing) {
          // Realtime can insert our own row before the action resolves. Keep
          // reactions that arrived already, but take the signed attachment URL
          // and reply preview from the canonical action result.
          return prev.map((item) =>
            item.id === result.message.id
              ? {
                  ...result.message,
                  reactions: item.reactions,
                  replyTo: item.replyTo ?? result.message.replyTo,
                }
              : item
          );
        }
        return [...prev, result.message];
      });
      setReplyingTo(null);
    } catch (cause) {
      if (uploadedPath) {
        void supabaseBrowser().storage.from("chat").remove([uploadedPath]);
      }
      setPending((prev) => prev.filter((item) => item.id !== tempId));
      setText((current) => current || body);
      if (file && preview) {
        setImageFile(file);
        setImagePreview(preview);
        previewRef.current = preview;
      }
      setError(
        cause instanceof Error ? cause.message : "Could not send your message. Try again."
      );
    } finally {
      sendingRef.current = false;
      setSending(false);
      window.requestAnimationFrame(() => textareaRef.current?.focus());
    }
  }, [conversationId, editing, imageFile, imagePreview, me.id, replyingTo, slug, stopTyping, text]);

  const handleTextChange = useCallback(
    (value: string) => {
      setText(value);
      if (error) setError(null);
      if (value.trim()) broadcastTyping();
      else stopTyping();
    },
    [broadcastTyping, error, stopTyping]
  );

  const canSend = editing
    ? text.trim().length > 0 && !sending && text.length <= CHAT_MAX_BODY
    : (text.trim().length > 0 || !!imageFile) &&
      !sending &&
      text.length <= CHAT_MAX_BODY;

  const hasFiles = (event: DragEvent<HTMLDivElement>) =>
    event.dataTransfer.types.includes("Files");

  const onDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    dragDepthRef.current += 1;
    setDragging(true);
  };

  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  };

  const onDragLeave = () => {
    if (dragDepthRef.current === 0) return;
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setDragging(false);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!hasFiles(event) && event.dataTransfer.files.length === 0) return;
    event.preventDefault();
    dragDepthRef.current = 0;
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) pickImage(file);
  };

  const toggleSearch = () => {
    if (searchOpen) {
      closeSearch();
      return;
    }
    setInfoOpen(false);
    setPinnedOpen(false);
    setSearchOpen(true);
  };

  const toggleInfo = () => {
    setSearchOpen(false);
    setSearchQuery("");
    setPinnedOpen(false);
    setInfoOpen((open) => !open);
  };

  const togglePinned = () => {
    setSearchOpen(false);
    setSearchQuery("");
    setInfoOpen(false);
    setPinnedOpen((open) => !open);
  };

  const handleEscape = useCallback(() => {
    if (lightbox) setLightbox(null);
    else if (editing) cancelEdit();
    else if (replyingTo) cancelReply();
    else if (infoOpen) setInfoOpen(false);
    else if (pinnedOpen) setPinnedOpen(false);
    else if (searchOpen) {
      setSearchOpen(false);
      setSearchQuery("");
      setSearchActive(0);
    }
  }, [cancelEdit, cancelReply, editing, infoOpen, lightbox, pinnedOpen, replyingTo, searchOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") handleEscape();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleEscape]);

  const showFab = scrollDistance > 200 || newCount > 0;
  const highlight = searchOpen ? searchQuery : "";

  return (
    <div
      className="relative flex h-[calc(100dvh-3.5rem)] flex-col bg-[#0F0F0F] md:h-dvh"
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <ChatHeader
        group={group}
        memberCount={members.length}
        searchOpen={searchOpen}
        onToggleSearch={toggleSearch}
        infoOpen={infoOpen}
        onToggleInfo={toggleInfo}
        pinnedCount={pinned.length}
        pinnedOpen={pinnedOpen}
        onTogglePinned={togglePinned}
      />

      {searchOpen && (
        <ChatSearch
          query={searchQuery}
          onQueryChange={(value) => {
            setSearchQuery(value);
            setSearchActive(0);
          }}
          count={searchMatches.length}
          activeIndex={Math.min(
            searchActive,
            Math.max(0, searchMatches.length - 1)
          )}
          onNext={() =>
            setSearchActive((index) =>
              searchMatches.length > 0 ? (index + 1) % searchMatches.length : 0
            )
          }
          onPrev={() =>
            setSearchActive((index) =>
              searchMatches.length > 0
                ? (index - 1 + searchMatches.length) % searchMatches.length
                : 0
            )
          }
          onClose={closeSearch}
        />
      )}

      {pinnedOpen && (
        <PinnedPanel
          pinned={pinned}
          onClose={() => setPinnedOpen(false)}
          onJump={handleJumpTo}
        />
      )}

      <div className="relative min-h-0 flex-1">
        <div
          ref={attachScroller}
          onScroll={handleScroll}
          className="h-full overflow-y-auto overscroll-contain px-3 pb-4 pt-6 sm:px-6"
        >
          <div className="mx-auto w-full max-w-3xl">
            {messages.length === 0 && pending.length === 0 ? (
              <div className="flex h-full min-h-[50dvh] flex-col items-center justify-center px-6 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#262626] bg-[#181818]">
                  <ImagePlus className="h-5 w-5 text-zinc-500" aria-hidden />
                </div>
                <p className="mt-3 text-sm text-zinc-300">This is the start of {group.name}.</p>
                <p className="mt-1 max-w-xs text-xs text-zinc-500">
                  Say hello. Only members can see this chat.
                </p>
              </div>
            ) : (
              timeline.map((entry) => {
                if (entry.kind === "day") {
                  return <DayDivider key={entry.key} label={entry.label} />;
                }
                if (entry.kind === "unread") {
                  return <UnreadDivider key={entry.key} />;
                }
                return (
                  <MessageGroup
                    key={entry.key}
                    cluster={entry.cluster}
                    highlight={highlight}
                    onOpenImage={setLightbox}
                    onDeleted={handleDeleted}
                    onReply={startReply}
                    onEdit={startEdit}
                    onReact={(message, emoji) => void handleReact(message, emoji)}
                    onPin={(message) => void handlePin(message)}
                    onJumpTo={handleJumpTo}
                    isLeader={isLeader}
                    lastOwnId={lastOwnId}
                    seenLabel={seenLabel}
                  />
                );
              })
            )}

            {pending.map((item) => (
              <PendingBubble key={item.id} item={item} />
            ))}
          </div>
        </div>

        {showFab && (
          <button
            type="button"
            onClick={() => scrollToBottom(true)}
            aria-label={
              newCount > 0
                ? `Scroll to ${newCount} new ${newCount === 1 ? "message" : "messages"}`
                : "Scroll to latest messages"
            }
            title="Scroll to latest"
            className="absolute bottom-4 right-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-[#333] bg-[#1C1C1C]/95 text-zinc-200 shadow-lg backdrop-blur transition-colors hover:bg-[#262626] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <ArrowDown className="h-4 w-4" aria-hidden />
            {newCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-semibold tabular-nums text-black">
                {newCount > 9 ? "9+" : newCount}
              </span>
            )}
          </button>
        )}
      </div>

      <MessageComposer
        groupName={group.name}
        text={text}
        onTextChange={handleTextChange}
        textareaRef={textareaRef}
        onSend={() => void handleSend()}
        sending={sending}
        canSend={canSend}
        imageFile={imageFile}
        imagePreview={imagePreview}
        onPickFile={pickImage}
        onClearImage={clearImage}
        error={error}
        typingNames={typingNames}
        onStopTyping={stopTyping}
        onEscape={handleEscape}
        editing={!!editing}
        onCancelEdit={cancelEdit}
        replyingTo={
          replyingTo
            ? {
                name: replyingTo.senderName,
                body: replyingTo.body,
                hasImage: !!replyingTo.attachmentUrl,
              }
            : null
        }
        onCancelReply={cancelReply}
        onEditLast={handleEditLast}
      />

      <GroupInfoDrawer
        open={infoOpen}
        onClose={closeInfo}
        group={group}
        slug={slug}
        members={members}
        meId={me.id}
        onlineIds={onlineIds}
        messages={messages}
        onOpenImage={setLightbox}
      />

      {lightbox && (
        <ImageLightbox
          key={lightbox.id}
          message={lightbox}
          onClose={closeLightbox}
        />
      )}

      {dragging && (
        <div className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center bg-[#0F0F0F]/90 p-6 backdrop-blur-sm">
          <div className="flex w-full max-w-md flex-col items-center rounded-2xl border-2 border-dashed border-[#52525B] bg-[#0F0F0F]/80 px-6 py-10 text-center">
            <ImagePlus className="h-7 w-7 text-zinc-400" aria-hidden />
            <p className="mt-3 text-sm font-medium text-zinc-200">
              Drop image to send to {group.name}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              JPEG, PNG, WebP or GIF up to 5 MB
            </p>
          </div>
        </div>
      )}

    </div>
  );
}
