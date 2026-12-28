import "server-only";

import { supabaseAdmin } from "@/lib/supabase-admin";
import type { ConversationPreference } from "@/lib/conversation-types";

export async function listConversationPreferences(
  userId: string
): Promise<Record<string, ConversationPreference>> {
  const { data } = await supabaseAdmin()
    .from("conversation_preferences")
    .select("conversation_id, pinned, favorite, archived, muted, marked_unread")
    .eq("user_id", userId);
  const out: Record<string, ConversationPreference> = {};
  for (const row of (data ?? []) as Record<string, unknown>[]) {
    const id = String(row.conversation_id ?? "");
    if (!id) continue;
    out[id] = {
      pinned: Boolean(row.pinned),
      favorite: Boolean(row.favorite),
      archived: Boolean(row.archived),
      muted: Boolean(row.muted),
      markedUnread: Boolean(row.marked_unread),
    };
  }
  return out;
}

export async function listBlockedPeerIds(userId: string): Promise<string[]> {
  const { data } = await supabaseAdmin()
    .from("user_blocks")
    .select("blocked_id")
    .eq("blocker_id", userId);
  return ((data ?? []) as { blocked_id?: string }[])
    .map((row) => String(row.blocked_id ?? ""))
    .filter(Boolean);
}
