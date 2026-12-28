import { supabaseServer } from "@/lib/supabase-server";
import { getUser } from "@/lib/auth";
import { cachedSignedUrls } from "@/lib/media-signing";

/**
 * Home feed data. The export stored these in a local `home_posts` records
 * collection; here they live in Postgres with row level security.
 */

import {
  HOME_FEED_PAGE_SIZE,
  HOME_REPLY_PREVIEW,
  type HomeFeedPage,
  type HomeFeedPerson,
  type HomePost,
  type ProfilePost,
} from "@/lib/home-feed";

export type {
  HomeFeedPage,
  HomeFeedPerson,
  HomePost,
  HomePostReply,
} from "@/lib/home-feed";
export {
  HOME_FEED_PAGE_SIZE,
  HOME_POST_MAX_LENGTH,
  HOME_REPLY_MAX_LENGTH,
  extractHashtags,
  postMatchesQuery,
} from "@/lib/home-feed";

type DbError = { code?: string; message?: string } | null;

type PostRow = {
  id: string;
  author_id: string;
  body: string;
  hashtags: string[] | null;
  media?: string[] | null;
  created_at: string;
};

type ReplyRow = {
  id: string;
  post_id: string;
  author_id: string;
  body: string;
  created_at: string;
};

type ProfileRow = {
  id: string;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
};

function isMissingTable(error: DbError): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    /relation .* does not exist/i.test(error.message ?? "") ||
    /could not find the table/i.test(error.message ?? "")
  );
}

/** Stable, per-request access to avatar URLs for a set of profiles. */
async function people(rows: ProfileRow[]): Promise<Map<string, HomeFeedPerson>> {
  const paths = rows
    .map((row) => row.avatar_url)
    .filter((path): path is string => !!path);
  const signed = paths.length > 0 ? await cachedSignedUrls("avatars", paths) : {};

  return new Map(
    rows.map((row) => [
      row.id,
      {
        id: row.id,
        name: row.display_name?.trim() || row.username || "Member",
        username: row.username,
        avatarUrl: row.avatar_url ? signed[row.avatar_url] ?? null : null,
      },
    ])
  );
}

function fallbackPerson(id: string): HomeFeedPerson {
  return { id, name: "Member", username: null, avatarUrl: null };
}

export async function listHomePosts(
  cursor: string | null = null,
  limit = HOME_FEED_PAGE_SIZE
): Promise<HomeFeedPage> {
  const [sb, user] = await Promise.all([supabaseServer(), getUser()]);
  if (!user) return { items: [], nextCursor: null };

  let query = sb
    .from("home_posts")
    .select("id,author_id,body,hashtags,media,created_at")
    .order("created_at", { ascending: false })
    .limit(limit + 1);

  if (cursor) query = query.lt("created_at", cursor);

  const { data, error } = await query;
  if (error) {
    // Before the migration runs the feed is simply empty, not broken.
    if (isMissingTable(error)) return { items: [], nextCursor: null };
    throw new Error(error.message);
  }

  const rows = (data ?? []) as PostRow[];
  const pageRows = rows.slice(0, limit);
  const nextCursor =
    rows.length > limit ? pageRows[pageRows.length - 1]?.created_at ?? null : null;
  if (pageRows.length === 0) return { items: [], nextCursor: null };

  const ids = pageRows.map((row) => row.id);

  const [likesResult, repliesResult, savesResult] = await Promise.all([
    sb.from("home_post_likes").select("post_id,user_id").in("post_id", ids),
    sb
      .from("home_post_replies")
      .select("id,post_id,author_id,body,created_at")
      .in("post_id", ids)
      .order("created_at", { ascending: true }),
    sb.from("home_post_saves").select("post_id").eq("user_id", user.id).in("post_id", ids),
  ]);

  const likes = (likesResult.data ?? []) as { post_id: string; user_id: string }[];
  const replyRows = (repliesResult.data ?? []) as ReplyRow[];
  const savedByMe = new Set(
    savesResult.error
      ? []
      : ((savesResult.data ?? []) as { post_id: string }[]).map((row) => row.post_id),
  );

  const profileIds = new Set<string>();
  pageRows.forEach((row) => profileIds.add(row.author_id));
  replyRows.forEach((row) => profileIds.add(row.author_id));

  const mediaPaths = pageRows.flatMap((row) =>
    Array.isArray(row.media) ? row.media.filter((value): value is string => typeof value === "string") : []
  );

  const { data: profileData } =
    profileIds.size > 0
      ? await sb
          .from("profiles")
          .select("id,display_name,username,avatar_url")
          .in("id", Array.from(profileIds))
      : { data: [] as ProfileRow[] };

  const [directory, mediaFormat] = await Promise.all([
    people((profileData ?? []) as ProfileRow[]),
    mediaPaths.length > 0
      ? cachedSignedUrls("post-media", mediaPaths)
      : Promise.resolve({} as Record<string, string>),
  ]);

  const likeCounts = new Map<string, number>();
  const likedByMe = new Set<string>();
  for (const like of likes) {
    likeCounts.set(like.post_id, (likeCounts.get(like.post_id) ?? 0) + 1);
    if (like.user_id === user.id) likedByMe.add(like.post_id);
  }

  const repliesByPost = new Map<string, ReplyRow[]>();
  for (const reply of replyRows) {
    const list = repliesByPost.get(reply.post_id) ?? [];
    list.push(reply);
    repliesByPost.set(reply.post_id, list);
  }

  const items = pageRows.map((row): HomePost => {
    const replies = repliesByPost.get(row.id) ?? [];
    return {
      id: row.id,
      body: row.body,
      hashtags: row.hashtags ?? [],
      media: (Array.isArray(row.media) ? row.media : [])
        .map((path) => mediaFormat[path])
        .filter((url): url is string => !!url)
        .slice(0, 4),
      createdAt: row.created_at,
      author: directory.get(row.author_id) ?? fallbackPerson(row.author_id),
      likeCount: likeCounts.get(row.id) ?? 0,
      likedByMe: likedByMe.has(row.id),
      savedByMe: savedByMe.has(row.id),
      replyCount: replies.length,
      replies: replies.slice(0, HOME_REPLY_PREVIEW).map((reply) => ({
        id: reply.id,
        body: reply.body,
        createdAt: reply.created_at,
        author: directory.get(reply.author_id) ?? fallbackPerson(reply.author_id),
      })),
      isMine: row.author_id === user.id,
    };
  });

  return { items, nextCursor };
}

/** Recent posts for a member profile (visible to signed-in members via RLS). */
export async function homePostsByAuthor(
  authorId: string,
  limit = 12
): Promise<ProfilePost[]> {
  const [sb, user] = await Promise.all([supabaseServer(), getUser()]);
  if (!user || !authorId) return [];

  const { data, error } = await sb
    .from("home_posts")
    .select("id,body,hashtags,media,created_at")
    .eq("author_id", authorId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error || !data) return [];

  const rows = data as unknown as PostRow[];
  const ids = rows.map((row) => row.id);
  const mediaPaths = rows.flatMap((row) =>
    Array.isArray(row.media)
      ? row.media.filter((value): value is string => typeof value === "string")
      : []
  );
  const [mediaSigned, likesResult, repliesResult, savesResult] = await Promise.all([
    mediaPaths.length > 0
      ? cachedSignedUrls("post-media", mediaPaths)
      : Promise.resolve({} as Record<string, string>),
    ids.length
      ? sb.from("home_post_likes").select("post_id,user_id").in("post_id", ids)
      : Promise.resolve({ data: [] as { post_id: string; user_id: string }[] }),
    ids.length
      ? sb
          .from("home_post_replies")
          .select("id,post_id,author_id,body,created_at")
          .in("post_id", ids)
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [] as ReplyRow[] }),
    ids.length
      ? sb
          .from("home_post_saves")
          .select("post_id")
          .eq("user_id", user.id)
          .in("post_id", ids)
      : Promise.resolve({ data: [] as { post_id: string }[] }),
  ]);

  const likes = (likesResult.data ?? []) as { post_id: string; user_id: string }[];
  const replyRows = (repliesResult.data ?? []) as ReplyRow[];
  const savedIds = new Set(
    ((savesResult.data ?? []) as { post_id: string }[]).map((row) => row.post_id),
  );
  const likeCounts = new Map<string, number>();
  const likedIds = new Set<string>();
  for (const like of likes) {
    likeCounts.set(like.post_id, (likeCounts.get(like.post_id) ?? 0) + 1);
    if (like.user_id === user.id) likedIds.add(like.post_id);
  }
  const repliesByPost = new Map<string, ReplyRow[]>();
  for (const reply of replyRows) {
    const list = repliesByPost.get(reply.post_id) ?? [];
    list.push(reply);
    repliesByPost.set(reply.post_id, list);
  }
  const replyAuthorIds = Array.from(new Set(replyRows.map((reply) => reply.author_id)));
  const replyPeople =
    replyAuthorIds.length > 0
      ? await people(
          ((await sb
            .from("profiles")
            .select("id,display_name,username,avatar_url")
            .in("id", replyAuthorIds)).data ?? []) as ProfileRow[],
        )
      : new Map<string, HomeFeedPerson>();

  return rows.map((row) => {
    const replies = repliesByPost.get(row.id) ?? [];
    return {
      id: row.id,
      body: row.body,
      hashtags: row.hashtags ?? [],
      media: (Array.isArray(row.media) ? row.media : [])
        .map((path) => mediaSigned[path])
        .filter((url): url is string => !!url)
        .slice(0, 4),
      createdAt: row.created_at,
      likeCount: likeCounts.get(row.id) ?? 0,
      likedByMe: likedIds.has(row.id),
      savedByMe: savedIds.has(row.id),
      replyCount: replies.length,
      replies: replies.slice(0, HOME_REPLY_PREVIEW).map((reply) => ({
        id: reply.id,
        body: reply.body,
        createdAt: reply.created_at,
        author: replyPeople.get(reply.author_id) ?? fallbackPerson(reply.author_id),
      })),
    };
  });
}

/** The composer avatar and name. */
export async function homeFeedViewer(): Promise<HomeFeedPerson | null> {
  const user = await getUser();
  if (!user) return null;

  const sb = await supabaseServer();
  const { data } = await sb
    .from("profiles")
    .select("id,display_name,username,avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  const row = data as ProfileRow | null;
  if (!row) {
    return {
      id: user.id,
      name: user.email?.split("@")[0] ?? "You",
      username: null,
      avatarUrl: null,
    };
  }

  const directory = await people([row]);
  return directory.get(user.id) ?? null;
}
