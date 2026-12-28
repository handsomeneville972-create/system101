import type { ChatReaction, PinnedMessage } from "@/lib/data/messages";
import type {
  GroupChatMember,
  GroupChatMessage,
  GroupMessageKind,
} from "@/lib/data/group-chat";

export type RealtimeMessageRow = {
  id: string;
  conversation_id: string;
  room_id?: string | null;
  sender_id: string;
  body: string;
  attachment_path: string | null;
  attachment_mime: string | null;
  attachment_bytes?: number | null;
  attachment_width: number | null;
  attachment_height: number | null;
  deleted_at: string | null;
  created_at: string;
  reply_to_id: string | null;
  edited_at: string | null;
  pinned_at: string | null;
  pinned_by: string | null;
  kind?: string | null;
  meta?: unknown;
};

const MESSAGE_KINDS: GroupMessageKind[] = [
  "text",
  "image",
  "gif",
  "pdf",
  "suggy",
  "book",
  "group_invite",
  "system",
  "call",
];

function isMessageKind(value: unknown): value is GroupMessageKind {
  return typeof value === "string" && (MESSAGE_KINDS as string[]).includes(value);
}

export function resolveRowKind(row: RealtimeMessageRow): GroupMessageKind {
  if (isMessageKind(row.kind)) return row.kind;
  if (!row.kind) {
    if (row.attachment_mime === "application/pdf") return "pdf";
    if (row.attachment_mime === "image/gif") return "gif";
    if (row.attachment_mime?.startsWith("image/")) return "image";
  }
  return "text";
}

function rowMeta(meta: unknown): Record<string, unknown> {
  return meta && typeof meta === "object" && !Array.isArray(meta)
    ? (meta as Record<string, unknown>)
    : {};
}

export function messageFromRow(
  row: RealtimeMessageRow,
  member: GroupChatMember | undefined,
  meId: string,
  isLeader: boolean
): GroupChatMessage {
  const deleted = !!row.deleted_at;
  const kind = deleted ? "text" : resolveRowKind(row);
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
    attachmentBytes: deleted ? null : row.attachment_bytes ?? null,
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
    canEdit: !deleted && row.sender_id === meId && kind === "text",
    canDelete: !deleted && kind !== "call" && (row.sender_id === meId || isLeader),
    kind,
    meta: rowMeta(row.meta),
    roomId: row.room_id ?? null,
  };
}

export function asDeleted(message: GroupChatMessage): GroupChatMessage {
  return {
    ...message,
    body: "",
    attachmentPath: null,
    attachmentUrl: null,
    attachmentMime: null,
    attachmentBytes: null,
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

export function toPinned(message: GroupChatMessage): PinnedMessage {
  return {
    id: message.id,
    senderId: message.senderId,
    senderName: message.senderName,
    body: message.body,
    hasImage: !!message.attachmentUrl || !!message.attachmentPath,
    createdAt: message.createdAt,
    deletedAt: message.deletedAt,
  };
}

export function toPinnedFromRow(
  row: RealtimeMessageRow,
  member: GroupChatMember | undefined
): PinnedMessage {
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

export function applyReaction(
  message: GroupChatMessage,
  userId: string,
  userName: string,
  emoji: string,
  add: boolean,
  meId: string
): GroupChatMessage {
  const groups: ChatReaction[] = message.reactions.map((group) => ({
    ...group,
    users: [...group.users],
  }));

  let group = groups.find((item) => item.emoji === emoji);
  if (add) {
    // One reaction per user per message: adding a different emoji replaces the
    // user's previous reaction optimistically (mirrors set_message_reaction).
    for (const other of groups) {
      if (other.emoji === emoji) continue;
      const before = other.users.length;
      other.users = other.users.filter((user) => user.id !== userId);
      if (other.users.length !== before) other.count = other.users.length;
    }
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

export function sortMessages(list: GroupChatMessage[]): GroupChatMessage[] {
  return [...list].sort((a, b) => {
    const left = Date.parse(a.createdAt);
    const right = Date.parse(b.createdAt);
    if (Number.isFinite(left) && Number.isFinite(right) && left !== right) {
      return left - right;
    }
    if (a.createdAt !== b.createdAt) return a.createdAt.localeCompare(b.createdAt);
    return a.id.localeCompare(b.id);
  });
}

export function updateKindFromRow(
  row: RealtimeMessageRow
): Partial<GroupChatMessage> {
  const patch: Partial<GroupChatMessage> = {};
  if (isMessageKind(row.kind)) patch.kind = row.kind;
  if (row.meta !== undefined) patch.meta = rowMeta(row.meta);
  return patch;
}
