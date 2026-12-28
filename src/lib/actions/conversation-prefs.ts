"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase-server";
import { actionRateLimit } from "@/lib/action-limit";
import type { ConversationPreference } from "@/lib/conversation-types";

export type ConversationPrefsResult =
  | { ok: true }
  | { ok: false; error: string };

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PREF_COLUMNS: Record<keyof ConversationPreference, string> = {
  pinned: "pinned",
  favorite: "favorite",
  archived: "archived",
  muted: "muted",
  markedUnread: "marked_unread",
};

function isMissingTable(error: { code?: string; message?: string } | null) {
  return (
    error?.code === "42P01" ||
    error?.code === "PGRST205" ||
    /conversation_preferences|user_blocks/.test(error?.message ?? "")
  );
}

export async function updateConversationPreference(
  conversationId: string,
  patch: Partial<ConversationPreference>
): Promise<ConversationPrefsResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!conversationId || !UUID_RE.test(conversationId)) {
    return { ok: false, error: "Conversation not found." };
  }
  const limited = await actionRateLimit("conversation.preference", user.id, {
    limit: 240,
    windowMs: 10 * 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const update: Record<string, boolean | string> = {
    updated_at: new Date().toISOString(),
  };
  for (const key of Object.keys(PREF_COLUMNS) as (keyof ConversationPreference)[]) {
    if (patch[key] !== undefined) update[PREF_COLUMNS[key]] = Boolean(patch[key]);
  }
  if (Object.keys(update).length === 1) return { ok: true };

  const sb = await supabaseServer();
  // RLS only returns the conversation row to a participant.
  const { data: conversation, error: readError } = await sb
    .from("conversations")
    .select("id")
    .eq("id", conversationId)
    .maybeSingle();
  if (readError || !conversation) {
    return { ok: false, error: "You do not have access to this conversation." };
  }

  const { error } = await sb.from("conversation_preferences").upsert(
    {
      conversation_id: conversationId,
      user_id: user.id,
      ...update,
    },
    { onConflict: "conversation_id,user_id" }
  );
  if (error) {
    if (isMissingTable(error)) {
      return { ok: false, error: "Conversation preferences are not available yet." };
    }
    return { ok: false, error: "Could not save conversation preference." };
  }
  revalidatePath("/messages");
  return { ok: true };
}

export async function toggleUserBlock(
  peerId: string,
  blocked: boolean
): Promise<{ ok: true; blocked: boolean } | { ok: false; error: string }> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!peerId || !UUID_RE.test(peerId) || peerId === user.id) {
    return { ok: false, error: "Member not found." };
  }
  const limited = await actionRateLimit("user.block", user.id, {
    limit: 60,
    windowMs: 10 * 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  if (blocked) {
    const { error } = await sb.from("user_blocks").insert({
      blocker_id: user.id,
      blocked_id: peerId,
    });
    if (error && error.code !== "23505") {
      return {
        ok: false,
        error: isMissingTable(error)
          ? "Blocking is not available yet."
          : "Could not block this member.",
      };
    }
  } else {
    const { error } = await sb
      .from("user_blocks")
      .delete()
      .eq("blocker_id", user.id)
      .eq("blocked_id", peerId);
    if (error) return { ok: false, error: "Could not unblock this member." };
  }
  revalidatePath("/messages");
  return { ok: true, blocked };
}
