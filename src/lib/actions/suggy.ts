"use server";

import { revalidatePath, updateTag } from "next/cache";
import { supabaseServer } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getUser } from "@/lib/auth";
import { TAGS } from "@/lib/cache";
import { actionRateLimit } from "@/lib/action-limit";
import { listSuggyPage } from "@/lib/data/suggy";
import { validatePostMediaPaths } from "@/lib/post-media";
import {
  SUGGY_RULES,
  isPassedSignal,
  passRatePct,
  type SuggyPage,
} from "@/lib/suggy";

export type FormState = { error?: string; ok?: boolean };

export type SuggyActionResult = {
  ok: boolean;
  error?: string;
};

type DbError = { code?: string; message?: string } | null;

function isMissingColumn(error: DbError): boolean {
  if (!error) return false;
  return (
    error.code === "42703" ||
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

function parseHashtags(raw: string): string[] {
  return raw
    .split(/[\s,]+/)
    .map((t) => t.trim().replace(/^#/, ""))
    .filter(Boolean)
    .slice(0, 8);
}

export async function createSuggy(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getUser();
  if (!user) return { error: "Please sign in first." };
  const limited = await actionRateLimit("suggy.create", user.id, {
    limit: 20,
    windowMs: 60 * 60_000,
  });
  if (limited) return { error: limited };
  const sb = await supabaseServer();

  const groupId = String(formData.get("group_id") ?? "");
  const slug = String(formData.get("slug") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const hashtags = parseHashtags(String(formData.get("hashtags") ?? ""));

  if (!title) return { error: "Title is required." };

  let rawMedia: unknown = [];
  try {
    rawMedia = JSON.parse(String(formData.get("media_paths") ?? "[]"));
  } catch {
    rawMedia = [];
  }
  const checkedMedia = validatePostMediaPaths(rawMedia, user.id);
  if (!checkedMedia.ok) return { error: checkedMedia.error };

  const { data: group } = await sb
    .from("groups")
    .select("id, leader_id, active")
    .eq("id", groupId)
    .maybeSingle();
  if (!group) return { error: "Group not found." };
  if (group.leader_id !== user.id) return { error: "Only the leader can post a signal." };
  if (!group.active) return { error: "Group must be active first." };

  const { error } = await sb.from("suggies").insert({
    group_id: groupId,
    title,
    description: description || null,
    hashtags: hashtags.length ? hashtags : null,
    status: "voting",
    author_id: user.id,
    media: checkedMedia.paths,
  });
  if (error) return { error: error.message };

  revalidatePath(`/groups/${slug}`);
  return { ok: true };
}

export async function voteSuggy(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getUser();
  if (!user) return { error: "Please sign in." };
  const limited = await actionRateLimit("suggy.vote", user.id, {
    limit: 120,
    windowMs: 60_000,
  });
  if (limited) return { error: limited };
  const sb = await supabaseServer();

  const suggyId = String(formData.get("suggy_id") ?? "");
  const slug = String(formData.get("slug") ?? "");
  const up = formData.get("vote") === "up";
  const reason = String(formData.get("reason") ?? "").trim() || null;

  if (!up && !reason) return { error: "Reason required for a downvote." };

  const { error } = await sb
    .from("suggy_votes")
    .upsert({ suggy_id: suggyId, voter_id: user.id, up, reason });
  if (error) return { error: error.message };

  await sb.rpc("settle_suggy", { p_suggy: suggyId });
  updateTag(TAGS.suggy);
  revalidatePath(`/groups/${slug}`);
  revalidatePath("/suggy");
  return { ok: true };
}

export async function voteGlobalSuggy(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const user = await getUser();
  if (!user) return { error: "Please sign in to vote." };
  const limited = await actionRateLimit("suggy.vote.global", user.id, {
    limit: 120,
    windowMs: 60_000,
  });
  if (limited) return { error: limited };
  const sb = await supabaseServer();

  const suggyId = String(formData.get("suggy_id") ?? "");
  const up = formData.get("vote") === "up";

  const { error } = await sb
    .from("suggy_global_votes")
    .upsert({ suggy_id: suggyId, voter_id: user.id, up });
  if (error) return { error: error.message };

  updateTag(TAGS.suggy);
  revalidatePath("/suggy");
  return { ok: true };
}

/* ------------------------------------------------------------------------- */
/* Suggy showcase actions                                                     */
/* ------------------------------------------------------------------------- */

export type SuggyVoteResult = SuggyActionResult & {
  upvotes?: number;
  downvotes?: number;
  passRate?: number;
  passed?: boolean;
};

/**
 * A group member can still vote on a passed signal: vote, tap again to undo,
 * tap the other side to switch. Published rows cannot use the old RLS policies,
 * so the write goes through the service client after an explicit membership
 * check. Counts are re-read from the vote rows and returned to the caller.
 */
export async function setSuggyVote(input: {
  signalId: string;
  vote: "up" | "down" | null;
}): Promise<SuggyVoteResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in to vote." };

  const signalId = String(input.signalId ?? "");
  const vote = input.vote;
  if (!signalId) return { ok: false, error: "Missing signal." };
  if (vote !== "up" && vote !== "down" && vote !== null) {
    return { ok: false, error: "Unknown vote." };
  }

  const limited = await actionRateLimit("suggy.showcase.vote", user.id, {
    limit: 120,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = supabaseAdmin();
  const { data: signal } = await sb
    .from("suggies")
    .select("id,group_id,status,groups(name,slug)")
    .eq("id", signalId)
    .maybeSingle();

  if (!signal) return { ok: false, error: "Signal not found." };
  if (signal.status !== "published") {
    return { ok: false, error: "Only passed signals can be voted on here." };
  }

  const group = Array.isArray(signal.groups) ? signal.groups[0] : signal.groups;
  const { data: membership } = await sb
    .from("group_members")
    .select("user_id")
    .eq("group_id", signal.group_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership) {
    return { ok: false, error: "Join the group to vote on this signal." };
  }

  if (vote === null) {
    const { error } = await sb
      .from("suggy_votes")
      .delete()
      .eq("suggy_id", signalId)
      .eq("voter_id", user.id);
    if (error) return { ok: false, error: "Could not undo your vote." };
  } else {
    const { error } = await sb.from("suggy_votes").upsert(
      {
        suggy_id: signalId,
        voter_id: user.id,
        up: vote === "up",
      },
      { onConflict: "suggy_id,voter_id" }
    );
    if (error) return { ok: false, error: "Could not save your vote." };
  }

  const { data: votes, error: countError } = await sb
    .from("suggy_votes")
    .select("up")
    .eq("suggy_id", signalId);
  if (countError) return { ok: false, error: "Could not count the votes." };

  const rows = (votes ?? []) as { up: boolean }[];
  const upvotes = rows.filter((row) => row.up).length;
  const downvotes = rows.filter((row) => !row.up).length;

  // Keep the group page counters in step with the same rows.
  await sb
    .from("suggies")
    .update({ votes_yes: upvotes, votes_no: downvotes })
    .eq("id", signalId);

  revalidatePath("/suggy");
  revalidatePath("/home");
  if (group?.slug) revalidatePath(`/groups/${group.slug}`);

  return {
    ok: true,
    upvotes,
    downvotes,
    passRate: passRatePct(upvotes, downvotes),
    passed: isPassedSignal(upvotes, downvotes),
  };
}

export async function toggleSuggySave(input: {
  signalId: string;
  saved: boolean;
}): Promise<SuggyActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in to save signals." };

  const signalId = String(input.signalId ?? "");
  if (!signalId) return { ok: false, error: "Missing signal." };

  const limited = await actionRateLimit("suggy.showcase.save", user.id, {
    limit: 90,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const result = input.saved
    ? await sb
        .from("suggy_saves")
        .upsert(
          { suggy_id: signalId, user_id: user.id },
          { onConflict: "suggy_id,user_id" }
        )
    : await sb
        .from("suggy_saves")
        .delete()
        .eq("suggy_id", signalId)
        .eq("user_id", user.id);

  if (result.error) {
    if (isMissingTable(result.error)) {
      return { ok: false, error: "Saving is not available yet." };
    }
    return { ok: false, error: "Could not update your saved signals." };
  }

  revalidatePath("/suggy");
  return { ok: true };
}

export type SuggyCommentResult = SuggyActionResult & {
  comment?: { id: string; body: string; createdAt: string };
  saved?: boolean;
};

export async function addSuggyComment(input: {
  signalId: string;
  body: string;
}): Promise<SuggyCommentResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in to reply." };

  const signalId = String(input.signalId ?? "");
  const body = String(input.body ?? "").trim();
  if (!signalId) return { ok: false, error: "Missing signal." };
  if (!body) return { ok: false, error: "Write a reply first." };
  if (body.length > SUGGY_RULES.maxCommentLength) {
    return { ok: false, error: "That reply is too long." };
  }

  const limited = await actionRateLimit("suggy.showcase.comment", user.id, {
    limit: 30,
    windowMs: 5 * 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const { data: signal } = await sb
    .from("suggies")
    .select("id,status")
    .eq("id", signalId)
    .maybeSingle();
  if (!signal || signal.status !== "published") {
    return { ok: false, error: "Signal not found." };
  }

  const { data, error } = await sb
    .from("suggy_comments")
    .insert({ suggy_id: signalId, user_id: user.id, body })
    .select("id,body,created_at")
    .maybeSingle();

  if (error) {
    if (isMissingTable(error)) {
      return { ok: false, error: "Replies are not available yet." };
    }
    return { ok: false, error: "Could not post your reply." };
  }
  if (!data) return { ok: false, error: "Could not post your reply." };

  revalidatePath("/suggy");
  return {
    ok: true,
    comment: {
      id: data.id as string,
      body: data.body as string,
      createdAt: data.created_at as string,
    },
  };
}

export type SuggyViewResult = SuggyActionResult & { viewCount?: number };

export async function recordSuggyView(signalId: string): Promise<SuggyViewResult> {
  const user = await getUser();
  if (!user) return { ok: false };

  const limited = await actionRateLimit("suggy.showcase.view", user.id, {
    limit: 120,
    windowMs: 60_000,
  });
  if (limited) return { ok: false };

  const sb = supabaseAdmin();
  const { error } = await sb.rpc("increment_suggy_view", { p_suggy: signalId });
  if (error) return { ok: false };

  const { data } = await sb
    .from("suggies")
    .select("view_count")
    .eq("id", signalId)
    .maybeSingle();

  return { ok: true, viewCount: (data?.view_count as number | undefined) ?? undefined };
}

export type SuggyJoinResult = SuggyActionResult & { groupName?: string };

export async function joinSuggyGroup(groupId: string): Promise<SuggyJoinResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in to join a group." };
  if (!groupId) return { ok: false, error: "Missing group." };

  const limited = await actionRateLimit("suggy.showcase.join", user.id, {
    limit: 20,
    windowMs: 10 * 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const { data: group } = await sb
    .from("groups")
    .select("id,name,slug")
    .eq("id", groupId)
    .maybeSingle();
  if (!group) return { ok: false, error: "Group not found." };

  const { error } = await sb.from("group_members").insert({
    group_id: groupId,
    user_id: user.id,
    role: "member",
  });

  if (error && error.code !== "23505") {
    return { ok: false, error: "Could not join this group." };
  }

  revalidatePath("/suggy");
  revalidatePath(`/groups/${group.slug}`);
  return { ok: true, groupName: group.name as string };
}

export type SuggySuggestResult = SuggyActionResult & { groupName?: string };

/**
 * Members suggest a signal into their group. The row starts as `voting`, so it
 * cannot appear in the passed showcase until the backend settles it.
 */
export async function suggestSuggySignal(input: {
  groupId: string;
  title: string;
  body: string;
  hashtags: string;
  mediaPaths?: string[];
}): Promise<SuggySuggestResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in to suggest a signal." };

  const groupId = String(input.groupId ?? "");
  const title = String(input.title ?? "").trim();
  const body = String(input.body ?? "").trim();
  const hashtags = parseHashtags(String(input.hashtags ?? ""));
  const checkedMedia = validatePostMediaPaths(input.mediaPaths ?? [], user.id);
  if (!checkedMedia.ok) return { ok: false, error: checkedMedia.error };

  if (!groupId) return { ok: false, error: "Pick a group first." };
  if (!title) return { ok: false, error: "Add a title." };
  if (!body) return { ok: false, error: "Add the details." };
  if (body.length > SUGGY_RULES.maxBodyLength) {
    return { ok: false, error: "That signal is too long." };
  }

  const limited = await actionRateLimit("suggy.showcase.suggest", user.id, {
    limit: 10,
    windowMs: 60 * 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = supabaseAdmin();
  const { data: membership } = await sb
    .from("group_members")
    .select("group_id")
    .eq("group_id", groupId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!membership) {
    return { ok: false, error: "Join this group before you suggest a signal." };
  }

  const { data: group } = await sb
    .from("groups")
    .select("id,name,slug")
    .eq("id", groupId)
    .maybeSingle();
  if (!group) return { ok: false, error: "Group not found." };

  const payload = {
    group_id: groupId,
    title,
    description: body,
    hashtags: hashtags.length ? hashtags : null,
    status: "voting",
    media: checkedMedia.paths,
  };

  let result = await sb
    .from("suggies")
    .insert({ ...payload, author_id: user.id })
    .select("id")
    .maybeSingle();

  if (result.error && isMissingColumn(result.error)) {
    result = await sb.from("suggies").insert(payload).select("id").maybeSingle();
  }

  if (result.error) return { ok: false, error: "Could not send your signal." };

  return { ok: true, groupName: group.name as string };
}

export async function loadMoreSuggy(cursor: string | null): Promise<SuggyPage> {
  return listSuggyPage(cursor);
}
