"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import {
  AtSign,
  Bell,
  BellOff,
  Check,
  ChevronDown,
  ChevronRight,
  Lock,
  MoreHorizontal,
  Pause,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Volume2,
  VolumeX,
  X,
  EyeOff,
  Eye,
  PanelLeftClose,
  PanelLeftOpen,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import {
  CHAT_ROOM_INACTIVE_DAYS,
  CHAT_ROOM_NUDGE_COOLDOWN_DAYS,
  ROOM_STARTER_SET,
  ROOM_SUGGESTION_CHIPS,
  roomLabel,
  type ChatRoom,
  type ChatRoomRequest,
  type RoomNotificationLevel,
  type RoomSection,
  type RoomsBundle,
} from "@/lib/chat-rooms";
import { supabaseBrowser } from "@/lib/supabase-browser";
import {
  addStarterRoomsAction,
  cancelRoomRequestAction,
  createChatRoomAction,
  decideRoomRequestAction,
  deleteChatRoomAction,
  hideChatRoomAction,
  loadRoomsAction,
  pauseChatRoomAction,
  reorderChatRoomsAction,
  requestChatRoomAction,
  restoreChatRoomAction,
  setChatRoomVisibilityAction,
  setRoomNotificationAction,
  updateChatRoomAction,
} from "@/lib/actions/chat-rooms";
import { HoneycombGlyph, MiniAvatar, RoomsOct } from "./RoomsOct";
import {
  RoomCreateSheet,
  type RoomSheetMode,
  type RoomSheetPayload,
} from "./RoomCreateSheet";

const COLLAPSE_BREAKPOINT = 1400;
const RAIL_STORAGE_PREFIX = "dsr:sections:v1";
const NUDGE_STORAGE_PREFIX = "dsr:nudge:v1";

type SheetState =
  | { open: false }
  | {
      open: true;
      mode: RoomSheetMode;
      initial?: Partial<RoomSheetPayload>;
      request?: ChatRoomRequest | null;
      room?: ChatRoom | null;
    };

type ContextMenuState = {
  room: ChatRoom;
  x: number;
  y: number;
  submenu: "notifications" | null;
};

type PanelToast = {
  message: string;
  actionLabel?: string;
  onAction?: () => void | Promise<void>;
};

function keyFor(storage: string, bundle: RoomsBundle, suffix = "") {
  return `${storage}:${bundle.viewerId}:${bundle.parentType}:${bundle.parentId}${suffix}`;
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable in private windows.
  }
}

function isMutedLevel(level: RoomNotificationLevel): boolean {
  return level === "mute" || level === "nothing";
}

function levelIcon(level: RoomNotificationLevel) {
  if (level === "mute") return <VolumeX size={13} aria-hidden />;
  if (level === "nothing") return <BellOff size={13} aria-hidden />;
  if (level === "mentions") return <AtSign size={13} aria-hidden />;
  return null;
}

function notificationLabel(level: RoomNotificationLevel): string {
  if (level === "mute") return "Mute";
  if (level === "nothing") return "Nothing";
  if (level === "mentions") return "Mentions only";
  return "All messages";
}

export function RoomsPanel({
  bundle,
  activeRoomId,
  onSelectRoom,
  onBundleChange,
  onToast,
  className = "",
  inDrawer = false,
  onSheetClose,
}: {
  bundle: RoomsBundle;
  activeRoomId: string;
  onSelectRoom: (roomId: string) => void | Promise<void>;
  onBundleChange: (next: RoomsBundle, opts?: { openRoomId?: string }) => void;
  onToast?: (message: string) => void;
  className?: string;
  /** Renders inside a mobile slide-over drawer instead of the desktop column. */
  inDrawer?: boolean;
  onSheetClose?: () => void;
}) {
  const panelInstanceId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [isNarrow, setIsNarrow] = useState(false);
  const [manualCollapsed, setManualCollapsed] = useState(false);
  const [narrowExpanded, setNarrowExpanded] = useState(false);
  // Narrow desktop auto-collapses to the 64px rail before squeezing the chat;
  // the viewer may still expand it manually at that width.
  const collapsed = inDrawer ? false : isNarrow ? !narrowExpanded : manualCollapsed;
  const [query, setQuery] = useState("");
  const [panelToast, setPanelToast] = useState<PanelToast | null>(null);
  const [sheet, setSheet] = useState<SheetState>({ open: false });
  const [starterOpen, setStarterOpen] = useState(false);
  const [starterChecked, setStarterChecked] = useState<number[]>([0, 1, 2, 3]);
  const [starterBusy, setStarterBusy] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ChatRoom | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [decliningId, setDecliningId] = useState<string | null>(null);
  const [declineReason, setDeclineReason] = useState("");
  const [requestBusyId, setRequestBusyId] = useState<string | null>(null);
  const [hiddenOpen, setHiddenOpen] = useState(false);
  const [sections, setSections] = useState<Record<RoomSection, boolean>>({
    text: false,
    voice: false,
  });
  const [sectionsLoaded, setSectionsLoaded] = useState(false);
  const [dismissedNudgeKeys, setDismissedNudgeKeys] = useState<string[]>([]);
  const [nudgeAck, setNudgeAck] = useState(0);
  const [clockMs, setClockMs] = useState(0);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [pill, setPill] = useState<{ top: number; height: number; visible: boolean; moving: boolean }>({
    top: 0,
    height: 48,
    visible: false,
    moving: false,
  });
  const [railPill, setRailPill] = useState<{ top: number; height: number; visible: boolean }>({
    top: 0,
    height: 48,
    visible: false,
  });

  const listRef = useRef<HTMLDivElement>(null);
  const railListRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const railRowRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const toastTimerRef = useRef<number | null>(null);
  const previousActiveRef = useRef(activeRoomId);
  const activeRef = useRef(activeRoomId);
  const bundleRef = useRef(bundle);
  const onBundleChangeRef = useRef(onBundleChange);
  const onToastRef = useRef(onToast);
  useEffect(() => {
    activeRef.current = activeRoomId;
  }, [activeRoomId]);
  useEffect(() => {
    bundleRef.current = bundle;
  }, [bundle]);
  useEffect(() => {
    onBundleChangeRef.current = onBundleChange;
  }, [onBundleChange]);
  useEffect(() => {
    onToastRef.current = onToast;
  }, [onToast]);
  const refreshTimerRef = useRef<number | null>(null);
  const refreshBusyRef = useRef(false);
  const refreshAgainRef = useRef(false);
  const refreshFromServerRef = useRef<(() => Promise<void>) | null>(null);

  const showToast = useCallback((message: string, action?: { label: string; run: () => void | Promise<void> }) => {
    setPanelToast({ message, actionLabel: action?.label, onAction: action?.run });
    onToast?.(message);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setPanelToast(null);
      toastTimerRef.current = null;
    }, action ? 9000 : 3000);
  }, [onToast]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (refreshTimerRef.current !== null) window.clearTimeout(refreshTimerRef.current);
    };
  }, []);

  /* Responsive auto-collapse before squeezing the chat box. */
  useEffect(() => {
    const media = window.matchMedia(`(max-width: ${COLLAPSE_BREAKPOINT}px)`);
    const update = () => {
      setIsNarrow(media.matches);
      setNarrowExpanded(false);
    };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  /* Remember collapsed sections per user + parent. */
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const stored = readJson<Record<RoomSection, boolean>>(keyFor(RAIL_STORAGE_PREFIX, bundle), {
      text: false,
      voice: false,
    });
    setSections({ text: Boolean(stored.text), voice: Boolean(stored.voice) });
    setSectionsLoaded(true);
  }, [bundle.viewerId, bundle.parentType, bundle.parentId]); // eslint-disable-line react-hooks/exhaustive-deps
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!sectionsLoaded) return;
    writeJson(keyFor(RAIL_STORAGE_PREFIX, bundle), sections);
  }, [sections, sectionsLoaded, bundle]);

  /* Realtime updates: room rows, requests, unread/new state and voice presence. */
  const refreshFromServer = useCallback(async () => {
    if (refreshBusyRef.current) {
      refreshAgainRef.current = true;
      return;
    }
    refreshBusyRef.current = true;
    try {
      const current = bundleRef.current;
      const result = await loadRoomsAction(current.parentType, current.parentId, activeRef.current);
      if (result.ok) {
        onBundleChangeRef.current(result.bundle, {});
      }
    } catch {
      // Next realtime event or focus refresh retries.
    } finally {
      refreshBusyRef.current = false;
      if (refreshAgainRef.current) {
        refreshAgainRef.current = false;
        if (refreshTimerRef.current !== null) window.clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = window.setTimeout(() => {
          refreshTimerRef.current = null;
          void refreshFromServerRef.current?.();
        }, 180);
      }
    }
  }, []);

  useEffect(() => {
    refreshFromServerRef.current = refreshFromServer;
  }, [refreshFromServer]);

  const scheduleRefresh = useCallback(() => {
    if (refreshTimerRef.current !== null) window.clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = window.setTimeout(() => {
      refreshTimerRef.current = null;
      void refreshFromServer();
    }, 180);
  }, [refreshFromServer]);

  useEffect(() => {
    const sb = supabaseBrowser();
    const current = bundleRef.current;
    const channel = sb.channel(`rooms-panel:${current.parentType}:${current.parentId}:${current.viewerId}:${panelInstanceId}`);
    channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: "chat_rooms", filter: `parent_id=eq.${current.parentId}` },
      () => scheduleRefresh(),
    );
    channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: "chat_room_state", filter: `user_id=eq.${current.viewerId}` },
      () => scheduleRefresh(),
    );
    if (current.isGroup) {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table: "chat_room_requests", filter: `group_id=eq.${current.parentId}` },
        () => scheduleRefresh(),
      );
    }
    channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: "chat_room_voice_presence" },
      () => scheduleRefresh(),
    );
    channel.subscribe((status) => {
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") scheduleRefresh();
    });
    const onFocus = () => scheduleRefresh();
    const onVisible = () => {
      if (document.visibilityState === "visible") scheduleRefresh();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    // Light polling backstop guarantees room rows, requests and voice presence
    // stay live even if a realtime socket drops.
    const poll = window.setInterval(() => {
      if (document.visibilityState === "visible") scheduleRefresh();
    }, 4000);
    return () => {
      window.clearInterval(poll);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
      void sb.removeChannel(channel);
    };
  }, [bundle.parentType, bundle.parentId, bundle.viewerId, bundle.isGroup, panelInstanceId, scheduleRefresh]);

  /* Reset local UI when switching conversations/groups. */
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setQuery("");
    setContextMenu(null);
    setDeleteTarget(null);
    setDecliningId(null);
    setDeclineReason("");
    setHiddenOpen(false);
    setDismissedNudgeKeys([]);
  }, [bundle.parentId, bundle.parentType]);

  /* Load dismissed nudges after mount (localStorage-safe). */
  useEffect(() => {
    const keys: string[] = [];
    try {
      const prefix = `${NUDGE_STORAGE_PREFIX}:${bundle.viewerId}:${bundle.parentType}:${bundle.parentId}:`;
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (!key) continue;
        if (key.startsWith(prefix)) {
          const stamp = Number(window.localStorage.getItem(key));
          if (Number.isFinite(stamp) && Date.now() - stamp < CHAT_ROOM_NUDGE_COOLDOWN_DAYS * 86_400_000) {
            keys.push(key.slice(prefix.length));
          }
        }
      }
    } catch {
      // Ignore unavailable storage.
    }
    setDismissedNudgeKeys(keys);
  }, [bundle.viewerId, bundle.parentType, bundle.parentId]);
  /* eslint-enable react-hooks/set-state-in-effect */

  /* Current clock for inactivity prompts (kept out of render purity rules). */
  useEffect(() => {
    const tick = () => setClockMs(Date.now());
    tick();
    const timer = window.setInterval(tick, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const dismissNudge = (kind: string) => {
    try {
      window.localStorage.setItem(
        `${NUDGE_STORAGE_PREFIX}:${bundle.viewerId}:${bundle.parentType}:${bundle.parentId}:${kind}`,
        String(Date.now()),
      );
    } catch {
      // Best effort cooldown.
    }
    setDismissedNudgeKeys((prev) => (prev.includes(kind) ? prev : [...prev, kind]));
    setNudgeAck((n) => n + 1);
  };

  const nonMainRooms = bundle.rooms.filter((room) => !room.isMain);
  const filteredRooms = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return bundle.rooms;
    return bundle.rooms.filter((room) =>
      `${room.emoji} ${room.name} ${room.purpose ?? ""}`.toLowerCase().includes(q),
    );
  }, [bundle.rooms, query]);
  const filteredMain = filteredRooms.find((room) => room.isMain) ?? null;
  const textRooms = filteredRooms.filter((room) => !room.isMain && room.section === "text");
  const voiceRooms = filteredRooms.filter((room) => !room.isMain && room.section === "voice");
  const allTextRooms = filteredRooms.filter((room) => room.section === "text");
  const showSearch = bundle.rooms.length > 6;

  /* Pill measurement, layout-aware for any number of rows. */
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list || collapsed) {
      setPill((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }
    const row = rowRefs.current.get(activeRoomId);
    if (!row) {
      setPill((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }
    const listRect = list.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    const top = rowRect.top - listRect.top;
    const height = rowRect.height;
    const moved = previousActiveRef.current !== activeRoomId;
    previousActiveRef.current = activeRoomId;
    setPill({ top, height, visible: true, moving: moved });
    if (moved) {
      const timer = window.setTimeout(() => {
        setPill((prev) => ({ ...prev, moving: false }));
      }, 520);
      return () => window.clearTimeout(timer);
    }
  }, [
    activeRoomId,
    collapsed,
    query,
    sections.text,
    sections.voice,
    bundle.rooms,
    bundle.requests.length,
    bundle.pendingRequest?.id,
    bundle.requestHistory.length,
    hiddenOpen,
    bundle.hiddenRooms.length,
    dismissedNudgeKeys.length,
    nudgeAck,
    isNarrow,
  ]);

  useLayoutEffect(() => {
    const list = railListRef.current;
    if (!list || !collapsed) {
      setRailPill((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }
    const row = railRowRefs.current.get(activeRoomId);
    if (!row) {
      setRailPill((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }
    const listRect = list.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    setRailPill({
      top: rowRect.top - listRect.top,
      height: rowRect.height,
      visible: true,
    });
  }, [activeRoomId, collapsed, query, bundle.rooms, bundle.requests.length, dismissedNudgeKeys.length]);

  /* Context menu outside click / Escape. */
  useEffect(() => {
    if (!contextMenu) return;
    const onDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("[data-dsr-menu]")) return;
      setContextMenu(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setContextMenu(null);
      }
    };
    const onDismiss = () => setContextMenu(null);
    window.addEventListener("mousedown", onDown, true);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("scroll", onDismiss, true);
    window.addEventListener("resize", onDismiss);
    return () => {
      window.removeEventListener("mousedown", onDown, true);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("scroll", onDismiss, true);
      window.removeEventListener("resize", onDismiss);
    };
  }, [contextMenu]);

  const openContextMenu = (room: ChatRoom, x: number, y: number) => {
    const width = 236;
    const height = 330;
    const clampedX = Math.max(8, Math.min(x, window.innerWidth - width - 8));
    const clampedY = Math.max(8, Math.min(y, window.innerHeight - height - 8));
    setContextMenu({ room, x: clampedX, y: clampedY, submenu: null });
  };

  const openRoomMenuAtElement = (room: ChatRoom, element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    openContextMenu(room, rect.right - 12, rect.bottom + 4);
  };

  /* Selection + keyboard arrows. */
  const orderedRoomIds = useMemo(
    () => filteredRooms.filter((room) => !room.isMain && !(sections[room.section] && !query)).map((room) => room.id).concat(
      filteredMain ? [filteredMain.id] : [],
    ),
    [filteredRooms, filteredMain, sections, query],
  );
  // Keyboard order follows visual order: Main first, then visible text rows, then voice rows.
  const keyboardOrder = useMemo(() => {
    const list: string[] = [];
    if (filteredMain) list.push(filteredMain.id);
    if (!sections.text || query) list.push(...textRooms.map((room) => room.id));
    if (!sections.voice || query) list.push(...voiceRooms.map((room) => room.id));
    return list;
  }, [filteredMain, sections.text, sections.voice, textRooms, voiceRooms, query]);
  void orderedRoomIds;

  const focusAndSelect = (roomId: string) => {
    const row = rowRefs.current.get(roomId);
    const target = row?.querySelector<HTMLElement>("button[aria-label^='Open']") ?? row;
    (target as HTMLElement | null)?.focus();
    if (roomId !== activeRoomId) void onSelectRoom(roomId);
  };

  const handleRowKeyDown = (event: ReactKeyboardEvent<HTMLElement>, room: ChatRoom) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const currentIndex = keyboardOrder.indexOf(room.id);
      if (currentIndex < 0) return;
      if ((event.metaKey || event.ctrlKey || event.altKey) && bundle.canManage && !room.isMain) {
        // Keyboard reorder inside the room's section.
        const sectionList = (room.section === "text" ? textRooms : voiceRooms).filter((r) => !r.isMain);
        const idx = sectionList.findIndex((r) => r.id === room.id);
        const next = idx + (event.key === "ArrowDown" ? 1 : -1);
        if (next < 0 || next >= sectionList.length) return;
        const ids = sectionList.map((r) => r.id);
        [ids[idx], ids[next]] = [ids[next], ids[idx]];
        void reorderChatRoomsAction({
          parentType: bundle.parentType,
          parentId: bundle.parentId,
          section: room.section,
          orderedIds: ids,
        }).then((result) => {
          if (result.ok) onBundleChange(result.bundle, {});
          else showToast(result.error);
        });
        return;
      }
      const nextIndex = Math.min(keyboardOrder.length - 1, Math.max(0, currentIndex + (event.key === "ArrowDown" ? 1 : -1)));
      const nextId = keyboardOrder[nextIndex];
      if (nextId) focusAndSelect(nextId);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (room.id !== activeRoomId) void onSelectRoom(room.id);
      return;
    }
    if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
      event.preventDefault();
      openRoomMenuAtElement(room, event.currentTarget);
    }
  };

  const handleCollapsedKeyDown = (event: ReactKeyboardEvent<HTMLElement>, room: ChatRoom) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const ordered = bundle.rooms;
      const index = ordered.findIndex((entry) => entry.id === room.id);
      const next = ordered[Math.min(ordered.length - 1, Math.max(0, index + (event.key === "ArrowDown" ? 1 : -1)))];
      if (next && next.id !== activeRoomId) void onSelectRoom(next.id);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (room.id !== activeRoomId) void onSelectRoom(room.id);
      return;
    }
    if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
      event.preventDefault();
      openRoomMenuAtElement(room, event.currentTarget);
    }
  };

  /* Reorder via drag and drop. */
  const reorderWithinSection = async (draggedId: string, targetId: string) => {
    if (draggedId === targetId) return;
    const dragged = bundle.rooms.find((room) => room.id === draggedId);
    const target = bundle.rooms.find((room) => room.id === targetId);
    if (!dragged || !target || dragged.isMain || target.isMain) return;
    if (dragged.section !== target.section) return;
    const rows = bundle.rooms.filter((room) => !room.isMain && room.section === dragged.section);
    const ids = rows.map((room) => room.id);
    const from = ids.indexOf(draggedId);
    const to = ids.indexOf(targetId);
    if (from < 0 || to < 0) return;
    ids.splice(to, 0, ...ids.splice(from, 1));
    const result = await reorderChatRoomsAction({
      parentType: bundle.parentType,
      parentId: bundle.parentId,
      section: dragged.section,
      orderedIds: ids,
    });
    if (result.ok) onBundleChange(result.bundle, {});
    else showToast(result.error);
  };

  const moveRoomBy = async (room: ChatRoom, direction: -1 | 1) => {
    if (!bundle.canManage || room.isMain) return;
    const rows = bundle.rooms.filter((entry) => !entry.isMain && entry.section === room.section);
    const index = rows.findIndex((entry) => entry.id === room.id);
    const target = rows[index + direction];
    if (!target) return;
    const ids = rows.map((entry) => entry.id);
    ids[index] = target.id;
    ids[index + direction] = room.id;
    const result = await reorderChatRoomsAction({
      parentType: bundle.parentType,
      parentId: bundle.parentId,
      section: room.section,
      orderedIds: ids,
    });
    if (result.ok) onBundleChange(result.bundle, {});
    else showToast(result.error);
  };

  /* Permission helpers mirrored from the server rules for control rendering. */
  const canRename = (room: ChatRoom) => bundle.canManage && !room.isMain && room.status !== "deleted";
  const canPause = (room: ChatRoom) => {
    if (room.status === "deleted") return false;
    if (!bundle.canManage) return false;
    if (room.isMain) return bundle.isGroup;
    return true;
  };
  const canDelete = (room: ChatRoom) => {
    if (room.isMain || room.status === "deleted") return false;
    if (bundle.isGroup) return bundle.canManage;
    return room.createdBy === bundle.viewerId;
  };
  const canHide = (room: ChatRoom) => !bundle.isGroup && !room.isMain && room.status !== "deleted";
  const canReorder = (room: ChatRoom) => bundle.canManage && !room.isMain;

  /* Sheet submit handling. */
  const submitSheet = async (payload: RoomSheetPayload): Promise<{ ok: true } | { ok: false; error: string }> => {
    if (!sheet.open) return { ok: false, error: "Room sheet closed." };
    if (sheet.mode === "request") {
      const result = await requestChatRoomAction({
        groupId: bundle.parentId,
        section: payload.section,
        emoji: payload.emoji,
        name: payload.name,
        purpose: payload.purpose,
      });
      if (!result.ok) return result;
      onBundleChange(result.bundle, {});
      showToast("Room request sent to admins");
      return { ok: true };
    }
    if (sheet.mode === "create") {
      const result = await createChatRoomAction({
        parentType: bundle.parentType,
        parentId: bundle.parentId,
        section: payload.section,
        emoji: payload.emoji,
        name: payload.name,
        purpose: payload.purpose,
        visibility: payload.visibility,
        allowedMemberIds: payload.allowedMemberIds,
      });
      if (!result.ok) return result;
      onBundleChange(result.bundle, { openRoomId: result.roomId });
      showToast(`Created ${payload.emoji} ${payload.name}`);
      return { ok: true };
    }
    if (sheet.mode === "edit" && sheet.room) {
      const result = await updateChatRoomAction({
        roomId: sheet.room.id,
        section: payload.section,
        emoji: payload.emoji,
        name: payload.name,
        purpose: payload.purpose,
      });
      if (!result.ok) return result;
      let nextBundle = result.bundle;
      if (bundle.isGroup) {
        const visResult = await setChatRoomVisibilityAction({
          roomId: sheet.room.id,
          visibility: payload.visibility ?? "public",
          allowedMemberIds: payload.allowedMemberIds ?? [],
        });
        if (visResult.ok) nextBundle = visResult.bundle;
      }
      onBundleChange(nextBundle, {});
      showToast("Room updated");
      return { ok: true };
    }
    if (sheet.mode === "edit-approve" && sheet.request) {
      const result = await decideRoomRequestAction({
        requestId: sheet.request.id,
        decision: "edit_approve",
        overrides: {
          section: payload.section,
          emoji: payload.emoji,
          name: payload.name,
          purpose: payload.purpose,
          visibility: payload.visibility,
          allowedMemberIds: payload.allowedMemberIds,
        },
      });
      if (!result.ok) return result;
      onBundleChange(result.bundle, {});
      showToast(`Approved ${payload.emoji} ${payload.name}`);
      return { ok: true };
    }
    return { ok: false, error: "Unknown room action." };
  };

  const approveRequest = async (request: ChatRoomRequest) => {
    if (requestBusyId) return;
    setRequestBusyId(request.id);
    const result = await decideRoomRequestAction({ requestId: request.id, decision: "approve" });
    setRequestBusyId(null);
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    onBundleChange(result.bundle, {});
    showToast(`Approved ${request.emoji} ${request.name}`);
  };

  const declineRequest = async (request: ChatRoomRequest) => {
    if (requestBusyId) return;
    setRequestBusyId(request.id);
    const result = await decideRoomRequestAction({
      requestId: request.id,
      decision: "decline",
      reason: declineReason.trim() || null,
    });
    setRequestBusyId(null);
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    setDecliningId(null);
    setDeclineReason("");
    onBundleChange(result.bundle, {});
    showToast(`Declined ${request.emoji} ${request.name}`);
  };

  const cancelRequest = async (requestId: string) => {
    if (requestBusyId) return;
    setRequestBusyId(requestId);
    const result = await cancelRoomRequestAction(requestId);
    setRequestBusyId(null);
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    onBundleChange(result.bundle, {});
    showToast("Room request cancelled");
  };

  const runStarterSet = async () => {
    if (starterBusy || starterChecked.length === 0) return;
    setStarterBusy(true);
    const items = starterChecked
      .slice()
      .sort((a, b) => a - b)
      .map((index) => ROOM_STARTER_SET[index])
      .filter(Boolean);
    const result = await addStarterRoomsAction({ groupId: bundle.parentId, items });
    setStarterBusy(false);
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    setStarterOpen(false);
    onBundleChange(result.bundle, { openRoomId: result.createdRoomIds[0] });
    showToast(`Added ${result.createdRoomIds.length} starter rooms`);
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleteBusy) return;
    setDeleteBusy(true);
    const target = deleteTarget;
    const result = await deleteChatRoomAction(target.id);
    setDeleteBusy(false);
    setDeleteTarget(null);
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    onBundleChange(result.bundle, { deletedRoomId: target.id } as { openRoomId?: string });
    showToast(`${target.emoji} ${target.name} deleted`, {
      label: "Restore",
      run: async () => {
        const restored = await restoreChatRoomAction(target.id);
        if (!restored.ok) {
          showToast(restored.error);
          return;
        }
        onBundleChange(restored.bundle, { openRoomId: target.id });
        showToast(`${target.emoji} ${target.name} restored`);
      },
    });
  };

  const togglePause = async (room: ChatRoom) => {
    setContextMenu(null);
    const result = await pauseChatRoomAction({ roomId: room.id, paused: room.status !== "paused" });
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    onBundleChange(result.bundle, {});
    showToast(room.status === "paused" ? `Resumed ${room.emoji} ${room.name}` : `Paused ${room.emoji} ${room.name}`);
  };

  const setNotificationLevel = async (room: ChatRoom, level: RoomNotificationLevel) => {
    setContextMenu(null);
    const result = await setRoomNotificationAction({ roomId: room.id, level });
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    onBundleChange(result.bundle, {});
    showToast(`${room.emoji} ${room.name}: ${notificationLabel(level)}`);
  };

  const toggleHidden = async (room: ChatRoom, hidden: boolean) => {
    setContextMenu(null);
    const result = await hideChatRoomAction({ roomId: room.id, hidden });
    if (!result.ok) {
      showToast(result.error);
      return;
    }
    onBundleChange(result.bundle, {});
    showToast(hidden ? `Hidden ${room.emoji} ${room.name} for you` : `Unhid ${room.emoji} ${room.name}`);
  };

  /* Discovery nudge (Stage 2): max one, dismissible with cooldown. */
  const discoveryNudge = useMemo(() => {
    void nudgeAck;
    const existsNamed = (pattern: RegExp) =>
      bundle.rooms.some((room) => !room.isMain && room.section === "text" && pattern.test(room.name.toLowerCase()));
    const candidates: {
      kind: string;
      text: string;
      emoji: string;
      name: string;
      section: RoomSection;
      purpose: string;
    }[] = [];
    if (bundle.mainStats.mediaCount >= 3 && !existsNamed(/media|photo|pic/)) {
      candidates.push({
        kind: "media",
        text: "Photos are burying this chat.",
        emoji: "📸",
        name: "media",
        section: "text",
        purpose: "Photos, clips and screenshots",
      });
    }
    if (bundle.mainStats.linkCount >= 5 && !existsNamed(/link|resource|read/)) {
      candidates.push({
        kind: "links",
        text: "Links are piling up in Main.",
        emoji: "🔗",
        name: "links",
        section: "text",
        purpose: "Useful links and resources",
      });
    }
    if (bundle.mainStats.messageCount >= 50 && bundle.rooms.length <= 1) {
      candidates.push({
        kind: "volume",
        text: "Main is getting busy.",
        emoji: "💬",
        name: "general",
        section: "text",
        purpose: "Everyday conversation outside Main",
      });
    }
    const next = candidates.find((candidate) => !dismissedNudgeKeys.includes(candidate.kind));
    return next ?? null;
  }, [bundle.rooms, bundle.mainStats, dismissedNudgeKeys, nudgeAck]);

  /* Inactive room suggestion (Stage 8): one gentle prompt, never auto-action. */
  const inactiveSuggestion = useMemo(() => {
    if (!bundle.canManage || clockMs <= 0) return null;
    const horizon = clockMs - CHAT_ROOM_INACTIVE_DAYS * 86_400_000;
    const room = nonMainRooms.find((entry) => {
      if (entry.status !== "active") return false;
      if (dismissedNudgeKeys.includes(`inactive:${entry.id}`)) return false;
      const last = entry.lastMessageAt ? Date.parse(entry.lastMessageAt) : Date.parse(entry.createdAt);
      return Number.isFinite(last) && last < horizon;
    });
    return room ?? null;
  }, [bundle.canManage, clockMs, nonMainRooms, dismissedNudgeKeys]);

  const emptyWorkspace = nonMainRooms.length === 0;
  const liveRequestBadge = bundle.requests.length;

  /* ---------------------------------------------------------------------- */
  /* Render helpers                                                          */
  /* ---------------------------------------------------------------------- */

  const openCreate = (section: RoomSection = "text", initial?: Partial<RoomSheetPayload>) => {
    if (bundle.canRequest) {
      setSheet({ open: true, mode: "request", initial: { section, ...initial } });
    } else {
      setSheet({ open: true, mode: "create", initial: { section, ...initial } });
    }
  };

  const badgeFor = (room: ChatRoom, selected = false) => (
    <>
      {room.newBadge ? (
        <span
          className={`dsr-new-badge inline-flex h-[18px] items-center rounded-full border px-1.5 text-[9px] font-extrabold uppercase tracking-[0.08em] ${
            selected ? "border-black/25 bg-black/10 text-black" : "border-white/25 bg-white/10"
          }`}
        >
          New
        </span>
      ) : null}
      {room.status === "paused" ? (
        <span
          className={`inline-flex h-[19px] items-center gap-0.5 rounded-full border px-1.5 text-[9px] font-extrabold uppercase tracking-[0.06em] ${
            selected ? "border-black/25 bg-black/10 text-black" : "border-white/20 bg-black/15"
          }`}
        >
          <Pause size={9} fill="currentColor" aria-hidden /> Paused
        </span>
      ) : null}
      {room.visibility === "private" ? (
        <Lock
          size={12}
          className={`shrink-0 ${selected ? "text-black/70" : "opacity-70"}`}
          aria-label="Private room"
        />
      ) : null}
      {isMutedLevel(room.notificationLevel) ? (
        <span className="shrink-0 opacity-65" title={notificationLabel(room.notificationLevel)}>
          {levelIcon(room.notificationLevel)}
        </span>
      ) : null}
      {room.unreadCount > 0 ? (
        <span
          aria-label={`${room.unreadCount} unread`}
          className={`inline-flex h-[20px] min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-extrabold leading-none ${
            selected ? "bg-black text-white" : "bg-white text-black"
          }`}
        >
          {room.unreadCount > 99 ? "99+" : room.unreadCount}
        </span>
      ) : null}
    </>
  );

  const renderVoiceMeta = (room: ChatRoom, selected = false) => {
    const live = room.liveParticipants.length > 0;
    return (
      <>
        {live ? (
          <span
            className={`inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-[0.06em] ${
              selected ? "text-emerald-700" : "text-emerald-400"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${selected ? "bg-emerald-600" : "bg-emerald-400"}`}
              aria-hidden
            />
            Live
          </span>
        ) : null}
        {live ? (
          <span className="flex -space-x-1.5" aria-label={`${room.liveParticipants.length} in voice`}>
            {room.liveParticipants.slice(0, 3).map((person) => (
              <MiniAvatar key={person.userId} src={person.avatarUrl} name={person.name} size={19} />
            ))}
          </span>
        ) : null}
        {badgeFor(room, selected)}
        <Volume2 size={15} className="shrink-0 opacity-75" aria-hidden />
      </>
    );
  };

  const renderRow = (room: ChatRoom, opts: { hiddenRow?: boolean } = {}) => {
    const selected = room.id === activeRoomId;
    const dimmed = !selected && isMutedLevel(room.notificationLevel);
    const mutedOpacity = dimmed ? "opacity-60" : "";
    const canDrag = canReorder(room) && !room.isMain && !query;
    const draggable = canDrag && !opts.hiddenRow;
    return (
      <div
        key={room.id}
        ref={(node) => {
          if (node) rowRefs.current.set(room.id, node);
          else rowRefs.current.delete(room.id);
        }}
        data-room-row={room.id}
        data-room-name={room.name}
        className={`dsr-row group flex min-h-[50px] items-center rounded-full ${dragOverId === room.id ? "ring-1 ring-white/45" : ""}`}
        aria-current={selected ? "page" : undefined}
        draggable={draggable}
        onDragStart={(event: DragEvent<HTMLDivElement>) => {
          if (!draggable) return;
          setDraggingId(room.id);
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", room.id);
        }}
        onDragEnd={() => {
          setDraggingId(null);
          setDragOverId(null);
        }}
        onDragOver={(event) => {
          if (!draggable && !canReorder(room)) return;
          if (!draggingId || draggingId === room.id) return;
          const dragged = bundle.rooms.find((entry) => entry.id === draggingId);
          if (!dragged || dragged.section !== room.section || room.isMain) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
          setDragOverId(room.id);
        }}
        onDragLeave={() => setDragOverId((prev) => (prev === room.id ? null : prev))}
        onDrop={(event) => {
          event.preventDefault();
          const draggedId = draggingId ?? event.dataTransfer.getData("text/plain");
          setDraggingId(null);
          setDragOverId(null);
          if (draggedId) void reorderWithinSection(draggedId, room.id);
        }}
        onContextMenu={(event: ReactMouseEvent<HTMLDivElement>) => {
          if (opts.hiddenRow) return;
          event.preventDefault();
          openContextMenu(room, event.clientX, event.clientY);
        }}
      >
        {room.isMain && !opts.hiddenRow ? (
          <button
            type="button"
            onClick={() => {
              if (room.id !== activeRoomId) void onSelectRoom(room.id);
            }}
            onKeyDown={(event) => handleRowKeyDown(event, room)}
            aria-label="Open Main room"
            aria-current={selected ? "page" : undefined}
            className="relative z-10 flex min-h-[50px] min-w-0 flex-1 items-center gap-2.5 rounded-full px-2.5 py-1.5 text-left focus-visible:outline-none"
          >
            <RoomsOct size={36} fill={selected ? "#17171b" : "#17171b"} ring={selected ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.16)"}>
              <span className={selected ? "text-white" : "text-[#f4f4f5]"}>
                <HoneycombGlyph size={19} />
              </span>
            </RoomsOct>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-extrabold leading-tight">Main room</span>
              <span className={`block truncate text-[11px] font-medium leading-tight ${selected ? "text-black/55" : "text-[#8b8f94]"}`}>
                Default room
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5">{badgeFor(room, selected)}</span>
          </button>
        ) : (
          <button
            type="button"
            tabIndex={opts.hiddenRow ? -1 : 0}
            onClick={() => {
              if (opts.hiddenRow) {
                void toggleHidden(room, false);
              } else if (room.id !== activeRoomId) {
                void onSelectRoom(room.id);
              }
            }}
            onKeyDown={(event) => {
              if (opts.hiddenRow) return;
              handleRowKeyDown(event, room);
            }}
            aria-label={
              opts.hiddenRow
                ? `Unhide ${roomLabel(room)}`
                : `Open ${roomLabel(room)}${room.section === "voice" ? " voice room" : " text room"}`
            }
            aria-current={selected ? "page" : undefined}
            className="relative z-10 flex min-h-[50px] min-w-0 flex-1 items-center gap-2.5 rounded-full px-2.5 py-1.5 text-left focus-visible:outline-none"
          >
            <RoomsOct
              size={36}
              fill="#17171b"
              ring={selected ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.16)"}
              className={mutedOpacity}
            >
              <span className="text-[18px] leading-none" aria-hidden>
                {room.emoji}
              </span>
            </RoomsOct>
            <span className={`min-w-0 flex-1 ${mutedOpacity}`}>
              <span className="block truncate text-[14px] font-bold lowercase leading-tight">
                {room.name}
              </span>
              {room.purpose && !selected ? (
                <span className="mt-0.5 block truncate text-[10.5px] leading-tight text-[#7d8288]">
                  {room.purpose}
                </span>
              ) : null}
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              {opts.hiddenRow ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.06em] opacity-70">
                  <Eye size={12} aria-hidden /> Unhide
                </span>
              ) : room.section === "voice" ? (
                renderVoiceMeta(room, selected)
              ) : (
                badgeFor(room, selected)
              )}
            </span>
          </button>
        )}
        {!opts.hiddenRow ? (
          <button
            type="button"
            tabIndex={-1}
            aria-label={`Room actions for ${roomLabel(room)}`}
            onClick={(event) => {
              event.stopPropagation();
              openRoomMenuAtElement(room, event.currentTarget);
            }}
            className={`absolute right-1 top-1/2 z-20 ${inDrawer ? "flex" : "hidden group-hover:flex group-focus-within:flex"} h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full transition ${
              selected ? "text-black/65 hover:bg-black/10" : "text-[#9ca0a6] hover:bg-white/10 hover:text-white"
            }`}
          >
            <MoreHorizontal size={15} aria-hidden />
          </button>
        ) : null}
      </div>
    );
  };

  /* Collapsed 64px emoji rail. */
  if (collapsed) {
    return (
      <aside
        aria-label="Rooms"
        data-collapsed="true"
        data-testid="rooms-panel"
        className={`dsr-root dsr-panel relative hidden min-h-0 shrink-0 flex-col overflow-hidden border-r border-[var(--dsr-line)] bg-[#060607] md:flex ${className}`}
      >
        <div className="flex h-[60px] shrink-0 items-center justify-center border-b border-[var(--dsr-line)]">
          <button
            type="button"
            onClick={() => {
              if (isNarrow) setNarrowExpanded(true);
              else setManualCollapsed(false);
            }}
            aria-label="Expand rooms panel"
            title="Expand rooms"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#a6abb1] transition hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35"
          >
            <PanelLeftOpen size={18} aria-hidden />
          </button>
        </div>
        <div ref={railListRef} className="dsr-scroll relative min-h-0 flex-1 overflow-y-auto py-2">
          {railPill.visible ? (
            <span
              aria-hidden
              className="dsr-rail-pill"
              style={{ top: railPill.top, height: railPill.height }}
            />
          ) : null}
          <div className="relative z-10 flex flex-col items-center gap-1.5">
            {bundle.rooms.map((room) => {
              const selected = room.id === activeRoomId;
              return (
                <div
                  key={room.id}
                  ref={(node) => {
                    if (node) railRowRefs.current.set(room.id, node);
                    else railRowRefs.current.delete(room.id);
                  }}
                  className="relative flex h-12 w-12 items-center justify-center"
                >
                  <button
                    type="button"
                    title={`${roomLabel(room)}${room.status === "paused" ? " · paused" : ""}`}
                    aria-label={`Open ${roomLabel(room)}`}
                    aria-current={selected ? "page" : undefined}
                    onClick={() => {
                      if (room.id !== activeRoomId) void onSelectRoom(room.id);
                    }}
                    onKeyDown={(event) => handleCollapsedKeyDown(event, room)}
                    onContextMenu={(event) => {
                      event.preventDefault();
                      openContextMenu(room, event.clientX, event.clientY);
                    }}
                    className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35"
                  >
                    <RoomsOct
                      size={38}
                      fill="#17171b"
                      ring={selected ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.16)"}
                    >
                      {room.isMain ? (
                        <span className={selected ? "text-white" : "text-[#f4f4f5]"}>
                          <HoneycombGlyph size={19} />
                        </span>
                      ) : (
                        <span className="text-[19px] leading-none" aria-hidden>
                          {room.emoji}
                        </span>
                      )}
                    </RoomsOct>
                    {room.unreadCount > 0 ? (
                      <span className="absolute -right-0.5 -top-0.5 z-20 inline-flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-white px-1 text-[9px] font-extrabold leading-none text-black ring-2 ring-[#060607]">
                        {room.unreadCount > 99 ? "99+" : room.unreadCount}
                      </span>
                    ) : null}
                    {room.newBadge ? (
                      <span className="absolute -left-0.5 -top-0.5 z-20 h-2.5 w-2.5 rounded-full bg-sky-400 ring-2 ring-[#060607]" aria-label="New room" />
                    ) : null}
                    {room.status === "paused" ? (
                      <span className="absolute -bottom-0.5 -right-0.5 z-20 flex h-[17px] w-[17px] items-center justify-center rounded-full bg-[#1a1a1e] text-white ring-2 ring-[#060607]">
                        <Pause size={9} fill="currentColor" aria-hidden />
                      </span>
                    ) : null}
                    {room.section === "voice" && room.liveParticipants.length > 0 ? (
                      <span className="absolute -bottom-0.5 -left-0.5 z-20 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-[#060607]" aria-label="Live voice room" />
                    ) : null}
                    {room.unreadCount === 0 && room.visibility === "private" && !room.newBadge && room.status !== "paused" ? (
                      <span className="absolute -right-0.5 -top-0.5 z-20 flex h-[17px] w-[17px] items-center justify-center rounded-full bg-[#1a1a1e] text-white ring-2 ring-[#060607]">
                        <Lock size={9} aria-hidden />
                      </span>
                    ) : null}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
        <div className="shrink-0 border-t border-[var(--dsr-line)] p-2">
          <button
            type="button"
            onClick={() => openCreate("text")}
            aria-label={bundle.canRequest ? "Request room" : "Create room"}
            title={bundle.canRequest ? "Request room" : "Create room"}
            className="flex h-11 w-12 items-center justify-center rounded-full text-white transition hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35"
          >
            <RoomsOct size={38} fill="#17171b" ring="rgba(255,255,255,0.22)">
              <Plus size={19} aria-hidden />
            </RoomsOct>
            {liveRequestBadge > 0 ? (
              <span className="absolute ml-6 -mt-7 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[9px] font-extrabold text-black">
                {liveRequestBadge}
              </span>
            ) : null}
          </button>
        </div>

        {contextMenu ? renderContextMenu() : null}
        {renderModals()}
        {panelToast ? (
          <div
            role="status"
            className="absolute bottom-16 left-1/2 z-[80] flex max-w-[260px] -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-[#18181b] px-3 py-2 text-[11px] font-semibold text-white"
          >
            <span className="truncate">{panelToast.message}</span>
            {panelToast.actionLabel ? (
              <button
                type="button"
                onClick={() => {
                  const run = panelToast.onAction;
                  setPanelToast(null);
                  void run?.();
                }}
                className="shrink-0 font-extrabold text-sky-400"
              >
                {panelToast.actionLabel}
              </button>
            ) : null}
          </div>
        ) : null}
      </aside>
    );
  }

  return (
    <aside
      aria-label="Rooms"
      data-collapsed="false"
      data-testid="rooms-panel"
      className={
        inDrawer
          ? `dsr-root dsr-panel relative flex h-full min-h-0 w-full min-w-0 shrink-0 flex-col overflow-hidden bg-[#060607] ${className}`
          : `dsr-root dsr-panel relative hidden min-h-0 shrink-0 flex-col overflow-hidden border-r border-[var(--dsr-line)] bg-[#060607] md:flex ${className}`
      }
    >
      {/* Heading */}
      <div className="flex h-[60px] shrink-0 items-center gap-2 border-b border-[var(--dsr-line)] px-4">
        {inDrawer && onSheetClose ? (
          <button
            type="button"
            onClick={onSheetClose}
            aria-label="Close rooms"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#a6abb1] transition hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35"
          >
            <X size={18} aria-hidden />
          </button>
        ) : null}
        <h2 className="min-w-0 flex-1 text-[19px] font-extrabold tracking-tight text-white">
          Rooms
        </h2>
        {liveRequestBadge > 0 ? (
          <span
            aria-label={`${liveRequestBadge} pending room request${liveRequestBadge === 1 ? "" : "s"}`}
            className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-[10px] font-extrabold text-black"
          >
            {liveRequestBadge}
          </span>
        ) : null}
        {!inDrawer ? (
          <button
            type="button"
            onClick={() => {
              if (isNarrow) setNarrowExpanded(false);
              else setManualCollapsed(true);
            }}
            aria-label="Collapse rooms panel"
            title="Collapse rooms"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#a6abb1] transition hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35"
          >
            <PanelLeftClose size={18} aria-hidden />
          </button>
        ) : null}
      </div>

      {/* Room search appears when the panel needs filtering. */}
      {showSearch ? (
        <div className="shrink-0 px-3 pb-2 pt-2.5">
          <label className="flex h-9 items-center gap-2 rounded-full border border-[var(--dsr-line)] bg-[#101012] px-3">
            <Search size={14} className="shrink-0 text-[#7d8288]" aria-hidden />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search rooms"
              aria-label="Search rooms"
              className="min-w-0 flex-1 bg-transparent text-[12.5px] text-white outline-none placeholder:text-[#6f747a]"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear room search"
                onClick={() => setQuery("")}
                className="shrink-0 text-[#8b8f94] hover:text-white"
              >
                <X size={13} aria-hidden />
              </button>
            ) : null}
          </label>
        </div>
      ) : null}

      {/* Pending own request / latest decision */}
      {bundle.pendingRequest ? (
        <div className="mx-3 mb-2 shrink-0 rounded-[16px] border border-white/15 bg-[#111114] p-3">
          <div className="flex items-center gap-2">
            <RoomsOct size={30} fill="#18181b" ring="rgba(255,255,255,0.16)">
              <span className="text-[15px]" aria-hidden>{bundle.pendingRequest.emoji}</span>
            </RoomsOct>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-bold text-white">
                {bundle.pendingRequest.emoji} {bundle.pendingRequest.name}
              </p>
              <p className="text-[10.5px] text-[#8b8f94]">
                Request pending · {bundle.pendingRequest.section === "text" ? "Text" : "Voice"}
              </p>
            </div>
            <button
              type="button"
              disabled={requestBusyId === bundle.pendingRequest.id}
              onClick={() => void cancelRequest(bundle.pendingRequest!.id)}
              className="h-8 shrink-0 rounded-full border border-[var(--dsr-line-strong)] px-3 text-[11px] font-bold text-[#d4d4d8] hover:bg-white/[0.06] disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : bundle.requestHistory[0]?.status === "declined" ? (
        <div className="mx-3 mb-2 shrink-0 rounded-[16px] border border-red-400/20 bg-red-500/[0.06] px-3 py-2.5">
          <p className="text-[12px] font-bold text-red-100">
            {bundle.requestHistory[0].emoji} {bundle.requestHistory[0].name} was declined
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-red-200/75">
            {bundle.requestHistory[0].declineReason
              ? `Reason: ${bundle.requestHistory[0].declineReason}`
              : "No reason was given."}
          </p>
        </div>
      ) : null}

      {/* Scrollable body with the single shared elastic pill layer. */}
      <div className="dsr-scroll relative min-h-0 flex-1 overflow-y-auto px-0 pb-4">
        <div ref={listRef} className="relative px-2 pt-2">
          {pill.visible ? (
            <span
              aria-hidden
              data-testid="rooms-active-pill"
              data-moving={pill.moving ? "true" : "false"}
              className="dsr-pill"
              style={{ top: pill.top, height: pill.height }}
            />
          ) : null}

          {/* Admin request cards */}
          {bundle.requests.length > 0 ? (
            <div className="relative z-10 mb-2 space-y-2 px-1" data-room-requests>
              {bundle.requests.slice(0, 4).map((request) => (
                <div
                  key={request.id}
                  className="rounded-[16px] border border-white/15 bg-[#111114] p-3"
                >
                  <div className="flex items-start gap-2.5">
                    <RoomsOct size={34} fill="#18181b" ring="rgba(255,255,255,0.18)">
                      <span className="text-[17px]" aria-hidden>{request.emoji}</span>
                    </RoomsOct>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-extrabold text-white">
                        Room request · {request.emoji} {request.name}
                      </p>
                      <p className="truncate text-[10.5px] text-[#8b8f94]">
                        {request.requesterName} {request.requesterHandle} · {request.section === "text" ? "Text" : "Voice"}
                      </p>
                      {request.purpose ? (
                        <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[#c2c6cb]">
                          {request.purpose}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  {decliningId === request.id ? (
                    <div className="mt-2.5 space-y-2">
                      <input
                        value={declineReason}
                        onChange={(event) => setDeclineReason(event.target.value.slice(0, 240))}
                        placeholder="Optional reason for declining"
                        aria-label={`Decline reason for ${request.emoji} ${request.name}`}
                        className="h-9 w-full rounded-xl border border-[var(--dsr-line-strong)] bg-[#0b0b0e] px-3 text-[12px] text-white outline-none placeholder:text-[#6f747a] focus:border-white/40"
                      />
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={requestBusyId === request.id}
                          onClick={() => void declineRequest(request)}
                          className="h-8 flex-1 rounded-full bg-red-500/90 px-3 text-[11px] font-extrabold text-white hover:bg-red-500 disabled:opacity-50"
                        >
                          Confirm decline
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDecliningId(null);
                            setDeclineReason("");
                          }}
                          className="h-8 rounded-full border border-[var(--dsr-line-strong)] px-3 text-[11px] font-bold text-[#c2c6cb] hover:bg-white/[0.06]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={requestBusyId === request.id}
                        onClick={() => void approveRequest(request)}
                        className="h-8 flex-1 rounded-full bg-white px-2.5 text-[11px] font-extrabold text-black hover:bg-zinc-200 disabled:opacity-50"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSheet({
                            open: true,
                            mode: "edit-approve",
                            request,
                            initial: {
                              section: request.section,
                              emoji: request.emoji,
                              name: request.name,
                              purpose: request.purpose ?? "",
                            },
                          })
                        }
                        className="h-8 flex-1 rounded-full border border-[var(--dsr-line-strong)] px-2.5 text-[11px] font-bold text-white hover:bg-white/[0.06]"
                      >
                        Edit and approve
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDecliningId(request.id);
                          setDeclineReason("");
                        }}
                        className="h-8 rounded-full border border-red-400/25 px-3 text-[11px] font-bold text-red-200 hover:bg-red-500/10"
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : null}

          {/* Main room card + all room rows + inline education/nudges share this layer. */}
          {filteredMain || !query ? (
            <div className="relative z-10">
              {filteredMain ? renderRow(filteredMain) : null}
            </div>
          ) : null}

          {emptyWorkspace && !query ? (
            <div className="relative z-10 mx-1 mt-2 rounded-[18px] border border-[var(--dsr-line)] bg-[#101013] p-3.5">
              <div className="flex items-start gap-2.5">
                <RoomsOct size={34} fill="#18181b" ring="rgba(255,255,255,0.18)">
                  <span className="text-white"><HoneycombGlyph size={18} /></span>
                </RoomsOct>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-extrabold text-white">Split this chat into rooms</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-[#9ca0a6]">
                    Rooms keep topics from burying each other in Main.
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {ROOM_SUGGESTION_CHIPS.map((chip) => (
                  <button
                    key={`${chip.section}-${chip.name}`}
                    type="button"
                    onClick={() =>
                      openCreate(chip.section, {
                        section: chip.section,
                        emoji: chip.emoji,
                        name: chip.name,
                        purpose: chip.purpose,
                      })
                    }
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--dsr-line-strong)] bg-[#151518] px-2.5 text-[11.5px] font-bold text-[#e4e4e7] transition hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35"
                  >
                    <span aria-hidden>{chip.emoji}</span>
                    <span className="lowercase">{chip.name}</span>
                    <span className="text-[9px] font-semibold uppercase tracking-[0.08em] text-[#7d8288]">
                      {chip.section}
                    </span>
                  </button>
                ))}
              </div>
              {bundle.canRequest ? (
                <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[var(--dsr-line)] bg-[#0b0b0e] px-3 py-2">
                  <p className="text-[11px] leading-snug text-[#9ca0a6]">
                    Admins create rooms. Send a request with your idea.
                  </p>
                  <button
                    type="button"
                    onClick={() => openCreate("text")}
                    className="h-8 shrink-0 rounded-full bg-white px-3 text-[11px] font-extrabold text-black hover:bg-zinc-200"
                  >
                    Request room
                  </button>
                </div>
              ) : null}
              {bundle.isGroupCreator ? (
                <button
                  type="button"
                  onClick={() => {
                    setStarterChecked([0, 1, 2, 3]);
                    setStarterOpen(true);
                  }}
                  className="mt-2.5 flex h-9 w-full items-center justify-center gap-2 rounded-full border border-[var(--dsr-line-strong)] text-[12px] font-bold text-white transition hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35"
                >
                  <Plus size={14} aria-hidden /> Add starter set
                </button>
              ) : null}
            </div>
          ) : null}

          {/* Discovery nudge */}
          {discoveryNudge ? (
            <div className="dsr-fade-in relative z-10 mx-1 mt-2 rounded-[16px] border border-[var(--dsr-line-strong)] bg-[#121216] p-3">
              <div className="flex items-start gap-2">
                <p className="min-w-0 flex-1 text-[11.5px] font-semibold leading-snug text-[#e4e4e7]">
                  {discoveryNudge.text} Create {discoveryNudge.emoji} {discoveryNudge.name}?
                </p>
                <button
                  type="button"
                  aria-label="Dismiss room suggestion"
                  onClick={() => dismissNudge(discoveryNudge.kind)}
                  className="dsr-nudge-dismiss -mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#8b8f94] hover:bg-white/[0.07] hover:text-white"
                >
                  <X size={13} aria-hidden />
                </button>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    openCreate(discoveryNudge.section, {
                      section: discoveryNudge.section,
                      emoji: discoveryNudge.emoji,
                      name: discoveryNudge.name,
                      purpose: discoveryNudge.purpose,
                    })
                  }
                  className="h-8 rounded-full bg-white px-3 text-[11.5px] font-extrabold text-black hover:bg-zinc-200"
                >
                  Create {discoveryNudge.emoji} {discoveryNudge.name}
                </button>
                <button
                  type="button"
                  onClick={() => dismissNudge(discoveryNudge.kind)}
                  className="h-8 rounded-full px-2 text-[11.5px] font-semibold text-[#9ca0a6] hover:text-white"
                >
                  Not now
                </button>
              </div>
            </div>
          ) : inactiveSuggestion ? (
            <div className="dsr-fade-in relative z-10 mx-1 mt-2 rounded-[16px] border border-[var(--dsr-line)] bg-[#101013] p-3">
              <div className="flex items-start gap-2">
                <p className="min-w-0 flex-1 text-[11.5px] font-semibold leading-snug text-[#d4d4d8]">
                  {inactiveSuggestion.emoji} {inactiveSuggestion.name} has been quiet for a while. Pause it or leave it as is?
                </p>
                <button
                  type="button"
                  aria-label="Dismiss inactive room suggestion"
                  onClick={() => dismissNudge(`inactive:${inactiveSuggestion.id}`)}
                  className="dsr-nudge-dismiss -mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#8b8f94] hover:bg-white/[0.07] hover:text-white"
                >
                  <X size={13} aria-hidden />
                </button>
              </div>
              <div className="mt-2 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    dismissNudge(`inactive:${inactiveSuggestion.id}`);
                    void pauseChatRoomAction({ roomId: inactiveSuggestion.id, paused: true }).then((result) => {
                      if (result.ok) {
                        onBundleChange(result.bundle, {});
                        showToast(`Paused ${inactiveSuggestion.emoji} ${inactiveSuggestion.name}`);
                      } else showToast(result.error);
                    });
                  }}
                  className="h-8 rounded-full border border-[var(--dsr-line-strong)] px-3 text-[11px] font-bold text-white hover:bg-white/[0.06]"
                >
                  Pause room
                </button>
                <button
                  type="button"
                  onClick={() => dismissNudge(`inactive:${inactiveSuggestion.id}`)}
                  className="h-8 rounded-full px-2 text-[11.5px] font-semibold text-[#9ca0a6] hover:text-white"
                >
                  Keep active
                </button>
              </div>
            </div>
          ) : null}

          {/* TEXT ROOMS */}
          <div className="relative z-10 mt-2">
            <div className="flex h-8 items-center gap-1 pl-3 pr-1">
              <button
                type="button"
                onClick={() => setSections((prev) => ({ ...prev, text: !prev.text }))}
                aria-expanded={!sections.text}
                aria-label={`${sections.text && !query ? "Expand" : "Collapse"} text rooms`}
                className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#7d8288] hover:text-[#b9bdc2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
              >
                {sections.text && !query ? (
                  <ChevronRight size={13} aria-hidden />
                ) : (
                  <ChevronDown size={13} aria-hidden />
                )}
                <span className="truncate">Text rooms</span>
                <span className="ml-0.5 text-[9px] font-bold tabular-nums text-[#5f646a]">
                  {allTextRooms.filter((r) => !r.isMain).length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => openCreate("text")}
                aria-label={bundle.canRequest ? "Request text room" : "Create text room"}
                title={bundle.canRequest ? "Request text room" : "Create text room"}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#a6abb1] transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35"
              >
                <Plus size={15} aria-hidden />
              </button>
            </div>
            {!sections.text || query ? (
              textRooms.length > 0 ? (
                <div className="flex flex-col gap-0.5">
                  {textRooms.map((room) => renderRow(room))}
                </div>
              ) : (
                <p className="px-3 pb-1.5 text-[11px] leading-snug text-[#6f747a]">
                  {query ? "No text rooms match." : "No text rooms yet. Add one for a topic."}
                </p>
              )
            ) : null}
          </div>

          {/* VOICE ROOMS */}
          <div className="relative z-10 mt-1">
            <div className="flex h-8 items-center gap-1 pl-3 pr-1">
              <button
                type="button"
                onClick={() => setSections((prev) => ({ ...prev, voice: !prev.voice }))}
                aria-expanded={!sections.voice}
                aria-label={`${sections.voice && !query ? "Expand" : "Collapse"} voice rooms`}
                className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#7d8288] hover:text-[#b9bdc2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
              >
                {sections.voice && !query ? (
                  <ChevronRight size={13} aria-hidden />
                ) : (
                  <ChevronDown size={13} aria-hidden />
                )}
                <span className="truncate">Voice rooms</span>
                <span className="ml-0.5 text-[9px] font-bold tabular-nums text-[#5f646a]">
                  {voiceRooms.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => openCreate("voice")}
                aria-label={bundle.canRequest ? "Request voice room" : "Create voice room"}
                title={bundle.canRequest ? "Request voice room" : "Create voice room"}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#a6abb1] transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35"
              >
                <Plus size={15} aria-hidden />
              </button>
            </div>
            {!sections.voice || query ? (
              voiceRooms.length > 0 ? (
                <div className="flex flex-col gap-0.5">
                  {voiceRooms.map((room) => renderRow(room))}
                </div>
              ) : (
                <p className="px-3 pb-1.5 text-[11px] leading-snug text-[#6f747a]">
                  {query ? "No voice rooms match." : "No voice rooms yet. Add one to talk live."}
                </p>
              )
            ) : null}
          </div>

          {/* Hidden rooms (direct chats, per-user hide) */}
          {bundle.hiddenRooms.length > 0 ? (
            <div className="relative z-10 mt-2 border-t border-[var(--dsr-line)] pt-2">
              <button
                type="button"
                onClick={() => setHiddenOpen((open) => !open)}
                aria-expanded={hiddenOpen}
                className="flex h-8 w-full items-center gap-1.5 px-3 text-left text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#7d8288] hover:text-[#b9bdc2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
              >
                {hiddenOpen ? <ChevronDown size={13} aria-hidden /> : <ChevronRight size={13} aria-hidden />}
                Hidden rooms
                <span className="text-[9px] tabular-nums text-[#5f646a]">{bundle.hiddenRooms.length}</span>
              </button>
              {hiddenOpen ? (
                <div className="flex flex-col gap-0.5 opacity-80">
                  {bundle.hiddenRooms.map((room) => renderRow(room, { hiddenRow: true }))}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Soft-deleted rooms stay restorable for the allowed deleter within the window */}
          {bundle.recentlyDeleted.length > 0 ? (
            <div className="relative z-10 mt-2 border-t border-[var(--dsr-line)] pt-2" data-testid="rooms-recently-deleted">
              <p className="flex h-8 items-center gap-1.5 px-3 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#7d8288]">
                <RotateCcw size={12} aria-hidden /> Recently deleted
              </p>
              <div className="flex flex-col gap-1 px-1">
                {bundle.recentlyDeleted.slice(0, 4).map((room) => (
                  <div
                    key={room.id}
                    className="flex min-h-[44px] items-center gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.025] px-2.5 py-1.5"
                  >
                    <RoomsOct size={30} fill="#17171b" ring="rgba(255,255,255,0.14)">
                      <span className="text-[15px] opacity-70" aria-hidden>{room.emoji}</span>
                    </RoomsOct>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] font-bold lowercase text-[#d4d4d8]">
                        {room.name}
                      </span>
                      <span className="block text-[10px] text-[#7d8288]">
                        Deleted · restorable
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        const result = await restoreChatRoomAction(room.id);
                        if (!result.ok) {
                          showToast(result.error);
                          return;
                        }
                        onBundleChange(result.bundle, { openRoomId: room.id });
                        showToast(`Restored ${room.emoji} ${room.name}`);
                      }}
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-white/15 px-2.5 text-[11px] font-bold text-white transition hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35"
                    >
                      <RotateCcw size={12} aria-hidden /> Restore
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Pinned bottom create button */}
      <div className="shrink-0 border-t border-[var(--dsr-line)] p-3">
        <button
          type="button"
          onClick={() => openCreate("text")}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[var(--dsr-line-strong)] bg-[#111114] px-4 text-[13px] font-extrabold text-white transition hover:bg-[#1a1a1f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35"
        >
          <Plus size={16} aria-hidden />
          {bundle.canRequest ? "Request room" : "Create room"}
        </button>
      </div>

      {contextMenu ? renderContextMenu() : null}
      {renderModals()}

      {panelToast ? (
        <div
          role="status"
          className="absolute bottom-[74px] left-1/2 z-[80] flex w-[calc(100%-24px)] -translate-x-1/2 items-center justify-between gap-2 rounded-full border border-white/15 bg-[#18181b] px-3.5 py-2.5 text-[11.5px] font-semibold text-white"
        >
          <span className="min-w-0 flex-1 truncate">{panelToast.message}</span>
          {panelToast.actionLabel ? (
            <button
              type="button"
              onClick={() => {
                const run = panelToast.onAction;
                setPanelToast(null);
                void run?.();
              }}
              className="shrink-0 font-extrabold text-sky-400"
            >
              {panelToast.actionLabel}
            </button>
          ) : null}
        </div>
      ) : null}
    </aside>
  );

  /* ---------------------------------------------------------------------- */
  /* Overlays: context menu, delete confirm, sheets, starter set             */
  /* ---------------------------------------------------------------------- */

  function renderContextMenu() {
    if (!contextMenu) return null;
    const room = contextMenu.room;
    const isHiddenRoom = bundle.hiddenRooms.some((entry) => entry.id === room.id);
    const inSection = bundle.rooms.filter((entry) => !entry.isMain && entry.section === room.section);
    const sectionIndex = inSection.findIndex((entry) => entry.id === room.id);
    const submenu = contextMenu.submenu;
    const itemClass =
      "flex min-h-[36px] w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[12.5px] font-semibold text-[#e4e4e7] transition hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35 disabled:cursor-not-allowed disabled:opacity-35";
    return (
      <div
        data-dsr-menu
        role="menu"
        aria-label={`${room.emoji} ${room.name} room actions`}
        className="dsr-fade-in fixed z-[130] w-[236px] rounded-[16px] border border-[var(--dsr-line-strong)] bg-[#141417] p-1.5 text-white"
        style={{ left: contextMenu.x, top: contextMenu.y }}
        onContextMenu={(event) => event.preventDefault()}
      >
        <div className="flex items-center gap-2 px-2.5 pb-2 pt-1.5">
          <RoomsOct size={28} fill="#1c1c21" ring="rgba(255,255,255,0.18)">
            <span className="text-[14px]" aria-hidden>{room.isMain ? "💬" : room.emoji}</span>
          </RoomsOct>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-extrabold">{room.isMain ? "Main room" : room.name}</p>
            <p className="text-[10px] text-[#8b8f94]">
              {room.isMain ? "Default room" : room.section === "voice" ? "Voice room" : "Text room"}
              {room.visibility === "private" ? " · Private" : ""}
            </p>
          </div>
        </div>
        <div className="mx-1 mb-1 h-px bg-white/10" />

        {isHiddenRoom ? (
          <button type="button" role="menuitem" className={itemClass} onClick={() => void toggleHidden(room, false)}>
            <Eye size={15} aria-hidden /> Unhide for me
          </button>
        ) : (
          <>
            {canRename(room) ? (
              <button
                type="button"
                role="menuitem"
                className={itemClass}
                onClick={() => {
                  setContextMenu(null);
                  setSheet({
                    open: true,
                    mode: "edit",
                    room,
                    initial: {
                      section: room.section,
                      emoji: room.emoji,
                      name: room.name,
                      purpose: room.purpose ?? "",
                    },
                  });
                }}
              >
                <Pencil size={15} aria-hidden /> Rename / edit room
              </button>
            ) : null}
            {canPause(room) ? (
              <button type="button" role="menuitem" className={itemClass} onClick={() => void togglePause(room)}>
                {room.status === "paused" ? <Bell size={15} aria-hidden /> : <Pause size={15} aria-hidden />}
                {room.status === "paused" ? "Resume room" : "Pause room"}
              </button>
            ) : null}
            <button
              type="button"
              role="menuitem"
              aria-haspopup="menu"
              aria-expanded={submenu === "notifications"}
              className={`${itemClass} justify-between`}
              onClick={() =>
                setContextMenu((prev) =>
                  prev ? { ...prev, submenu: prev.submenu === "notifications" ? null : "notifications" } : prev,
                )
              }
            >
              <span className="flex items-center gap-2.5">
                <Bell size={15} aria-hidden /> Notifications
              </span>
              <ChevronRight size={14} aria-hidden />
            </button>
            {submenu === "notifications" ? (
              <div role="menu" aria-label="Room notification level" className="mx-1 mb-1 rounded-xl border border-white/10 bg-[#0d0d10] p-1">
                {(["all", "mentions", "nothing", "mute"] as RoomNotificationLevel[]).map((level) => (
                  <button
                    key={level}
                    type="button"
                    role="menuitemradio"
                    aria-checked={room.notificationLevel === level}
                    className={itemClass}
                    onClick={() => void setNotificationLevel(room, level)}
                  >
                    <span className="flex h-4 w-4 items-center justify-center">
                      {room.notificationLevel === level ? <Check size={13} aria-hidden /> : null}
                    </span>
                    {notificationLabel(level)}
                  </button>
                ))}
              </div>
            ) : null}
            {canReorder(room) ? (
              <>
                <button
                  type="button"
                  role="menuitem"
                  disabled={sectionIndex <= 0}
                  className={itemClass}
                  onClick={() => {
                    setContextMenu(null);
                    void moveRoomBy(room, -1);
                  }}
                >
                  <ArrowUp size={15} aria-hidden /> Move up
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={sectionIndex < 0 || sectionIndex >= inSection.length - 1}
                  className={itemClass}
                  onClick={() => {
                    setContextMenu(null);
                    void moveRoomBy(room, 1);
                  }}
                >
                  <ArrowDown size={15} aria-hidden /> Move down
                </button>
              </>
            ) : null}
            {canHide(room) ? (
              <button type="button" role="menuitem" className={itemClass} onClick={() => void toggleHidden(room, true)}>
                <EyeOff size={15} aria-hidden /> Hide for me
              </button>
            ) : null}
            {canDelete(room) ? (
              <>
                <div className="mx-1 my-1 h-px bg-white/10" />
                <button
                  type="button"
                  role="menuitem"
                  className={`${itemClass} text-red-200 hover:bg-red-500/10`}
                  onClick={() => {
                    setContextMenu(null);
                    setDeleteTarget(room);
                  }}
                >
                  <Trash2 size={15} aria-hidden /> Delete room
                </button>
              </>
            ) : null}
          </>
        )}
      </div>
    );
  }

  function renderModals() {
    return (
      <>
        {sheet.open ? (
          <RoomCreateSheet
            key={`${sheet.mode}:${sheet.room?.id ?? sheet.request?.id ?? "new"}:${sheet.initial?.emoji ?? ""}:${sheet.initial?.name ?? ""}`}
            mode={sheet.mode}
            bundle={bundle}
            initial={sheet.initial}
            room={sheet.room ?? null}
            request={sheet.request ?? null}
            onClose={() => setSheet({ open: false })}
            onSubmit={submitSheet}
          />
        ) : null}

        {deleteTarget ? (
          <div
            role="presentation"
            className="dsr-fade-in fixed inset-0 z-[115] flex items-center justify-center bg-black/75 p-5 backdrop-blur-[3px]"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !deleteBusy) setDeleteTarget(null);
            }}
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-label={`Delete ${deleteTarget.emoji} ${deleteTarget.name}`}
              className="dsr-sheet-in w-full max-w-[400px] rounded-[22px] border border-[var(--dsr-line-strong)] bg-[#0e0e11] p-5 text-white"
            >
              <div className="flex items-start gap-3">
                <RoomsOct size={42} fill="#1c1517" ring="rgba(248,113,113,0.35)">
                  <span className="text-[20px]" aria-hidden>{deleteTarget.emoji}</span>
                </RoomsOct>
                <div className="min-w-0 flex-1">
                  <h3 className="text-[16px] font-extrabold tracking-tight">
                    Delete {deleteTarget.emoji} {deleteTarget.name}?
                  </h3>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[#a6abb1]">
                    The room is removed from the panel, unread totals, and search. You can restore it for{" "}
                    {CHAT_ROOM_INACTIVE_DAYS === 30 ? "30 days" : "a short window"}. A system message is posted in Main.
                  </p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={deleteBusy}
                  onClick={() => setDeleteTarget(null)}
                  className="h-10 rounded-full border border-[var(--dsr-line-strong)] px-4 text-[12.5px] font-bold text-[#d4d4d8] hover:bg-white/[0.06] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleteBusy}
                  onClick={() => void confirmDelete()}
                  className="h-10 rounded-full bg-red-500 px-5 text-[12.5px] font-extrabold text-white hover:bg-red-400 disabled:opacity-50"
                >
                  {deleteBusy ? "Deleting…" : "Delete room"}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {starterOpen ? (
          <div
            role="presentation"
            className="dsr-fade-in fixed inset-0 z-[112] flex items-center justify-center bg-black/75 p-5 backdrop-blur-[3px]"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !starterBusy) setStarterOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Add starter set"
              className="dsr-sheet-in w-full max-w-[430px] rounded-[22px] border border-[var(--dsr-line-strong)] bg-[#0e0e11] p-5 text-white"
            >
              <h3 className="text-[17px] font-extrabold tracking-tight">Add starter set</h3>
              <p className="mt-1 text-[12px] leading-relaxed text-[#9ca0a6]">
                Choose the rooms to create. Each one is only added after you confirm and posts its own system message in Main.
              </p>
              <div className="mt-3 space-y-1.5">
                {ROOM_STARTER_SET.map((item, index) => {
                  const checked = starterChecked.includes(index);
                  return (
                    <button
                      key={item.name}
                      type="button"
                      aria-pressed={checked}
                      onClick={() =>
                        setStarterChecked((prev) =>
                          prev.includes(index) ? prev.filter((n) => n !== index) : [...prev, index],
                        )
                      }
                      className="flex min-h-[48px] w-full items-center gap-3 rounded-[14px] border border-[var(--dsr-line)] bg-[#111114] px-3 text-left hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35"
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          checked ? "border-white bg-white text-black" : "border-white/20 text-transparent"
                        }`}
                        aria-hidden
                      >
                        <Check size={13} strokeWidth={3} />
                      </span>
                      <RoomsOct size={32} fill="#18181b" ring="rgba(255,255,255,0.16)">
                        <span className="text-[16px]" aria-hidden>{item.emoji}</span>
                      </RoomsOct>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-extrabold lowercase">{item.name}</span>
                        <span className="block truncate text-[10.5px] text-[#8b8f94]">
                          {item.section === "text" ? "Text room" : "Voice room"} · {item.purpose}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-4 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={starterBusy}
                  onClick={() => setStarterOpen(false)}
                  className="h-10 rounded-full border border-[var(--dsr-line-strong)] px-4 text-[12.5px] font-bold text-[#d4d4d8] hover:bg-white/[0.06] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={starterBusy || starterChecked.length === 0}
                  onClick={() => void runStarterSet()}
                  className="h-10 rounded-full bg-white px-5 text-[12.5px] font-extrabold text-black hover:bg-zinc-200 disabled:opacity-35"
                >
                  {starterBusy ? "Adding…" : `Add ${starterChecked.length} room${starterChecked.length === 1 ? "" : "s"}`}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </>
    );
  }
}
