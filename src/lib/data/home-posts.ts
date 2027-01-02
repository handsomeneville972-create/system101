import { supabaseServer } from "@/lib/supabase-server";
import { getUser } from "@/lib/auth";
import { cachedSignedUrls } from "@/lib/media-signing";
import { premiumBadgeUserIds } from "@/lib/entitlements";

/**
 * Home feed data. Posts, likes, saves, reposts, replies and nested reply
 * likes live in Postgres with row level security.
 */

import {
  HOME_FEED_PAGE_SIZE,
  HOME_REPLY_PREVIEW,
  POST_REPLY_PAGE_SIZE,
  type HomeFeedPage,
  type HomeFeedPerson,
  type HomePost,
  type HomePostReply,
  type PostConversationData,
  type PostConversationReply,
  type ProfilePost,
  type ProfileRepost,
  type ReplyPage,
} from "@/lib/home-feed";

export type {
  HomeFeedPage,
  HomeFeedPerson,
  HomePost,
  HomePostReply,
  PostConversationData,
  PostConversationReply,
  ProfilePost,
  ProfileRepost,
  ReplyPage,
} from "@/lib/home-feed";
export {
  HOME_FEED_PAGE_SIZE,
  HOME_POST_MAX_LENGTH,
  HOME_REPLY_MAX_LENGTH,
  POST_REPLY_PAGE_SIZE,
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
  media_ids?: string[] | null;
  video_asset_id?: string | null;
  created_at: string;
};

type ReplyRow = {
  id: string;
  post_id: string;
  author_id: string;
  body: string;
  created_at: string;
  parent_reply_id?: string | null;
  media?: string[] | null;
};

type ProfileRow = {
  id: string;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
  verified?: boolean | null;
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isMissingTable(error: DbError): boolean {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    /relation .* does not exist/i.test(error.message ?? "") ||
    /could not find the table/i.test(error.message ?? "")
  );
}

function isMissingColumn(error: DbError): boolean {
  if (!error) return false;
  return (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    /column .* does not exist/i.test(error.message ?? "")
  );
}

function isAbortError(error: DbError): boolean {
  return /aborted|abortError/i.test(error?.message ?? "");
}

const POST_COLUMNS =
  "id,author_id,body,hashtags,media,media_ids,video_asset_id,created_at";
const POST_COLUMNS_LEGACY =
  "id,author_id,body,hashtags,media,video_asset_id,created_at";

function isMissingMediaIdsColumn(error: DbError): boolean {
  return isMissingColumn(error) && /media_ids/i.test(error?.message ?? "");
}

type PostQueryResult = { data: unknown; error: DbError };

/**
 * Run a home_posts select with media_ids, and retry without it while the
 * media optimization migration has not been applied to the database yet.
 */
async function selectPostQuery(
  run: (columns: string) => PromiseLike<PostQueryResult>,
): Promise<PostQueryResult> {
  const result = await run(POST_COLUMNS);
  if (result.error && isMissingMediaIdsColumn(result.error)) {
    return run(POST_COLUMNS_LEGACY);
  }
  return result;
}

function rowsOrEmpty<T>(result: { data: unknown; error?: DbError }): T[] {
  if (result.error) {
    if (
      !isMissingTable(result.error) &&
      !isMissingColumn(result.error) &&
      !isAbortError(result.error)
    ) {
      console.error("[home-posts] query failed", result.error.message);
    }
    return [];
  }
  return (result.data ?? []) as T[];
}

/** Stable, per-request access to avatar URLs for a set of profiles. */
async function people(rows: ProfileRow[]): Promise<Map<string, HomeFeedPerson>> {
  const paths = rows
    .map((row) => row.avatar_url)
    .filter((path): path is string => !!path);
  const [signed, premium] = await Promise.all([
    paths.length > 0
      ? cachedSignedUrls("avatars", paths)
      : Promise.resolve({} as Record<string, string>),
    premiumBadgeUserIds(rows.map((row) => row.id)),
  ]);

  return new Map(
    rows.map((row) => [
      row.id,
      {
        id: row.id,
        name: row.display_name?.trim() || row.username || "Member",
        username: row.username,
        avatarUrl: row.avatar_url ? signed[row.avatar_url] ?? null : null,
        verified: Boolean(row.verified),
        premiumBadge: premium.has(row.id),
      },
    ]),
  );
}

function fallbackPerson(id: string): HomeFeedPerson {
  return { id, name: "Member", username: null, avatarUrl: null };
}

async function hydratePosts(
  sb: Awaited<ReturnType<typeof supabaseServer>>,
  rows: PostRow[],
  userId: string,
  options: { includeRepliesPreview?: boolean } = {},
): Promise<HomePost[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.id);

  const [likesResult, savesResult, repostsResult, repliesResult] = await Promise.all([
    sb.from("home_post_likes").select("post_id,user_id").in("post_id", ids),
    sb.from("home_post_saves").select("post_id").eq("user_id", userId).in("post_id", ids),
    sb.from("home_post_reposts").select("post_id,user_id").in("post_id", ids),
    options.includeRepliesPreview
      ? sb
          .from("home_post_replies")
          .select("id,post_id,author_id,body,created_at,parent_reply_id,media")
          .in("post_id", ids)
          .order("created_at", { ascending: true })
          .order("id", { ascending: true })
      : Promise.resolve({ data: [] as ReplyRow[] }),
  ]);

  const likes = rowsOrEmpty<{ post_id: string; user_id: string }>(likesResult);
  const savedByMe = new Set(
    rowsOrEmpty<{ post_id: string }>(savesResult).map((row) => row.post_id),
  );
  const reposts = rowsOrEmpty<{ post_id: string; user_id: string }>(repostsResult);
  const replyRows = options.includeRepliesPreview
    ? rowsOrEmpty<ReplyRow>(repliesResult)
    : [];

  const profileIds = new Set<string>();
  rows.forEach((row) => profileIds.add(row.author_id));
  replyRows.forEach((row) => profileIds.add(row.author_id));

  const mediaPaths = rows.flatMap((row) =>
    Array.isArray(row.media)
      ? row.media.filter((value): value is string => typeof value === "string")
      : [],
  );

  const mediaIdRows = rows.flatMap((row) =>
    Array.isArray(row.media_ids)
      ? row.media_ids.filter(
          (value): value is string => typeof value === "string" && value.length > 0
        )
      : []
  );

  const profileResult =
    profileIds.size > 0
      ? await sb
          .from("profiles")
          .select("id,display_name,username,avatar_url,verified")
          .in("id", Array.from(profileIds))
      : { data: [] as ProfileRow[] };

  const videoIds = Array.from(
    new Set(
      rows
        .map((row) => row.video_asset_id)
        .filter((id): id is string => typeof id === "string" && id.length > 0),
    ),
  );
  const { data: videoData } =
    videoIds.length > 0
      ? await sb
          .from("video_assets")
          .select("id,path,duration_seconds,status,owner_id")
          .in("id", videoIds)
      : { data: [] as { id: string; path: string; duration_seconds: number | null; status: string; owner_id: string }[] };
  const videoRows = (videoData ?? []) as {
    id: string;
    path: string;
    duration_seconds: number | null;
    status: string;
    owner_id: string;
  }[];
  const videoPaths = videoRows
    .filter((video) => video.status === "ready")
    .map((video) => video.path);

  const [directory, mediaFormat, videoUrls] = await Promise.all([
    people(rowsOrEmpty<ProfileRow>(profileResult)),
    mediaPaths.length > 0
      ? cachedSignedUrls("post-media", mediaPaths)
      : Promise.resolve({} as Record<string, string>),
    videoPaths.length > 0
      ? cachedSignedUrls("videos", videoPaths)
      : Promise.resolve({} as Record<string, string>),
  ]);
  const videoById = new Map(
    videoRows
      .filter((video) => video.status === "ready" && videoUrls[video.path])
      .map((video) => [
        video.id,
        {
          url: videoUrls[video.path],
          durationSeconds: video.duration_seconds ?? null,
        },
      ]),
  );

  // Resolve media_ids (new pipeline uploads) to delivery URLs.
  const mediaIdUrlMap = new Map<string, string>();
  if (mediaIdRows.length > 0) {
    const { data: mediaRows } = await sb
      .from("media")
      .select("media_id, optimized_paths, original_path, processing_status, owner_id")
      .in("media_id", mediaIdRows)
      .eq("processing_status", "ready");
    for (const row of mediaRows ?? []) {
      const url =
        row.optimized_paths && typeof row.optimized_paths === "object"
          ? (row.optimized_paths as Record<string, string>).original ??
            row.original_path
          : row.original_path;
      if (url) mediaIdUrlMap.set(row.media_id, url);
    }
  }

  const likeCounts = new Map<string, number>();
  const likedByMe = new Set<string>();
  for (const like of likes) {
    likeCounts.set(like.post_id, (likeCounts.get(like.post_id) ?? 0) + 1);
    if (like.user_id === userId) likedByMe.add(like.post_id);
  }

  const repostCounts = new Map<string, number>();
  const repostedByMe = new Set<string>();
  for (const repost of reposts) {
    repostCounts.set(repost.post_id, (repostCounts.get(repost.post_id) ?? 0) + 1);
    if (repost.user_id === userId) repostedByMe.add(repost.post_id);
  }

  const repliesByPost = new Map<string, ReplyRow[]>();
  for (const reply of replyRows) {
    const list = repliesByPost.get(reply.post_id) ?? [];
    list.push(reply);
    repliesByPost.set(reply.post_id, list);
  }

  return rows.map((row): HomePost => {
    const replies = repliesByPost.get(row.id) ?? [];
    const preview: HomePostReply[] = replies
      .filter((reply) => !reply.parent_reply_id)
      .slice(0, HOME_REPLY_PREVIEW)
      .map((reply) => ({
        id: reply.id,
        postId: reply.post_id,
        parentReplyId: reply.parent_reply_id ?? null,
        body: reply.body,
        createdAt: reply.created_at,
        author: directory.get(reply.author_id) ?? fallbackPerson(reply.author_id),
      }));
    return {
      id: row.id,
      body: row.body,
      hashtags: row.hashtags ?? [],
      media: (Array.isArray(row.media) ? row.media : [])
        .map((path) => mediaFormat[path])
        .filter((url): url is string => !!url)
        .slice(0, 4),
      mediaUrls: (Array.isArray(row.media_ids) ? row.media_ids : [])
        .map((id) => mediaIdUrlMap.get(id))
        .filter((url): url is string => !!url)
        .slice(0, 4),
      mediaIds: Array.isArray(row.media_ids) ? row.media_ids : [],
      video: row.video_asset_id ? videoById.get(row.video_asset_id) ?? null : null,
      createdAt: row.created_at,
      author: directory.get(row.author_id) ?? fallbackPerson(row.author_id),
      likeCount: likeCounts.get(row.id) ?? 0,
      likedByMe: likedByMe.has(row.id),
      savedByMe: savedByMe.has(row.id),
      repostedByMe: repostedByMe.has(row.id),
      repostCount: repostCounts.get(row.id) ?? 0,
      replyCount: replies.length,
      replies: preview,
      isMine: row.author_id === userId,
    };
  });
}

async function hydrateReplies(
  sb: Awaited<ReturnType<typeof supabaseServer>>,
  rows: ReplyRow[],
  userId: string,
): Promise<PostConversationReply[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.id);
  const authorIds = Array.from(new Set(rows.map((row) => row.author_id)));

  const [profileResult, likeResult, childResult] = await Promise.all([
    sb
      .from("profiles")
      .select("id,display_name,username,avatar_url,verified")
      .in("id", authorIds),
    sb.from("home_post_reply_likes").select("reply_id,user_id").in("reply_id", ids),
    sb.from("home_post_replies").select("parent_reply_id").in("parent_reply_id", ids),
  ]);

  const directory = await people(rowsOrEmpty<ProfileRow>(profileResult));
  const mediaPaths = rows.flatMap((row) =>
    Array.isArray(row.media) ? row.media.filter((v): v is string => typeof v === "string") : [],
  );
  const mediaSigned =
    mediaPaths.length > 0
      ? await cachedSignedUrls("post-media", mediaPaths)
      : ({} as Record<string, string>);
  const likes = rowsOrEmpty<{ reply_id: string; user_id: string }>(likeResult);
  const children = rowsOrEmpty<{ parent_reply_id: string | null }>(childResult);

  const likeCounts = new Map<string, number>();
  const likedByMe = new Set<string>();
  for (const like of likes) {
    likeCounts.set(like.reply_id, (likeCounts.get(like.reply_id) ?? 0) + 1);
    if (like.user_id === userId) likedByMe.add(like.reply_id);
  }
  const childCounts = new Map<string, number>();
  for (const child of children) {
    if (!child.parent_reply_id) continue;
    childCounts.set(
      child.parent_reply_id,
      (childCounts.get(child.parent_reply_id) ?? 0) + 1,
    );
  }

  return rows.map((row) => ({
    id: row.id,
    postId: row.post_id,
    parentReplyId: row.parent_reply_id ?? null,
    body: row.body,
    createdAt: row.created_at,
    author: directory.get(row.author_id) ?? fallbackPerson(row.author_id),
    likeCount: likeCounts.get(row.id) ?? 0,
    likedByMe: likedByMe.has(row.id),
    childCount: childCounts.get(row.id) ?? 0,
    media: (Array.isArray(row.media) ? row.media : [])
      .map((path) => mediaSigned[path])
      .filter((url): url is string => Boolean(url)),
  }));
}

async function fetchReplyPage(
  sb: Awaited<ReturnType<typeof supabaseServer>>,
  postId: string,
  parentReplyId: string | null,
  offset: number,
  limit: number,
  userId: string,
): Promise<ReplyPage> {
  let query = sb
    .from("home_post_replies")
    .select("id,post_id,author_id,body,created_at,parent_reply_id,media")
    .eq("post_id", postId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });
  query = parentReplyId
    ? query.eq("parent_reply_id", parentReplyId)
    : query.is("parent_reply_id", null);
  const { data, error } = await query.range(offset, offset + limit);
  if (error) {
    if (isMissingColumn(error)) return { items: [], nextOffset: null };
    if (!isAbortError(error)) {
      console.error("[home-posts] replies query failed", error.message);
    }
    return { items: [], nextOffset: null };
  }
  const rows = (data ?? []) as ReplyRow[];
  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  return {
    items: await hydrateReplies(sb, pageRows, userId),
    nextOffset: hasMore ? offset + limit : null,
  };
}

export async function listHomePosts(
  cursor: string | null = null,
  limit = HOME_FEED_PAGE_SIZE,
): Promise<HomeFeedPage> {
  const [sb, user] = await Promise.all([supabaseServer(), getUser()]);
  if (!user) return { items: [], nextCursor: null };

  const { data, error } = await selectPostQuery((columns) => {
    let query = sb
      .from("home_posts")
      .select(columns)
      .order("created_at", { ascending: false })
      .limit(limit + 1);
    if (cursor) query = query.lt("created_at", cursor);
    return query;
  });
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

  return {
    items: await hydratePosts(sb, pageRows, user.id, { includeRepliesPreview: true }),
    nextCursor,
  };
}

/** Recent posts for a member profile (visible to signed-in members via RLS). */
export async function homePostsByAuthor(
  authorId: string,
  limit = 12,
): Promise<ProfilePost[]> {
  const [sb, user] = await Promise.all([supabaseServer(), getUser()]);
  if (!user || !authorId) return [];

  const { data, error } = await selectPostQuery((columns) =>
    sb
      .from("home_posts")
      .select(columns)
      .eq("author_id", authorId)
      .order("created_at", { ascending: false })
      .limit(limit),
  );
  if (error || !data) return [];

  const hydrated = await hydratePosts(sb, data as unknown as PostRow[], user.id, {
    includeRepliesPreview: true,
  });
  return hydrated.map((post): ProfilePost => ({
    id: post.id,
    body: post.body,
    hashtags: post.hashtags,
    media: post.media,
    video: post.video ?? null,
    createdAt: post.createdAt,
    likeCount: post.likeCount,
    likedByMe: post.likedByMe,
    savedByMe: post.savedByMe,
    repostedByMe: post.repostedByMe,
    repostCount: post.repostCount,
    replyCount: post.replyCount,
    replies: post.replies,
  }));
}

/** Root post, optional ancestor chain, focal reply and its direct replies. */
export async function getPostConversation(
  postId: string,
  focusReplyId: string | null = null,
): Promise<PostConversationData | null> {
  const [sb, user] = await Promise.all([supabaseServer(), getUser()]);
  if (!user || !UUID_RE.test(postId)) return null;

  const { data: rootData, error: rootError } = await selectPostQuery((columns) =>
    sb.from("home_posts").select(columns).eq("id", postId).maybeSingle(),
  );
  if (rootError || !rootData) return null;
  const rootRow = rootData as unknown as PostRow;

  let focalRow: ReplyRow | null = null;
  const ancestorRows: ReplyRow[] = [];
  if (focusReplyId && UUID_RE.test(focusReplyId)) {
    const { data: focusData } = await sb
      .from("home_post_replies")
      .select("id,post_id,author_id,body,created_at,parent_reply_id,media")
      .eq("id", focusReplyId)
      .eq("post_id", postId)
      .maybeSingle();
    if (focusData) {
      focalRow = focusData as ReplyRow;
      let parentId = (focusData as ReplyRow).parent_reply_id ?? null;
      const seen = new Set<string>([focalRow.id]);
      while (parentId && ancestorRows.length < 12 && !seen.has(parentId)) {
        seen.add(parentId);
        const { data: parentData } = await sb
          .from("home_post_replies")
          .select("id,post_id,author_id,body,created_at,parent_reply_id,media")
          .eq("id", parentId)
          .eq("post_id", postId)
          .maybeSingle();
        if (!parentData) break;
        const parentRow = parentData as ReplyRow;
        ancestorRows.unshift(parentRow);
        parentId = parentRow.parent_reply_id ?? null;
      }
    }
  }

  const [rootHydrated, replyPage, countResult, ancestorReplies, focalReplies] =
    await Promise.all([
      hydratePosts(sb, [rootRow], user.id, { includeRepliesPreview: false }),
      fetchReplyPage(
        sb,
        postId,
        focalRow?.id ?? null,
        0,
        POST_REPLY_PAGE_SIZE,
        user.id,
      ),
      sb
        .from("home_post_replies")
        .select("id", { count: "exact", head: true })
        .eq("post_id", postId),
      hydrateReplies(sb, ancestorRows, user.id),
      focalRow ? hydrateReplies(sb, [focalRow], user.id) : Promise.resolve([]),
    ]);

  const rootPost = rootHydrated[0];
  if (!rootPost) return null;
  const totalReplyCount =
    typeof countResult.count === "number" ? countResult.count : rootPost.replyCount;
  rootPost.replyCount = totalReplyCount;

  const focalReply = focalReplies[0] ?? null;
  return {
    rootPost,
    ancestorReplies,
    focalReply,
    replies: replyPage.items,
    repliesNextOffset: replyPage.nextOffset,
    totalReplyCount,
    focalReplyCount: focalReply ? focalReply.childCount : totalReplyCount,
  };
}

/** Paginated direct children for a post or reply (oldest-first, stable). */
export async function loadPostReplies(
  postId: string,
  parentReplyId: string | null,
  offset = 0,
  limit = POST_REPLY_PAGE_SIZE,
): Promise<ReplyPage> {
  const [sb, user] = await Promise.all([supabaseServer(), getUser()]);
  if (!user || !UUID_RE.test(postId)) return { items: [], nextOffset: null };
  if (parentReplyId) {
    if (!UUID_RE.test(parentReplyId)) return { items: [], nextOffset: null };
    const { data: parent } = await sb
      .from("home_post_replies")
      .select("id")
      .eq("id", parentReplyId)
      .eq("post_id", postId)
      .maybeSingle();
    if (!parent) return { items: [], nextOffset: null };
  }
  const safeOffset = Number.isFinite(offset) && offset > 0 ? Math.floor(offset) : 0;
  const safeLimit = Math.min(20, Math.max(1, Math.floor(limit || POST_REPLY_PAGE_SIZE)));
  return fetchReplyPage(sb, postId, parentReplyId, safeOffset, safeLimit, user.id);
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

/** Search posts by body, hashtag or author name/handle. */
export async function searchHomePosts(
  query: string,
  limit = 20,
): Promise<HomePost[]> {
  const [sb, user] = await Promise.all([supabaseServer(), getUser()]);
  const raw = query.trim().replace(/[(),]/g, " ").replace(/\s+/g, " ").slice(0, 80);
  if (!user || !raw) return [];
  const pattern = `%${raw}%`;
  const { data: profileMatches } = await sb
    .from("profiles")
    .select("id")
    .or(`display_name.ilike.${pattern},username.ilike.${pattern}`)
    .limit(60);
  const authorIds = ((profileMatches ?? []) as { id?: string }[])
    .map((row) => String(row.id ?? ""))
    .filter(Boolean);
  const tag = raw.replace(/^#/, "").toLowerCase();
  const results = await Promise.all([
    selectPostQuery((columns) =>
      sb
        .from("home_posts")
        .select(columns)
        .ilike("body", pattern)
        .order("created_at", { ascending: false })
        .limit(limit),
    ),
    authorIds.length > 0
      ? selectPostQuery((columns) =>
          sb
            .from("home_posts")
            .select(columns)
            .in("author_id", authorIds)
            .order("created_at", { ascending: false })
            .limit(limit),
        )
      : Promise.resolve({ data: [] as PostRow[], error: null }),
    tag
      ? selectPostQuery((columns) =>
          sb
            .from("home_posts")
            .select(columns)
            .contains("hashtags", [tag])
            .order("created_at", { ascending: false })
            .limit(limit),
        )
      : Promise.resolve({ data: [] as PostRow[], error: null }),
  ]);
  const merged = new Map<string, PostRow>();
  for (const result of results) {
    for (const row of rowsOrEmpty<PostRow>(result)) {
      if (!merged.has(row.id)) merged.set(row.id, row);
    }
  }
  const rows = Array.from(merged.values())
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .slice(0, limit);
  if (rows.length === 0) return [];
  return hydratePosts(sb, rows, user.id, { includeRepliesPreview: true });
}

/** Posts reposted by a member, newest repost first. */
export async function homeRepostsByUser(
  userId: string,
  limit = 20,
): Promise<ProfileRepost[]> {
  const [sb, viewer] = await Promise.all([supabaseServer(), getUser()]);
  if (!viewer || !userId) return [];
  const { data: repostRows, error } = await sb
    .from("home_post_reposts")
    .select("post_id, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error || !repostRows || repostRows.length === 0) return [];
  const rows = repostRows as { post_id: string; created_at: string }[];
  const ids = rows.map((row) => row.post_id);
  const { data: postData } = await selectPostQuery((columns) =>
    sb.from("home_posts").select(columns).in("id", ids),
  );
  if (!postData || (postData as PostRow[]).length === 0) return [];
  const hydrated = await hydratePosts(sb, postData as unknown as PostRow[], viewer.id, {
    includeRepliesPreview: true,
  });
  const byId = new Map(hydrated.map((post) => [post.id, post]));
  return rows
    .map((row) => {
      const post = byId.get(row.post_id);
      return post ? { post, repostedAt: row.created_at } : null;
    })
    .filter((item): item is ProfileRepost => Boolean(item));
}
