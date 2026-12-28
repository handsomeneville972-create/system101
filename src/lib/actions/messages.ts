"use server";

import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getUser } from "@/lib/auth";
import { actionRateLimit } from "@/lib/action-limit";
import { CHAT_MAX_BODY } from "@/lib/chat";

export type DeleteChatMessageResult = { ok: true } | { ok: false; error: string };
export type EditChatMessageResult =
  | { ok: true; editedAt: string }
  | { ok: false; error: string };
export type PinChatMessageResult =
  | { ok: true; pinnedAt: string | null }
  | { ok: false; error: string };
export type ToggleChatReactionResult =
  | { ok: true; added: boolean }
  | { ok: false; error: string };

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function friendlyEditError(message: string | undefined): string {
  const text = message ?? "";
  if (/room is paused/i.test(text)) return "This room is paused. Resume it before editing.";
  if (text.includes("own messages")) return "You can only edit your own messages.";
  if (text.includes("removed")) return "This message was removed.";
  if (text.includes("not found")) return "Message not found.";
  if (text.includes("limited")) return `Messages are limited to ${CHAT_MAX_BODY.toLocaleString()} characters.`;
  if (text.includes("Write something")) return "Write something before saving.";
  return "Could not save your edit. Try again.";
}

function friendlyPinError(message: string | undefined): string {
  const text = message ?? "";
  if (text.includes("Only the group leader")) return "Only the group leader can pin messages.";
  if (text.includes("removed")) return "This message was removed.";
  if (text.includes("not found")) return "Message not found.";
  return "Could not update the pin. Try again.";
}

function friendlyReactionError(message: string | undefined): string {
  const text = message ?? "";
  if (/room is paused/i.test(text)) return "This room is paused. Reactions are off until it resumes.";
  if (text.includes("not a member")) return "You’re not a member of this chat.";
  if (text.includes("not found") || text.includes("removed")) return "Message not found.";
  return "Could not update that reaction. Try again.";
}

async function conversationIdFor(
  sb: Awaited<ReturnType<typeof supabaseServer>>,
  slug: string
): Promise<string | null> {
  const { data: group } = await sb
    .from("groups")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (!group) return null;

  // Members-only select; a non-member gets no row.
  const { data: conversation } = await sb
    .from("conversations")
    .select("id")
    .eq("group_id", group.id)
    .maybeSingle();
  return (conversation?.id as string | undefined) ?? null;
}

export async function editChatMessage(
  messageId: string,
  body: string
): Promise<EditChatMessageResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!messageId || typeof messageId !== "string" || !UUID_RE.test(messageId)) {
    return { ok: false, error: "Message not found." };
  }

  const limited = await actionRateLimit("messages.edit", user.id, {
    limit: 60,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const next = typeof body === "string" ? body.replace(/\r\n/g, "\n").trim() : "";
  if (!next) return { ok: false, error: "Write something before saving." };
  if (next.length > CHAT_MAX_BODY) {
    return { ok: false, error: `Messages are limited to ${CHAT_MAX_BODY.toLocaleString()} characters.` };
  }

  const sb = await supabaseServer();
  const { data: target } = await sb
    .from("messages")
    .select("sender_id, created_at")
    .eq("id", messageId)
    .maybeSingle();
  if (!target) return { ok: false, error: "Message not found." };
  if (target.sender_id !== user.id) {
    return { ok: false, error: "You can only edit your own messages." };
  }
  const windowRaw = Number(process.env.CHAT_EDIT_WINDOW_MINUTES ?? 15);
  const windowMinutes = Number.isFinite(windowRaw)
    ? Math.min(15, Math.max(1, Math.round(windowRaw)))
    : 15;
  if (
    target.created_at &&
    Date.now() - Date.parse(String(target.created_at)) > windowMinutes * 60_000
  ) {
    return {
      ok: false,
      error: `Messages can only be edited within ${windowMinutes} minutes.`,
    };
  }
  const { data, error } = await sb.rpc("edit_message", {
    p_message: messageId,
    p_body: next,
  });

  if (error) {
    console.error("editChatMessage", error);
    return { ok: false, error: friendlyEditError(error.message) };
  }

  revalidatePath("/messages");
  return {
    ok: true,
    editedAt: typeof data === "string" ? data : new Date().toISOString(),
  };
}

export async function pinChatMessage(
  messageId: string,
  pinned: boolean
): Promise<PinChatMessageResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!messageId || typeof messageId !== "string" || !UUID_RE.test(messageId)) {
    return { ok: false, error: "Message not found." };
  }

  const limited = await actionRateLimit("messages.pin", user.id, {
    limit: 60,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const { data, error } = await sb.rpc("pin_message", {
    p_message: messageId,
    p_pinned: !!pinned,
  });

  if (error) {
    console.error("pinChatMessage", error);
    return { ok: false, error: friendlyPinError(error.message) };
  }

  revalidatePath("/messages");
  return {
    ok: true,
    pinnedAt: typeof data === "string" ? data : null,
  };
}

export async function toggleChatReaction(
  messageId: string,
  emoji: string
): Promise<ToggleChatReactionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!messageId || typeof messageId !== "string" || !UUID_RE.test(messageId)) {
    return { ok: false, error: "Message not found." };
  }
  if (typeof emoji !== "string" || !emoji || emoji.length > 16) {
    return { ok: false, error: "That reaction is not valid." };
  }

  const limited = await actionRateLimit("messages.react", user.id, {
    limit: 120,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  let { data, error } = await sb.rpc("set_message_reaction", {
    p_message: messageId,
    p_emoji: emoji,
  });

  // Older databases only have the toggle RPC; fall back without breaking
  // reaction delivery. New databases atomically replace the user's reaction.
  if (
    error &&
    (error.code === "PGRST202" ||
      error.code === "42883" ||
      /set_message_reaction/.test(error.message ?? ""))
  ) {
    const fallback = await sb.rpc("toggle_message_reaction", {
      p_message: messageId,
      p_emoji: emoji,
    });
    data = fallback.data;
    error = fallback.error;
  }

  if (error) {
    console.error("toggleChatReaction", error);
    return { ok: false, error: friendlyReactionError(error.message) };
  }

  return { ok: true, added: data === true };
}

export async function deleteChatMessage(messageId: string): Promise<DeleteChatMessageResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!messageId || typeof messageId !== "string") return { ok: false, error: "Message not found." };

  const limited = await actionRateLimit("messages.delete", user.id, {
    limit: 60,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const { data: target, error: targetError } = await sb
    .from("messages")
    .select("sender_id")
    .eq("id", messageId)
    .maybeSingle();
  if (targetError) {
    return { ok: false, error: "Could not delete this message." };
  }
  if (!target) {
    return { ok: false, error: "Message not found." };
  }
  if (target.sender_id !== user.id) {
    return { ok: false, error: "You can only delete your own messages." };
  }
  const { data, error } = await sb.rpc("delete_message", { p_message: messageId });
  if (error) {
    const text = error.message ?? "";
    if (text.includes("cannot remove")) return { ok: false, error: "You cannot remove this message." };
    if (text.includes("not a member")) return { ok: false, error: "You’re not a member of this chat." };
    return { ok: false, error: "Could not delete this message." };
  }

  if (typeof data === "string" && data) {
    // Best effort: the message is already hidden even if storage cleanup fails.
    await supabaseAdmin().storage.from("chat").remove([data]);
  }

  revalidatePath("/messages");
  return { ok: true };
}

export async function markConversationRead(slug: string): Promise<void> {
  const user = await getUser();
  if (!user || !slug) return;

  const sb = await supabaseServer();
  const conversationId = await conversationIdFor(sb, slug);
  if (!conversationId) return;

  await sb.rpc("mark_conversation_read", { p_conversation: conversationId });
}

export async function refreshMessageBadge(): Promise<number> {
  const user = await getUser();
  if (!user) return 0;

  const sb = await supabaseServer();
  const { data } = await sb.rpc("unread_message_count");
  return typeof data === "number" ? data : 0;
}
