"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { actionRateLimit } from "@/lib/action-limit";
import { isExternalAvatarUrl } from "@/lib/avatar-url";
import { isExternalChatMedia, isGiphyMediaUrl } from "@/lib/chat-media";
import { resolveStorageUrl } from "@/lib/media-signing";
import type { GiphyPickInput } from "@/lib/giphy-types";
import { CHAT_MAX_BODY, isChatImageMime } from "@/lib/chat";
import {
  directChatSnapshot,
  directMessagesAfter,
  directMessagesOlder,
  directThreadByUsername,
  isMissingDirectMessagesError,
  type DirectChatCursor,
  type DirectChatSnapshot,
  type DirectMessage,
} from "@/lib/data/direct-messages";
import type { ChatReplyPreview } from "@/lib/data/messages";
import { getParentAccessByRoom, roomVisibleToAccess } from "@/lib/data/chat-rooms";
import { attachmentMaxMb, getViewerEntitlements } from "@/lib/entitlements";

export type StartDirectResult =
  | { ok: true; conversationId: string; username: string | null }
  | { ok: false; error: string };

export type DirectAttachmentInput = {
  kind?: "image" | "gif" | "pdf";
  path: string;
  mime: string;
  bytes: number;
  width: number | null;
  height: number | null;
  filename?: string | null;
};

export type SendDirectMessageInput = {
  conversationId: string;
  /** Active chat room; Main is used when omitted. */
  roomId?: string | null;
  body: string;
  replyToId?: string | null;
  attachment?: DirectAttachmentInput | null;
  /** A GIF or sticker chosen in the GIPHY picker. Nothing is uploaded. */
  giphy?: GiphyPickInput | null;
};

/** Nominal byte value: GIPHY does not report a file size and Storage is not used. */
const GIPHY_NOMINAL_BYTES = 1024;

export type SendDirectResult =
  | { ok: true; message: DirectMessage }
  | { ok: false; error: string };

export type LoadOlderDirectMessagesResult =
  | { ok: true; messages: DirectMessage[]; hasMore: boolean }
  | { ok: false; error: string };

export type RefreshDirectChatResult =
  | ({ ok: true } & DirectChatSnapshot)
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
  if (/cannot message this member/i.test(text)) return "You cannot message this member.";
  if (/room is paused/i.test(text)) return "This room is paused. Resume it before sending.";
  if (/room was deleted/i.test(text)) return "This room was deleted.";
  if (/room is not available|room not found/i.test(text)) return "That room is not available.";
  if (text.includes("messages_body_len")) {
    return `Messages are limited to ${CHAT_MAX_BODY.toLocaleString()} characters.`;
  }
  if (text.includes("messages_payload")) return "Write something or attach a file.";
  if (text.includes("reply target")) return "That message is not available to reply to.";
  if (text.includes("row-level security") || text.includes("permission denied")) {
    return "You don’t have access to this conversation.";
  }
  return "Could not complete that. Try again.";
}

function isMissingColumn(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    /column .* does not exist/i.test(error.message ?? "") ||
    /could not find the '[a-z_]+' column/i.test(error.message ?? "")
  );
}

type CheckedAttachment =
  | {
      ok: true;
      kind: "image" | "gif" | "pdf";
      mime: string;
      meta: Record<string, unknown>;
    }
  | { ok: false; error: string };

function checkAttachment(
  attachment: DirectAttachmentInput,
  conversationId: string,
  userId: string,
  maxMb: number,
): CheckedAttachment {
  const maxBytes = maxMb * 1024 * 1024;
  if (
    typeof attachment !== "object" ||
    typeof attachment.path !== "string" ||
    typeof attachment.mime !== "string" ||
    typeof attachment.bytes !== "number"
  ) {
    return { ok: false, error: "That attachment is not valid." };
  }

  const kind: "image" | "gif" | "pdf" =
    attachment.kind ??
    (attachment.mime === "application/pdf"
      ? "pdf"
      : attachment.mime === "image/gif"
        ? "gif"
        : "image");

  if (kind === "pdf") {
    if (attachment.mime !== "application/pdf") {
      return { ok: false, error: "Only PDF files are supported." };
    }
    if (
      !Number.isInteger(attachment.bytes) ||
      attachment.bytes <= 0 ||
      attachment.bytes > maxBytes
    ) {
      return { ok: false, error: `Attachments must be ${maxMb} MB or smaller.` };
    }
  } else if (kind === "gif") {
    if (attachment.mime !== "image/gif") {
      return { ok: false, error: "That attachment is not valid." };
    }
    if (
      !Number.isInteger(attachment.bytes) ||
      attachment.bytes <= 0 ||
      attachment.bytes > maxBytes
    ) {
      return { ok: false, error: `Attachments must be ${maxMb} MB or smaller.` };
    }
    for (const side of [attachment.width, attachment.height]) {
      if (side !== null && (!Number.isInteger(side) || side <= 0 || side > 20_000)) {
        return { ok: false, error: "That image is too large." };
      }
    }
  } else {
    if (!isChatImageMime(attachment.mime)) {
      return { ok: false, error: "Only JPEG, PNG, WebP, or GIF images are supported." };
    }
    if (attachment.mime === "image/gif") {
      return { ok: false, error: "That attachment is not valid." };
    }
    if (
      !Number.isInteger(attachment.bytes) ||
      attachment.bytes <= 0 ||
      attachment.bytes > maxBytes
    ) {
      return { ok: false, error: `Attachments must be ${maxMb} MB or smaller.` };
    }
    for (const side of [attachment.width, attachment.height]) {
      if (side !== null && (!Number.isInteger(side) || side <= 0 || side > 20_000)) {
        return { ok: false, error: "That image is too large." };
      }
    }
  }

  const prefix = `${conversationId}/${userId}/`;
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
  const extension =
    attachment.mime === "image/jpeg"
      ? "jpg"
      : attachment.mime === "application/pdf"
        ? "pdf"
        : attachment.mime.split("/")[1];
  if (!filename.toLowerCase().endsWith(`.${extension}`)) {
    return { ok: false, error: "That attachment path is not allowed." };
  }

  const meta: Record<string, unknown> = {};
  if (attachment.filename?.trim()) {
    meta.filename = attachment.filename.trim().slice(0, 180);
  }
  return { ok: true, kind, mime: attachment.mime, meta };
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

export type OpenDirectThreadResult =
  | {
      ok: true;
      thread: Extract<
        Awaited<ReturnType<typeof directThreadByUsername>>,
        { status: "ok" }
      >;
    }
  | { ok: false; error: string };

/**
 * Open (or lazily create) a real direct conversation from the Messages profile
 * picker and return its persisted thread for the inline chat panel.
 */
export async function openDirectThreadAction(
  peerId: string,
  roomId?: string | null,
): Promise<OpenDirectThreadResult> {
  const started = await startDirectConversation(peerId);
  if (!started.ok) return started;
  if (!started.username) {
    return { ok: false, error: "This member has no username yet." };
  }
  const thread = await directThreadByUsername(started.username, roomId ?? null);
  if (thread.status === "not_found") {
    return { ok: false, error: "Member not found." };
  }
  if (thread.status === "self") {
    return { ok: false, error: "That is you." };
  }
  return { ok: true, thread };
}

export async function sendDirectMessage(
  input: SendDirectMessageInput
): Promise<SendDirectResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!input || typeof input !== "object") {
    return { ok: false, error: "Could not send your message. Try again." };
  }
  if (!input.conversationId || !UUID_RE.test(input.conversationId)) {
    return { ok: false, error: "Conversation not found." };
  }

  const limited = await actionRateLimit("dm.send", user.id, {
    limit: 30,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const body =
    typeof input.body === "string"
      ? input.body.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim()
      : "";
  if (body.length > CHAT_MAX_BODY) {
    return { ok: false, error: `Messages are limited to ${CHAT_MAX_BODY.toLocaleString()} characters.` };
  }

  const attachment = input.attachment ?? null;
  const giphy = input.giphy ?? null;
  if (!body && !attachment && !giphy) {
    return { ok: false, error: "Write something or attach a file." };
  }
  if (giphy && (!giphy.id || !isGiphyMediaUrl(giphy.url))) {
    return { ok: false, error: "That GIF is not valid." };
  }

  let checked: Extract<CheckedAttachment, { ok: true }> | null = null;
  if (attachment && !giphy) {
    const entitlements = await getViewerEntitlements(user.id);
    const result = checkAttachment(
      attachment,
      input.conversationId,
      user.id,
      attachmentMaxMb(entitlements),
    );
    if (!result.ok) return { ok: false, error: result.error };
    checked = result;
  }

  const sb = await supabaseServer();
  // The select policy returns the row only to a participant.
  const { data: conversation } = await sb
    .from("conversations")
    .select("id, kind, direct_a, direct_b")
    .eq("id", input.conversationId)
    .eq("kind", "direct")
    .maybeSingle();
  if (!conversation) return { ok: false, error: "You are not part of this conversation." };
  {
    const direct = conversation as {
      direct_a?: string | null;
      direct_b?: string | null;
    };
    const peerId =
      direct.direct_a === user.id ? direct.direct_b : direct.direct_a;
    if (peerId) {
      const { data: blockRows } = await supabaseAdmin()
        .from("user_blocks")
        .select("blocker_id")
        .or(
          `and(blocker_id.eq.${user.id},blocked_id.eq.${peerId}),and(blocker_id.eq.${peerId},blocked_id.eq.${user.id})`
        )
        .limit(1);
      if (blockRows && blockRows.length > 0) {
        return { ok: false, error: "You cannot message this member." };
      }
    }
  }

  let roomId: string | null = null;
  if (input.roomId) {
    if (!UUID_RE.test(input.roomId)) return { ok: false, error: "Room not found." };
    const found = await getParentAccessByRoom(input.roomId, user.id);
    if (
      !found ||
      found.room.parent_type !== "conversation" ||
      found.room.parent_id !== input.conversationId ||
      !roomVisibleToAccess(found.room, found.access)
    ) {
      return { ok: false, error: "That room is not available." };
    }
    if (found.room.status === "paused") {
      return { ok: false, error: "This room is paused. Resume it before sending." };
    }
    if (found.room.status !== "active") return { ok: false, error: "This room was deleted." };
    roomId = found.room.id;
  }

  let replyToId: string | null = null;
  let replyTarget: {
    id: string;
    sender_id: string;
    body: string;
    attachment_path: string | null;
    attachment_mime: string | null;
  } | null = null;

  if (input.replyToId) {
    if (typeof input.replyToId !== "string" || !UUID_RE.test(input.replyToId)) {
      return { ok: false, error: "That message is not available to reply to." };
    }
    const { data: target } = await sb
      .from("messages")
      .select("id, conversation_id, sender_id, body, attachment_path, attachment_mime, deleted_at")
      .eq("id", input.replyToId)
      .maybeSingle();
    if (!target || target.conversation_id !== input.conversationId || target.deleted_at) {
      return { ok: false, error: "That message is not available to reply to." };
    }
    replyToId = target.id as string;
    replyTarget = {
      id: target.id as string,
      sender_id: target.sender_id as string,
      body: target.body as string,
      attachment_path: (target.attachment_path as string | null) ?? null,
      attachment_mime: (target.attachment_mime as string | null) ?? null,
    };
  }

  const kind = giphy ? "gif" : (checked?.kind ?? "text");
  const meta = giphy
    ? { giphy: { provider: "giphy", id: giphy.id, surface: giphy.surface } }
    : (checked?.meta ?? {});
  const baseRow: Record<string, unknown> = {
    conversation_id: input.conversationId,
    ...(roomId ? { room_id: roomId } : {}),
    sender_id: user.id,
    body,
    reply_to_id: replyToId,
    attachment_path: giphy?.url ?? attachment?.path ?? null,
    attachment_mime: giphy
      ? giphy.url.toLowerCase().includes(".webp")
        ? "image/webp"
        : "image/gif"
      : attachment
        ? (checked?.mime ?? attachment.mime)
        : null,
    attachment_bytes: giphy ? GIPHY_NOMINAL_BYTES : (attachment?.bytes ?? null),
    attachment_width:
      giphy || kind !== "pdf" ? (giphy?.width ?? attachment?.width ?? null) : null,
    attachment_height:
      giphy || kind !== "pdf" ? (giphy?.height ?? attachment?.height ?? null) : null,
  };

  const extendedColumns =
    "id, conversation_id, room_id, sender_id, body, attachment_path, attachment_mime, attachment_bytes, attachment_width, attachment_height, deleted_at, created_at, reply_to_id, edited_at, pinned_at, pinned_by, kind, meta";
  const baseColumns =
    "id, conversation_id, room_id, sender_id, body, attachment_path, attachment_mime, attachment_bytes, attachment_width, attachment_height, deleted_at, created_at, reply_to_id, edited_at, pinned_at, pinned_by";

  let insertResult = await sb
    .from("messages")
    .insert({ ...baseRow, kind, meta })
    .select(extendedColumns)
    .single();
  let storedKind: string = kind;
  let storedMeta: Record<string, unknown> = meta;

  if (insertResult.error && isMissingColumn(insertResult.error)) {
    if (kind === "pdf") {
      return {
        ok: false,
        error: "PDF sharing needs the database update. Try again once it is applied.",
      };
    }
    insertResult = await sb
      .from("messages")
      .insert(baseRow)
      .select(baseColumns)
      .single();
    storedKind =
      kind === "gif" || attachment?.mime === "image/gif"
        ? "gif"
        : attachment
          ? "image"
          : "text";
    storedMeta = {};
  }

  if (insertResult.error || !insertResult.data) {
    console.error("sendDirectMessage", insertResult.error?.message);
    return { ok: false, error: friendly(insertResult.error) };
  }

  const row = insertResult.data as Record<string, unknown>;
  const admin = supabaseAdmin();
  const [profileResult, replyProfileResult] = await Promise.all([
    sb
      .from("profiles")
      .select("display_name, username, avatar_url")
      .eq("id", user.id)
      .maybeSingle(),
    replyTarget
      ? sb
          .from("profiles")
          .select("display_name, username")
          .eq("id", replyTarget.sender_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const profile = profileResult.data as
    | { display_name: string | null; username: string | null; avatar_url: string | null }
    | null;
  const senderName =
    profile?.display_name?.trim() || profile?.username || "You";
  const avatarPath = profile?.avatar_url ?? null;
  const externalAvatar = isExternalAvatarUrl(avatarPath) ? avatarPath : null;

  const [attachmentSigned, avatarSigned] = await Promise.all([
    row.attachment_path && !isExternalChatMedia(row.attachment_path as string)
      ? admin.storage.from("chat").createSignedUrl(row.attachment_path as string, 3600)
      : Promise.resolve({ data: isExternalChatMedia(row.attachment_path as string) ? { signedUrl: row.attachment_path as string } : null }),
    avatarPath && !externalAvatar
      ? resolveStorageUrl("avatars", avatarPath).then((url) => ({
          data: url ? { signedUrl: url } : null,
        }))
      : Promise.resolve({ data: null }),
  ]);

  const replyProfile = replyProfileResult.data as
    | { display_name: string | null; username: string | null }
    | null;
  const replyTo: ChatReplyPreview | null = replyTarget
    ? {
        id: replyTarget.id,
        senderName:
          replyTarget.sender_id === user.id
            ? senderName
            : replyProfile?.display_name?.trim() ||
              replyProfile?.username ||
              "Member",
        body: replyTarget.body,
        hasImage: !!replyTarget.attachment_path,
        deleted: false,
        mediaMime: replyTarget.attachment_mime,
      }
    : null;

  const typedKind = storedKind as DirectMessage["kind"];
  const typedMeta =
    row.meta && typeof row.meta === "object" && !Array.isArray(row.meta)
      ? (row.meta as Record<string, unknown>)
      : storedMeta;

  revalidatePath("/messages");

  return {
    ok: true,
    message: {
      id: row.id as string,
      conversationId: row.conversation_id as string,
      senderId: row.sender_id as string,
      senderName,
      senderAvatarUrl: externalAvatar ?? avatarSigned.data?.signedUrl ?? null,
      body: row.body as string,
      attachmentPath: (row.attachment_path as string | null) ?? null,
      attachmentUrl: attachmentSigned.data?.signedUrl ?? null,
      attachmentMime: (row.attachment_mime as string | null) ?? null,
      attachmentWidth: (row.attachment_width as number | null) ?? null,
      attachmentHeight: (row.attachment_height as number | null) ?? null,
      attachmentBytes: (row.attachment_bytes as number | null) ?? null,
      createdAt: row.created_at as string,
      deletedAt: (row.deleted_at as string | null) ?? null,
      editedAt: (row.edited_at as string | null) ?? null,
      pinnedAt: (row.pinned_at as string | null) ?? null,
      pinnedBy: (row.pinned_by as string | null) ?? null,
      replyToId: (row.reply_to_id as string | null) ?? null,
      replyTo,
      reactions: [],
      canEdit: typedKind === "text",
      canDelete: true,
      kind: typedKind,
      meta: typedMeta,
      roomId: (row.room_id as string | null) ?? roomId,
    },
  };
}

export async function markDirectConversationRead(
  conversationId: string,
  roomId?: string | null,
): Promise<void> {
  const user = await getUser();
  if (!user || !conversationId || !UUID_RE.test(conversationId)) return;
  const sb = await supabaseServer();
  if (roomId && UUID_RE.test(roomId)) {
    await sb.rpc("mark_chat_room_read", { p_room: roomId });
  } else {
    await sb.rpc("mark_conversation_read", { p_conversation: conversationId });
  }
}

export async function syncDirectMessages(
  conversationId: string,
  afterIso: string | null,
  roomId?: string | null,
): Promise<DirectMessage[]> {
  if (!conversationId || !UUID_RE.test(conversationId)) return [];
  return directMessagesAfter(conversationId, afterIso, roomId);
}

/** Recent page, pins and peer read cursor for reconnect reconciliation. */
export async function refreshDirectChat(
  conversationId: string,
  roomId?: string | null,
): Promise<RefreshDirectChatResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!conversationId || !UUID_RE.test(conversationId)) {
    return { ok: false, error: "Conversation not found." };
  }
  try {
    const snapshot = await directChatSnapshot(conversationId, roomId);
    if (!snapshot) return { ok: false, error: "You’re not part of this conversation." };
    return { ok: true, ...snapshot };
  } catch (cause) {
    console.error("refreshDirectChat", cause);
    return { ok: false, error: "Could not refresh this conversation." };
  }
}

export async function loadOlderDirectMessagesAction(
  conversationId: string,
  cursor: DirectChatCursor,
  roomId?: string | null,
): Promise<LoadOlderDirectMessagesResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  try {
    const data = await directMessagesOlder(conversationId, cursor, roomId);
    return { ok: true, ...data };
  } catch (cause) {
    console.error("loadOlderDirectMessagesAction", cause);
    return { ok: false, error: "Could not load older messages." };
  }
}
