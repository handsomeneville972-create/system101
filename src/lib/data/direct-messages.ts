import { handleOf } from "@/lib/urls";
import { getUser, getProfile } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isExternalChatMedia } from "@/lib/chat-media";
import { signedAvatar } from "@/lib/data/profiles";
import { signedChatPaths } from "@/lib/data/group-chat";
import { loadRoomsBundle } from "@/lib/data/chat-rooms";
import type { RoomsBundle } from "@/lib/chat-rooms";
import type {
  ChatMessage,
  ChatReaction,
  ChatReplyPreview,
  PinnedMessage,
} from "@/lib/data/messages";

export const DIRECT_MESSAGE_PAGE_SIZE = 100;

export type InboxThread = {
  id: string;
  kind: "group" | "direct";
  /** Group name, or the peer's display name. */
  title: string;
  /** Group slug for group chats. */
  slug: string | null;
  /** Peer username for direct chats. */
  username: string | null;
  avatarUrl: string | null;
  active: boolean;
  lastBody: string | null;
  lastHasImage: boolean;
  lastSender: string | null;
  lastAt: string | null;
  unreadCount: number;
  lastRoomId: string | null;
  lastRoomEmoji: string | null;
  lastRoomName: string | null;
  totalUnread: number;
};

export type DirectPeer = {
  id: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
};

export type DirectMessageKind = "text" | "image" | "gif" | "pdf" | "call" | "system";

export type DirectMessage = ChatMessage & {
  kind: DirectMessageKind;
  meta: Record<string, unknown>;
  attachmentBytes: number | null;
  roomId?: string | null;
};

export type DirectChatCursor = { createdAt: string; id: string };

export type DirectThread =
  | {
      status: "ok";
      conversationId: string | null;
      peer: DirectPeer;
      me: { id: string; name: string };
      messages: DirectMessage[];
      hasMore: boolean;
      pinned: PinnedMessage[];
      lastReadAt: string | null;
      peerLastReadAt: string | null;
      roomId: string | null;
      rooms: RoomsBundle | null;
    }
  | { status: "not_found" }
  | { status: "self" };

type InboxRow = {
  conversation_id: string;
  kind?: string | null;
  group_slug: string | null;
  group_name: string | null;
  /** Older builds of the RPC named this column `title`. */
  title?: string | null;
  group_active: boolean | null;
  peer_id?: string | null;
  peer_username?: string | null;
  peer_avatar_url?: string | null;
  last_body: string | null;
  last_has_image: boolean | null;
  last_sender: string | null;
  last_at: string | null;
  unread_count: number | null;
  last_room_id?: string | null;
  last_room_emoji?: string | null;
  last_room_name?: string | null;
  total_unread?: number | null;
};

type DirectMessageRow = {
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
  created_at: string;
  edited_at: string | null;
  deleted_at: string | null;
  reply_to_id?: string | null;
  pinned_at?: string | null;
  pinned_by?: string | null;
  kind?: string | null;
  meta?: unknown;
};

type DirectReplyRow = {
  id: string;
  sender_id: string;
  body: string;
  attachment_path: string | null;
  attachment_mime?: string | null;
  deleted_at: string | null;
};

type DirectReactionRow = {
  message_id: string;
  user_id: string;
  emoji: string;
};

type DirectPinnedRow = {
  id: string;
  sender_id: string;
  body: string;
  attachment_path: string | null;
  deleted_at: string | null;
  created_at: string;
  room_id?: string | null;
};

type DirectParticipant = {
  id: string;
  name: string;
  avatarUrl: string | null;
};

type DbError = { code?: string; message?: string } | null;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DIRECT_MESSAGE_COLUMNS_BASE =
  "id, conversation_id, room_id, sender_id, body, attachment_path, attachment_mime, attachment_bytes, attachment_width, attachment_height, deleted_at, created_at, reply_to_id, edited_at, pinned_at, pinned_by";

const DIRECT_MESSAGE_COLUMNS_EXTENDED = `${DIRECT_MESSAGE_COLUMNS_BASE}, kind, meta`;

const REPLY_COLUMNS =
  "id, sender_id, body, attachment_path, attachment_mime, deleted_at";

const PINNED_COLUMNS =
  "id, sender_id, body, attachment_path, deleted_at, created_at, room_id";

const DIRECT_KINDS: DirectMessageKind[] = ["text", "image", "gif", "pdf", "call", "system"];

/** True when the direct-message migration has not been applied yet. */
export function isMissingDirectMessagesError(error: {
  code?: string;
  message?: string;
} | null): boolean {
  if (!error) return false;
  return (
    error.code === "PGRST202" ||
    error.code === "42883" ||
    /get_or_create_direct_conversation|my_conversations|direct_a/i.test(error.message ?? "")
  );
}

function isMissingColumn(error: DbError): boolean {
  if (!error) return false;
  return (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    /column .* does not exist/i.test(error.message ?? "") ||
    /could not find the '[a-z_]+' column/i.test(error.message ?? "")
  );
}

function metaOf(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function resolveRowKind(row: DirectMessageRow): DirectMessageKind {
  if (row.kind && (DIRECT_KINDS as string[]).includes(row.kind)) {
    return row.kind as DirectMessageKind;
  }
  if (!row.deleted_at) {
    if (row.attachment_mime === "application/pdf") return "pdf";
    if (row.attachment_mime === "image/gif") return "gif";
    if (row.attachment_mime?.startsWith("image/")) return "image";
  }
  return "text";
}

function aggregateReactions(
  rows: DirectReactionRow[],
  participants: Map<string, DirectParticipant>,
  meId: string
): Map<string, ChatReaction[]> {
  const byMessage = new Map<string, Map<string, { id: string; name: string }[]>>();

  for (const row of rows) {
    let byEmoji = byMessage.get(row.message_id);
    if (!byEmoji) {
      byEmoji = new Map();
      byMessage.set(row.message_id, byEmoji);
    }
    const users = byEmoji.get(row.emoji) ?? [];
    if (!users.some((user) => user.id === row.user_id)) {
      users.push({
        id: row.user_id,
        name: participants.get(row.user_id)?.name ?? "Member",
      });
      byEmoji.set(row.emoji, users);
    }
  }

  const result = new Map<string, ChatReaction[]>();
  for (const [messageId, byEmoji] of byMessage) {
    result.set(
      messageId,
      Array.from(byEmoji.entries())
        .map(([emoji, users]) => ({
          emoji,
          count: users.length,
          mine: users.some((user) => user.id === meId),
          users,
        }))
        .sort((a, b) => b.count - a.count || a.emoji.localeCompare(b.emoji))
    );
  }
  return result;
}

async function hydrate(
  sb: Awaited<ReturnType<typeof supabaseServer>>,
  rows: DirectMessageRow[],
  participants: Map<string, DirectParticipant>,
  meId: string
): Promise<DirectMessage[]> {
  const ids = rows.map((row) => row.id);
  const replyIds = Array.from(
    new Set(
      rows
        .map((row) => row.reply_to_id)
        .filter((id): id is string => !!id)
    )
  );
  const missingReplyIds = replyIds.filter((id) => !ids.includes(id));

  const attachments = await signedChatPaths(
    rows
      .filter((row) => !row.deleted_at && row.attachment_path)
      .map((row) => row.attachment_path)
  );

  const [reactionResult, replyResult] = await Promise.all([
    ids.length
      ? sb
          .from("message_reactions")
          .select("message_id, user_id, emoji")
          .in("message_id", ids)
      : Promise.resolve({ data: [] as DirectReactionRow[], error: null }),
    missingReplyIds.length
      ? sb.from("messages").select(REPLY_COLUMNS).in("id", missingReplyIds)
      : Promise.resolve({ data: [] as DirectReplyRow[], error: null }),
  ]);

  if (reactionResult.error) {
    console.error("hydrate direct reactions", reactionResult.error.message);
  }
  if (replyResult.error) {
    console.error("hydrate direct replies", replyResult.error.message);
  }

  const reactions = aggregateReactions(
    (reactionResult.data ?? []) as DirectReactionRow[],
    participants,
    meId
  );

  const replyById = new Map<string, DirectReplyRow>();
  for (const row of rows) {
    replyById.set(row.id, {
      id: row.id,
      sender_id: row.sender_id,
      body: row.body,
      attachment_path: row.attachment_path,
      attachment_mime: row.attachment_mime,
      deleted_at: row.deleted_at,
    });
  }
  for (const row of (replyResult.data ?? []) as DirectReplyRow[]) {
    replyById.set(row.id, row);
  }

  return rows.map((row) => {
    const deleted = !!row.deleted_at;
    const sender = participants.get(row.sender_id);
    const replyRow = row.reply_to_id ? replyById.get(row.reply_to_id) : null;
    const replyTo: ChatReplyPreview | null =
      !deleted && replyRow
        ? {
            id: replyRow.id,
            senderName:
              participants.get(replyRow.sender_id)?.name ?? "Member",
            body: replyRow.deleted_at ? "" : replyRow.body,
            hasImage: !replyRow.deleted_at && !!replyRow.attachment_path,
            deleted: !!replyRow.deleted_at,
            mediaMime: replyRow.deleted_at ? null : replyRow.attachment_mime ?? null,
          }
        : null;

    const kind: DirectMessageKind = deleted ? "text" : resolveRowKind(row);

    return {
      id: row.id,
      conversationId: row.conversation_id,
      senderId: row.sender_id,
      senderName: sender?.name ?? "Member",
      senderAvatarUrl: sender?.avatarUrl ?? null,
      body: deleted ? "" : row.body,
      attachmentPath: deleted ? null : row.attachment_path,
      attachmentUrl:
        !deleted && row.attachment_path
          ? attachments.get(row.attachment_path) ?? null
          : null,
      attachmentMime: deleted ? null : row.attachment_mime,
      attachmentWidth: deleted ? null : row.attachment_width,
      attachmentHeight: deleted ? null : row.attachment_height,
      attachmentBytes: deleted ? null : row.attachment_bytes ?? null,
      createdAt: row.created_at,
      deletedAt: row.deleted_at,
      editedAt: deleted ? null : row.edited_at,
      pinnedAt: deleted ? null : row.pinned_at ?? null,
      pinnedBy: deleted ? null : row.pinned_by ?? null,
      replyToId: deleted ? null : row.reply_to_id ?? null,
      replyTo,
      reactions: deleted ? [] : reactions.get(row.id) ?? [],
      canEdit: !deleted && row.sender_id === meId && kind === "text",
      canDelete: !deleted && row.sender_id === meId,
      kind,
      meta: deleted ? {} : metaOf(row.meta),
      roomId: row.room_id ?? null,
    };
  });
}

type RawMode =
  | { kind: "recent"; limit: number }
  | { kind: "after"; afterIso: string | null; limit: number }
  | { kind: "older"; cursor: DirectChatCursor; limit: number };

async function loadRawMessages(
  sb: Awaited<ReturnType<typeof supabaseServer>>,
  conversationId: string,
  mode: RawMode,
  roomId?: string | null
): Promise<{ rows: DirectMessageRow[]; hasMore: boolean }> {
  const run = async (schema: "extended" | "base") => {
    const columns =
      schema === "extended"
        ? DIRECT_MESSAGE_COLUMNS_EXTENDED
        : DIRECT_MESSAGE_COLUMNS_BASE;
    let query = sb
      .from("messages")
      .select(columns)
      .eq("conversation_id", conversationId);
    if (roomId) query = query.eq("room_id", roomId);

    if (mode.kind === "after") {
      if (mode.afterIso) query = query.gte("created_at", mode.afterIso);
      // Fetch the newest rows after the cursor, then reverse to chronological.
      const afterResult = await query
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(mode.limit);
      return afterResult;
    }

    if (mode.kind === "older") {
      const { createdAt, id } = mode.cursor;
      query = query.or(
        `created_at.lt."${createdAt}",and(created_at.eq."${createdAt}",id.lt.${id})`
      );
      return query
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(mode.limit + 1);
    }

    return query
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(mode.limit + 1);
  };

  let result = await run("extended");
  if (result.error && isMissingColumn(result.error)) {
    result = await run("base");
  }
  if (result.error) {
    console.error("direct messages query", result.error.message);
    return { rows: [], hasMore: false };
  }

  let rows = (result.data ?? []) as unknown as DirectMessageRow[];
  if (mode.kind === "after") {
    rows.reverse();
    return { rows, hasMore: false };
  }

  const hasMore = rows.length > mode.limit;
  if (hasMore) rows = rows.slice(0, mode.limit);
  rows.reverse();
  return { rows, hasMore };
}

async function loadPinned(
  sb: Awaited<ReturnType<typeof supabaseServer>>,
  conversationId: string,
  participants: Map<string, DirectParticipant>,
  roomId?: string | null
): Promise<PinnedMessage[]> {
  let query = sb
    .from("messages")
    .select(PINNED_COLUMNS)
    .eq("conversation_id", conversationId);
  if (roomId) query = query.eq("room_id", roomId);
  const { data, error } = await query
    .not("pinned_at", "is", null)
    .order("pinned_at", { ascending: false })
    .limit(50);
  if (error) {
    if (!isMissingColumn(error)) console.error("direct pinned", error.message);
    return [];
  }
  return ((data ?? []) as DirectPinnedRow[]).map((row) => ({
    id: row.id,
    senderId: row.sender_id,
    senderName: participants.get(row.sender_id)?.name ?? "Member",
    body: row.deleted_at ? "" : row.body,
    hasImage: !row.deleted_at && !!row.attachment_path,
    createdAt: row.created_at,
    deletedAt: row.deleted_at,
  }));
}

/**
 * Load the two participants of a direct conversation. Selecting the
 * conversation doubles as the membership check through RLS.
 */
async function loadDirectRoster(
  sb: Awaited<ReturnType<typeof supabaseServer>>,
  conversationId: string,
  userId: string
): Promise<Map<string, DirectParticipant> | null> {
  const { data, error } = await sb
    .from("conversations")
    .select("id, kind, direct_a, direct_b")
    .eq("id", conversationId)
    .eq("kind", "direct")
    .maybeSingle();
  if (error) {
    if (!isMissingDirectMessagesError(error)) {
      console.error("direct roster conversation", error.message);
    }
    return null;
  }
  const row = data as
    | {
        id: string;
        kind: string;
        direct_a: string | null;
        direct_b: string | null;
      }
    | null;
  if (!row || !row.direct_a || !row.direct_b) return null;
  if (row.direct_a !== userId && row.direct_b !== userId) return null;
  const peerId = row.direct_a === userId ? row.direct_b : row.direct_a;

  const { data: profileRows } = await sb
    .from("profiles")
    .select("id, display_name, username, avatar_url")
    .in("id", [userId, peerId]);
  const rows = (profileRows ?? []) as {
    id: string;
    display_name: string | null;
    username: string | null;
    avatar_url: string | null;
  }[];

  const participants = new Map<string, DirectParticipant>();
  await Promise.all(
    rows.map(async (profile) => {
      participants.set(profile.id, {
        id: profile.id,
        name: profile.display_name?.trim() || profile.username || "Member",
        avatarUrl: await signedAvatar(profile.avatar_url),
      });
    })
  );
  if (!participants.has(userId)) {
    participants.set(userId, { id: userId, name: "You", avatarUrl: null });
  }
  if (!participants.has(peerId)) {
    participants.set(peerId, { id: peerId, name: "Member", avatarUrl: null });
  }
  return participants;
}

/** Every conversation the viewer can read, groups and direct chats. */
export async function inboxThreads(): Promise<{
  threads: InboxThread[];
  directMessagesReady: boolean;
}> {
  const user = await getUser();
  if (!user) return { threads: [], directMessagesReady: false };

  const sb = await supabaseServer();
  const { data, error } = await sb.rpc("my_conversations");

  if (error) {
    // Older database: report that direct messages are not enabled yet instead
    // of pretending the inbox is empty because it works.
    if (!isMissingDirectMessagesError(error)) {
      console.error("inboxThreads", error.message);
    }
    return { threads: [], directMessagesReady: false };
  }

  const rows = (data ?? []) as InboxRow[];
  const directRows = rows.filter((row) => row.kind === "direct");
  const avatars = new Map<string, string>();

  const paths = directRows
    .map((row) => row.peer_avatar_url)
    .filter((path): path is string => !!path);
  for (const path of Array.from(new Set(paths))) {
    const signed = await signedAvatar(path);
    if (signed) avatars.set(path, signed);
  }

  const threads = directRows.map((row): InboxThread => {
    const name = (row.group_name ?? row.title)?.trim() || row.peer_username || "Member";
    return {
      id: row.conversation_id,
      kind: "direct",
      title: name,
      slug: null,
      username: row.peer_username ?? null,
      avatarUrl: row.peer_avatar_url ? avatars.get(row.peer_avatar_url) ?? null : null,
      active: true,
      lastBody: row.last_body,
      lastHasImage: !!row.last_has_image,
      lastSender: row.last_sender,
      lastAt: row.last_at,
      unreadCount: row.total_unread ?? row.unread_count ?? 0,
      lastRoomId: row.last_room_id ?? null,
      lastRoomEmoji: row.last_room_emoji ?? null,
      lastRoomName: row.last_room_name ?? null,
      totalUnread: row.total_unread ?? row.unread_count ?? 0,
    };
  });

  threads.sort((a, b) => {
    const left = a.lastAt ? Date.parse(a.lastAt) : 0;
    const right = b.lastAt ? Date.parse(b.lastAt) : 0;
    if (left !== right) return right - left;
    return a.title.localeCompare(b.title);
  });

  return { threads, directMessagesReady: true };
}

export type GroupChatSummary = {
  conversationId: string;
  slug: string | null;
  lastBody: string | null;
  lastSender: string | null;
  lastAt: string | null;
  lastRoomEmoji: string | null;
  lastRoomName: string | null;
  totalUnread: number;
};

/** Group rows from the unified inbox RPC, with latest room preview + unread. */
export async function groupChatSummaries(): Promise<Map<string, GroupChatSummary>> {
  const map = new Map<string, GroupChatSummary>();
  const user = await getUser();
  if (!user) return map;
  const sb = await supabaseServer();
  const { data, error } = await sb.rpc("my_conversations");
  if (error) {
    if (!isMissingDirectMessagesError(error)) {
      console.error("groupChatSummaries", error.message);
    }
    return map;
  }
  for (const row of (data ?? []) as InboxRow[]) {
    if (row.kind !== "group") continue;
    const slug = (row.group_slug ?? row.group_name ?? "") as string;
    map.set(slug, {
      conversationId: row.conversation_id,
      slug: row.group_slug,
      lastBody: row.last_body,
      lastSender: row.last_sender,
      lastAt: row.last_at,
      lastRoomEmoji: row.last_room_emoji ?? null,
      lastRoomName: row.last_room_name ?? null,
      totalUnread: row.total_unread ?? row.unread_count ?? 0,
    });
  }
  return map;
}

async function conversationForPair(
  sb: Awaited<ReturnType<typeof supabaseServer>>,
  a: string,
  b: string
): Promise<string | null> {
  const [low, high] = [a, b].sort();
  const { data, error } = await sb
    .from("conversations")
    .select("id")
    .eq("kind", "direct")
    .eq("direct_a", low)
    .eq("direct_b", high)
    .maybeSingle();
  if (error) {
    if (!isMissingDirectMessagesError(error)) {
      console.error("conversationForPair", error.message);
    }
    return null;
  }
  return (data?.id as string | undefined) ?? null;
}

export async function directThreadByUsername(
  handle: string,
  requestedRoomId?: string | null,
): Promise<DirectThread> {
  const user = await getUser();
  const username = handleOf(handle);
  if (!user || !username) return { status: "not_found" };

  const sb = await supabaseServer();
  const { data: profileData } = await sb
    .from("profiles")
    .select("id, display_name, username, avatar_url")
    .eq("username", username)
    .maybeSingle();

  const profile = profileData as
    | { id: string; display_name: string | null; username: string | null; avatar_url: string | null }
    | null;
  if (!profile) return { status: "not_found" };
  if (profile.id === user.id) return { status: "self" };

  const peerAvatarUrl = await signedAvatar(profile.avatar_url);
  const peer: DirectPeer = {
    id: profile.id,
    name: profile.display_name?.trim() || profile.username || "Member",
    username: profile.username,
    avatarUrl: peerAvatarUrl,
  };

  const meProfile = await getProfile();
  const meName = meProfile?.display_name?.trim() || meProfile?.username || "You";

  const conversationId = await conversationForPair(sb, user.id, profile.id);
  if (!conversationId) {
    return {
      status: "ok",
      conversationId: null,
      peer,
      me: { id: user.id, name: meName },
      messages: [],
      hasMore: false,
      pinned: [],
      lastReadAt: null,
      peerLastReadAt: null,
      roomId: null,
      rooms: null,
    };
  }

  const meAvatarUrl = await signedAvatar(meProfile?.avatar_url ?? null);
  const participants = new Map<string, DirectParticipant>([
    [user.id, { id: user.id, name: meName, avatarUrl: meAvatarUrl }],
    [peer.id, { id: peer.id, name: peer.name, avatarUrl: peerAvatarUrl }],
  ]);

  const loadedRooms = await loadRoomsBundle("conversation", conversationId, user.id, requestedRoomId);
  const rooms = loadedRooms?.bundle ?? null;
  const roomId = loadedRooms?.activeRoomRow?.id ?? null;

  const [raw, readResult, pinned] = await Promise.all([
    loadRawMessages(
      sb,
      conversationId,
      { kind: "recent", limit: DIRECT_MESSAGE_PAGE_SIZE },
      roomId,
    ),
    sb
      .from("conversation_reads")
      .select("user_id, last_read_at")
      .eq("conversation_id", conversationId),
    loadPinned(sb, conversationId, participants, roomId),
  ]);

  if (readResult.error) console.error("directThread reads", readResult.error.message);

  const reads = (readResult.data ?? []) as { user_id: string; last_read_at: string }[];

  return {
    status: "ok",
    conversationId,
    peer,
    me: { id: user.id, name: meName },
    messages: await hydrate(sb, raw.rows, participants, user.id),
    hasMore: raw.hasMore,
    pinned,
    lastReadAt: reads.find((read) => read.user_id === user.id)?.last_read_at ?? null,
    peerLastReadAt: reads.find((read) => read.user_id === peer.id)?.last_read_at ?? null,
    roomId,
    rooms,
  };
}

/** Messages newer than the client cursor, for reconnect and polling gap-fill. */
export async function directMessagesAfter(
  conversationId: string,
  afterIso: string | null,
  roomId?: string | null,
): Promise<DirectMessage[]> {
  const user = await getUser();
  if (!user || !conversationId || !UUID_RE.test(conversationId)) return [];

  const sb = await supabaseServer();
  const participants = await loadDirectRoster(sb, conversationId, user.id);
  if (!participants) return [];

  const after = afterIso && !Number.isNaN(Date.parse(afterIso)) ? afterIso : null;
  const raw = await loadRawMessages(
    sb,
    conversationId,
    { kind: "after", afterIso: after, limit: 150 },
    roomId,
  );
  return hydrate(sb, raw.rows, participants, user.id);
}

/** One page of messages older than the cursor, newest-first request reversed. */
export async function directMessagesOlder(
  conversationId: string,
  cursor: DirectChatCursor,
  roomId?: string | null,
): Promise<{ messages: DirectMessage[]; hasMore: boolean }> {
  const user = await getUser();
  if (!user || !conversationId || !UUID_RE.test(conversationId)) {
    return { messages: [], hasMore: false };
  }
  if (
    !cursor ||
    typeof cursor.id !== "string" ||
    !UUID_RE.test(cursor.id) ||
    typeof cursor.createdAt !== "string" ||
    Number.isNaN(Date.parse(cursor.createdAt))
  ) {
    return { messages: [], hasMore: false };
  }

  const sb = await supabaseServer();
  const participants = await loadDirectRoster(sb, conversationId, user.id);
  if (!participants) return { messages: [], hasMore: false };

  const raw = await loadRawMessages(
    sb,
    conversationId,
    {
      kind: "older",
      cursor: {
        createdAt: new Date(cursor.createdAt).toISOString(),
        id: cursor.id,
      },
      limit: DIRECT_MESSAGE_PAGE_SIZE,
    },
    roomId,
  );
  return {
    messages: await hydrate(sb, raw.rows, participants, user.id),
    hasMore: raw.hasMore,
  };
}

export type DirectChatSnapshot = {
  messages: DirectMessage[];
  hasMore: boolean;
  pinned: PinnedMessage[];
  peerLastReadAt: string | null;
};

/** Recent page + pinned list for reconnect and focus reconciliation. */
export async function directChatSnapshot(
  conversationId: string,
  roomId?: string | null,
): Promise<DirectChatSnapshot | null> {
  const user = await getUser();
  if (!user || !conversationId || !UUID_RE.test(conversationId)) return null;

  const sb = await supabaseServer();
  const participants = await loadDirectRoster(sb, conversationId, user.id);
  if (!participants) return null;

  const peer = Array.from(participants.values()).find(
    (participant) => participant.id !== user.id
  );
  const [raw, readResult, pinned] = await Promise.all([
    loadRawMessages(
      sb,
      conversationId,
      { kind: "recent", limit: DIRECT_MESSAGE_PAGE_SIZE },
      roomId,
    ),
    sb
      .from("conversation_reads")
      .select("user_id, last_read_at")
      .eq("conversation_id", conversationId),
    loadPinned(sb, conversationId, participants, roomId),
  ]);
  if (readResult.error) {
    console.error("directChatSnapshot reads", readResult.error.message);
  }
  const reads = (readResult.data ?? []) as {
    user_id: string;
    last_read_at: string;
  }[];
  return {
    messages: await hydrate(sb, raw.rows, participants, user.id),
    hasMore: raw.hasMore,
    pinned,
    peerLastReadAt: peer
      ? reads.find((read) => read.user_id === peer.id)?.last_read_at ?? null
      : null,
  };
}

/** Networked members the viewer can start a direct conversation with. */
export async function directMessageCandidates(): Promise<DirectPeer[]> {
  const user = await getUser();
  if (!user) return [];

  const sb = await supabaseServer();
  const { data, error } = await sb
    .from("connections")
    .select("a,b")
    .or(`a.eq.${user.id},b.eq.${user.id}`);
  if (error) {
    if (!/relation .* does not exist|42P01|PGRST205/i.test(error.message ?? "")) {
      console.error("directMessageCandidates", error.message);
    }
    return [];
  }

  const ids = ((data ?? []) as { a: string; b: string }[]).map((row) =>
    row.a === user.id ? row.b : row.a
  );

  const [{ data: connectedProfiles }, { data: allProfiles }] = await Promise.all([
    ids.length > 0
      ? sb
          .from("profiles")
          .select("id, display_name, username, avatar_url")
          .in("id", ids.slice(0, 200))
      : Promise.resolve({ data: [] as unknown[] }),
    sb
      .from("profiles")
      .select("id, display_name, username, avatar_url")
      .neq("id", user.id)
      .not("username", "is", null)
      .order("display_name", { ascending: true })
      .limit(200),
  ]);

  const byId = new Map<string, {
    id: string;
    display_name: string | null;
    username: string | null;
    avatar_url: string | null;
  }>();
  for (const row of [
    ...((connectedProfiles ?? []) as {
      id: string;
      display_name: string | null;
      username: string | null;
      avatar_url: string | null;
    }[]),
    ...((allProfiles ?? []) as {
      id: string;
      display_name: string | null;
      username: string | null;
      avatar_url: string | null;
    }[]),
  ]) {
    byId.set(row.id, row);
  }
  const rows = Array.from(byId.values());

  const peers = await Promise.all(
    rows.map(async (row): Promise<DirectPeer | null> => {
      if (!row.username) return null;
      return {
        id: row.id,
        name: row.display_name?.trim() || row.username,
        username: row.username,
        avatarUrl: await signedAvatar(row.avatar_url),
      };
    })
  );

  return peers
    .filter((peer): peer is DirectPeer => !!peer)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Profile ids for reference contact usernames that exist in Supabase. */
export async function directPeerIdsByUsername(
  usernames: string[]
): Promise<Record<string, string>> {
  const handles = Array.from(
    new Set(usernames.map((name) => handleOf(name)).filter(Boolean))
  );
  if (handles.length === 0) return {};

  const sb = await supabaseServer();
  const { data, error } = await sb
    .from("profiles")
    .select("id, username")
    .in("username", handles);
  if (error) {
    if (!isMissingDirectMessagesError(error)) {
      console.error("directPeerIdsByUsername", error.message);
    }
    return {};
  }
  const map: Record<string, string> = {};
  for (const row of (data ?? []) as { id: string; username: string | null }[]) {
    if (row.username) map[row.username] = row.id;
  }
  return map;
}

/** Sign one attachment for the send action's optimistic result. */
export async function signedAttachment(path: string): Promise<string | null> {
  // GIPHY media is a public URL; only Storage paths are signed.
  if (isExternalChatMedia(path)) return path;
  const { data } = await supabaseAdmin().storage.from("chat").createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}
