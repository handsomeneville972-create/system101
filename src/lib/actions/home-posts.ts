"use server";

import { supabaseServer } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getUser, getProfile } from "@/lib/auth";
import { actionRateLimit } from "@/lib/action-limit";
import { cachedSignedUrls } from "@/lib/media-signing";
import { validatePostMediaPaths } from "@/lib/post-media";
import { signedAvatar } from "@/lib/data/profiles";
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

function normalize(value: unknown): string {
  return String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .trim();
}

export async function createHomePost(
  body: string,
  mediaPaths: string[] = []
): Promise<CreateHomePostResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in to post." };

  const text = normalize(body);
  if (text.length > HOME_POST_MAX_LENGTH) {
    return {
      ok: false,
      error: `Posts are limited to ${HOME_POST_MAX_LENGTH.toLocaleString()} characters.`,
    };
  }
  const checkedMedia = validatePostMediaPaths(mediaPaths, user.id);
  if (!checkedMedia.ok) return { ok: false, error: checkedMedia.error };
  if (!text && checkedMedia.paths.length === 0) {
    return { ok: false, error: "Write a post or add an image first." };
  }

  const limited = await actionRateLimit("home.post.create", user.id, {
    limit: 20,
    windowMs: 60 * 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const { data, error } = await sb
    .from("home_posts")
    .insert({
      author_id: user.id,
      body: text,
      hashtags: extractHashtags(text),
      media: checkedMedia.paths,
    })
    .select("id,author_id,body,hashtags,media,created_at")
    .single();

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

  const [profile, mediaFormat] = await Promise.all([
    getProfile(),
    checkedMedia.paths.length > 0
      ? cachedSignedUrls("post-media", checkedMedia.paths)
      : Promise.resolve({} as Record<string, string>),
  ]);
  const avatarUrl = await signedAvatar(profile?.avatar_url ?? null);
  const row = data as {
    id: string;
    author_id: string;
    body: string;
    hashtags: string[] | null;
    media: string[] | null;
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
): Promise<HomeReplyResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in to reply." };
  if (!postId) return { ok: false, error: "Missing post." };

  const text = normalize(body);
  if (!text) return { ok: false, error: "Write a reply first." };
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
    })
    .select("id,body,created_at,parent_reply_id,post_id")
    .single();
  if (error || !data) {
    console.error("replyToHomePost", error?.message);
    return { ok: false, error: "Could not post your reply." };
  }

  const profile = await getProfile();
  const avatarUrl = await signedAvatar(profile?.avatar_url ?? null);
  const row = data as {
    id: string;
    body: string;
    created_at: string;
    parent_reply_id?: string | null;
    post_id?: string;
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
