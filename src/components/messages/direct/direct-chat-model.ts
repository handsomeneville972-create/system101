import type {
  ChatReaction,
  ChatReplyPreview,
  PinnedMessage,
} from "@/lib/data/messages";
import type {
  DirectMessage,
  DirectMessageKind,
  DirectPeer,
} from "@/lib/data/direct-messages";

export type RealtimeDirectRow = {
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

const DIRECT_KINDS: DirectMessageKind[] = ["text", "image", "gif", "pdf", "call", "system"];

function isDirectKind(value: unknown): value is DirectMessageKind {
  return typeof value === "string" && (DIRECT_KINDS as string[]).includes(value);
}

export function resolveDirectRowKind(row: RealtimeDirectRow): DirectMessageKind {
  if (isDirectKind(row.kind)) return row.kind;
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

export function directMessageFromRow(
  row: RealtimeDirectRow,
  options: {
    meId: string;
    meName: string;
    meAvatarUrl?: string | null;
    peer: DirectPeer;
    attachmentUrl: string | null;
    replyTo: ChatReplyPreview | null;
  }
): DirectMessage {
  const { meId, meName, meAvatarUrl = null, peer, attachmentUrl, replyTo } =
    options;
  const deleted = !!row.deleted_at;
  const mine = row.sender_id === meId;
  const kind: DirectMessageKind = deleted ? "text" : resolveDirectRowKind(row);
  const isPeer = row.sender_id === peer.id;

  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    senderName: mine ? meName : isPeer ? peer.name : "Member",
    senderAvatarUrl: mine ? meAvatarUrl : isPeer ? peer.avatarUrl : null,
    body: deleted ? "" : row.body,
    attachmentPath: deleted ? null : row.attachment_path,
    attachmentUrl: deleted ? null : attachmentUrl,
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
    replyTo: deleted ? null : replyTo,
    reactions: [],
    canEdit: !deleted && mine && kind === "text",
    canDelete: !deleted && mine,
    kind,
    meta: deleted ? {} : rowMeta(row.meta),
    roomId: row.room_id ?? null,
  };
}

export function replyPreviewFromMessage(message: DirectMessage): ChatReplyPreview {
  return {
    id: message.id,
    senderName: message.senderName,
    body: message.deletedAt ? "" : message.body,
    hasImage: !message.deletedAt && !!message.attachmentPath,
    deleted: !!message.deletedAt,
    mediaMime: message.deletedAt ? null : message.attachmentMime,
  };
}

export function replySnippet(reply: ChatReplyPreview | null | undefined): string {
  if (!reply) return "";
  if (reply.deleted) return "Message removed";
  const body = reply.body.trim();
  if (body) return body;
  if (reply.mediaMime === "application/pdf") return "PDF";
  if (reply.hasImage) return reply.mediaMime === "image/gif" ? "GIF" : "Photo";
  return "Message";
}

export function directAsDeleted(message: DirectMessage): DirectMessage {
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
    kind: "text",
    meta: {},
  };
}

export function directToPinned(message: DirectMessage): PinnedMessage {
  return {
    id: message.id,
    senderId: message.senderId,
    senderName: message.senderName,
    body: message.deletedAt ? "" : message.body,
    hasImage:
      !message.deletedAt && (!!message.attachmentUrl || !!message.attachmentPath),
    createdAt: message.createdAt,
    deletedAt: message.deletedAt,
  };
}

export function directPinnedFromRow(
  row: RealtimeDirectRow,
  senderName: string
): PinnedMessage {
  return {
    id: row.id,
    senderId: row.sender_id,
    senderName,
    body: row.deleted_at ? "" : row.body,
    hasImage: !row.deleted_at && !!row.attachment_path,
    createdAt: row.created_at,
    deletedAt: row.deleted_at,
  };
}

export function applyDirectReaction(
  message: DirectMessage,
  userId: string,
  userName: string,
  emoji: string,
  add: boolean,
  meId: string
): DirectMessage {
  const groups: ChatReaction[] = message.reactions.map((group) => ({
    ...group,
    users: [...group.users],
  }));

  let group = groups.find((item) => item.emoji === emoji);
  const already = group?.users.some((user) => user.id === userId) ?? false;

  if (add) {
    if (already) return message;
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
    group.users.push({ id: userId, name: userName });
    group.count = group.users.length;
  } else if (group) {
    if (!already) return message;
    group.users = group.users.filter((user) => user.id !== userId);
    group.count = group.users.length;
  } else {
    return message;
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

export function sortDirectMessages(list: DirectMessage[]): DirectMessage[] {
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

/**
 * Adds or updates canonical messages and refreshes any replies quoting a
 * message whose edit or deletion arrived in the same batch.
 */
export function mergeDirectMessages(
  prev: DirectMessage[],
  incoming: DirectMessage[]
): DirectMessage[] {
  if (incoming.length === 0) return prev;
  const byId = new Map(prev.map((message) => [message.id, message]));
  const incomingIds = new Set(incoming.map((message) => message.id));
  let changed = false;

  for (const item of incoming) {
    const existing = byId.get(item.id);
    if (!existing) {
      byId.set(item.id, item);
      changed = true;
      continue;
    }
    const merged: DirectMessage = {
      ...item,
      replyTo: item.replyTo ?? existing.replyTo ?? null,
    };
    if (JSON.stringify(merged) !== JSON.stringify(existing)) {
      byId.set(item.id, merged);
      changed = true;
    }
  }

  for (const [id, message] of byId) {
    if (!message.replyTo || !message.replyToId) continue;
    if (!incomingIds.has(message.replyToId)) continue;
    const target = byId.get(message.replyToId);
    if (!target) continue;
    const nextPreview: ChatReplyPreview = target.deletedAt
      ? {
          ...message.replyTo,
          body: "",
          hasImage: false,
          deleted: true,
          mediaMime: null,
        }
      : {
          id: target.id,
          senderName: target.senderName,
          body: target.body,
          hasImage: !!target.attachmentPath || !!target.attachmentUrl,
          deleted: false,
          mediaMime: target.attachmentMime,
        };
    if (JSON.stringify(nextPreview) !== JSON.stringify(message.replyTo)) {
      byId.set(id, { ...message, replyTo: nextPreview });
      changed = true;
    }
  }

  if (!changed) return prev;
  return sortDirectMessages(Array.from(byId.values()));
}
