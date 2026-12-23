"use server";

import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase-server";
import { getUser } from "@/lib/auth";
import { actionRateLimit } from "@/lib/action-limit";
import {
  HOME_FEED_PAGE_SIZE,
  HOME_POST_MAX_LENGTH,
  HOME_REPLY_MAX_LENGTH,
  extractHashtags,
  listHomePosts,
  type HomeFeedPage,
} from "@/lib/data/home-posts";

export type HomeFeedActionResult = { ok: boolean; error?: string };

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

function clean(value: unknown, max: number): string {
  return String(value ?? "").replace(/\r\n?/g, "\n").trim().slice(0, max);
}

export async function createHomePost(body: string): Promise<HomeFeedActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in to post." };

  const text = clean(body, HOME_POST_MAX_LENGTH);
  if (!text) return { ok: false, error: "Write a post first." };

  const limited = await actionRateLimit("home.post.create", user.id, {
    limit: 20,
    windowMs: 60 * 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const { error } = await sb.from("home_posts").insert({
    author_id: user.id,
    body: text,
    hashtags: extractHashtags(text),
  });

  if (error) {
    if (isMissingTable(error)) {
      return { ok: false, error: "The home feed is not available yet." };
    }
    return { ok: false, error: "Could not post that. Try again." };
  }

  revalidatePath("/home");
  return { ok: true };
}

export async function deleteHomePost(postId: string): Promise<HomeFeedActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in." };
  if (!postId) return { ok: false, error: "Missing post." };

  const sb = await supabaseServer();
  const { error } = await sb
    .from("home_posts")
    .delete()
    .eq("id", postId)
    .eq("author_id", user.id);

  if (error) return { ok: false, error: "Could not delete that post." };

  revalidatePath("/home");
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

export async function replyToHomePost(
  postId: string,
  body: string
): Promise<HomeFeedActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in to reply." };
  if (!postId) return { ok: false, error: "Missing post." };

  const text = clean(body, HOME_REPLY_MAX_LENGTH);
  if (!text) return { ok: false, error: "Write a reply first." };

  const limited = await actionRateLimit("home.post.reply", user.id, {
    limit: 40,
    windowMs: 5 * 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const { error } = await sb
    .from("home_post_replies")
    .insert({ post_id: postId, author_id: user.id, body: text });

  if (error) return { ok: false, error: "Could not post your reply." };

  revalidatePath("/home");
  return { ok: true };
}

export async function loadMoreHomePosts(cursor: string | null): Promise<HomeFeedPage> {
  return listHomePosts(cursor, HOME_FEED_PAGE_SIZE);
}
