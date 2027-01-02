"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Pause } from "lucide-react";
import { RoomEmptyHero } from "@/components/messages/rooms/RoomEmptyHero";
import { useIsMobile } from "@/components/calls/use-is-mobile";
import type { FormState } from "@/lib/actions/groups";
import {
  createGroupSuggyAction,
  loadGroupChatRoomAction,
  loadGroupShelfAction,
  loadOlderGroupMessagesAction,
  sendGroupMessage,
  syncGroupChatAction,
  toggleGroupMuteAction,
  toggleGroupNetworkAction,
  toggleGroupShelfAction,
  voteGroupSignal,
  type SyncGroupChatResult,
} from "@/lib/actions/group-chat";
import {
  searchChatMessagesAction,
  selectChatRoomAction,
} from "@/lib/actions/chat-rooms";
import {
  roomLabel,
  type ChatRoom,
  type RoomsBundle,
} from "@/lib/chat-rooms";
import { RoomsPanel } from "@/components/messages/rooms/RoomsPanel";
import {
  MobileRoomsBar,
  MobileRoomsDrawer,
  otherRoomsUnread,
} from "@/components/messages/rooms/MobileRoomsDrawer";
import { RoomsOct } from "@/components/messages/rooms/RoomsOct";
import { RoomVoiceStage } from "@/components/messages/rooms/RoomVoiceStage";
import {
  deleteChatMessage,
  editChatMessage,
  markConversationRead,
  pinChatMessage,
  toggleChatReaction,
} from "@/lib/actions/messages";
import {
  CHAT_MAX_BODY,
  CHAT_MAX_IMAGE_BYTES,
  chatImageExtension,
} from "@/lib/chat";
import { supabaseBrowser } from "@/lib/supabase-browser";
import type {
  ChatRead,
  ChatReplyPreview,
  PinnedMessage,
} from "@/lib/data/messages";
import type {
  GroupChatGroup,
  GroupChatMember,
  GroupChatMessage,
  GroupChatSignal,
  GroupShelfBook,
} from "@/lib/data/group-chat";
import { GroupOngoingCallBanner } from "@/components/calls/GroupOngoingCallBanner";
import { imageSize, newId } from "@/components/messages/chat/chat-ui";
import { AttachSheet, type AttachFileKind, type AttachPanel } from "./AttachSheet";
import {
  MobileChatComposer,
  MobileHoneycombBackground,
  useMobileChatViewport,
  useMobileStickyBottom,
} from "@/components/messages/mobile/MobileChatUi";
import { isExternalChatMedia } from "@/lib/chat-media";
import type { GiphyMedia } from "@/lib/giphy-types";
import { BottomSheet } from "./BottomSheet";
import {
  CreateSuggySheet,
  type CreateSuggyDraft,
  type CreateSuggyOutcome,
} from "./CreateSuggySheet";
import { GroupChatHeader } from "./GroupChatHeader";
import { GroupComposer } from "./GroupComposer";
import { GroupInfoSheet } from "./GroupInfoSheet";
import { MediaLightbox } from "@/components/media/MediaLightbox";
import { MembersSection, ShelfSection, SuggySection } from "./GroupSections";
import { LeaveGroupSheet } from "./LeaveGroupSheet";
import { MemberSheet } from "./MemberSheet";
import {
  MessageTimeline,
  type PendingGroupSend,
} from "./MessageTimeline";
import { PinnedSheet } from "./PinnedSheet";
import { PinnedSignalBar } from "./PinnedSignalBar";
import type { EbookuCardData } from "./RichCards";
import { ShelfBookSheet } from "./ShelfBookSheet";
import {
  applyReaction,
  asDeleted,
  messageFromRow,
  resolveRowKind,
  sortMessages,
  toPinned,
  toPinnedFromRow,
  updateKindFromRow,
  type RealtimeMessageRow,
} from "./group-chat-model";
import type { GroupMenuAction, GroupSection } from "./group-types";
import { signalHasEnded } from "./group-ui";

const EPOCH_ISO = "1970-01-01T00:00:00.000Z";
const PDF_MAX_BYTES = 200 * 1024 * 1024;
const PINNED_MIN_KEY = "gc-pinned-minimized";
const PINNED_MIN_EVENT = "gc:pinned-min";
let pinnedMinFallback = false;

function readPinnedMinimized(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(PINNED_MIN_KEY) === "1";
  } catch {
    return pinnedMinFallback;
  }
}

function subscribePinnedMinimized(onStoreChange: () => void): () => void {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(PINNED_MIN_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(PINNED_MIN_EVENT, onStoreChange);
  };
}

function writePinnedMinimized(value: boolean) {
  pinnedMinFallback = value;
  try {
    if (value) window.localStorage.setItem(PINNED_MIN_KEY, "1");
    else window.localStorage.removeItem(PINNED_MIN_KEY);
  } catch {
    // Storage can be unavailable in private contexts.
  }
  window.dispatchEvent(new Event(PINNED_MIN_EVENT));
}

type SheetState =
  | { kind: "attach"; tab?: AttachPanel }
  | { kind: "create" }
  | { kind: "info" }
  | { kind: "leave" }
  | { kind: "pinned" }
  | { kind: "member"; memberId: string }
  | { kind: "shelf" }
  | null;

type ReactionEventRow = {
  message_id: string;
  user_id: string;
  emoji: string;
};

type ReadEventRow = {
  user_id: string;
  last_read_at: string;
};

type ShelfFallback = Pick<
  GroupShelfBook,
  "id" | "title" | "author" | "coverUrl" | "format"
> &
  Partial<
    Pick<
      GroupShelfBook,
      | "rating"
      | "ratingCount"
      | "priceCents"
      | "currency"
      | "tags"
      | "addedBy"
      | "addedByName"
      | "createdAt"
    >
  >;

function replyPreviewText(message: GroupChatMessage): string {
  if (message.deletedAt) return "Message removed";
  const trimmed = message.body.trim();
  if (trimmed) return trimmed;
  switch (message.kind) {
    case "image":
      return "Photo";
    case "gif":
      return "GIF";
    case "pdf":
      return "PDF";
    case "suggy":
      return "Signal";
    case "book":
      return "Book";
    case "group_invite":
      return "Group invite";
    default:
      return "Message";
  }
}

type AttachmentValidation =
  | { ok: true; file: File; mime: string; ext: string }
  | { ok: false; error: string };

function validateAttachment(
  kind: AttachFileKind,
  file: File
): AttachmentValidation {
  if (file.size <= 0) return { ok: false, error: "That file is empty." };
  if (kind === "pdf") {
    const isPdf =
      file.type === "application/pdf" ||
      (!file.type && /\.pdf$/i.test(file.name));
    if (!isPdf) return { ok: false, error: "Choose a PDF file." };
    if (file.size > PDF_MAX_BYTES) {
      return { ok: false, error: "That file is larger than the 200 MB limit." };
    }
    return {
      ok: true,
      file:
        file.type === "application/pdf"
          ? file
          : new File([file], file.name || "document.pdf", {
              type: "application/pdf",
            }),
      mime: "application/pdf",
      ext: "pdf",
    };
  }
  if (kind === "gif") {
    if (file.type !== "image/gif") {
      return { ok: false, error: "Choose a GIF file." };
    }
    if (file.size > CHAT_MAX_IMAGE_BYTES) {
      return { ok: false, error: "That image is larger than the 200 MB limit." };
    }
    return { ok: true, file, mime: "image/gif", ext: "gif" };
  }
  if (
    file.type !== "image/jpeg" &&
    file.type !== "image/png" &&
    file.type !== "image/webp"
  ) {
    return { ok: false, error: "Choose a JPEG, PNG, or WebP image." };
  }
  if (file.size > CHAT_MAX_IMAGE_BYTES) {
    return { ok: false, error: "That image is larger than the 200 MB limit." };
  }
  return {
    ok: true,
    file,
    mime: file.type,
    ext: chatImageExtension(file.type),
  };
}

function uploadErrorMessage(message: string, kind: AttachFileKind): string {
  if (/exceeded|too large|maximum|413|payload/i.test(message)) {
    return kind === "pdf"
      ? "That file is larger than the 200 MB limit."
      : "That image is larger than the 200 MB limit.";
  }
  if (/mime|not supported|invalid|content type/i.test(message)) {
    return "Chat storage does not accept that file type yet.";
  }
  return "Could not upload that file. Try again.";
}

function removeUploaded(path: string) {
  try {
    void supabaseBrowser()
      .storage.from("chat")
      .remove([path])
      .catch(() => {});
  } catch {
    // Best effort cleanup only.
  }
}

function scrollToSelector(id: string, attempts = 6) {
  window.requestAnimationFrame(() => {
    const node = document.getElementById(id);
    if (node) {
      node.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (attempts > 0) {
      window.setTimeout(() => scrollToSelector(id, attempts - 1), 110);
    }
  });
}

type GroupChatProps = {
  conversationId: string;
  slug: string;
  group: GroupChatGroup;
  isLeader: boolean;
  me: { id: string; name: string; avatarUrl: string | null };
  members: GroupChatMember[];
  messages: GroupChatMessage[];
  hasMore: boolean;
  reads: ChatRead[];
  pinned: PinnedMessage[];
  pinnedSignalId: string | null;
  signals: GroupChatSignal[];
  shelf: GroupShelfBook[];
  muted: boolean;
  embedded?: boolean;
  initialRoomId?: string | null;
  initialRooms?: RoomsBundle | null;
  leaveAction: (prev: FormState, formData: FormData) => Promise<FormState>;
};

export function GroupChat({
  conversationId,
  slug,
  group,
  isLeader,
  me,
  members: initialMembers,
  messages: initialMessages,
  hasMore: initialHasMore,
  reads: initialReads,
  pinned: initialPinned,
  pinnedSignalId: initialPinnedSignalId,
  signals: initialSignals,
  shelf: initialShelf,
  muted: initialMuted,
  embedded = false,
  initialRoomId = null,
  initialRooms = null,
  leaveAction,
}: GroupChatProps) {
  const [rooms, setRooms] = useState<RoomsBundle | null>(initialRooms);
  const [activeRoomId, setActiveRoomId] = useState<string>(
    initialRoomId ?? initialRooms?.activeRoomId ?? "",
  );
  const [roomLoading, setRoomLoading] = useState(false);
  const roomSwitchSeqRef = useRef(0);
  const loadRoomByIdRef = useRef<((roomId: string) => Promise<void>) | null>(null);
  const activeRoomIdRef = useRef(activeRoomId);
  const roomsRef = useRef(rooms);
  const [messages, setMessages] = useState<GroupChatMessage[]>(initialMessages);
  const [pending, setPending] = useState<PendingGroupSend[]>([]);
  const [reads, setReads] = useState<ChatRead[]>(initialReads);
  const [pinned, setPinned] = useState<PinnedMessage[]>(initialPinned);
  const [pinnedSignalId, setPinnedSignalId] = useState<string | null>(
    initialPinnedSignalId
  );
  const [signals, setSignals] = useState<GroupChatSignal[]>(initialSignals);
  const [shelf, setShelf] = useState<GroupShelfBook[]>(initialShelf);
  const [members, setMembers] = useState<GroupChatMember[]>(initialMembers);
  const [muted, setMuted] = useState(initialMuted);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [olderLoading, setOlderLoading] = useState(false);
  const [olderError, setOlderError] = useState<string | null>(null);

  const [section, setSection] = useState<GroupSection>("chat");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchScope, setSearchScope] = useState<"room" | "parent">("room");
  const [searchResults, setSearchResults] = useState<
    import("@/lib/actions/chat-rooms").RoomSearchResult[] | null
  >(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileRoomsOpen, setMobileRoomsOpen] = useState(false);
  const [sheet, setSheet] = useState<SheetState>(null);

  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<GroupChatMessage | null>(null);
  const [editing, setEditing] = useState<GroupChatMessage | null>(null);
  const [composerError, setComposerError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [attachBusyLabel, setAttachBusyLabel] = useState<string | null>(null);
  const [attachError, setAttachError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [voteBusy, setVoteBusy] = useState<{
    signalId: string;
    side: "up" | "down";
  } | null>(null);
  const [shelfBusyId, setShelfBusyId] = useState<string | null>(null);
  const [networkBusyId, setNetworkBusyId] = useState<string | null>(null);
  const [highlightedSignalId, setHighlightedSignalId] = useState<string | null>(
    null
  );
  const [lightbox, setLightbox] = useState<{
    urls: string[];
    index: number;
    label: string;
  } | null>(null);
  const [toast, setToast] = useState<{ key: number; text: string } | null>(
    null
  );
  const [onlineIds, setOnlineIds] = useState<Set<string>>(() => new Set());
  const [typingUsers, setTypingUsers] = useState<
    Map<string, { name: string; at: number }>
  >(() => new Map());
  const [connected, setConnected] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const pinnedMinimized = useSyncExternalStore(
    subscribePinnedMinimized,
    readPinnedMinimized,
    () => false
  );

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const nearBottomRef = useRef(true);
  const totalRef = useRef(initialMessages.length);
  const prependGuardUntilRef = useRef(0);
  const scrollGateRef = useRef(0);
  const olderLoadingRef = useRef(false);
  const messagesRef = useRef<GroupChatMessage[]>(initialMessages);
  const membersRef = useRef<GroupChatMember[]>(initialMembers);
  const hasMoreRef = useRef(initialHasMore);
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
  const attachBusyRef = useRef(false);
  const voteBusyRef = useRef(false);
  const shelfBusyRef = useRef(false);
  const networkBusyRef = useRef(false);
  const muteBusyRef = useRef(false);
  const pendingUrlsRef = useRef<Set<string>>(new Set());
  const toastSeqRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const highlightOnTimerRef = useRef<number | null>(null);
  const highlightOffTimerRef = useRef<number | null>(null);
  const syncingRef = useRef<Promise<void> | null>(null);
  const syncNowRef = useRef<(() => Promise<void>) | null>(null);
  const previousSectionRef = useRef<GroupSection>("chat");

  /* -------------------------------------------------------------------- */
  /* Derived values                                                        */
  /* -------------------------------------------------------------------- */

  const activeRoom = useMemo<ChatRoom | null>(
    () => rooms?.rooms.find((room) => room.id === activeRoomId) ?? rooms?.rooms[0] ?? null,
    [rooms, activeRoomId],
  );
  const roomPaused = activeRoom?.status === "paused";
  const isMobile = useIsMobile();
  const mobileViewport = useMobileChatViewport(isMobile);
  useMobileStickyBottom(
    scrollRef,
    isMobile && section === "chat" ? `${conversationId}:${activeRoomId}` : null,
  );
  const roomUi = isMobile ? null : activeRoom;
  const roomIsEmpty = messages.length === 0 && pending.length === 0;

  const onlineCount = useMemo(
    () =>
      members.filter(
        (member) => member.id !== me.id && onlineIds.has(member.id)
      ).length,
    [members, me.id, onlineIds]
  );

  const typingNames = useMemo(
    () =>
      Array.from(typingUsers.values())
        .map((entry) => entry.name)
        .filter(Boolean),
    [typingUsers]
  );

  const pinnedSignal = useMemo(() => {
    if (pinnedSignalId) {
      const pinnedOne = signals.find((signal) => signal.id === pinnedSignalId);
      if (pinnedOne) return pinnedOne;
    }
    return (
      signals.find(
        (signal) =>
          signal.status === "voting" && !signalHasEnded(signal, now)
      ) ??
      signals[0] ??
      null
    );
  }, [pinnedSignalId, now, signals]);

  const actuallyPinned = !!pinnedSignal && pinnedSignal.id === pinnedSignalId;

  const lastOwnId = useMemo(() => {
    let best: GroupChatMessage | null = null;
    for (const message of messages) {
      if (message.senderId !== me.id || message.deletedAt) continue;
      if (
        !best ||
        Date.parse(message.createdAt) >= Date.parse(best.createdAt)
      ) {
        best = message;
      }
    }
    return best?.id ?? null;
  }, [me.id, messages]);

  const seenLabel = useMemo(() => {
    const lastOwn = lastOwnId
      ? messages.find((message) => message.id === lastOwnId)
      : null;
    if (!lastOwn) return null;
    const others = members.filter((member) => member.id !== me.id);
    if (others.length === 0) return null;
    let seen = 0;
    for (const member of others) {
      const read = reads.find((entry) => entry.userId === member.id);
      if (read && Date.parse(read.lastReadAt) >= Date.parse(lastOwn.createdAt)) {
        seen += 1;
      }
    }
    if (seen === 0) return null;
    return seen >= others.length ? "Seen by all" : `Seen by ${seen}`;
  }, [lastOwnId, me.id, members, messages, reads]);

  const replyingToPreview = useMemo(
    () =>
      replyTo
        ? {
            author: replyTo.senderId === me.id ? "You" : replyTo.senderName,
            text: replyPreviewText(replyTo),
          }
        : null,
    [me.id, replyTo]
  );

  const sheetMember =
    sheet?.kind === "member"
      ? members.find((member) => member.id === sheet.memberId) ?? null
      : null;

  /* -------------------------------------------------------------------- */
  /* Refs and small helpers                                                */
  /* -------------------------------------------------------------------- */

  useEffect(() => {
    activeRoomIdRef.current = activeRoomId;
  }, [activeRoomId]);

  useEffect(() => {
    roomsRef.current = rooms;
  }, [rooms]);

  useEffect(() => {
    messagesRef.current = messages;
    const last = messages.at(-1);
    if (last) {
      const lastMs = Date.parse(last.createdAt);
      const latestMs = latestIsoRef.current
        ? Date.parse(latestIsoRef.current)
        : NaN;
      if (!Number.isFinite(latestMs) || lastMs > latestMs) {
        latestIsoRef.current = last.createdAt;
      }
    }
  }, [messages]);

  useEffect(() => {
    membersRef.current = members;
  }, [members]);

  useEffect(() => {
    hasMoreRef.current = hasMore;
  }, [hasMore]);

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

  const highlightSignal = useCallback((signalId: string) => {
    if (highlightOnTimerRef.current !== null) {
      window.clearTimeout(highlightOnTimerRef.current);
      highlightOnTimerRef.current = null;
    }
    if (highlightOffTimerRef.current !== null) {
      window.clearTimeout(highlightOffTimerRef.current);
      highlightOffTimerRef.current = null;
    }
    setHighlightedSignalId(null);
    highlightOnTimerRef.current = window.setTimeout(() => {
      highlightOnTimerRef.current = null;
      setHighlightedSignalId(signalId);
      highlightOffTimerRef.current = window.setTimeout(() => {
        highlightOffTimerRef.current = null;
        setHighlightedSignalId((current) =>
          current === signalId ? null : current
        );
      }, 2300);
    }, 30);
  }, []);

  const jumpToSignal = useCallback(
    (signalId: string) => {
      setSheet(null);
      setSection("chat");
      highlightSignal(signalId);
      scrollToSelector(`signal-${signalId}`);
    },
    [highlightSignal]
  );

  const jumpToMessage = useCallback((messageId: string) => {
    setSheet(null);
    setSection("chat");
    scrollToSelector(`message-${messageId}`);
  }, []);

  const openLightbox = useCallback((url: string) => {
    setLightbox({ urls: [url], index: 0, label: "Photo" });
  }, []);

  const openSignalLightbox = useCallback((urls: string[], index: number) => {
    if (urls.length === 0) return;
    setLightbox({ urls, index, label: "Photo" });
  }, []);

  /* -------------------------------------------------------------------- */
  /* Rooms: switching, deep links, live bundle updates                     */
  /* -------------------------------------------------------------------- */

  const applyRoomData = useCallback((data: Extract<import("@/lib/data/group-chat").GroupChatData, { status: "ok" }>) => {
    setMessages(data.messages);
    messagesRef.current = data.messages;
    setPending([]);
    setReads(data.reads);
    setPinned(data.pinned);
    setPinnedSignalId(data.pinnedSignalId);
    setSignals(data.signals);
    setHasMore(data.hasMore);
    hasMoreRef.current = data.hasMore;
    setOlderError(null);
    setSelectedId(null);
    setReplyTo(null);
    setEditing(null);
    setText("");
    setComposerError(null);
    setSection("chat");
    setSearchOpen(false);
    setQuery("");
    setSheet(null);
    setActiveRoomId(data.roomId ?? activeRoomIdRef.current);
    activeRoomIdRef.current = data.roomId ?? activeRoomIdRef.current;
    latestIsoRef.current = data.messages.at(-1)?.createdAt ?? null;
    totalRef.current = data.messages.length;
    olderLoadingRef.current = false;
    setOlderLoading(false);
    nearBottomRef.current = true;
    if (data.rooms) {
      setRooms(data.rooms);
      roomsRef.current = data.rooms;
    }
  }, []);

  const loadRoomById = useCallback(
    async (roomId: string) => {
      if (!roomId) return;
      const seq = ++roomSwitchSeqRef.current;
      const previousRoom = activeRoomIdRef.current;
      setActiveRoomId(roomId);
      activeRoomIdRef.current = roomId;
      setRoomLoading(true);
      setPending([]);
      setText("");
      setReplyTo(null);
      setEditing(null);
      setComposerError(null);
      setSection("chat");
      setSearchOpen(false);
      setQuery("");
      window.history.replaceState(
        null,
        "",
        `/groups?group=${encodeURIComponent(slug)}&room=${encodeURIComponent(roomId)}`,
      );
      try {
        const [dataRes, bundleRes] = await Promise.all([
          loadGroupChatRoomAction(slug, roomId),
          selectChatRoomAction({ parentType: "group", parentId: group.id, roomId }),
        ]);
        if (seq !== roomSwitchSeqRef.current) return;
        setRoomLoading(false);
        if (!dataRes.ok) {
          showToast(dataRes.error);
          if (bundleRes.ok) {
            setRooms(bundleRes.bundle);
            const fallback = bundleRes.roomId || bundleRes.bundle.rooms[0]?.id;
            if (fallback && fallback !== roomId) {
              activeRoomIdRef.current = fallback;
              setActiveRoomId(fallback);
              window.setTimeout(() => {
                void loadRoomByIdRef.current?.(fallback);
              }, 0);
            }
          }
          return;
        }
        applyRoomData(dataRes.data);
        if (bundleRes.ok) {
          setRooms(bundleRes.bundle);
          roomsRef.current = bundleRes.bundle;
        } else if (dataRes.data.rooms) {
          setRooms(dataRes.data.rooms);
          roomsRef.current = dataRes.data.rooms;
        }
        if (previousRoom !== roomId) {
          window.requestAnimationFrame(() => {
            textareaRef.current?.focus();
          });
        }
      } catch {
        if (seq !== roomSwitchSeqRef.current) return;
        setRoomLoading(false);
        showToast("Could not open that room. Try again.");
      }
    },
    [applyRoomData, group.id, showToast, slug],
  );

  useEffect(() => {
    loadRoomByIdRef.current = loadRoomById;
  }, [loadRoomById]);

  /* Keep the deep-linkable room URL in sync, including the remembered room. */
  useEffect(() => {
    if (!activeRoomId) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("group") !== slug || params.get("room") !== activeRoomId) {
      const next = new URLSearchParams({ group: slug, room: activeRoomId });
      window.history.replaceState(null, "", `/groups?${next.toString()}`);
    }
  }, [activeRoomId, slug]);

  const handleSelectRoom = useCallback(
    (roomId: string) => {
      if (!roomId || roomId === activeRoomIdRef.current) return;
      void loadRoomById(roomId);
    },
    [loadRoomById],
  );

  const handleRoomsBundle = useCallback(
    (next: RoomsBundle, opts?: { openRoomId?: string; deletedRoomId?: string }) => {
      const previousBundle = roomsRef.current;
      const current = activeRoomIdRef.current;
      const previous = previousBundle?.rooms.find((room) => room.id === current);
      roomsRef.current = next;
      setRooms(next);
      if (opts?.openRoomId) {
        if (opts.openRoomId !== activeRoomIdRef.current) {
          void loadRoomById(opts.openRoomId);
        }
        return;
      }
      const stillOpen = next.rooms.some((room) => room.id === current);
      if (!stillOpen) {
        const target =
          next.activeRoomId && next.rooms.some((room) => room.id === next.activeRoomId)
            ? next.activeRoomId
            : next.rooms.find((room) => room.isMain)?.id ?? next.rooms[0]?.id;
        if (target && target !== current) {
          if (opts?.deletedRoomId === current || previous) {
            showToast(
              opts?.deletedRoomId === current
                ? `${previous ? roomLabel(previous) : "This room"} was deleted. Moved to Main.`
                : `${previous ? roomLabel(previous) : "This room"} is no longer available. Moved to Main.`,
            );
          }
          void loadRoomById(target);
        }
      }
    },
    [loadRoomById, showToast],
  );

  /* -------------------------------------------------------------------- */
  /* Realtime sync, reads, presence and typing                             */
  /* -------------------------------------------------------------------- */

  const scheduleRead = useCallback(() => {
    if (readTimerRef.current !== null) {
      window.clearTimeout(readTimerRef.current);
    }
    readTimerRef.current = window.setTimeout(() => {
      readTimerRef.current = null;
      if (document.visibilityState !== "visible") return;
      const roomId = activeRoomIdRef.current;
      const done = () => {
        const stamp = new Date().toISOString();
        setReads((prev) => [
          ...prev.filter((entry) => entry.userId !== me.id),
          { userId: me.id, lastReadAt: stamp },
        ]);
        window.dispatchEvent(new Event("ds:messages-read"));
      };
      if (!roomId) {
        void markConversationRead(slug).then(done).catch(() => {});
        return;
      }
      void selectChatRoomAction({ parentType: "group", parentId: group.id, roomId })
        .then((result) => {
          if (result.ok) {
            setRooms(result.bundle);
            roomsRef.current = result.bundle;
          }
          done();
        })
        .catch(() => {});
    }, 450);
  }, [group.id, me.id, slug]);

  const applySync = useCallback(
    (result: SyncGroupChatResult) => {
      setSignals(result.signals);
      setPinnedSignalId(result.pinnedSignalId);

      const existingIds = new Set(messagesRef.current.map((item) => item.id));
      const incomingFromOther = result.messages.some(
        (item) =>
          !existingIds.has(item.id) &&
          item.senderId !== me.id &&
          !item.deletedAt
      );

      if (result.messages.length > 0) {
        let newest: string | null = null;
        for (const item of result.messages) {
          if (
            !newest ||
            Date.parse(item.createdAt) > Date.parse(newest)
          ) {
            newest = item.createdAt;
          }
        }
        if (
          newest &&
          (!latestIsoRef.current ||
            Date.parse(newest) > Date.parse(latestIsoRef.current))
        ) {
          latestIsoRef.current = newest;
        }
        setMessages((prev) => {
          const byId = new Map(prev.map((item) => [item.id, item]));
          let changed = false;
          for (const incoming of result.messages) {
            const existing = byId.get(incoming.id);
            if (!existing) {
              byId.set(incoming.id, incoming);
              changed = true;
              continue;
            }
            const differs =
              existing.body !== incoming.body ||
              existing.deletedAt !== incoming.deletedAt ||
              existing.editedAt !== incoming.editedAt ||
              existing.pinnedAt !== incoming.pinnedAt ||
              existing.pinnedBy !== incoming.pinnedBy ||
              existing.kind !== incoming.kind;
            if (differs) {
              byId.set(incoming.id, {
                ...incoming,
                reactions: existing.reactions.length
                  ? existing.reactions
                  : incoming.reactions,
              });
              changed = true;
            }
          }
          if (!changed) return prev;
          return sortMessages(Array.from(byId.values()));
        });
      }

      if (incomingFromOther && document.visibilityState === "visible") {
        scheduleRead();
      }
    },
    [me.id, scheduleRead]
  );

  const runSync = useCallback(async () => {
    try {
      const result = await syncGroupChatAction(
        slug,
        latestIsoRef.current ?? EPOCH_ISO,
        activeRoomIdRef.current || null
      );
      if (!result.ok) return;
      applySync(result);
    } catch {
      // A later reconnect, focus event, or poll will retry.
    }
  }, [applySync, slug]);

  const syncNow = useCallback(async () => {
    if (syncingRef.current) return syncingRef.current;
    const task = (async () => {
      try {
        await runSync();
      } finally {
        syncingRef.current = null;
      }
    })();
    syncingRef.current = task;
    return task;
  }, [runSync]);

  const syncAfterMutation = useCallback(async () => {
    const current = syncingRef.current;
    if (current) {
      try {
        await current;
      } catch {
        // Previous run already handled its own errors.
      }
    }
    await syncNow();
  }, [syncNow]);

  useEffect(() => {
    syncNowRef.current = syncNow;
  }, [syncNow]);

  useEffect(() => {
    let timer: number | null = null;
    let attempts = 0;
    const run = () => {
      attempts += 1;
      void syncNowRef.current?.();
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
  }, []);

  const receive = useCallback(
    async (row: RealtimeMessageRow) => {
      if (activeRoomIdRef.current && row.room_id && row.room_id !== activeRoomIdRef.current) {
        return;
      }
      let replyToPreview: ChatReplyPreview | null = null;
      if (row.reply_to_id) {
        const local = messagesRef.current.find(
          (item) => item.id === row.reply_to_id
        );
        if (local) {
          replyToPreview = {
            id: local.id,
            senderName: local.senderName,
            body: local.deletedAt ? "" : local.body,
            hasImage: !local.deletedAt && !!local.attachmentPath,
            deleted: !!local.deletedAt,
          };
        } else {
          try {
            const sb = supabaseBrowser();
            const { data } = await sb
              .from("messages")
              .select("id, sender_id, body, attachment_path, deleted_at")
              .eq("id", row.reply_to_id)
              .maybeSingle();
            if (data) {
              const replyMember = membersRef.current.find(
                (member) => member.id === data.sender_id
              );
              replyToPreview = {
                id: data.id,
                senderName: replyMember?.name ?? "Member",
                body: data.deleted_at ? "" : data.body,
                hasImage: !data.deleted_at && !!data.attachment_path,
                deleted: !!data.deleted_at,
              };
            }
          } catch {
            // Reply preview is optional; the message still appears.
          }
        }
      }

      const member = membersRef.current.find(
        (entry) => entry.id === row.sender_id
      );
      const message: GroupChatMessage = {
        ...messageFromRow(row, member, me.id, isLeader),
        replyTo: replyToPreview,
      };

      setMessages((prev) => {
        if (prev.some((item) => item.id === message.id)) return prev;
        return sortMessages([...prev, message]);
      });

      const kind = resolveRowKind(row);
      if (
        row.kind === "system" ||
        row.kind === "suggy" ||
        kind === "system" ||
        kind === "suggy"
      ) {
        window.setTimeout(() => {
          void syncNowRef.current?.();
        }, 250);
      }

      if (row.sender_id !== me.id && !row.deleted_at) scheduleRead();

      if (message.attachmentPath && !row.deleted_at) {
        try {
          const sb = supabaseBrowser();
          const signedUrl = isExternalChatMedia(message.attachmentPath)
            ? message.attachmentPath
            : (
                await sb.storage
                  .from("chat")
                  .createSignedUrl(message.attachmentPath, 3600)
              ).data?.signedUrl;
          if (signedUrl) {
            setMessages((prev) =>
              prev.map((item) =>
                item.id === message.id && !item.attachmentUrl
                  ? { ...item, attachmentUrl: signedUrl }
                  : item
              )
            );
          }
        } catch {
          // Signed URL will be loaded on the next refresh.
        }
      }
    },
    [isLeader, me.id, scheduleRead]
  );

  const applyRowUpdate = useCallback((row: RealtimeMessageRow) => {
    if (activeRoomIdRef.current && row.room_id && row.room_id !== activeRoomIdRef.current) {
      return;
    }
    setMessages((prev) =>
      prev.map((item) => {
        if (item.id === row.id) {
          if (row.deleted_at) return asDeleted(item);
          return {
            ...item,
            ...updateKindFromRow(row),
            body: row.body,
            attachmentPath: row.attachment_path,
            attachmentMime: row.attachment_mime,
            attachmentBytes: row.attachment_bytes ?? item.attachmentBytes,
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
              ? {
                  ...item.replyTo,
                  body: "",
                  hasImage: false,
                  deleted: true,
                }
              : {
                  ...item.replyTo,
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
      const member = membersRef.current.find(
        (entry) => entry.id === row.sender_id
      );
      const next = toPinnedFromRow(row, member);
      return prev.some((item) => item.id === row.id)
        ? prev.map((item) => (item.id === row.id ? next : item))
        : [next, ...prev];
    });

    if (row.kind === "suggy") {
      window.setTimeout(() => {
        void syncNowRef.current?.();
      }, 250);
    }
  }, []);

  const applyReactionRow = useCallback(
    (row: ReactionEventRow, add: boolean) => {
      const member = membersRef.current.find(
        (entry) => entry.id === row.user_id
      );
      setMessages((prev) =>
        prev.map((item) =>
          item.id === row.message_id
            ? applyReaction(
                item,
                row.user_id,
                member?.name ?? "Member",
                row.emoji,
                add,
                me.id
              )
            : item
        )
      );
    },
    [me.id]
  );

  const broadcastTyping = useCallback(() => {
    const channel = channelRef.current;
    if (!channel || !subscribedRef.current) return;
    const stamp = Date.now();
    if (stamp - typingSentAtRef.current < 1_800) return;
    typingSentAtRef.current = stamp;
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
          void receive(payload.new as RealtimeMessageRow);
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
          applyRowUpdate(payload.new as RealtimeMessageRow);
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
          const row = payload.new as ReadEventRow;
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
          Array<{ user_id?: string }>
        >;
        const ids = new Set<string>();
        for (const entries of Object.values(state)) {
          for (const entry of entries) {
            if (entry.user_id && entry.user_id !== me.id) {
              ids.add(entry.user_id);
            }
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
  }, [
    applyReactionRow,
    applyRowUpdate,
    conversationId,
    me.id,
    me.name,
    receive,
    syncNow,
  ]);

  // Poll as a polling fallback and to settle expired signals while open.
  useEffect(() => {
    const id = window.setInterval(
      () => {
        if (document.visibilityState === "visible") void syncNow();
      },
      connected ? 30_000 : 12_000
    );
    return () => window.clearInterval(id);
  }, [connected, syncNow]);

  // First open marks the conversation read; unmount flushes any pending mark.
  useEffect(() => {
    scheduleRead();
    return () => {
      if (readTimerRef.current !== null) {
        window.clearTimeout(readTimerRef.current);
        readTimerRef.current = null;
        const roomId = activeRoomIdRef.current;
        if (roomId) {
          void selectChatRoomAction({ parentType: "group", parentId: group.id, roomId }).catch(() => {});
        } else {
          void markConversationRead(slug).catch(() => {});
        }
      }
    };
  }, [group.id, scheduleRead, slug]);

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

  // Expire typing indicators if a stop event never arrives.
  useEffect(() => {
    const id = window.setInterval(() => {
      setTypingUsers((prev) => {
        if (prev.size === 0) return prev;
        const stamp = Date.now();
        let changed = false;
        const next = new Map(prev);
        for (const [userId, entry] of next) {
          if (stamp - entry.at > 3_000) {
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
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const pendingUrls = pendingUrlsRef.current;
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (highlightOnTimerRef.current !== null) {
        window.clearTimeout(highlightOnTimerRef.current);
      }
      if (highlightOffTimerRef.current !== null) {
        window.clearTimeout(highlightOffTimerRef.current);
      }
      for (const url of pendingUrls) URL.revokeObjectURL(url);
      pendingUrls.clear();
    };
  }, []);

  /* -------------------------------------------------------------------- */
  /* Scrolling and older history                                           */
  /* -------------------------------------------------------------------- */

  const scrollToBottom = useCallback((smooth = true) => {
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
  }, []);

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

  useEffect(() => {
    if (previousSectionRef.current === section) return;
    previousSectionRef.current = section;
    scrollGateRef.current = Date.now() + 300;
    const element = scrollRef.current;
    if (!element) return;
    if (section === "chat") {
      window.requestAnimationFrame(() => {
        const node = scrollRef.current;
        if (!node) return;
        node.scrollTop = node.scrollHeight;
        nearBottomRef.current = true;
      });
    } else {
      element.scrollTop = 0;
    }
  }, [section]);

  const loadOlder = useCallback(async () => {
    if (olderLoadingRef.current || !hasMoreRef.current) return;
    const list = messagesRef.current;
    if (list.length === 0) return;
    const oldest = list[0];
    olderLoadingRef.current = true;
    setOlderLoading(true);
    setOlderError(null);
    const element = scrollRef.current;
    const previousHeight = element?.scrollHeight ?? 0;
    const previousTop = element?.scrollTop ?? 0;

    try {
      const result = await loadOlderGroupMessagesAction(
        slug,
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
          return fresh.length > 0 ? sortMessages([...prev, ...fresh]) : prev;
        });
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            const node = scrollRef.current;
            if (!node) return;
            node.scrollTop = node.scrollHeight - previousHeight + previousTop;
            scrollGateRef.current = Date.now() + 250;
          });
        });
      }
    } catch {
      setOlderError("Could not load older messages.");
    } finally {
      olderLoadingRef.current = false;
      setOlderLoading(false);
    }
  }, [slug]);

  const handleScroll = () => {
    const element = scrollRef.current;
    if (!element) return;
    const distance =
      element.scrollHeight - element.scrollTop - element.clientHeight;
    nearBottomRef.current = distance < 100;
    if (section !== "chat" || olderError) return;
    if (
      element.scrollTop < 120 &&
      distance > 400 &&
      Date.now() >= scrollGateRef.current
    ) {
      void loadOlder();
    }
  };

  /* -------------------------------------------------------------------- */
  /* Message actions                                                       */
  /* -------------------------------------------------------------------- */

  const mergeCanonical = useCallback((message: GroupChatMessage) => {
    setMessages((prev) => {
      const existing = prev.find((item) => item.id === message.id);
      if (existing) {
        return sortMessages(
          prev.map((item) =>
            item.id === message.id
              ? {
                  ...existing,
                  ...message,
                  reactions: existing.reactions.length
                    ? existing.reactions
                    : message.reactions,
                }
              : item
          )
        );
      }
      return sortMessages([...prev, message]);
    });
  }, []);

  const handleTextChange = (value: string) => {
    setText(value);
    if (composerError) setComposerError(null);
    if (editing) return;
    if (value.trim().length > 0) broadcastTyping();
    else stopTyping();
  };

  const startReply = useCallback(
    (message: GroupChatMessage) => {
      if (message.deletedAt) return;
      setReplyTo(message);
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

  const startEdit = useCallback((message: GroupChatMessage) => {
    if (!message.canEdit || message.deletedAt || message.kind !== "text") return;
    setEditing(message);
    setReplyTo(null);
    setComposerError(null);
    setText(message.body);
    window.requestAnimationFrame(() => textareaRef.current?.focus());
  }, []);

  const cancelEdit = useCallback(() => {
    setEditing(null);
    setText("");
    setComposerError(null);
  }, []);

  const handleEscape = useCallback(() => {
    if (lightbox || sheet) return;
    if (editing) {
      cancelEdit();
      return;
    }
    if (replyTo) {
      setReplyTo(null);
      return;
    }
    if (selectedId) {
      setSelectedId(null);
      return;
    }
    if (searchOpen) {
      setSearchOpen(false);
      setQuery("");
      return;
    }
    if (menuOpen) setMenuOpen(false);
  }, [cancelEdit, editing, lightbox, menuOpen, replyTo, searchOpen, selectedId, sheet]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") handleEscape();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleEscape]);

  const canSend = text.trim().length > 0 && !sending && !roomPaused;

  const handleSend = useCallback(async () => {
    if (sendingRef.current) return;
    if (roomPaused) {
      setComposerError("This room is paused. Resume it before sending.");
      return;
    }
    const body = text.trim();
    if (!body) return;
    if (body.length > CHAT_MAX_BODY) {
      setComposerError(
        `Messages are limited to ${CHAT_MAX_BODY.toLocaleString()} characters.`
      );
      return;
    }

    if (editing) {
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

    const reply = replyTo;
    const replyId = reply && !reply.deletedAt ? reply.id : null;
    const pendingId = newId();
    const originalText = text;

    sendingRef.current = true;
    setSending(true);
    setComposerError(null);
    setPending((prev) => [
      ...prev,
      {
        id: pendingId,
        kind: "text",
        body,
        createdAt: new Date().toISOString(),
        replyTo: reply
          ? {
              author:
                reply.senderId === me.id ? "You" : reply.senderName,
              body: replyPreviewText(reply),
            }
          : null,
      },
    ]);
    setText("");
    setReplyTo(null);
    stopTyping();

    try {
      const result = await sendGroupMessage({
        slug,
        roomId: activeRoomIdRef.current || null,
        body,
        replyToId: replyId,
      });
      setPending((prev) => prev.filter((item) => item.id !== pendingId));
      if (!result.ok) {
        setComposerError(result.error);
        setText((prev) => (prev.trim().length > 0 ? prev : originalText));
        setReplyTo((prev) => prev ?? reply);
        return;
      }
      mergeCanonical(result.message);
      window.requestAnimationFrame(() => textareaRef.current?.focus());
    } catch {
      setPending((prev) => prev.filter((item) => item.id !== pendingId));
      setComposerError("Could not send your message. Try again.");
      setText((prev) => (prev.trim().length > 0 ? prev : originalText));
      setReplyTo((prev) => prev ?? reply);
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }, [
    editing,
    me.id,
    mergeCanonical,
    replyTo,
    roomPaused,
    slug,
    stopTyping,
    text,
  ]);

  const handleReact = useCallback(
    async (message: GroupChatMessage, emoji: string) => {
      if (message.deletedAt) return;
      if (activeRoom?.status === "paused") {
        showToast("This room is paused. Reactions are off until it resumes.");
        return;
      }
      const current =
        messagesRef.current.find((item) => item.id === message.id) ?? message;
      const mine = current.reactions.some(
        (group) =>
          group.emoji === emoji &&
          group.users.some((user) => user.id === me.id)
      );
      const add = !mine;

      setMessages((prev) =>
        prev.map((item) =>
          item.id === current.id
            ? applyReaction(item, me.id, me.name, emoji, add, me.id)
            : item
        )
      );

      try {
        const result = await toggleChatReaction(current.id, emoji);
        if (!result.ok) {
          setMessages((prev) =>
            prev.map((item) =>
              item.id === current.id
                ? applyReaction(item, me.id, me.name, emoji, !add, me.id)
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
                ? applyReaction(
                    item,
                    me.id,
                    me.name,
                    emoji,
                    result.added,
                    me.id
                  )
                : item
            )
          );
        }
      } catch {
        setMessages((prev) =>
          prev.map((item) =>
            item.id === current.id
              ? applyReaction(item, me.id, me.name, emoji, !add, me.id)
              : item
          )
        );
        showToast("Could not update that reaction. Try again.");
      }
    },
    [activeRoom?.status, me.id, me.name, showToast]
  );

  const handleDelete = useCallback(
    async (message: GroupChatMessage) => {
      if (!message.canDelete || message.deletedAt || message.senderId !== me.id) return;

      const previousMessages = messages;
      const previousPinned = pinned;

      const rollback = () => {
        const previousIds = new Set(previousMessages.map((item) => item.id));
        setMessages((current) => {
          const restored: GroupChatMessage[] = [...previousMessages];
          for (const item of current) {
            if (!previousIds.has(item.id)) restored.push(item);
          }
          return sortMessages(restored);
        });
        setPinned((current) => {
          const previousIds = new Set(previousPinned.map((item) => item.id));
          return [
            ...previousPinned,
            ...current.filter((item) => !previousIds.has(item.id)),
          ];
        });
      };

      setMessages((prev) =>
        prev.map((item) => {
          if (item.id === message.id) return asDeleted(item);
          if (item.replyToId === message.id && item.replyTo) {
            return {
              ...item,
              replyTo: {
                ...item.replyTo,
                body: "",
                hasImage: false,
                deleted: true,
              },
            };
          }
          return item;
        })
      );
      setPinned((prev) => prev.filter((item) => item.id !== message.id));
      setSelectedId((prev) => (prev === message.id ? null : prev));

      try {
        const result = await deleteChatMessage(message.id);
        if (!result.ok) {
          rollback();
          showToast(result.error);
        }
      } catch {
        rollback();
        showToast("Could not delete that message. Try again.");
      }
    },
    [me.id, messages, pinned, showToast]
  );

  const handlePin = useCallback(
    async (message: GroupChatMessage) => {
      if (!isLeader || message.deletedAt) return;
      const wasPinned = !!message.pinnedAt;
      const optimisticAt = wasPinned ? null : new Date().toISOString();

      setMessages((prev) =>
        prev.map((item) =>
          item.id === message.id
            ? {
                ...item,
                pinnedAt: optimisticAt,
                pinnedBy: wasPinned ? null : me.id,
              }
            : item
        )
      );
      setPinned((prev) =>
        wasPinned
          ? prev.filter((item) => item.id !== message.id)
          : [
              toPinned({ ...message, pinnedAt: optimisticAt }),
              ...prev.filter((item) => item.id !== message.id),
            ]
      );

      try {
        const result = await pinChatMessage(message.id, !wasPinned);
        if (!result.ok) {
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
          setPinned(pinned);
          showToast(result.error);
          return;
        }
        const finalPinnedAt = wasPinned
          ? null
          : result.pinnedAt ?? optimisticAt;
        setMessages((prev) =>
          prev.map((item) =>
            item.id === message.id
              ? { ...item, pinnedAt: finalPinnedAt }
              : item
          )
        );
        if (wasPinned) {
          setPinned((prev) =>
            prev.filter((item) => item.id !== message.id)
          );
        }
        void syncAfterMutation();
      } catch {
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
        setPinned(pinned);
        showToast("Could not update the pin. Try again.");
      }
    },
    [isLeader, me.id, pinned, showToast, syncAfterMutation]
  );

  /* -------------------------------------------------------------------- */
  /* Attachments, Suggy and votes                                          */
  /* -------------------------------------------------------------------- */

  const handlePickGiphy = useCallback(
    async (media: GiphyMedia) => {
      if (attachBusyRef.current) return;
      if (roomPaused) {
        setAttachError("This room is paused. Resume it before sending.");
        return;
      }
      attachBusyRef.current = true;
      setAttachError(null);
      setAttachBusyLabel("Sending…");
      try {
        const result = await sendGroupMessage({
          slug,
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
        mergeCanonical(result.message);
        setSheet(null);
        setAttachError(null);
        window.requestAnimationFrame(() => textareaRef.current?.focus());
      } catch {
        setAttachError("Could not send that GIF. Try again.");
      } finally {
        attachBusyRef.current = false;
        setAttachBusyLabel(null);
      }
    },
    [mergeCanonical, roomPaused, slug, textareaRef],
  );

  const handlePickFile = useCallback(
    async (kind: AttachFileKind, file: File) => {
      if (attachBusyRef.current) return;
      if (roomPaused) {
        setAttachError("This room is paused. Resume it before sending.");
        return;
      }
      setAttachError(null);
      const validation = validateAttachment(kind, file);
      if (!validation.ok) {
        setAttachError(validation.error);
        showToast(validation.error);
        return;
      }

      attachBusyRef.current = true;
      setAttachBusyLabel("Uploading…");
      const pendingId = newId();
      const objectUrl =
        kind === "pdf" ? null : URL.createObjectURL(validation.file);
      if (objectUrl) pendingUrlsRef.current.add(objectUrl);
      const path = `${conversationId}/${me.id}/${newId()}.${validation.ext}`;
      const cleanupPreview = () => {
        if (objectUrl) {
          pendingUrlsRef.current.delete(objectUrl);
          URL.revokeObjectURL(objectUrl);
        }
      };

      setPending((prev) => [
        ...prev,
        {
          id: pendingId,
          kind,
          body: "",
          createdAt: new Date().toISOString(),
          previewUrl: objectUrl,
          filename: validation.file.name,
          bytes: validation.file.size,
        },
      ]);

      let uploaded = false;
      try {
        const sb = supabaseBrowser();
        const { error: uploadError } = await sb.storage
          .from("chat")
          .upload(path, validation.file, {
            contentType: validation.mime,
            cacheControl: "3600",
            upsert: false,
          });
        if (uploadError) {
          setPending((prev) =>
            prev.filter((item) => item.id !== pendingId)
          );
          cleanupPreview();
          const uploadMessage = uploadErrorMessage(uploadError.message, kind);
          setAttachError(uploadMessage);
          showToast(uploadMessage);
          return;
        }
        uploaded = true;
        setAttachBusyLabel("Sending…");

        let width: number | null = null;
        let height: number | null = null;
        if (kind === "image" || kind === "gif") {
          const size = await imageSize(validation.file);
          width = size.width;
          height = size.height;
        }

        const result = await sendGroupMessage({
          slug,
          roomId: activeRoomIdRef.current || null,
          body: "",
          attachment: {
            kind,
            path,
            mime: validation.mime,
            bytes: validation.file.size,
            width,
            height,
            filename: validation.file.name,
          },
        });
        if (!result.ok) {
          removeUploaded(path);
          setPending((prev) =>
            prev.filter((item) => item.id !== pendingId)
          );
          cleanupPreview();
          setAttachError(result.error);
          showToast(result.error);
          return;
        }
        setPending((prev) =>
          prev.filter((item) => item.id !== pendingId)
        );
        cleanupPreview();
        mergeCanonical(result.message);
        setSheet(null);
        setAttachError(null);
        window.requestAnimationFrame(() => textareaRef.current?.focus());
      } catch (cause) {
        console.error("handlePickFile", cause);
        if (uploaded) removeUploaded(path);
        setPending((prev) => prev.filter((item) => item.id !== pendingId));
        cleanupPreview();
        setAttachError("Could not send that attachment. Try again.");
        showToast("Could not send that attachment. Try again.");
      } finally {
        attachBusyRef.current = false;
        setAttachBusyLabel(null);
      }
    },
    [conversationId, me.id, mergeCanonical, roomPaused, showToast, slug]
  );

  const handleEmoji = useCallback((emoji: string) => {
    setText((prev) => (prev + emoji).slice(0, CHAT_MAX_BODY));
    setComposerError(null);
    setAttachError(null);
    setSheet(null);
    window.requestAnimationFrame(() => textareaRef.current?.focus());
  }, []);

  const handleCreateSuggy = useCallback(
    async (draft: CreateSuggyDraft): Promise<CreateSuggyOutcome> => {
      try {
        const result = await createGroupSuggyAction({
          slug,
          title: draft.title,
          description: draft.description,
          hashtags: draft.hashtags,
          durationHours: draft.durationHours,
          mediaPaths: draft.mediaPaths,
        });
        if (!result.ok) {
          return { ok: false, error: result.error };
        }

        setSheet(null);
        setMenuOpen(false);
        setSearchOpen(false);
        setQuery("");
        setSection("chat");
        showToast("Signal posted for the group vote");

        const signalId = result.signalId;
        void (async () => {
          await syncAfterMutation();
          window.setTimeout(() => {
            setSection("chat");
            highlightSignal(signalId);
            scrollToSelector(`signal-${signalId}`);
          }, 60);
        })();

        return { ok: true };
      } catch (cause) {
        console.error("handleCreateSuggy", cause);
        return { ok: false, error: "Could not post that signal. Try again." };
      }
    },
    [highlightSignal, showToast, slug, syncAfterMutation]
  );

  const handleVoteSignal = useCallback(
    async (signal: GroupChatSignal, side: "up" | "down") => {
      if (voteBusyRef.current) return;
      if (signal.own) return;
      if (signal.status !== "voting" || signalHasEnded(signal, Date.now())) {
        return;
      }
      const previous = signal;
      const nextVote = previous.currentUserVote === side ? null : side;
      const optimistic: GroupChatSignal = {
        ...previous,
        currentUserVote: nextVote,
        upvotes: Math.max(
          0,
          previous.upvotes -
            (previous.currentUserVote === "up" ? 1 : 0) +
            (nextVote === "up" ? 1 : 0)
        ),
        downvotes: Math.max(
          0,
          previous.downvotes -
            (previous.currentUserVote === "down" ? 1 : 0) +
            (nextVote === "down" ? 1 : 0)
        ),
      };

      const rollback = () => {
        setSignals((prev) =>
          prev.map((item) =>
            item.id === previous.id
              ? {
                  ...item,
                  upvotes: previous.upvotes,
                  downvotes: previous.downvotes,
                  currentUserVote: previous.currentUserVote,
                  status: previous.status,
                }
              : item
          )
        );
      };

      voteBusyRef.current = true;
      setVoteBusy({ signalId: previous.id, side });
      setSignals((prev) =>
        prev.map((item) => (item.id === previous.id ? optimistic : item))
      );

      try {
        const result = await voteGroupSignal({
          slug,
          signalId: previous.id,
          vote: nextVote,
        });
        if (!result.ok) {
          rollback();
          showToast(result.error);
          return;
        }
        setSignals((prev) =>
          prev.map((item) =>
            item.id === previous.id
              ? { ...result.signal, own: item.own }
              : item
          )
        );
        if (result.passed && previous.status !== "published") {
          showToast("Signal passed and entered Signals");
          void syncAfterMutation();
        } else if (result.signal.status === "rejected") {
          showToast("Voting ended without passing");
          void syncAfterMutation();
        }
      } catch {
        rollback();
        showToast("Could not save your vote. Try again.");
      } finally {
        voteBusyRef.current = false;
        setVoteBusy(null);
      }
    },
    [showToast, slug, syncAfterMutation]
  );

  /* -------------------------------------------------------------------- */
  /* Shelf, network, mute, header                                          */
  /* -------------------------------------------------------------------- */

  const refreshShelf = useCallback(async () => {
    try {
      const result = await loadGroupShelfAction(slug);
      if (result.ok) setShelf(result.shelf);
    } catch {
      // Keep the optimistic state; a later screen refresh will reconcile.
    }
  }, [slug]);

  const toggleShelf = useCallback(
    async (ebookId: string, nextSaved: boolean, fallback: ShelfFallback) => {
      if (shelfBusyRef.current) return;
      shelfBusyRef.current = true;
      setShelfBusyId(ebookId);
      const previous = shelf;
      const existing = previous.find((book) => book.id === ebookId);
      const optimisticBook: GroupShelfBook = {
        id: ebookId,
        title: fallback.title,
        author: fallback.author,
        coverUrl: fallback.coverUrl,
        rating: existing?.rating ?? fallback.rating ?? 0,
        ratingCount: existing?.ratingCount ?? fallback.ratingCount ?? 0,
        priceCents: existing?.priceCents ?? fallback.priceCents ?? 0,
        currency: existing?.currency ?? fallback.currency ?? "USD",
        format: fallback.format || existing?.format || "Shelf",
        tags: existing?.tags ?? fallback.tags ?? [],
        addedBy: existing?.addedBy ?? fallback.addedBy ?? me.id,
        addedByName: existing?.addedByName ?? fallback.addedByName ?? me.name,
        createdAt:
          existing?.createdAt || fallback.createdAt || new Date().toISOString(),
      };
      const optimistic = nextSaved
        ? existing
          ? previous
          : [optimisticBook, ...previous]
        : previous.filter((book) => book.id !== ebookId);
      setShelf(optimistic);

      try {
        const result = await toggleGroupShelfAction({
          slug,
          ebookId,
          saved: nextSaved,
        });
        if (!result.ok) {
          setShelf(previous);
          showToast(result.error);
          return;
        }
        if (result.shelf) setShelf(result.shelf);
        else void refreshShelf();
      } catch {
        setShelf(previous);
        showToast("Could not update the group shelf. Try again.");
      } finally {
        shelfBusyRef.current = false;
        setShelfBusyId(null);
      }
    },
    [me.id, me.name, refreshShelf, shelf, showToast, slug]
  );

  const handleToggleCardShelf = useCallback(
    (data: EbookuCardData) => {
      if (!data.ebookId) return;
      void toggleShelf(data.ebookId, !data.saved, {
        id: data.ebookId,
        title: data.title,
        author: data.author,
        coverUrl: data.coverUrl,
        format: data.format || "Shelf",
      });
    },
    [toggleShelf]
  );

  const handleRemoveShelfBook = useCallback(
    (book: GroupShelfBook) => {
      void toggleShelf(book.id, false, book);
    },
    [toggleShelf]
  );

  const handleShelfAdded = useCallback(
    (book: GroupShelfBook) => {
      setShelf((prev) =>
        prev.some((item) => item.id === book.id)
          ? prev.map((item) => (item.id === book.id ? book : item))
          : [book, ...prev]
      );
      showToast("Added to the group shelf");
    },
    [showToast]
  );

  const handleToggleNetwork = useCallback(
    async (member: GroupChatMember) => {
      if (member.id === me.id || networkBusyRef.current) return;
      const previousNetworked = member.networked;
      networkBusyRef.current = true;
      setNetworkBusyId(member.id);
      setMembers((prev) =>
        prev.map((item) =>
          item.id === member.id
            ? { ...item, networked: !previousNetworked }
            : item
        )
      );

      try {
        const result = await toggleGroupNetworkAction(slug, member.id);
        if (!result.ok) {
          setMembers((prev) =>
            prev.map((item) =>
              item.id === member.id
                ? { ...item, networked: previousNetworked }
                : item
            )
          );
          showToast(result.error);
          return;
        }
        setMembers((prev) =>
          prev.map((item) =>
            item.id === member.id
              ? { ...item, networked: result.networked }
              : item
          )
        );
        showToast(
          result.networked
            ? `Networked with ${member.name}`
            : `Removed ${member.name} from your network`
        );
        if (result.networked) void syncAfterMutation();
      } catch {
        setMembers((prev) =>
          prev.map((item) =>
            item.id === member.id
              ? { ...item, networked: previousNetworked }
              : item
          )
        );
        showToast("Could not update your network. Try again.");
      } finally {
        networkBusyRef.current = false;
        setNetworkBusyId(null);
      }
    },
    [me.id, showToast, slug, syncAfterMutation]
  );

  const handleMemberMessage = useCallback(() => {
    setSheet(null);
    setSection("chat");
    window.requestAnimationFrame(() => textareaRef.current?.focus());
  }, []);

  const toggleMute = useCallback(async () => {
    if (muteBusyRef.current) return;
    muteBusyRef.current = true;
    const previous = muted;
    setMuted(!previous);
    try {
      const result = await toggleGroupMuteAction(slug);
      if (!result.ok) {
        setMuted(previous);
        showToast(result.error);
        return;
      }
      setMuted(result.value);
      showToast(result.value ? "Notifications muted" : "Notifications unmuted");
    } catch {
      setMuted(previous);
      showToast("Could not update notifications. Try again.");
    } finally {
      muteBusyRef.current = false;
    }
  }, [muted, showToast, slug]);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!searchOpen || section !== "chat") {
      setSearchResults(null);
      setSearching(false);
      setSearchError(null);
      return;
    }
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSearchResults(null);
      setSearching(false);
      setSearchError(null);
      return;
    }
    let cancelled = false;
    setSearching(true);
    setSearchError(null);
    const timer = window.setTimeout(() => {
      void searchChatMessagesAction({
        parentType: "group",
        parentId: group.id,
        query: trimmed,
        roomId: activeRoomId || null,
        allRooms: searchScope === "parent",
      })
        .then((result) => {
          if (cancelled) return;
          if (result.ok) setSearchResults(result.results);
          else {
            setSearchError(result.error);
            setSearchResults([]);
          }
        })
        .catch(() => {
          if (cancelled) return;
          setSearchError("Could not search messages.");
          setSearchResults([]);
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activeRoomId, group.id, query, searchOpen, searchScope, section]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const handleHeaderAction = useCallback(
    (action: GroupMenuAction) => {
      setMenuOpen(false);
      if (action === "info") setSheet({ kind: "info" });
      else if (action === "pinned") setSheet({ kind: "pinned" });
      else if (action === "leave") setSheet({ kind: "leave" });
      else void toggleMute();
    },
    [toggleMute]
  );

  const handleToggleSearch = () => {
    setMenuOpen(false);
    if (searchOpen) {
      setSearchOpen(false);
      setQuery("");
    } else {
      setSearchOpen(true);
    }
  };

  const handleSelectSection = useCallback((next: GroupSection) => {
    setSection(next);
    setMenuOpen(false);
    setSearchOpen(false);
    setQuery("");
    setSelectedId(null);
    setLightbox(null);
  }, []);

  const handleOpenCreate = useCallback(() => {
    setComposerError(null);
    setSheet({ kind: "create" });
  }, []);

  const handleOpenAttach = useCallback(() => {
    if (editing || sendingRef.current) return;
    setAttachError(null);
    setSheet({ kind: "attach" });
  }, [editing]);

  const handleMinimizePinned = () => {
    writePinnedMinimized(true);
  };

  const handleExpandPinned = () => {
    writePinnedMinimized(false);
  };

  /* -------------------------------------------------------------------- */
  /* Render                                                                */
  /* -------------------------------------------------------------------- */

  const toastBottom = section === "chat" ? 88 : 26;
  const searchActive = section === "chat" && searchOpen && query.trim().length >= 2;
  const emptyHeroVisible =
    section === "chat" &&
    !query.trim() &&
    !searchActive &&
    !roomLoading &&
    roomIsEmpty &&
    (!activeRoom || activeRoom.section !== "voice");

  const mobileStyle = isMobile
    ? {
        height: mobileViewport.height ? `${mobileViewport.height}px` : undefined,
        transform: mobileViewport.offsetTop
          ? `translate3d(0, ${mobileViewport.offsetTop}px, 0)`
          : undefined,
      }
    : undefined;

  return (
    <div
      className={`gc-root flex min-h-0 w-full min-w-0 overflow-hidden bg-black text-[#f5f5f4] ${
        isMobile ? "gc-root--mobile" : embedded ? "h-full" : "h-dvh"
      }`}
      style={mobileStyle}
    >
      {isMobile ? <MobileHoneycombBackground /> : null}
      {rooms && !isMobile ? (
        <RoomsPanel
          bundle={rooms}
          activeRoomId={activeRoomId}
          onSelectRoom={handleSelectRoom}
          onBundleChange={handleRoomsBundle}
          onToast={showToast}
        />
      ) : null}
      <div
        className={`relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-black md:my-3 md:mr-3 md:rounded-[22px] md:border md:border-[var(--line)] ${
          isMobile ? "mchat-inner" : ""
        }`}
      >
      <GroupChatHeader
        section={section}
        embedded={embedded}
        conversationId={conversationId}
        groupName={group.name}
        roomLabel={roomUi && section === "chat" ? roomLabel(roomUi) : null}
        roomPurpose={roomUi && section === "chat" ? roomUi.purpose : null}
        memberCount={members.length}
        onlineCount={onlineCount}
        searchOpen={searchOpen}
        query={query}
        onQueryChange={setQuery}
        onToggleSearch={handleToggleSearch}
        searchScope={searchScope}
        onSearchScopeChange={setSearchScope}
        searchScopeVisible={section === "chat"}
        menuOpen={menuOpen}
        onToggleMenu={() => {
          setMenuOpen((open) => !open);
          setSearchOpen(false);
          setQuery("");
        }}
        onCloseMenu={() => setMenuOpen(false)}
        onSelectSection={handleSelectSection}
        onAction={handleHeaderAction}
        muted={muted}
      />

      {isMobile && rooms && section === "chat" ? (
        <MobileRoomsBar
          room={activeRoom}
          unread={otherRoomsUnread(rooms, activeRoomId)}
          onOpen={() => setMobileRoomsOpen(true)}
        />
      ) : null}

      {section === "chat" ? (
        isMobile ? (
          <div className="mchat-call-banner-wrap">
            <GroupOngoingCallBanner conversationId={conversationId} />
          </div>
        ) : (
          <GroupOngoingCallBanner conversationId={conversationId} />
        )
      ) : null}

      {section === "chat" && roomUi?.status === "paused" ? (
        <div
          role="status"
          data-testid="room-paused-banner"
          className="flex shrink-0 items-center gap-2.5 border-b border-amber-300/15 bg-amber-300/[0.07] px-4 py-2.5 text-[12.5px] text-amber-100"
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

      {section === "chat" && roomUi?.section === "voice" && !roomUi.isMain && !roomLoading ? (
        <div className="hidden max-h-[52%] shrink-0 overflow-y-auto overscroll-contain pb-1 md:block">
          <RoomVoiceStage
            key={roomUi.id}
            room={roomUi}
            bundle={rooms as RoomsBundle}
            onToast={showToast}
            onInsertDraft={(draft) => {
              setText(draft);
              window.requestAnimationFrame(() => textareaRef.current?.focus());
            }}
          />
        </div>
      ) : null}

      {section === "chat" && pinnedSignal && !roomLoading ? (
        <PinnedSignalBar
          signal={pinnedSignal}
          now={now}
          actuallyPinned={actuallyPinned}
          minimized={pinnedMinimized}
          onExpand={handleExpandPinned}
          onMinimize={handleMinimizePinned}
          onJump={() => jumpToSignal(pinnedSignal.id)}
        />
      ) : null}

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className={`gc-no-scrollbar relative min-h-0 flex-1 overflow-y-auto overscroll-contain ${
          section !== "chat"
            ? "border-t border-[rgba(235,235,235,0.14)]"
            : ""
        } ${isMobile ? "mchat-scroll" : ""}`}
      >
        <div className={isMobile ? "mchat-scroll-inner" : "mx-auto w-full max-w-3xl"}>
          {section === "chat" ? (
            roomLoading ? (
              <div role="status" aria-live="polite" className="space-y-3 px-4 py-6" data-testid="room-loading">
                <div className="mx-auto flex items-center justify-center gap-2 text-[12px] text-[#a3a3a3]">
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border border-current border-t-transparent" aria-hidden />
                  Opening room…
                </div>
                {[0, 1, 2].map((index) => (
                  <div
                    key={index}
                    className={`flex items-start gap-2.5 ${index % 2 ? "flex-row-reverse" : ""}`}
                  >
                    <span className="dsr-oct h-9 w-9 shrink-0 animate-pulse bg-white/[0.07]" />
                    <span className={`h-12 animate-pulse rounded-[18px] bg-white/[0.06] ${index === 1 ? "w-2/3" : "w-1/2"}`} />
                  </div>
                ))}
              </div>
            ) : searchActive ? (
              <div className="px-4 py-3" data-testid="room-search-results">
                <div className="mb-2 flex items-center justify-between px-1">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#7d8288]">
                    {searchScope === "room" && activeRoom
                      ? `In ${roomLabel(activeRoom)}`
                      : "Across all rooms"}
                  </p>
                  {searching ? (
                    <span className="text-[11px] text-[#7d8288]">Searching…</span>
                  ) : searchResults ? (
                    <span className="text-[11px] text-[#7d8288]">
                      {searchResults.length} result{searchResults.length === 1 ? "" : "s"}
                    </span>
                  ) : null}
                </div>
                {searchError ? (
                  <p role="alert" className="rounded-xl border border-red-400/25 bg-red-500/[0.08] px-3 py-2 text-[12px] text-red-200">
                    {searchError}
                  </p>
                ) : searchResults && searchResults.length === 0 && !searching ? (
                  <p className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-8 text-center text-[13px] text-[#9ca0a6]">
                    No messages match “{query.trim()}” in {searchScope === "room" ? "this room" : "this group"}.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {(searchResults ?? []).map((result) => (
                      <button
                        key={result.id}
                        type="button"
                        onClick={() => {
                          const targetRoom = rooms?.rooms.find((entry) => entry.id === result.roomId);
                          if (targetRoom && result.roomId !== activeRoomId) {
                            void loadRoomById(result.roomId);
                          } else {
                            setSearchOpen(false);
                            setQuery("");
                            window.requestAnimationFrame(() => jumpToMessage(result.id));
                          }
                        }}
                        className="flex w-full items-start gap-3 rounded-[16px] border border-white/[0.07] bg-white/[0.025] p-3 text-left transition hover:border-white/15 hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35"
                      >
                        <RoomsOct size={32} fill="#17171b" ring="rgba(255,255,255,0.16)">
                          <span className="text-[15px]" aria-hidden>{result.roomEmoji}</span>
                        </RoomsOct>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full border border-white/12 bg-white/[0.05] px-2 py-0.5 text-[10px] font-bold text-white">
                              {result.roomEmoji} {result.roomName}
                            </span>
                            <span className="text-[11px] font-semibold text-[#c2c6cb]">
                              {result.senderId === me.id ? "You" : result.senderName}
                            </span>
                            <span className="text-[10px] text-[#7d8288]">
                              {new Date(result.createdAt).toLocaleDateString([], { month: "short", day: "numeric" })}
                            </span>
                          </span>
                          <span className="mt-1 block line-clamp-2 text-[12.5px] leading-snug text-[#e4e4e7]">
                            {result.body.trim() || (result.hasAttachment ? "Attachment" : "Message")}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : emptyHeroVisible ? (
              <RoomEmptyHero
                room={roomUi}
                parentName={group.name}
                parentAvatarUrl={me.avatarUrl}
                viewerId={me.id}
                onInsertDraft={(draft) => {
                  setText(draft);
                  window.requestAnimationFrame(() => textareaRef.current?.focus());
                }}
              />
            ) : (
            <>
              {olderLoading ? (
                <div className="flex items-center justify-center gap-2 px-4 pt-3 text-[12px] text-[#a3a3a3]">
                  <span
                    className="h-3 w-3 animate-spin rounded-full border border-current border-t-transparent"
                    aria-hidden
                  />
                  Loading older messages…
                </div>
              ) : null}
              {olderError ? (
                <div
                  role="alert"
                  className="mx-auto mt-3 flex max-w-[calc(100%-1.75rem)] items-center justify-between gap-3 rounded-[12px] border border-[rgba(248,113,113,0.35)] bg-[rgba(127,29,29,0.22)] px-3.5 py-2.5 text-[12.5px] text-[#fecaca]"
                >
                  <span>{olderError}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setOlderError(null);
                      void loadOlder();
                    }}
                    className="shrink-0 rounded-full border border-[rgba(235,235,235,0.38)] px-3.5 py-1.5 text-[12px] font-bold text-white active:scale-95"
                  >
                    Try again
                  </button>
                </div>
              ) : null}
              <MessageTimeline
                messages={messages}
                pending={pending}
                me={me}
                signals={signals}
                shelf={shelf}
                onlineIds={onlineIds}
                now={now}
                query={query}
                selectedId={selectedId}
                onSelect={setSelectedId}
                onReply={startReply}
                onReact={handleReact}
                onEdit={startEdit}
                onDelete={handleDelete}
                onPin={handlePin}
                isLeader={isLeader}
                onVoteSignal={handleVoteSignal}
                voteBusy={voteBusy}
                onSignalPhoto={openSignalLightbox}
                highlightedSignalId={highlightedSignalId}
                onToggleShelf={handleToggleCardShelf}
                shelfBusyId={shelfBusyId}
                onOpenLightbox={openLightbox}
                lastOwnId={lastOwnId}
                seenLabel={seenLabel}
                onNotify={showToast}
                onOpenRoom={(roomId) => void loadRoomById(roomId)}
                mobile={isMobile}
              />
            </>
            )
          ) : section === "suggy" ? (
            <SuggySection
              signals={signals}
              now={now}
              query={query}
              highlightedSignalId={highlightedSignalId}
              voteBusy={voteBusy}
              onVote={handleVoteSignal}
              onOpenCreate={handleOpenCreate}
              onSignalPhoto={openSignalLightbox}
            />
          ) : section === "members" ? (
            <MembersSection
              members={members}
              meId={me.id}
              onlineIds={onlineIds}
              query={query}
              networkBusyId={networkBusyId}
              onOpenMember={(member) =>
                setSheet({ kind: "member", memberId: member.id })
              }
              onToggleNetwork={(member) => void handleToggleNetwork(member)}
            />
          ) : (
            <ShelfSection
              shelf={shelf}
              query={query}
              shelfBusyId={shelfBusyId}
              onToggleShelf={handleRemoveShelfBook}
              onAddBook={() => setSheet({ kind: "shelf" })}
            />
          )}
        </div>
      </div>

      {section === "chat" ? (
        roomUi?.status === "paused" ? (
          <footer className="relative z-10 shrink-0 border-t border-amber-300/15 bg-amber-300/[0.04] px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-3">
            <div
              role="status"
              data-testid="room-paused-composer"
              className="flex items-center justify-center gap-2 rounded-full border border-amber-300/20 bg-[#14120d] px-4 py-3 text-center text-[12.5px] font-semibold text-amber-100/90"
            >
              <Pause size={14} fill="currentColor" aria-hidden />
              {roomLabel(roomUi as ChatRoom)} is paused. The composer is disabled until an admin resumes it.
            </div>
          </footer>
        ) : isMobile ? (
          <MobileChatComposer
            text={text}
            onTextChange={handleTextChange}
            onTextBlur={stopTyping}
            textareaRef={textareaRef}
            placeholder={
              editing
                ? "Edit message"
                : replyingToPreview
                  ? `Reply to ${replyingToPreview.author}`
                  : `Message ${group.name}`
            }
            canSend={canSend}
            sending={sending}
            onSend={() => void handleSend()}
            onPickFile={(kind, file) => void handlePickFile(kind, file)}
            onOpenGif={() => {
              if (editing || sendingRef.current) return;
              setAttachError(null);
              setSheet({ kind: "attach", tab: "gif" });
            }}
            onInsertEmoji={handleEmoji}
            onSignal={handleOpenCreate}
            editing={!!editing}
            onCancelEdit={cancelEdit}
            replyingTo={replyingToPreview}
            onCancelReply={cancelReply}
            typingNames={typingNames}
            error={composerError}
          />
        ) : (
          <GroupComposer
            groupName={
              roomUi
                ? roomUi.isMain
                  ? "Main"
                  : roomLabel(roomUi)
                : group.name
            }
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
            onOpenAttach={handleOpenAttach}
            onOpenCreate={handleOpenCreate}
            onEscape={handleEscape}
            onStopTyping={stopTyping}
          />
        )
      ) : null}

      {toast ? (
        <div
          key={toast.key}
          role="status"
          aria-live="polite"
          className={`gc-toast-up pointer-events-none absolute left-1/2 z-30 max-w-[calc(100%-2rem)] overflow-hidden text-ellipsis whitespace-nowrap rounded-full border border-[rgba(235,235,235,0.38)] bg-[#1f1f1f] px-4 py-2.5 text-[13px] font-semibold text-white shadow-2xl ${
            isMobile ? "mchat-toast" : ""
          }`}
          style={{ bottom: toastBottom }}
        >
          {toast.text}
        </div>
      ) : null}

      {sheet?.kind === "attach" ? (
        <AttachSheet
          onClose={() => {
            if (attachBusyRef.current) return;
            setSheet(null);
            setAttachError(null);
          }}
          onPickFile={(kind, file) => void handlePickFile(kind, file)}
          onPickGiphy={(media) => void handlePickGiphy(media)}
          onEmoji={handleEmoji}
          busyLabel={attachBusyLabel}
          error={attachError}
          initialTab={sheet.tab ?? "images"}
        />
      ) : null}

      {sheet?.kind === "create" ? (
        <CreateSuggySheet
          groupName={group.name}
          userId={me.id}
          onClose={() => setSheet(null)}
          onSubmit={handleCreateSuggy}
        />
      ) : null}

      {sheet?.kind === "info" ? (
        <GroupInfoSheet
          group={group}
          members={members}
          meId={me.id}
          onlineIds={onlineIds}
          onClose={() => setSheet(null)}
          leaveAction={leaveAction}
        />
      ) : null}

      {sheet?.kind === "leave" ? (
        <LeaveGroupSheet
          groupId={group.id}
          groupName={group.name}
          onClose={() => setSheet(null)}
          leaveAction={leaveAction}
        />
      ) : null}

      {sheet?.kind === "pinned" ? (
        <PinnedSheet
          signal={pinnedSignal}
          actuallyPinned={actuallyPinned}
          pinned={pinned}
          now={now}
          onClose={() => setSheet(null)}
          onJumpSignal={(signalId) => {
            setSheet(null);
            jumpToSignal(signalId);
          }}
          onJumpMessage={(messageId) => {
            setSheet(null);
            jumpToMessage(messageId);
          }}
        />
      ) : null}

      {sheet?.kind === "member" && sheetMember ? (
        <BottomSheet
          kind="member"
          titleId="gc-member-sheet-title"
          onClose={() => setSheet(null)}
        >
          <MemberSheet
            member={sheetMember}
            meId={me.id}
            online={
              sheetMember.id !== me.id && onlineIds.has(sheetMember.id)
            }
            busy={networkBusyId === sheetMember.id}
            onClose={() => setSheet(null)}
            onToggleNetwork={(member) => void handleToggleNetwork(member)}
            onMessage={handleMemberMessage}
          />
        </BottomSheet>
      ) : null}

      {sheet?.kind === "shelf" ? (
        <ShelfBookSheet
          slug={slug}
          onClose={() => setSheet(null)}
          onAdded={handleShelfAdded}
        />
      ) : null}

      {lightbox ? (
        <MediaLightbox
          urls={lightbox.urls}
          index={lightbox.index}
          onIndex={(next) =>
            setLightbox((current) => (current ? { ...current, index: next } : current))
          }
          title={lightbox.label}
          onClose={() => setLightbox(null)}
        />
      ) : null}

      {isMobile && mobileRoomsOpen && rooms ? (
        <MobileRoomsDrawer
          bundle={rooms}
          activeRoomId={activeRoomId}
          onSelectRoom={handleSelectRoom}
          onBundleChange={handleRoomsBundle}
          onToast={showToast}
          onClose={() => setMobileRoomsOpen(false)}
        />
      ) : null}
      </div>
    </div>
  );
}
