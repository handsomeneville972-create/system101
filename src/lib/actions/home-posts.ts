"use server";

import { revalidatePath } from "next/cache";

import { supabaseServer } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getUser, getProfile } from "@/lib/auth";
import { actionRateLimit } from "@/lib/action-limit";
import { cachedSignedUrls } from "@/lib/media-signing";
import { validatePostMediaPaths } from "@/lib/post-media";
import { signedAvatar } from "@/lib/data/profiles";
import { getMedia, mediaUrl } from "@/lib/media/service";
import {
  getViewerEntitlements,
  maxPostLength,
  videoMaxMb,
  videoMaxSeconds,
} from "@/lib/entitlements";
import {
  HOME_FEED_PAGE_SIZE,
  HOME_POST_MAX_LENGTH,
  HOME_REPLY_MAX_LENGTH,
  extractHashtags,
  listHomePosts,
  loadPostReplies,
  type HomeFeedPage,
  type ReplyPage,
  type HomePost,
  type HomePostReply,
} from "@/lib/data/home-posts";

export type HomeFeedActionResult = { ok: boolean; error?: string };
export type CreateHomePostResult =
  | { ok: true; post: HomePost }
  | { ok: false; error: string };
export type HomeReplyResult =
  | { ok: true; reply: HomePostReply }
  | { ok: false; error: string };

type DbError = { code?: string; message?: string } | null;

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

function isMissingMediaIdsColumn(error: DbError): boolean {
  return isMissingColumn(error) && /media_ids/i.test(error?.message ?? "");
}

function normalize(value: unknown): string {
  return String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .trim();
}

const UUID_RE_HOME =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function validateVideoForPlan(
  userId: string,
  videoAssetId: string,
): Promise<
  | { ok: true; id: string; path: string; durationSeconds: number | null }
  | { ok: false; error: string }
> {
  if (!UUID_RE_HOME.test(videoAssetId)) return { ok: false, error: "That video is not ready." };
  const admin = supabaseAdmin();
  const { data } = await admin
    .from("video_assets")
    .select("id,owner_id,path,status,duration_seconds,bytes")
    .eq("id", videoAssetId)
    .maybeSingle();
  if (!data || data.owner_id !== userId || data.status !== "ready") {
    return { ok: false, error: "That video is not ready." };
  }
  const ent = await getViewerEntitlements(userId);
  const maxSeconds = videoMaxSeconds(ent);
  const maxMb = videoMaxMb(ent);
  if (
    Number(data.duration_seconds ?? 0) > maxSeconds + 0.5 ||
    Number(data.bytes ?? 0) > maxMb * 1024 * 1024
  ) {
    return {
      ok: false,
      error: `Your ${ent.plan.name} plan does not cover that video. Upgrade or upload a shorter video.`,
    };
  }
  return {
    ok: true,
    id: data.id as string,
    path: data.path as string,
    durationSeconds: (data.duration_seconds as number | null) ?? null,
  };
}

export async function createHomePost(
  body: string,
  mediaPaths: string[] = [],
  videoAssetId?: string | null,
  mediaIds: string[] = []
): Promise<CreateHomePostResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in to post." };
  const entitlements = await getViewerEntitlements(user.id);
  const postLimit = maxPostLength(entitlements);

  const text = normalize(body);
  if (text.length > postLimit) {
    return {
      ok: false,
      error:
        postLimit > HOME_POST_MAX_LENGTH
          ? `Posts are limited to ${postLimit.toLocaleString()} characters.`
          : `Posts are limited to ${postLimit.toLocaleString()} characters. Upgrade to Plus for long-form posts.`,
    };
  }
  const checkedMedia = validatePostMediaPaths(mediaPaths, user.id);
  if (!checkedMedia.ok) return { ok: false, error: checkedMedia.error };
  const video = videoAssetId ? await validateVideoForPlan(user.id, videoAssetId) : null;
  if (video && !video.ok) return { ok: false, error: video.error };
  if (!text && checkedMedia.paths.length === 0 && !video && mediaIds.length === 0) {
    return { ok: false, error: "Write a post or add media first." };
  }

  // media_ids reference the canonical media registry; verify they are UUIDs
  // owned by the current user.
  const validMediaIds: string[] = [];
  if (mediaIds.length > 0) {
    const uuidRe = /^[0-9a-fA-F-]{36}$/;
    const owned = mediaIds.filter((id) => uuidRe.test(id));
    if (owned.length !== mediaIds.length) {
      return { ok: false, error: "One or more images could not be verified." };
    }
    const sb = await supabaseServer();
    const { data: ownedRows } = await sb
      .from("media")
      .select("media_id")
      .in("media_id", owned)
      .eq("owner_id", user.id);
    const ownedSet = new Set((ownedRows ?? []).map((r) => r.media_id));
    for (const id of owned) {
      if (ownedSet.has(id)) validMediaIds.push(id);
    }
    if (validMediaIds.length !== owned.length) {
      return { ok: false, error: "One or more images could not be verified." };
    }
  }

  const limited = await actionRateLimit("home.post.create", user.id, {
    limit: 20,
    windowMs: 60 * 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const baseInsert = {
    author_id: user.id,
    body: text,
    hashtags: extractHashtags(text),
    media: checkedMedia.paths,
    video_asset_id: video ? video.id : null,
  };
  const insertWithMediaIds = () =>
    sb
      .from("home_posts")
      .insert({ ...baseInsert, media_ids: validMediaIds })
      .select("id,author_id,body,hashtags,media,media_ids,video_asset_id,created_at")
      .single();
  const insertLegacy = () =>
    sb
      .from("home_posts")
      .insert(baseInsert)
      .select("id,author_id,body,hashtags,media,video_asset_id,created_at")
      .single();

  let insertResult = await insertWithMediaIds();
  if (insertResult.error && isMissingMediaIdsColumn(insertResult.error)) {
    // The media optimization migration has not run yet: save without media_ids.
    insertResult = (await insertLegacy()) as unknown as typeof insertResult;
  }
  const { data, error } = insertResult;

  if (error || !data) {
    if (isMissingTable(error)) {
      return { ok: false, error: "The home feed is not available yet." };
    }
    if (error?.message?.includes("home_posts_body_check")) {
      return { ok: false, error: "Write a post or add an image first." };
    }
    console.error("createHomePost", error?.message);
    return { ok: false, error: "Could not post that. Try again." };
  }

  const [profile, mediaFormat, videoSigned, mediaIdUrls] = await Promise.all([
    getProfile(),
    checkedMedia.paths.length > 0
      ? cachedSignedUrls("post-media", checkedMedia.paths)
      : Promise.resolve({} as Record<string, string>),
    video
      ? cachedSignedUrls("videos", [video.path])
      : Promise.resolve({} as Record<string, string>),
    validMediaIds.length > 0
      ? (async () => {
          const urls: Record<string, string> = {};
          for (const id of validMediaIds) {
            const record = await getMedia(id);
            if (record && record.processing_status === "ready") {
              const resolved = await mediaUrl(record);
              if (resolved) urls[id] = resolved;
            }
          }
          return urls;
        })()
      : Promise.resolve({} as Record<string, string>),
  ]);
  const avatarUrl = await signedAvatar(profile?.avatar_url ?? null);
  const row = data as unknown as {
    id: string;
    author_id: string;
    body: string;
    hashtags: string[] | null;
    media: string[] | null;
    media_ids: string[] | null;
    video_asset_id?: string | null;
    created_at: string;
  };

  return {
    ok: true,
    post: {
      id: row.id,
      body: row.body,
      hashtags: row.hashtags ?? [],
      media: (row.media ?? [])
        .map((path) => mediaFormat[path])
        .filter((url): url is string => !!url),
      mediaIds: (row.media_ids ?? []).filter((id): id is string => typeof id === "string"),
      mediaUrls: (row.media_ids ?? [])
        .map((id) => mediaIdUrls[id] ?? null)
        .filter((url): url is string => !!url),
      video:
        video && videoSigned[video.path]
          ? { url: videoSigned[video.path], durationSeconds: video.durationSeconds }
          : null,
      createdAt: row.created_at,
      author: {
        id: user.id,
        name:
          profile?.display_name?.trim() ||
          profile?.username ||
          user.email?.split("@")[0] ||
          "You",
        username: profile?.username ?? null,
        avatarUrl,
      },
      likeCount: 0,
      likedByMe: false,
      savedByMe: false,
      repostedByMe: false,
      repostCount: 0,
      replyCount: 0,
      replies: [],
      isMine: true,
    },
  };
}

export async function deleteHomePost(postId: string): Promise<HomeFeedActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in." };
  if (!postId) return { ok: false, error: "Missing post." };

  const sb = await supabaseServer();
  const { data, error } = await sb
    .from("home_posts")
    .delete()
    .eq("id", postId)
    .eq("author_id", user.id)
    .select("media")
    .maybeSingle();

  if (error) return { ok: false, error: "Could not delete that post." };

  const media = Array.isArray((data as { media?: string[] } | null)?.media)
    ? ((data as { media?: string[] }).media ?? [])
    : [];
  const owned = media.filter((path) => typeof path === "string" && path.startsWith(`${user.id}/`));
  if (owned.length > 0) {
    await supabaseAdmin()
      .storage.from("post-media")
      .remove(owned)
      .catch(() => {});
  }
  return { ok: true };
}

export async function toggleHomePostLike(
  postId: string,
  liked: boolean
): Promise<HomeFeedActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in." };
  if (!postId) return { ok: false, error: "Missing post." };

  const limited = await actionRateLimit("home.post.like", user.id, {
    limit: 120,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const result = liked
    ? await sb
        .from("home_post_likes")
        .upsert({ post_id: postId, user_id: user.id }, { onConflict: "post_id,user_id" })
    : await sb
        .from("home_post_likes")
        .delete()
        .eq("post_id", postId)
        .eq("user_id", user.id);

  if (result.error) return { ok: false, error: "Could not save your like." };
  return { ok: true };
}

export async function toggleHomePostSave(
  postId: string,
  saved: boolean
): Promise<HomeFeedActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in." };
  if (!postId) return { ok: false, error: "Missing post." };

  const limited = await actionRateLimit("home.post.save", user.id, {
    limit: 120,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const result = saved
    ? await sb
        .from("home_post_saves")
        .upsert(
          { post_id: postId, user_id: user.id },
          { onConflict: "post_id,user_id", ignoreDuplicates: true },
        )
    : await sb
        .from("home_post_saves")
        .delete()
        .eq("post_id", postId)
        .eq("user_id", user.id);

  if (result.error) return { ok: false, error: "Could not update that bookmark." };
  return { ok: true };
}

export async function replyToHomePost(
  postId: string,
  body: string,
  parentReplyId?: string | null,
  mediaPaths?: string[] | null,
): Promise<HomeReplyResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in to reply." };
  if (!postId) return { ok: false, error: "Missing post." };

  const text = normalize(body);
  const checkedMedia = validatePostMediaPaths(mediaPaths ?? [], user.id);
  if (!checkedMedia.ok) return { ok: false, error: checkedMedia.error };
  if (!text && checkedMedia.paths.length === 0) {
    return { ok: false, error: "Write a reply or add an image." };
  }
  if (text.length > HOME_REPLY_MAX_LENGTH) {
    return {
      ok: false,
      error: `Replies are limited to ${HOME_REPLY_MAX_LENGTH.toLocaleString()} characters.`,
    };
  }

  const limited = await actionRateLimit("home.post.reply", user.id, {
    limit: 40,
    windowMs: 5 * 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  let parentId: string | null = null;
  if (parentReplyId) {
    const UUID_RE =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (typeof parentReplyId !== "string" || !UUID_RE.test(parentReplyId)) {
      return { ok: false, error: "That reply is not available." };
    }
    const { data: parent } = await sb
      .from("home_post_replies")
      .select("id")
      .eq("id", parentReplyId)
      .eq("post_id", postId)
      .maybeSingle();
    if (!parent) return { ok: false, error: "That reply is no longer available." };
    parentId = parentReplyId;
  }
  const { data, error } = await sb
    .from("home_post_replies")
    .insert({
      post_id: postId,
      author_id: user.id,
      body: text,
      parent_reply_id: parentId,
      media: checkedMedia.paths,
    })
    .select("id,body,created_at,parent_reply_id,post_id,media")
    .single();
  if (error || !data) {
    console.error("replyToHomePost", error?.message);
    if (checkedMedia.paths.length > 0) {
      await supabaseAdmin().storage.from("post-media").remove(checkedMedia.paths).catch(() => {});
    }
    return { ok: false, error: "Could not post your reply." };
  }

  const [profile, mediaSigned] = await Promise.all([
    getProfile(),
    checkedMedia.paths.length > 0
      ? cachedSignedUrls("post-media", checkedMedia.paths)
      : Promise.resolve({} as Record<string, string>),
  ]);
  const avatarUrl = await signedAvatar(profile?.avatar_url ?? null);
  const row = data as {
    id: string;
    body: string;
    created_at: string;
    parent_reply_id?: string | null;
    post_id?: string;
    media?: string[] | null;
  };
  return {
    ok: true,
    reply: {
      id: row.id,
      postId: row.post_id ?? postId,
      parentReplyId: row.parent_reply_id ?? parentId,
      likeCount: 0,
      likedByMe: false,
      childCount: 0,
      media: (row.media ?? checkedMedia.paths)
        .map((path) => mediaSigned[path])
        .filter((url): url is string => Boolean(url)),
      body: row.body,
      createdAt: row.created_at,
      author: {
        id: user.id,
        name:
          profile?.display_name?.trim() ||
          profile?.username ||
          user.email?.split("@")[0] ||
          "You",
        username: profile?.username ?? null,
        avatarUrl,
      },
    },
  };
}

export async function loadMoreHomePosts(cursor: string | null): Promise<HomeFeedPage> {
  return listHomePosts(cursor, HOME_FEED_PAGE_SIZE);
}

export async function toggleHomePostRepost(
  postId: string,
  reposted: boolean,
): Promise<HomeFeedActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in." };
  if (!postId) return { ok: false, error: "Missing post." };

  const limited = await actionRateLimit("home.post.repost", user.id, {
    limit: 120,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const result = reposted
    ? await sb
        .from("home_post_reposts")
        .upsert(
          { post_id: postId, user_id: user.id },
          { onConflict: "post_id,user_id", ignoreDuplicates: true },
        )
    : await sb
        .from("home_post_reposts")
        .delete()
        .eq("post_id", postId)
        .eq("user_id", user.id);

  if (result.error) return { ok: false, error: "Could not update that repost." };
  return { ok: true };
}

export async function toggleHomeReplyLike(
  replyId: string,
  liked: boolean,
): Promise<HomeFeedActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in." };
  if (!replyId) return { ok: false, error: "Missing reply." };

  const limited = await actionRateLimit("home.reply.like", user.id, {
    limit: 120,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const result = liked
    ? await sb
        .from("home_post_reply_likes")
        .upsert(
          { reply_id: replyId, user_id: user.id },
          { onConflict: "reply_id,user_id", ignoreDuplicates: true },
        )
    : await sb
        .from("home_post_reply_likes")
        .delete()
        .eq("reply_id", replyId)
        .eq("user_id", user.id);

  if (result.error) return { ok: false, error: "Could not update that like." };
  return { ok: true };
}

export async function loadMoreHomeReplies(
  postId: string,
  parentReplyId: string | null,
  offset: number,
): Promise<{ ok: true; page: ReplyPage } | { ok: false; error: string }> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in." };
  if (!postId) return { ok: false, error: "Missing post." };
  const limited = await actionRateLimit("home.reply.page", user.id, {
    limit: 180,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };
  try {
    const page = await loadPostReplies(postId, parentReplyId, offset);
    return { ok: true, page };
  } catch {
    return { ok: false, error: "Could not load replies." };
  }
}

export async function editHomePost(
  postId: string,
  body: string,
): Promise<HomeFeedActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in." };
  if (!postId || !UUID_RE_HOME.test(postId)) return { ok: false, error: "Post not found." };
  const limited = await actionRateLimit("home.post.edit", user.id, {
    limit: 30,
    windowMs: 60 * 60_000,
  });
  if (limited) return { ok: false, error: limited };
  const entitlements = await getViewerEntitlements(user.id);
  if (!entitlements.values.edit_history) {
    return { ok: false, error: "Editing posts requires Pro." };
  }
  const text = normalize(body);
  const limit = maxPostLength(entitlements);
  if (text.length > limit) {
    return { ok: false, error: `Posts are limited to ${limit.toLocaleString()} characters.` };
  }
  const sb = await supabaseServer();
  const { error } = await sb.rpc("edit_home_post", {
    p_post: postId,
    p_body: text,
    p_hashtags: extractHashtags(text),
  });
  if (error) {
    return {
      ok: false,
      error: error.message?.replace(/^.*?:\s*/, "") || "Could not edit that post.",
    };
  }
  revalidatePath(`/post/${postId}`);
  revalidatePath("/home");
  revalidatePath("/profile");
  return { ok: true };
}

export async function scheduleHomePost(
  body: string,
  scheduledForIso: string,
  mediaPaths: string[] = [],
  mediaIds: string[] = [],
  videoAssetId?: string | null,
): Promise<HomeFeedActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in." };
  const entitlements = await getViewerEntitlements(user.id);
  if (!entitlements.values.scheduled_posts) {
    return { ok: false, error: "Scheduled posts require Pro." };
  }
  const when = new Date(scheduledForIso);
  if (!Number.isFinite(when.getTime()) || when.getTime() <= Date.now() + 60_000) {
    return { ok: false, error: "Choose a future time." };
  }
  const text = normalize(body);
  const limit = maxPostLength(entitlements);
  if (text.length > limit) {
    return { ok: false, error: `Posts are limited to ${limit.toLocaleString()} characters.` };
  }
  const checkedMedia = validatePostMediaPaths(mediaPaths, user.id);
  if (!checkedMedia.ok) return { ok: false, error: checkedMedia.error };

  const validMediaIds: string[] = [];
  if (mediaIds.length > 0) {
    const uuidRe = /^[0-9a-fA-F-]{36}$/;
    const owned = mediaIds.filter((id) => uuidRe.test(id));
    if (owned.length !== mediaIds.length) {
      return { ok: false, error: "One or more images could not be verified." };
    }
    const sb = await supabaseServer();
    const { data: ownedRows } = await sb
      .from("media")
      .select("media_id")
      .in("media_id", owned)
      .eq("owner_id", user.id);
    const ownedSet = new Set((ownedRows ?? []).map((r) => r.media_id));
    for (const id of owned) {
      if (ownedSet.has(id)) validMediaIds.push(id);
    }
    if (validMediaIds.length !== owned.length) {
      return { ok: false, error: "One or more images could not be verified." };
    }
  }

  const video = videoAssetId ? await validateVideoForPlan(user.id, videoAssetId) : null;
  if (video && !video.ok) return { ok: false, error: video.error };
  if (!text && checkedMedia.paths.length === 0 && !video && validMediaIds.length === 0) {
    return { ok: false, error: "Write a post or add media first." };
  }
  const limited = await actionRateLimit("home.post.schedule", user.id, {
    limit: 20,
    windowMs: 60 * 60_000,
  });
  if (limited) return { ok: false, error: limited };
  const sb = await supabaseServer();
  const scheduledRow = {
    author_id: user.id,
    body: text,
    hashtags: extractHashtags(text),
    media: checkedMedia.paths,
    video_asset_id: video ? video.id : null,
    scheduled_for: when.toISOString(),
    status: "scheduled",
  };
  let { error } = await sb
    .from("scheduled_posts")
    .insert({ ...scheduledRow, media_ids: validMediaIds });
  if (error && isMissingMediaIdsColumn(error)) {
    ({ error } = await sb.from("scheduled_posts").insert(scheduledRow));
  }
  if (error) {
    return {
      ok: false,
      error: error.message?.replace(/^.*?:\s*/, "") || "Could not schedule that post.",
    };
  }
  revalidatePath("/home");
  return { ok: true };
}

export async function cancelScheduledPost(
  scheduledPostId: string,
): Promise<HomeFeedActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in." };
  if (!scheduledPostId || !UUID_RE_HOME.test(scheduledPostId)) {
    return { ok: false, error: "Scheduled post not found." };
  }
  const sb = await supabaseServer();
  const { error } = await sb
    .from("scheduled_posts")
    .update({ status: "canceled", updated_at: new Date().toISOString() })
    .eq("id", scheduledPostId)
    .eq("author_id", user.id)
    .eq("status", "scheduled");
  if (error) return { ok: false, error: "Could not cancel that scheduled post." };
  revalidatePath("/home");
  return { ok: true };
}
