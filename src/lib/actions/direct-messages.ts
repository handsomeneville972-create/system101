"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase-server";
import { actionRateLimit } from "@/lib/action-limit";
import {
  CHAT_MAX_BODY,
  CHAT_MAX_IMAGE_BYTES,
  isChatImageMime,
  type ChatImageMime,
} from "@/lib/chat";
import {
  directMessagesAfter,
  isMissingDirectMessagesError,
  signedAttachment,
  type DirectMessage,
} from "@/lib/data/direct-messages";

export type StartDirectResult =
  | { ok: true; conversationId: string; username: string | null }
  | { ok: false; error: string };

export type SendDirectResult =
  | { ok: true; message: DirectMessage }
  | { ok: false; error: string };

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function friendly(error: { code?: string; message?: string } | null): string {
  const text = error?.message ?? "";
  if (isMissingDirectMessagesError(error)) {
    return "Direct messages need the database update first.";
  }
  if (text.includes("too quickly")) {
    return "You’re sending messages too quickly. Try again in a moment.";
  }
  if (text.includes("messages_body_len")) {
    return `Messages are limited to ${CHAT_MAX_BODY.toLocaleString()} characters.`;
  }
  if (text.includes("messages_payload")) return "Write something or attach an image.";
  if (text.includes("row-level security") || text.includes("permission denied")) {
    return "You don’t have access to this conversation.";
  }
  return "Could not complete that. Try again.";
}

/** Open the pair's direct conversation, or create it on first use. */
export async function startDirectConversation(peerId: string): Promise<StartDirectResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!peerId || !UUID_RE.test(peerId)) return { ok: false, error: "Member not found." };
  if (peerId === user.id) return { ok: false, error: "That is you." };

  const limited = await actionRateLimit("dm.start", user.id, {
    limit: 30,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const { data, error } = await sb.rpc("get_or_create_direct_conversation", {
    p_peer: peerId,
  });

  if (error || typeof data !== "string") {
    console.error("startDirectConversation", error?.message);
    return { ok: false, error: friendly(error) };
  }

  const { data: profile } = await sb
    .from("profiles")
    .select("username")
    .eq("id", peerId)
    .maybeSingle();

  revalidatePath("/messages");
  return {
    ok: true,
    conversationId: data,
    username: (profile?.username as string | undefined) ?? null,
  };
}

export async function sendDirectMessage(input: {
  conversationId: string;
  body: string;
  attachment?: {
    path: string;
    mime: string;
    bytes: number;
    width: number | null;
    height: number | null;
  } | null;
}): Promise<SendDirectResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!input?.conversationId || !UUID_RE.test(input.conversationId)) {
    return { ok: false, error: "Conversation not found." };
  }

  const limited = await actionRateLimit("dm.send", user.id, {
    limit: 30,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const body = typeof input.body === "string" ? input.body.replace(/\r\n/g, "\n").trim() : "";
  if (body.length > CHAT_MAX_BODY) {
    return { ok: false, error: `Messages are limited to ${CHAT_MAX_BODY.toLocaleString()} characters.` };
  }

  const attachment = input.attachment ?? null;
  if (!body && !attachment) return { ok: false, error: "Write something or attach an image." };

  if (attachment) {
    if (
      typeof attachment.path !== "string" ||
      typeof attachment.mime !== "string" ||
      typeof attachment.bytes !== "number" ||
      !isChatImageMime(attachment.mime) ||
      !Number.isInteger(attachment.bytes) ||
      attachment.bytes <= 0 ||
      attachment.bytes > CHAT_MAX_IMAGE_BYTES
    ) {
      return { ok: false, error: "That attachment is not valid." };
    }

    const prefix = `${input.conversationId}/${user.id}/`;
    const filename = attachment.path.startsWith(prefix)
      ? attachment.path.slice(prefix.length)
      : "";
    if (
      !filename ||
      filename.length > 180 ||
      filename.includes("/") ||
      filename.includes("\\") ||
      filename.includes("..")
    ) {
      return { ok: false, error: "That attachment path is not allowed." };
    }
  }

  const sb = await supabaseServer();
  // The select policy returns the row only to a participant.
  const { data: conversation } = await sb
    .from("conversations")
    .select("id, kind")
    .eq("id", input.conversationId)
    .eq("kind", "direct")
    .maybeSingle();
  if (!conversation) return { ok: false, error: "You’re not part of this conversation." };

  const { data, error } = await sb
    .from("messages")
    .insert({
      conversation_id: input.conversationId,
      sender_id: user.id,
      body,
      attachment_path: attachment?.path ?? null,
      attachment_mime: (attachment?.mime as ChatImageMime | undefined) ?? null,
      attachment_bytes: attachment?.bytes ?? null,
      attachment_width: attachment?.width ?? null,
      attachment_height: attachment?.height ?? null,
    })
    .select(
      "id, conversation_id, sender_id, body, attachment_path, attachment_mime, attachment_width, attachment_height, created_at, edited_at, deleted_at"
    )
    .single();

  if (error || !data) {
    console.error("sendDirectMessage", error?.message);
    return { ok: false, error: friendly(error) };
  }

  revalidatePath("/messages");

  return {
    ok: true,
    message: {
      id: data.id as string,
      conversationId: data.conversation_id as string,
      senderId: data.sender_id as string,
      body: data.body as string,
      attachmentPath: (data.attachment_path as string | null) ?? null,
      attachmentUrl: data.attachment_path
        ? await signedAttachment(data.attachment_path as string)
        : null,
      attachmentMime: (data.attachment_mime as string | null) ?? null,
      attachmentWidth: (data.attachment_width as number | null) ?? null,
      attachmentHeight: (data.attachment_height as number | null) ?? null,
      createdAt: data.created_at as string,
      editedAt: (data.edited_at as string | null) ?? null,
      deletedAt: (data.deleted_at as string | null) ?? null,
    },
  };
}

export async function markDirectConversationRead(conversationId: string): Promise<void> {
  const user = await getUser();
  if (!user || !conversationId || !UUID_RE.test(conversationId)) return;
  const sb = await supabaseServer();
  await sb.rpc("mark_conversation_read", { p_conversation: conversationId });
}

export async function syncDirectMessages(
  conversationId: string,
  afterIso: string | null
): Promise<DirectMessage[]> {
  if (!conversationId || !UUID_RE.test(conversationId)) return [];
  return directMessagesAfter(conversationId, afterIso);
}
