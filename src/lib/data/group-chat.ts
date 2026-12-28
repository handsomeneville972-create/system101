import { isExternalAvatarUrl } from "@/lib/avatar-url";
import { isExternalChatMedia } from "@/lib/chat-media";
import { cachedSignedUrls, resolveStorageUrls } from "@/lib/media-signing";
import { mediaBucketForPath } from "@/lib/post-media";
import { getUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabaseServer } from "@/lib/supabase-server";
import type {
  ChatMessage,
  ChatReaction,
  ChatRead,
  ChatReplyPreview,
  PinnedMessage,
} from "@/lib/data/messages";
import { SUGGY_RULES } from "@/lib/suggy";
import { loadRoomsBundle } from "@/lib/data/chat-rooms";
import type { RoomsBundle } from "@/lib/chat-rooms";

export const GROUP_CHAT_PAGE_SIZE = 100;

export type GroupMessageKind =
  | "text"
  | "image"
  | "gif"
  | "pdf"
  | "suggy"
  | "book"
  | "group_invite"
  | "system"
  | "call";

export type GroupChatMessage = ChatMessage & {
  kind: GroupMessageKind;
  meta: Record<string, unknown>;
  attachmentBytes: number | null;
  roomId?: string | null;
};

export type GroupSignalStatus = "voting" | "published" | "rejected";

export type GroupChatSignal = {
  id: string;
  title: string;
  body: string;
  hashtags: string[];
  media: string[];
  authorId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  createdAt: string;
  deadline: string;
  durationHours: number;
  status: GroupSignalStatus;
  upvotes: number;
  downvotes: number;
  currentUserVote: "up" | "down" | null;
  own: boolean;
};

export type GroupChatMember = {
  id: string;
  name: string;
  username: string | null;
  handle: string;
  avatarUrl: string | null;
  role: string;
  networked: boolean;
  signalsPassed: number;
  booksShelved: number;
};

export type GroupShelfBook = {
  id: string;
  title: string;
  author: string;
  coverUrl: string | null;
  rating: number;
  ratingCount: number;
  priceCents: number;
  currency: string;
  format: string;
  tags: string[];
  addedBy: string | null;
  addedByName: string | null;
  createdAt: string;
};

export type GroupChatGroup = {
  id: string;
  slug: string;
  name: string;
  active: boolean;
  interest: string;
  rules: string | null;
  leaderId: string | null;
};

export type GroupChatData =
  | {
      status: "ok";
      conversationId: string;
      group: GroupChatGroup;
      isLeader: boolean;
      me: { id: string; name: string; avatarUrl: string | null };
      members: GroupChatMember[];
      messages: GroupChatMessage[];
      hasMore: boolean;
      reads: ChatRead[];
      pinned: PinnedMessage[];
      pinnedSignalId: string | null;
      lastReadAt: string | null;
      signals: GroupChatSignal[];
      shelf: GroupShelfBook[];
      muted: boolean;
      roomId: string | null;
      rooms: RoomsBundle | null;
    }
  | { status: "not_member"; group: GroupChatGroup }
  | { status: "not_found" };

export type GroupChatCursor = { createdAt: string; id: string };

type ProfileJoin =
  | {
      display_name: string | null;
      username?: string | null;
      avatar_url?: string | null;
    }
  | {
      display_name: string | null;
      username?: string | null;
      avatar_url?: string | null;
    }[]
  | null;

type GroupRow = {
  id: string;
  slug: string;
  name: string;
  active: boolean;
  interest: string;
  rules: string | null;
  leader_id: string | null;
};

type MemberRow = {
  user_id: string;
  role: string;
  profiles: ProfileJoin;
};

type MessageRow = {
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
  profiles: ProfileJoin;
};

type ReplyRow = {
  id: string;
  sender_id: string;
  body: string;
  attachment_path: string | null;
  deleted_at: string | null;
  profiles: ProfileJoin;
};

type ReactionRow = {
  message_id: string;
  user_id: string;
  emoji: string;
};

type PinnedRow = {
  id: string;
  sender_id: string;
  body: string;
  attachment_path: string | null;
  deleted_at: string | null;
  created_at: string;
};

type SignalRow = {
  id: string;
  group_id: string;
  title: string;
  description: string | null;
  hashtags: string[] | null;
  status: string | null;
  votes_yes: number | null;
  votes_no: number | null;
  decide_by: string | null;
  created_at: string;
  author_id?: string | null;
  media?: string[] | null;
  duration_hours?: number | null;
};

type VoteRow = {
  suggy_id: string;
  voter_id: string;
  up: boolean;
};

type ShelfRow = {
  ebook_id: string;
  added_by: string | null;
  created_at: string;
  ebooks:
    | {
        id: string;
        title: string;
        price_cents: number | null;
        currency: string | null;
        cover_path: string | null;
        tags: string[] | null;
        profiles: ProfileJoin;
      }
    | {
        id: string;
        title: string;
        price_cents: number | null;
        currency: string | null;
        cover_path: string | null;
        tags: string[] | null;
        profiles: ProfileJoin;
      }[]
    | null;
};

const GROUP_COLUMNS =
  "id, slug, name, active, interest, rules, leader_id";

const MESSAGE_COLUMNS_BASE =
  "id, conversation_id, room_id, sender_id, body, attachment_path, attachment_mime, attachment_bytes, attachment_width, attachment_height, deleted_at, created_at, reply_to_id, edited_at, pinned_at, pinned_by, profiles!messages_sender_id_fkey(display_name, avatar_url)";

const MESSAGE_COLUMNS_EXTENDED = `${MESSAGE_COLUMNS_BASE}, kind, meta`;

const REPLY_COLUMNS =
  "id, sender_id, body, attachment_path, deleted_at, profiles!messages_sender_id_fkey(display_name)";

const PINNED_COLUMNS =
  "id, sender_id, body, attachment_path, deleted_at, created_at, room_id";

const SIGNAL_COLUMNS_BASE =
  "id, group_id, title, description, hashtags, status, votes_yes, votes_no, decide_by, created_at";

const SIGNAL_COLUMNS_EXTENDED =
  "id, group_id, title, description, hashtags, status, votes_yes, votes_no, decide_by, created_at, author_id, media, duration_hours";

type DbError = { code?: string; message?: string } | null;

function isMissingColumn(error: DbError): boolean {
  if (!error) return false;
  return (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    /column .* does not exist/i.test(error.message ?? "") ||
    /could not find the '[a-z_]+' column/i.test(error.message ?? "")
  );
}

function isMissingTable(error: DbError): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    /relation .* does not exist/i.test(error.message ?? "") ||
    /could not find the table/i.test(error.message ?? "")
  );
}

function profileOf(value: ProfileJoin) {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

function toGroup(row: GroupRow): GroupChatGroup {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    active: row.active,
    interest: row.interest,
    rules: row.rules,
    leaderId: row.leader_id,
  };
}

async function signedMap(
  bucket: "chat" | "avatars" | "ebook-covers",
  values: (string | null | undefined)[]
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const paths: string[] = [];
  for (const value of values) {
    if (!value) continue;
    // Avatars from OAuth and chat media from GIPHY are already public https
    // URLs. Only Storage paths need signing.
    if (isExternalAvatarUrl(value) || isExternalChatMedia(value)) {
      map.set(value, value);
      continue;
    }
    if (!paths.includes(value)) paths.push(value);
  }
  if (paths.length === 0) return map;
  const resolved = await resolveStorageUrls(bucket, paths);
  for (const [path, url] of Object.entries(resolved)) map.set(path, url);
  return map;
}

export async function signedChatPaths(
  paths: (string | null | undefined)[]
): Promise<Map<string, string>> {
  return signedMap("chat", paths);
}

async function loadMembers(
  sb: Awaited<ReturnType<typeof supabaseServer>>,
  groupId: string,
  userId: string,
  networkedIds: Set<string>,
  signals: GroupChatSignal[],
  shelf: GroupShelfBook[]
): Promise<GroupChatMember[]> {
  const { data, error } = await sb
    .from("group_members")
    .select("user_id, role, profiles(display_name, username, avatar_url)")
    .eq("group_id", groupId);
  if (error) console.error("groupChat members", error.message);

  const rows = (data ?? []) as MemberRow[];
  const avatars = await signedMap(
    "avatars",
    rows.map((row) => profileOf(row.profiles)?.avatar_url ?? null)
  );

  return rows
    .map((row) => {
      const profile = profileOf(row.profiles);
      const username = profile?.username ?? null;
      const passed = signals.filter(
        (signal) => signal.authorId === row.user_id && signal.status === "published"
      ).length;
      const shelved = shelf.filter((book) => book.addedBy === row.user_id).length;
      return {
        id: row.user_id,
        name: profile?.display_name || username || "Member",
        username,
        handle: username ? `@${username}` : "Member",
        avatarUrl: profile?.avatar_url
          ? avatars.get(profile.avatar_url) ?? null
          : null,
        role: row.role || "member",
        networked: row.user_id !== userId && networkedIds.has(row.user_id),
        signalsPassed: passed,
        booksShelved: shelved,
      };
    })
    .sort((a, b) => {
      if (a.role === "leader" && b.role !== "leader") return -1;
      if (b.role === "leader" && a.role !== "leader") return 1;
      return a.name.localeCompare(b.name);
    });
}

async function loadNetworkedIds(
  sb: Awaited<ReturnType<typeof supabaseServer>>,
  userId: string
): Promise<Set<string>> {
  const ids = new Set<string>();
  const { data, error } = await sb
    .from("connections")
    .select("a,b")
    .or(`a.eq.${userId},b.eq.${userId}`);
  if (error) {
    if (!isMissingTable(error)) console.error("groupChat connections", error.message);
    return ids;
  }
  for (const row of (data ?? []) as { a: string; b: string }[]) {
    ids.add(row.a === userId ? row.b : row.a);
  }
  return ids;
}

function cleanBody(title: string, description: string | null): string {
  const raw = (description ?? "").replace(/\r\n?/g, "\n").trim();
  if (!raw) return "";
  const lines = raw.split("\n");
  const first = lines.findIndex((line) => line.trim().length > 0);
  if (first >= 0 && lines[first].trim().toLowerCase() === title.trim().toLowerCase()) {
    lines.splice(first, 1);
  }
  return lines.join("\n").trim();
}

async function loadSignals(
  sb: Awaited<ReturnType<typeof supabaseServer>>,
  groupId: string,
  userId: string,
  leaderId: string | null,
  memberNames: Map<string, { name: string; avatarUrl: string | null }>
): Promise<GroupChatSignal[]> {
  const admin = supabaseAdmin();
  // Settle expired votes quietly before reading; safe to ignore when the
  // migration has not been applied yet.
  await admin.rpc("settle_group_suggies", { p_group: groupId });

  let result: {
    data: unknown;
    error: { code?: string; message?: string } | null;
  } = await sb
    .from("suggies")
    .select(SIGNAL_COLUMNS_EXTENDED)
    .eq("group_id", groupId)
    .order("created_at", { ascending: false })
    .limit(120);
  if (result.error && isMissingColumn(result.error)) {
    result = await sb
      .from("suggies")
      .select(SIGNAL_COLUMNS_BASE)
      .eq("group_id", groupId)
      .order("created_at", { ascending: false })
      .limit(120);
  }
  if (result.error) {
    console.error("groupChat signals", result.error.message);
    return [];
  }

  const rows = (result.data ?? []) as unknown as SignalRow[];
  const ids = rows.map((row) => row.id);
  let votes: VoteRow[] = [];
  if (ids.length > 0) {
    const voteResult = await sb
      .from("suggy_votes")
      .select("suggy_id, voter_id, up")
      .in("suggy_id", ids);
    if (voteResult.error) {
      if (!isMissingTable(voteResult.error)) {
        console.error("groupChat votes", voteResult.error.message);
      }
    } else {
      votes = (voteResult.data ?? []) as VoteRow[];
    }
  }

  const mediaPaths = rows
    .flatMap((row) => (Array.isArray(row.media) ? row.media : []))
    .filter((path): path is string => typeof path === "string" && !isExternalChatMedia(path));
  const postMediaPaths = mediaPaths.filter(
    (path) => mediaBucketForPath(path) === "post-media"
  );
  const chatMediaPaths = mediaPaths.filter(
    (path) => mediaBucketForPath(path) === "chat"
  );
  const mediaSigned = new Map<string, string>();
  const [postMediaRecord, chatMediaMap] = await Promise.all([
    postMediaPaths.length > 0
      ? cachedSignedUrls("post-media", postMediaPaths)
      : Promise.resolve({} as Record<string, string>),
    chatMediaPaths.length > 0
      ? signedMap("chat", chatMediaPaths)
      : Promise.resolve(new Map<string, string>()),
  ]);
  for (const [path, url] of Object.entries(postMediaRecord)) mediaSigned.set(path, url);
  for (const [path, url] of chatMediaMap) mediaSigned.set(path, url);

  const authorIds = Array.from(
    new Set(
      rows
        .map((row) => row.author_id ?? leaderId)
        .filter((id): id is string => !!id)
    )
  );
  const missingAuthorIds = authorIds.filter((id) => !memberNames.has(id));
  if (missingAuthorIds.length > 0) {
    const { data: profiles } = await sb
      .from("profiles")
      .select("id, display_name, username, avatar_url")
      .in("id", missingAuthorIds);
    const profileRows = (profiles ?? []) as {
      id: string;
      display_name: string | null;
      username: string | null;
      avatar_url: string | null;
    }[];
    const avatars = await signedMap(
      "avatars",
      profileRows.map((row) => row.avatar_url)
    );
    for (const row of profileRows) {
      memberNames.set(row.id, {
        name: row.display_name || row.username || "Member",
        avatarUrl: row.avatar_url ? avatars.get(row.avatar_url) ?? null : null,
      });
    }
  }

  const votesBySignal = new Map<string, VoteRow[]>();
  for (const vote of votes) {
    const list = votesBySignal.get(vote.suggy_id) ?? [];
    list.push(vote);
    votesBySignal.set(vote.suggy_id, list);
  }

  return rows.map((row) => {
    const list = votesBySignal.get(row.id) ?? [];
    const upvotes = list.filter((vote) => vote.up).length;
    const downvotes = list.filter((vote) => !vote.up).length;
    const mine = list.find((vote) => vote.voter_id === userId);
    const authorId = row.author_id ?? leaderId ?? "";
    const author = memberNames.get(authorId);
    const status: GroupSignalStatus =
      row.status === "published"
        ? "published"
        : row.status === "rejected" || row.status === "draft"
          ? "rejected"
          : "voting";
    const duration = row.duration_hours ?? SUGGY_RULES.votingWindowHours;
    const deadline =
      row.decide_by ??
      new Date(new Date(row.created_at).getTime() + duration * 3_600_000).toISOString();
    const media = (Array.isArray(row.media) ? row.media : [])
      .map((entry) => mediaSigned.get(entry) ?? (isExternalAvatarUrl(entry) ? entry : null))
      .filter((url): url is string => !!url);

    return {
      id: row.id,
      title: row.title,
      body: cleanBody(row.title, row.description),
      hashtags: Array.isArray(row.hashtags) ? row.hashtags : [],
      media,
      authorId,
      authorName: author?.name ?? "Member",
      authorAvatarUrl: author?.avatarUrl ?? null,
      createdAt: row.created_at,
      deadline,
      durationHours: duration,
      status,
      upvotes,
      downvotes,
      currentUserVote: mine ? (mine.up ? "up" : "down") : null,
      own: authorId === userId,
    };
  });
}

async function loadShelf(
  sb: Awaited<ReturnType<typeof supabaseServer>>,
  groupId: string
): Promise<GroupShelfBook[]> {
  const result = await sb
    .from("group_shelf")
    .select(
      "ebook_id, added_by, created_at, ebooks!group_shelf_ebook_id_fkey(id,title,price_cents,currency,cover_path,tags,profiles!ebooks_uploader_id_fkey(display_name,username))"
    )
    .eq("group_id", groupId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (result.error) {
    if (!isMissingTable(result.error)) {
      console.error("groupChat shelf", result.error.message);
    }
    return [];
  }

  const rows = (result.data ?? []) as unknown as ShelfRow[];
  const ebookIds = rows.map((row) => row.ebook_id);

  const ratings = new Map<string, { sum: number; count: number }>();
  if (ebookIds.length > 0) {
    const { data: reviewRows } = await sb
      .from("reviews")
      .select("ebook_id, rating")
      .in("ebook_id", ebookIds);
    for (const review of (reviewRows ?? []) as { ebook_id: string; rating: number }[]) {
      const current = ratings.get(review.ebook_id) ?? { sum: 0, count: 0 };
      current.sum += review.rating;
      current.count += 1;
      ratings.set(review.ebook_id, current);
    }
  }

  const books = rows
    .map((row) => {
      const ebook = Array.isArray(row.ebooks) ? row.ebooks[0] : row.ebooks;
      if (!ebook) return null;
      const profile = profileOf(ebook.profiles);
      const rating = ratings.get(ebook.id);
      return {
        id: ebook.id,
        title: ebook.title,
        author: profile?.display_name || profile?.username || "Shelf author",
        coverPath: ebook.cover_path,
        rating: rating ? rating.sum / rating.count : 0,
        ratingCount: rating?.count ?? 0,
        priceCents: ebook.price_cents ?? 0,
        currency: ebook.currency ?? "USD",
        format: "Shelf",
        tags: Array.isArray(ebook.tags) ? ebook.tags : [],
        addedBy: row.added_by,
        createdAt: row.created_at,
        profile,
      };
    })
    .filter((book): book is NonNullable<typeof book> => !!book);

  const covers = await signedMap(
    "ebook-covers",
    books.map((book) => book.coverPath)
  );

  const addedByIds = Array.from(
    new Set(books.map((book) => book.addedBy).filter((id): id is string => !!id))
  );
  const addedNames = new Map<string, string>();
  if (addedByIds.length > 0) {
    const { data } = await sb
      .from("profiles")
      .select("id, display_name, username")
      .in("id", addedByIds);
    for (const row of (data ?? []) as {
      id: string;
      display_name: string | null;
      username: string | null;
    }[]) {
      addedNames.set(row.id, row.display_name || row.username || "Member");
    }
  }

  return books.map((book) => ({
    id: book.id,
    title: book.title,
    author: book.author,
    coverUrl: book.coverPath ? covers.get(book.coverPath) ?? null : null,
    rating: book.rating,
    ratingCount: book.ratingCount,
    priceCents: book.priceCents,
    currency: book.currency,
    format: book.format,
    tags: book.tags,
    addedBy: book.addedBy,
    addedByName: book.addedBy ? addedNames.get(book.addedBy) ?? "Member" : null,
    createdAt: book.createdAt,
  }));
}

function aggregateReactions(
  rows: ReactionRow[],
  members: GroupChatMember[],
  meId: string
): Map<string, ChatReaction[]> {
  const memberById = new Map(members.map((member) => [member.id, member]));
  const byMessage = new Map<string, Map<string, { id: string; name: string }[]>>();
  for (const row of rows) {
    let byEmoji = byMessage.get(row.message_id);
    if (!byEmoji) {
      byEmoji = new Map();
      byMessage.set(row.message_id, byEmoji);
    }
    const users = byEmoji.get(row.emoji) ?? [];
    if (!users.some((user) => user.id === row.user_id)) {
      users.push({ id: row.user_id, name: memberById.get(row.user_id)?.name ?? "Member" });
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

type MessageSchema = "extended" | "base";

function inferKind(row: MessageRow): GroupMessageKind {
  const raw = row.kind ?? "text";
  const allowed: GroupMessageKind[] = [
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
  if ((allowed as string[]).includes(raw)) return raw as GroupMessageKind;
  return "text";
}

function resolveKind(row: MessageRow): GroupMessageKind {
  const kind = inferKind(row);
  if (kind !== "text") return kind;
  if (!row.deleted_at) {
    if (row.attachment_mime === "application/pdf") return "pdf";
    if (row.attachment_mime === "image/gif") return "gif";
    if (row.attachment_mime?.startsWith("image/")) return "image";
  }
  return "text";
}

async function hydrateMessages(
  sb: Awaited<ReturnType<typeof supabaseServer>>,
  rows: MessageRow[],
  members: GroupChatMember[],
  meId: string,
  isLeader: boolean
): Promise<GroupChatMessage[]> {
  const memberById = new Map(members.map((member) => [member.id, member]));
  const ids = rows.map((row) => row.id);
  const replyIds = Array.from(
    new Set(rows.map((row) => row.reply_to_id).filter((id): id is string => !!id))
  );
  const missingReplyIds = replyIds.filter((id) => !ids.includes(id));

  const attachments = await signedMap(
    "chat",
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
      : Promise.resolve({ data: [] as ReactionRow[], error: null }),
    missingReplyIds.length
      ? sb.from("messages").select(REPLY_COLUMNS).in("id", missingReplyIds)
      : Promise.resolve({ data: [] as ReplyRow[], error: null }),
  ]);

  if (reactionResult.error && !isMissingTable(reactionResult.error)) {
    console.error("hydrate group reactions", reactionResult.error.message);
  }
  if (replyResult.error) console.error("hydrate group replies", replyResult.error.message);

  const reactions = aggregateReactions(
    (reactionResult.data ?? []) as ReactionRow[],
    members,
    meId
  );

  const replyById = new Map<string, ReplyRow>();
  for (const row of rows) {
    replyById.set(row.id, {
      id: row.id,
      sender_id: row.sender_id,
      body: row.body,
      attachment_path: row.attachment_path,
      deleted_at: row.deleted_at,
      profiles: row.profiles,
    });
  }
  for (const row of (replyResult.data ?? []) as ReplyRow[]) {
    replyById.set(row.id, row);
  }

  return rows.map((row) => {
    const profile = profileOf(row.profiles);
    const member = memberById.get(row.sender_id);
    const deleted = !!row.deleted_at;
    const replyRow = row.reply_to_id ? replyById.get(row.reply_to_id) : null;
    const replyProfile = replyRow ? profileOf(replyRow.profiles) : null;
    const replyTo: ChatReplyPreview | null =
      !deleted && replyRow
        ? {
            id: replyRow.id,
            senderName:
              memberById.get(replyRow.sender_id)?.name ??
              replyProfile?.display_name ??
              "Member",
            body: replyRow.deleted_at ? "" : replyRow.body,
            hasImage: !replyRow.deleted_at && !!replyRow.attachment_path,
            deleted: !!replyRow.deleted_at,
          }
        : null;
    const meta =
      row.meta && typeof row.meta === "object" && !Array.isArray(row.meta)
        ? (row.meta as Record<string, unknown>)
        : {};
    const kind = deleted ? "text" : resolveKind(row);

    return {
      id: row.id,
      conversationId: row.conversation_id,
      senderId: row.sender_id,
      senderName: member?.name ?? profile?.display_name ?? "Member",
      senderAvatarUrl: member?.avatarUrl ?? null,
      body: deleted ? "" : row.body,
      attachmentPath: deleted ? null : row.attachment_path,
      attachmentUrl:
        !deleted && row.attachment_path
          ? attachments.get(row.attachment_path) ?? null
          : null,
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
      replyTo,
      reactions: deleted ? [] : reactions.get(row.id) ?? [],
      canEdit: !deleted && row.sender_id === meId && kind === "text",
      canDelete: !deleted && kind !== "call" && (row.sender_id === meId || isLeader),
      kind,
      meta,
      roomId: row.room_id ?? null,
    };
  });
}

async function loadRawMessages(
  sb: Awaited<ReturnType<typeof supabaseServer>>,
  conversationId: string,
  mode:
    | { kind: "recent"; limit: number }
    | { kind: "after"; afterIso: string }
    | { kind: "older"; cursor: GroupChatCursor; limit: number },
  roomId?: string | null
): Promise<{ rows: MessageRow[]; hasMore: boolean; schema: MessageSchema }> {
  let schema: MessageSchema = "extended";
  let rows: MessageRow[] = [];
  let hasMore = false;

  const run = async (modeSchema: MessageSchema) => {
    schema = modeSchema;
    const columns = modeSchema === "extended" ? MESSAGE_COLUMNS_EXTENDED : MESSAGE_COLUMNS_BASE;
    let query = sb.from("messages").select(columns).eq("conversation_id", conversationId);
    if (roomId) query = query.eq("room_id", roomId);
    if (mode.kind === "after") {
      query = query.gte("created_at", mode.afterIso);
      const result = await query
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .limit(150);
      return result;
    }
    if (mode.kind === "older") {
      const createdAt = mode.cursor.createdAt;
      const id = mode.cursor.id;
      query = query.or(
        `created_at.lt."${createdAt}",and(created_at.eq."${createdAt}",id.lt.${id})`
      );
      const result = await query
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(mode.limit + 1);
      return result;
    }
    const result = await query
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(mode.limit + 1);
    return result;
  };

  let result = await run("extended");
  if (result.error && isMissingColumn(result.error)) {
    result = await run("base");
  }
  if (result.error) {
    console.error("groupChat messages", result.error.message);
    return { rows: [], hasMore: false, schema };
  }
  rows = (result.data ?? []) as unknown as MessageRow[];
  const limit = mode.kind === "after" ? 150 : mode.limit;
  hasMore = rows.length > limit && mode.kind !== "after";
  if (hasMore) rows = rows.slice(0, limit);
  if (mode.kind !== "after") rows = rows.reverse();
  return { rows, hasMore, schema };
}

async function loadRoomShell(slug: string) {
  const user = await getUser();
  const sb = await supabaseServer();
  const { data: groupData, error: groupError } = await sb
    .from("groups")
    .select(GROUP_COLUMNS)
    .eq("slug", slug)
    .maybeSingle();
  if (groupError) console.error("groupChat group", groupError.message);
  const groupRow = (groupData as GroupRow | null) ?? null;
  if (!groupRow) return { user, group: null, groupRow: null, conversationId: null, sb } as const;
  const group = toGroup(groupRow);
  if (!user) return { user, group, groupRow, conversationId: null, sb } as const;

  const { data: conversation, error: conversationError } = await sb
    .from("conversations")
    .select("id")
    .eq("group_id", group.id)
    .maybeSingle();
  if (conversationError) console.error("groupChat conversation", conversationError.message);
  return {
    user,
    group,
    groupRow,
    conversationId: (conversation?.id as string | undefined) ?? null,
    sb,
  } as const;
}

async function loadPinned(
  sb: Awaited<ReturnType<typeof supabaseServer>>,
  conversationId: string,
  members: GroupChatMember[],
  roomId?: string | null
): Promise<PinnedMessage[]> {
  let query = sb
    .from("messages")
    .select(`${PINNED_COLUMNS}, pinned_at`)
    .eq("conversation_id", conversationId);
  if (roomId) query = query.eq("room_id", roomId);
  const { data, error } = await query
    .not("pinned_at", "is", null)
    .order("pinned_at", { ascending: false })
    .limit(50);
  if (error) {
    if (!isMissingColumn(error)) console.error("groupChat pinned", error.message);
    return [];
  }
  const memberById = new Map(members.map((member) => [member.id, member]));
  return ((data ?? []) as (PinnedRow & { pinned_at: string | null })[]).map((row) => ({
    id: row.id,
    senderId: row.sender_id,
    senderName: memberById.get(row.sender_id)?.name ?? "Member",
    body: row.deleted_at ? "" : row.body,
    hasImage: !row.deleted_at && !!row.attachment_path,
    createdAt: row.created_at,
    deletedAt: row.deleted_at,
  }));
}

async function loadPinnedSignalId(
  sb: Awaited<ReturnType<typeof supabaseServer>>,
  conversationId: string,
  roomId?: string | null
): Promise<string | null> {
  let query = sb
    .from("messages")
    .select("id, kind, meta, pinned_at")
    .eq("conversation_id", conversationId);
  if (roomId) query = query.eq("room_id", roomId);
  const { data, error } = await query
    .not("pinned_at", "is", null)
    .order("pinned_at", { ascending: false })
    .limit(24);
  if (error) {
    if (!isMissingColumn(error)) console.error("groupChat pinned signal", error.message);
    return null;
  }
  for (const row of (data ?? []) as {
    kind?: string | null;
    meta?: unknown;
  }[]) {
    if (row.kind !== "suggy") continue;
    const meta = row.meta;
    if (meta && typeof meta === "object" && !Array.isArray(meta)) {
      const signalId = (meta as Record<string, unknown>).signalId;
      if (typeof signalId === "string" && signalId) return signalId;
    }
  }
  return null;
}

export async function groupChatData(
  slug: string,
  requestedRoomId?: string | null,
): Promise<GroupChatData> {
  const { user, group, groupRow, conversationId, sb } = await loadRoomShell(slug);
  if (!group || !groupRow) return { status: "not_found" };
  if (!user) return { status: "not_member", group };

  const { data: membership } = await sb
    .from("group_members")
    .select("user_id")
    .eq("group_id", group.id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!membership || !conversationId) return { status: "not_member", group };

  const isLeader = group.leaderId === user.id;
  const loadedRooms = await loadRoomsBundle("group", group.id, user.id, requestedRoomId);
  const rooms = loadedRooms?.bundle ?? null;
  const roomId = loadedRooms?.activeRoomRow?.id ?? null;
  const [networkedIds, messageResult, readResult] = await Promise.all([
    loadNetworkedIds(sb, user.id),
    loadRawMessages(
      sb,
      conversationId,
      { kind: "recent", limit: GROUP_CHAT_PAGE_SIZE },
      roomId,
    ),
    sb
      .from("conversation_reads")
      .select("user_id, last_read_at")
      .eq("conversation_id", conversationId),
  ]);

  if (readResult.error) console.error("groupChat reads", readResult.error.message);
  const reads: ChatRead[] = ((readResult.data ?? []) as {
    user_id: string;
    last_read_at: string;
  }[]).map((row) => ({ userId: row.user_id, lastReadAt: row.last_read_at }));

  const shelf = await loadShelf(sb, group.id);

  const { data: muteRow, error: muteError } = await sb
    .from("group_mutes")
    .select("group_id")
    .eq("group_id", group.id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (muteError && !isMissingTable(muteError)) {
    console.error("groupChat mute", muteError.message);
  }
  const muted = !!muteRow;

  // Signals need member names for authors; load a provisional member list
  // first, then rebuild it with the real stats.
  const { data: baseMemberData } = await sb
    .from("group_members")
    .select("user_id, role, profiles(display_name, username, avatar_url)")
    .eq("group_id", group.id);
  const baseMemberRows = (baseMemberData ?? []) as MemberRow[];
  const baseAvatars = await signedMap(
    "avatars",
    baseMemberRows.map((row) => profileOf(row.profiles)?.avatar_url ?? null)
  );
  const memberNames = new Map<string, { name: string; avatarUrl: string | null }>();
  for (const row of baseMemberRows) {
    const profile = profileOf(row.profiles);
    memberNames.set(row.user_id, {
      name: profile?.display_name || profile?.username || "Member",
      avatarUrl: profile?.avatar_url
        ? baseAvatars.get(profile.avatar_url) ?? null
        : null,
    });
  }

  const signals = await loadSignals(sb, group.id, user.id, group.leaderId, memberNames);
  const members = await loadMembers(
    sb,
    group.id,
    user.id,
    networkedIds,
    signals,
    shelf
  );
  const meMember = members.find((member) => member.id === user.id);
  const [messages, pinned, pinnedSignalId] = await Promise.all([
    hydrateMessages(sb, messageResult.rows, members, user.id, isLeader),
    loadPinned(sb, conversationId, members, roomId),
    loadPinnedSignalId(sb, conversationId, roomId),
  ]);

  return {
    status: "ok",
    conversationId,
    group,
    isLeader,
    me: {
      id: user.id,
      name: meMember?.name ?? "You",
      avatarUrl: meMember?.avatarUrl ?? null,
    },
    members,
    messages,
    hasMore: messageResult.hasMore,
    reads,
    pinned,
    pinnedSignalId,
    lastReadAt: reads.find((read) => read.userId === user.id)?.lastReadAt ?? null,
    signals,
    shelf,
    muted,
    roomId,
    rooms,
  };
}

export async function groupChatSync(
  slug: string,
  afterIso: string | null,
  roomId?: string | null,
): Promise<{
  messages: GroupChatMessage[];
  signals: GroupChatSignal[];
  pinnedSignalId: string | null;
}> {
  const { user, group, conversationId, sb } = await loadRoomShell(slug);
  if (!user || !group || !conversationId) {
    return { messages: [], signals: [], pinnedSignalId: null };
  }
  const isLeader = group.leaderId === user.id;

  const { data: memberData } = await sb
    .from("group_members")
    .select("user_id, role, profiles(display_name, username, avatar_url)")
    .eq("group_id", group.id);
  const memberRows = (memberData ?? []) as MemberRow[];
  const avatars = await signedMap(
    "avatars",
    memberRows.map((row) => profileOf(row.profiles)?.avatar_url ?? null)
  );
  const memberNames = new Map<string, { name: string; avatarUrl: string | null }>();
  for (const row of memberRows) {
    const profile = profileOf(row.profiles);
    memberNames.set(row.user_id, {
      name: profile?.display_name || profile?.username || "Member",
      avatarUrl: profile?.avatar_url
        ? avatars.get(profile.avatar_url) ?? null
        : null,
    });
  }

  const [signals, pinnedSignalId] = await Promise.all([
    loadSignals(sb, group.id, user.id, group.leaderId, memberNames),
    loadPinnedSignalId(sb, conversationId, roomId),
  ]);
  const members = Array.from(memberNames.entries()).map(([id, info]) => ({
    id,
    name: info.name,
    username: null,
    handle: info.name,
    avatarUrl: info.avatarUrl,
    role: memberRows.find((row) => row.user_id === id)?.role ?? "member",
    networked: false,
    signalsPassed: 0,
    booksShelved: 0,
  }));
  members.sort((a, b) => {
    if (a.role === "leader" && b.role !== "leader") return -1;
    if (b.role === "leader" && a.role !== "leader") return 1;
    return a.name.localeCompare(b.name);
  });

  if (!afterIso) return { messages: [], signals, pinnedSignalId };
  const raw = await loadRawMessages(sb, conversationId, { kind: "after", afterIso }, roomId);
  const messages = await hydrateMessages(sb, raw.rows, members, user.id, isLeader);
  return { messages, signals, pinnedSignalId };
}

export async function groupChatOlder(
  slug: string,
  cursor: GroupChatCursor,
  roomId?: string | null,
): Promise<{ messages: GroupChatMessage[]; hasMore: boolean }> {
  const { user, group, conversationId, sb } = await loadRoomShell(slug);
  if (!user || !group || !conversationId) return { messages: [], hasMore: false };
  if (!cursor?.createdAt || !cursor?.id) return { messages: [], hasMore: false };
  const isLeader = group.leaderId === user.id;

  const { data: memberData } = await sb
    .from("group_members")
    .select("user_id, role, profiles(display_name, username, avatar_url)")
    .eq("group_id", group.id);
  const memberRows = (memberData ?? []) as MemberRow[];
  const avatars = await signedMap(
    "avatars",
    memberRows.map((row) => profileOf(row.profiles)?.avatar_url ?? null)
  );
  const members = memberRows
    .map((row) => {
      const profile = profileOf(row.profiles);
      const username = profile?.username ?? null;
      return {
        id: row.user_id,
        name: profile?.display_name || username || "Member",
        username,
        handle: username ? `@${username}` : "Member",
        avatarUrl: profile?.avatar_url
          ? avatars.get(profile.avatar_url) ?? null
          : null,
        role: row.role || "member",
        networked: false,
        signalsPassed: 0,
        booksShelved: 0,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const raw = await loadRawMessages(
    sb,
    conversationId,
    { kind: "older", cursor, limit: GROUP_CHAT_PAGE_SIZE },
    roomId,
  );
  const messages = await hydrateMessages(sb, raw.rows, members, user.id, isLeader);
  return { messages, hasMore: raw.hasMore };
}

export async function groupChatShelf(
  slug: string
): Promise<
  { ok: true; shelf: GroupShelfBook[] } | { ok: false; error: string }
> {
  const { user, group, sb } = await loadRoomShell(slug);
  if (!group) return { ok: false, error: "Group not found." };
  if (!user) return { ok: false, error: "Please sign in first." };
  const { data: membership } = await sb
    .from("group_members")
    .select("user_id")
    .eq("group_id", group.id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!membership) return { ok: false, error: "You are not a member of this group." };
  const shelf = await loadShelf(sb, group.id);
  return { ok: true, shelf };
}

export async function loadGroupShelfChoices(
  slug: string
): Promise<
  | { ok: true; books: GroupShelfBook[] }
  | { ok: false; error: string }
> {
  const { user, group, sb } = await loadRoomShell(slug);
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!group) return { ok: false, error: "Group not found." };

  const { data: member } = await sb
    .from("group_members")
    .select("user_id")
    .eq("group_id", group.id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!member) return { ok: false, error: "You’re not a member of this group." };

  const [ebookResult, shelfResult] = await Promise.all([
    sb
      .from("ebooks")
      .select(
        "id,title,price_cents,currency,cover_path,tags,profiles!ebooks_uploader_id_fkey(display_name,username),reviews(rating)"
      )
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(60),
    sb.from("group_shelf").select("ebook_id").eq("group_id", group.id),
  ]);
  if (ebookResult.error) return { ok: false, error: "Could not load books." };
  if (shelfResult.error) {
    if (isMissingTable(shelfResult.error)) {
      return { ok: false, error: "The group shelf needs the database update." };
    }
    return { ok: false, error: "Could not load the group shelf." };
  }
  const onShelf = new Set(
    ((shelfResult.data ?? []) as { ebook_id: string }[]).map((row) => row.ebook_id)
  );

  type Row = {
    id: string;
    title: string;
    price_cents: number | null;
    currency: string | null;
    cover_path: string | null;
    tags: string[] | null;
    profiles: ProfileJoin;
    reviews: { rating: number }[] | null;
  };
  const rows = (ebookResult.data ?? []) as unknown as Row[];
  const covers = await signedMap(
    "ebook-covers",
    rows.map((row) => row.cover_path)
  );

  return {
    ok: true,
    books: rows
      .filter((row) => !onShelf.has(row.id))
      .map((row) => {
        const profile = profileOf(row.profiles);
        const reviews = row.reviews ?? [];
        const rating = reviews.length
          ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
          : 0;
        return {
          id: row.id,
          title: row.title,
          author: profile?.display_name || profile?.username || "Shelf author",
          coverUrl: row.cover_path ? covers.get(row.cover_path) ?? null : null,
          rating,
          ratingCount: reviews.length,
          priceCents: row.price_cents ?? 0,
          currency: row.currency ?? "USD",
          format: "Shelf",
          tags: Array.isArray(row.tags) ? row.tags : [],
          addedBy: null,
          addedByName: null,
          createdAt: "",
        };
      }),
  };
}
