import { handleOf } from "@/lib/urls";
import { getUser, getProfile } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { signedAvatar } from "@/lib/data/profiles";
import { signedChatPaths } from "@/lib/data/group-chat";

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
};

export type DirectPeer = {
  id: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
};

export type DirectMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  attachmentPath: string | null;
  attachmentUrl: string | null;
  attachmentMime: string | null;
  attachmentWidth: number | null;
  attachmentHeight: number | null;
  createdAt: string;
  editedAt: string | null;
  deletedAt: string | null;
};

export type DirectThread =
  | {
      status: "ok";
      conversationId: string | null;
      peer: DirectPeer;
      me: { id: string; name: string };
      messages: DirectMessage[];
      lastReadAt: string | null;
      peerLastReadAt: string | null;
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
};

type DirectMessageRow = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  attachment_path: string | null;
  attachment_mime: string | null;
  attachment_width: number | null;
  attachment_height: number | null;
  created_at: string;
  edited_at: string | null;
  deleted_at: string | null;
};

const DIRECT_MESSAGE_COLUMNS =
  "id, conversation_id, sender_id, body, attachment_path, attachment_mime, attachment_width, attachment_height, created_at, edited_at, deleted_at";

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

async function hydrate(rows: DirectMessageRow[]): Promise<DirectMessage[]> {
  const attachments = await signedChatPaths(
    rows.filter((row) => !row.deleted_at && row.attachment_path).map((row) => row.attachment_path)
  );

  return rows.map((row) => {
    const deleted = !!row.deleted_at;
    return {
      id: row.id,
      conversationId: row.conversation_id,
      senderId: row.sender_id,
      body: deleted ? "" : row.body,
      attachmentPath: deleted ? null : row.attachment_path,
      attachmentUrl:
        !deleted && row.attachment_path ? attachments.get(row.attachment_path) ?? null : null,
      attachmentMime: deleted ? null : row.attachment_mime,
      attachmentWidth: deleted ? null : row.attachment_width,
      attachmentHeight: deleted ? null : row.attachment_height,
      createdAt: row.created_at,
      editedAt: deleted ? null : row.edited_at,
      deletedAt: row.deleted_at,
    };
  });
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

  const threads = rows.map((row): InboxThread => {
    if (row.kind !== "direct") return toGroupThread(row);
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
      unreadCount: row.unread_count ?? 0,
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

function toGroupThread(row: InboxRow): InboxThread {
  return {
    id: row.conversation_id,
    kind: "group",
    title: row.group_name ?? row.title ?? "Group",
    slug: row.group_slug,
    username: null,
    avatarUrl: null,
    active: row.group_active ?? true,
    lastBody: row.last_body,
    lastHasImage: !!row.last_has_image,
    lastSender: row.last_sender,
    lastAt: row.last_at,
    unreadCount: row.unread_count ?? 0,
  };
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

export async function directThreadByUsername(handle: string): Promise<DirectThread> {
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

  const peer: DirectPeer = {
    id: profile.id,
    name: profile.display_name?.trim() || profile.username || "Member",
    username: profile.username,
    avatarUrl: await signedAvatar(profile.avatar_url),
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
      lastReadAt: null,
      peerLastReadAt: null,
    };
  }

  const [messageResult, readResult] = await Promise.all([
    sb
      .from("messages")
      .select(DIRECT_MESSAGE_COLUMNS)
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(100),
    sb
      .from("conversation_reads")
      .select("user_id, last_read_at")
      .eq("conversation_id", conversationId),
  ]);

  if (messageResult.error) console.error("directThread messages", messageResult.error.message);
  if (readResult.error) console.error("directThread reads", readResult.error.message);

  const rows = ((messageResult.data ?? []) as DirectMessageRow[]).reverse();
  const reads = (readResult.data ?? []) as { user_id: string; last_read_at: string }[];

  return {
    status: "ok",
    conversationId,
    peer,
    me: { id: user.id, name: meName },
    messages: await hydrate(rows),
    lastReadAt: reads.find((read) => read.user_id === user.id)?.last_read_at ?? null,
    peerLastReadAt: reads.find((read) => read.user_id === peer.id)?.last_read_at ?? null,
  };
}

/** Messages newer than the client cursor, for reconnect and polling gap-fill. */
export async function directMessagesAfter(
  conversationId: string,
  afterIso: string | null
): Promise<DirectMessage[]> {
  const user = await getUser();
  if (!user || !conversationId) return [];

  const sb = await supabaseServer();
  const after = afterIso && !Number.isNaN(Date.parse(afterIso)) ? afterIso : null;

  let query = sb
    .from("messages")
    .select(DIRECT_MESSAGE_COLUMNS)
    .eq("conversation_id", conversationId);

  if (after) query = query.gte("created_at", after);

  const { data, error } = await query
    .order("created_at", { ascending: true })
    .order("id", { ascending: true })
    .limit(150);

  if (error) {
    console.error("directMessagesAfter", error.message);
    return [];
  }
  return hydrate((data ?? []) as DirectMessageRow[]);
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
  if (ids.length === 0) return [];

  const { data: profiles } = await sb
    .from("profiles")
    .select("id, display_name, username, avatar_url")
    .in("id", ids.slice(0, 200));

  const rows = (profiles ?? []) as {
    id: string;
    display_name: string | null;
    username: string | null;
    avatar_url: string | null;
  }[];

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

/** Sign one attachment for the send action's optimistic result. */
export async function signedAttachment(path: string): Promise<string | null> {
  const { data } = await supabaseAdmin().storage.from("chat").createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}
