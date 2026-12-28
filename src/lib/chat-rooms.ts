/** Shared chat-room constants and presentation types (safe on client + server). */

export const CHAT_ROOM_LIMIT = 30;
export const CHAT_ROOM_NAME_MAX = 24;
export const CHAT_ROOM_EMOJI_MAX = 16;
export const CHAT_ROOM_PURPOSE_MAX = 120;
export const CHAT_ROOM_RESTORE_WINDOW_DAYS = 30;
/** A room with no messages for this many days triggers one gentle nudge. */
export const CHAT_ROOM_INACTIVE_DAYS = 30;
/** Dismissed discovery nudges stay quiet for this many days. */
export const CHAT_ROOM_NUDGE_COOLDOWN_DAYS = 14;

export type RoomParentType = "conversation" | "group";
export type RoomSection = "text" | "voice";
export type RoomStatus = "active" | "paused" | "deleted";
export type RoomNotificationLevel = "all" | "mentions" | "nothing" | "mute";
export type RoomViewerRole = "creator" | "admin" | "member" | "peer";
export type RoomRequestStatus = "pending" | "approved" | "declined";

export type RoomVoiceParticipant = {
  userId: string;
  name: string;
  avatarUrl: string | null;
  micOn: boolean;
  cameraOn: boolean;
  screenSharing: boolean;
  joinedAt: string;
};

export type ChatRoom = {
  id: string;
  parentType: RoomParentType;
  parentId: string;
  section: RoomSection;
  emoji: string;
  name: string;
  purpose: string | null;
  position: number;
  createdBy: string;
  createdByName: string;
  status: RoomStatus;
  isMain: boolean;
  visibility: "public" | "private";
  allowedMemberIds: string[];
  pausedBy: string | null;
  pausedByName: string | null;
  pausedAt: string | null;
  createdByRole: RoomViewerRole | "member";
  createdAt: string;
  updatedAt: string;
  lastMessageAt: string | null;
  lastMessageBody: string | null;
  lastMessageSenderId: string | null;
  lastMessageSenderName: string | null;
  lastMessageHasAttachment: boolean;
  messageCount: number;
  unreadCount: number;
  lastReadAt: string | null;
  notificationLevel: RoomNotificationLevel;
  hidden: boolean;
  newBadge: boolean;
  liveParticipants: RoomVoiceParticipant[];
};

export type ChatRoomMemberOption = {
  id: string;
  name: string;
  handle: string;
  avatarUrl: string | null;
  role: string;
};

export type ChatRoomRequest = {
  id: string;
  groupId: string;
  requesterId: string;
  requesterName: string;
  requesterHandle: string;
  requesterAvatarUrl: string | null;
  emoji: string;
  name: string;
  section: RoomSection;
  purpose: string | null;
  status: RoomRequestStatus;
  declineReason: string | null;
  reviewedBy: string | null;
  reviewedByName: string | null;
  reviewedAt: string | null;
  createdRoomId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ChatMainStats = {
  messageCount: number;
  mediaCount: number;
  linkCount: number;
  lastMessageAt: string | null;
};

export type RoomsBundle = {
  parentType: RoomParentType;
  parentId: string;
  conversationId: string;
  parentName: string;
  parentHandle: string;
  parentAvatarUrl: string | null;
  viewerId: string;
  viewerName: string;
  viewerRole: RoomViewerRole;
  /** True for group creator/admins and for either participant in a 1:1 chat. */
  canManage: boolean;
  /** True for the group founder (leader_id). */
  isGroupCreator: boolean;
  /** True when the viewer may submit a room request (ordinary group member). */
  canRequest: boolean;
  /** True when this parent is a group chat. */
  isGroup: boolean;
  rooms: ChatRoom[];
  hiddenRooms: ChatRoom[];
  recentlyDeleted: ChatRoom[];
  activeRoomId: string;
  lastOpenedRoomId: string | null;
  requests: ChatRoomRequest[];
  pendingRequest: ChatRoomRequest | null;
  requestHistory: ChatRoomRequest[];
  members: ChatRoomMemberOption[];
  mainStats: ChatMainStats;
  limit: number;
};

export const ROOM_EMOJI_SUGGESTIONS = [
  "🔥", "💼", "📸", "🚀", "🎌", "🎨", "📚", "🎧", "🎙️", "📣",
  "🎮", "🧠", "💡", "📈", "🛠️", "🎬", "🍕", "🏆", "🌍", "💬",
  "🤝", "🧪", "🎵", "☕",
] as const;

export const ROOM_SUGGESTION_CHIPS: {
  emoji: string;
  name: string;
  section: RoomSection;
  purpose: string;
}[] = [
  { emoji: "🔥", name: "memes", section: "text", purpose: "Drop the best memes here" },
  { emoji: "📸", name: "media", section: "text", purpose: "Photos, clips and screenshots" },
  { emoji: "💼", name: "business", section: "text", purpose: "Deals, ideas and opportunities" },
  { emoji: "🎧", name: "lounge", section: "voice", purpose: "Hang out and talk" },
];

export const ROOM_STARTER_SET: {
  emoji: string;
  name: string;
  section: RoomSection;
  purpose: string;
}[] = [
  { emoji: "🔥", name: "memes", section: "text", purpose: "Drop the best memes here" },
  { emoji: "💼", name: "business", section: "text", purpose: "Deals, ideas and opportunities" },
  { emoji: "📸", name: "media", section: "text", purpose: "Photos, clips and screenshots" },
  { emoji: "🎧", name: "lounge", section: "voice", purpose: "Hang out and talk" },
];

export const NOTIFICATION_LEVEL_LABEL: Record<RoomNotificationLevel, string> = {
  all: "All messages",
  mentions: "Mentions only",
  nothing: "Nothing",
  mute: "Mute",
};

export function normalizeEmoji(value: string): string {
  return value.trim().slice(0, CHAT_ROOM_EMOJI_MAX);
}

export function normalizeRoomName(value: string): string {
  return value.trim().replace(/\s+/g, " ").slice(0, CHAT_ROOM_NAME_MAX);
}

export function normalizeRoomPurpose(value: string): string | null {
  const trimmed = value.trim().replace(/\s+/g, " ");
  return trimmed ? trimmed.slice(0, CHAT_ROOM_PURPOSE_MAX) : null;
}

export function isValidRoomEmoji(emoji: string): boolean {
  const trimmed = emoji.trim();
  if (!trimmed || trimmed.length > CHAT_ROOM_EMOJI_MAX) return false;
  // Emoji only, never letters, digits or punctuation from the room name.
  return /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3|\ufe0f/u.test(trimmed);
}

export function isValidRoomName(name: string): boolean {
  const length = Array.from(name.trim()).length;
  return length >= 1 && length <= CHAT_ROOM_NAME_MAX;
}

export function roomKeyForDuplicate(emoji: string, name: string): string {
  return `${normalizeEmoji(emoji).toLowerCase()}::${normalizeRoomName(name).toLowerCase()}`;
}

export function roomUrl(parentType: RoomParentType, opts: {
  groupSlug?: string | null;
  dmUsername?: string | null;
  roomId?: string | null;
}): string {
  if (parentType === "group" && opts.groupSlug) {
    const params = new URLSearchParams({ group: opts.groupSlug });
    if (opts.roomId) params.set("room", opts.roomId);
    return `/groups?${params.toString()}`;
  }
  if (opts.dmUsername) {
    const params = new URLSearchParams({ dm: opts.dmUsername });
    if (opts.roomId) params.set("room", opts.roomId);
    return `/messages?${params.toString()}`;
  }
  return opts.roomId ? `/messages?room=${opts.roomId}` : "/messages";
}

export function roomLabel(room: Pick<ChatRoom, "emoji" | "name">): string {
  return `${room.emoji} ${room.name}`;
}

export function roomComposerPlaceholder(room: Pick<ChatRoom, "emoji" | "name" | "isMain">): string {
  return room.isMain ? "Message Main" : `Message ${room.emoji} ${room.name}`;
}

/** Deterministic starter-draft chips shown in an empty room. */
export function starterDraftsFor(room: Pick<ChatRoom, "section" | "emoji" | "name" | "isMain">): string[] {
  const n = room.name.toLowerCase();
  if (room.section === "voice") {
    return ["Say hi on voice", "Test your mic", "Share what you're working on"];
  }
  if (/meme|fun|joke/.test(n)) return ["Drop the first meme", "Share today's funniest find", "Start a caption battle"];
  if (/media|photo|pic|art|design/.test(n)) return ["Share a photo", "Post your latest work", "Drop a screenshot"];
  if (/business|launch|deal|growth/.test(n)) return ["Share the idea", "Outline the next step", "Ask for feedback"];
  if (/manga|anime|episode|watch/.test(n)) return ["No spoilers yet?", "Share your top pick", "Start the discussion"];
  if (room.isMain) return ["Say hello", "Start the discussion", "Share an update"];
  return ["Start the discussion", "Share an update", "Ask a question"];
}

/** Small hash-free client id helper for transient UI keys. */
export function newRoomClientId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}
