"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { actionRateLimit } from "@/lib/action-limit";
import { isExternalAvatarUrl } from "@/lib/avatar-url";
import { isExternalChatMedia, isGiphyMediaUrl } from "@/lib/chat-media";
import { resolveStorageUrl } from "@/lib/media-signing";
import { validatePostMediaPaths } from "@/lib/post-media";
import type { GiphyPickInput } from "@/lib/giphy-types";
import { CHAT_MAX_BODY, isChatImageMime, type ChatImageMime } from "@/lib/chat";
import { SUGGY_RULES } from "@/lib/suggy";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabaseServer } from "@/lib/supabase-server";
import {
  groupChatData,
  groupChatOlder,
  groupChatSync,
  groupChatShelf,
  loadGroupShelfChoices,
  type GroupChatCursor,
  type GroupChatData,
  type GroupChatMessage,
  type GroupChatSignal,
  type GroupSignalStatus,
  type GroupShelfBook,
} from "@/lib/data/group-chat";
import type { ChatReplyPreview } from "@/lib/data/messages";
import { getParentAccessByRoom, roomVisibleToAccess } from "@/lib/data/chat-rooms";
import { attachmentMaxMb, getViewerEntitlements } from "@/lib/entitlements";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type DbError = { code?: string; message?: string } | null;

function isMissingColumn(error: DbError): boolean {
  if (!error) return false;
  return (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    /column .* does not exist/i.test(error.message ?? "")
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

function isMissingFunction(error: DbError): boolean {
  if (!error) return false;
  return (
    error.code === "42883" ||
    error.code === "PGRST202" ||
    /could not find the function/i.test(error.message ?? "") ||
    /function .* does not exist/i.test(error.message ?? "")
  );
}

function cleanError(error: DbError, fallback: string): string {
  const text = error?.message ?? "";
  if (!text) return fallback;
  if (/failed to fetch|networkerror|load failed/i.test(text)) return fallback;
  // Database exceptions raised by our RPCs use P0001 with copy written for people.
  if (error?.code === "P0001") {
    if (/duplicate key|violates/i.test(text)) return fallback;
    return text.replace(/^.*?:\s*/, "") || fallback;
  }
  return fallback;
}

function slugPath(slug: string) {
  return `/messages/${encodeURIComponent(slug)}`;
}

type Access = {
  userId: string;
  userName: string;
  groupId: string;
  groupName: string;
  conversationId: string;
};

async function memberAccess(
  slug: string
): Promise<{ ok: true; access: Access } | { ok: false; error: string }> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!slug) return { ok: false, error: "Chat not found." };

  const sb = await supabaseServer();
  const { data: group } = await sb
    .from("groups")
    .select("id, name")
    .eq("slug", slug)
    .maybeSingle();
  if (!group) return { ok: false, error: "Group not found." };

  const { data: membership } = await sb
    .from("group_members")
    .select("user_id")
    .eq("group_id", group.id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!membership) return { ok: false, error: "You are not a member of this group." };

  const { data: conversation } = await sb
    .from("conversations")
    .select("id")
    .eq("group_id", group.id)
    .maybeSingle();
  if (!conversation) return { ok: false, error: "Chat not found." };

  const { data: profile } = await sb
    .from("profiles")
    .select("display_name, username")
    .eq("id", user.id)
    .maybeSingle();

  return {
    ok: true,
    access: {
      userId: user.id,
      userName: profile?.display_name || profile?.username || "Member",
      groupId: group.id,
      groupName: group.name,
      conversationId: conversation.id as string,
    },
  };
}

/* ---------------------------------------------------------------------- */
/* Sending messages                                                        */
/* ---------------------------------------------------------------------- */

export type GroupAttachmentInput = {
  kind: "image" | "gif" | "pdf";
  path: string;
  mime: string;
  bytes: number;
  width: number | null;
  height: number | null;
  filename?: string | null;
};

export type SendGroupMessageInput = {
  slug: string;
  /** Active chat room; Main is used when omitted. */
  roomId?: string | null;
  body: string;
  replyToId?: string | null;
  attachment?: GroupAttachmentInput | null;
  /** A GIF or sticker chosen in the GIPHY picker. Nothing is uploaded. */
  giphy?: GiphyPickInput | null;
};

/** Nominal byte value: GIPHY does not report a file size and Storage is not used. */
const GIPHY_NOMINAL_BYTES = 1024;

export type SendGroupMessageResult =
  | { ok: true; message: GroupChatMessage }
  | { ok: false; error: string };

function checkAttachment(
  attachment: GroupAttachmentInput,
  conversationId: string,
  userId: string,
  allowPdf: boolean,
  maxMb: number,
): string | null {
  const maxBytes = maxMb * 1024 * 1024;
  if (
    typeof attachment !== "object" ||
    typeof attachment.path !== "string" ||
    typeof attachment.mime !== "string" ||
    typeof attachment.bytes !== "number"
  ) {
    return "That attachment is not valid.";
  }
  if (attachment.kind === "pdf") {
    if (!allowPdf) return "PDF sharing needs the database update.";
    if (attachment.mime !== "application/pdf") return "Only PDF files are supported.";
    if (
      !Number.isInteger(attachment.bytes) ||
      attachment.bytes <= 0 ||
      attachment.bytes > maxBytes
    ) {
      return `Attachments must be ${maxMb} MB or smaller.`;
    }
  } else {
    if (!isChatImageMime(attachment.mime)) {
      return "Only JPEG, PNG, WebP, or GIF images are supported.";
    }
    const gif = attachment.mime === "image/gif";
    if ((attachment.kind === "gif") !== gif) {
      return "That attachment is not valid.";
    }
    if (
      !Number.isInteger(attachment.bytes) ||
      attachment.bytes <= 0 ||
      attachment.bytes > maxBytes
    ) {
      return `Attachments must be ${maxMb} MB or smaller.`;
    }
    for (const side of [attachment.width, attachment.height]) {
      if (side !== null && (!Number.isInteger(side) || side <= 0 || side > 20_000)) {
        return "That image is too large.";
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
    return "That attachment path is not allowed.";
  }
  const extension =
    attachment.mime === "image/jpeg"
      ? "jpg"
      : attachment.mime === "application/pdf"
        ? "pdf"
        : attachment.mime.split("/")[1];
  if (!filename.toLowerCase().endsWith(`.${extension}`)) {
    return "That attachment path is not allowed.";
  }
  return null;
}

export async function sendGroupMessage(
  input: SendGroupMessageInput
): Promise<SendGroupMessageResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!input || typeof input.slug !== "string" || typeof input.body !== "string") {
    return { ok: false, error: "Could not send your message. Try again." };
  }

  const limited = await actionRateLimit("messages.send", user.id, {
    limit: 30,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const body = input.body.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (body.length > CHAT_MAX_BODY) {
    return {
      ok: false,
      error: `Messages are limited to ${CHAT_MAX_BODY.toLocaleString()} characters.`,
    };
  }

  const attachment = input.attachment ?? null;
  const giphy = input.giphy ?? null;
  if (!body && !attachment && !giphy) {
    return { ok: false, error: "Write something or attach a file." };
  }
  if (giphy && (!giphy.id || !isGiphyMediaUrl(giphy.url))) {
    return { ok: false, error: "That GIF is not valid." };
  }

  const accessResult = await memberAccess(input.slug);
  if (!accessResult.ok) return { ok: false, error: accessResult.error };
  const access = accessResult.access;
  const sb = await supabaseServer();

  let roomId: string | null = null;
  if (input.roomId) {
    if (!UUID_RE.test(input.roomId)) return { ok: false, error: "Room not found." };
    const found = await getParentAccessByRoom(input.roomId, user.id);
    if (
      !found ||
      found.room.parent_type !== "group" ||
      found.room.parent_id !== access.groupId ||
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

  let kind: GroupChatMessage["kind"] = "text";
  let meta: Record<string, unknown> = {};
  if (giphy) {
    kind = "gif";
    meta = { giphy: { provider: "giphy", id: giphy.id, surface: giphy.surface } };
  } else if (attachment) {
    // PDF and GIF need the typed-message migration; retry without kind if it
    // has not been applied and the base schema can carry the upload.
    let allowPdf = true;
    const { error: kindProbe } = await sb
      .from("messages")
      .select("kind")
      .limit(1);
    if (kindProbe && isMissingColumn(kindProbe)) allowPdf = false;
    const entitlements = await getViewerEntitlements(user.id);
    const attachmentError = checkAttachment(
      attachment,
      access.conversationId,
      user.id,
      allowPdf,
      attachmentMaxMb(entitlements),
    );
    if (attachmentError) return { ok: false, error: attachmentError };
    kind = attachment.kind;
    if (attachment.filename?.trim()) {
      meta = { filename: attachment.filename.trim().slice(0, 180) };
    }
  }

  let replyToId: string | null = null;
  let replyTarget: {
    id: string;
    sender_id: string;
    body: string;
    attachment_path: string | null;
    kind?: string | null;
    meta?: unknown;
  } | null = null;

  if (input.replyToId) {
    if (typeof input.replyToId !== "string" || !UUID_RE.test(input.replyToId)) {
      return { ok: false, error: "That message is not available to reply to." };
    }
    const { data: target } = await sb
      .from("messages")
      .select("id, conversation_id, room_id, sender_id, body, attachment_path, deleted_at")
      .eq("id", input.replyToId)
      .maybeSingle();
    if (
      !target ||
      target.conversation_id !== access.conversationId ||
      target.deleted_at ||
      (roomId && target.room_id && target.room_id !== roomId)
    ) {
      return { ok: false, error: "That message is not available to reply to." };
    }
    replyToId = target.id;
    replyTarget = target;
  }

  const baseRow: Record<string, unknown> = {
    conversation_id: access.conversationId,
    ...(roomId ? { room_id: roomId } : {}),
    sender_id: user.id,
    body,
    reply_to_id: replyToId,
    attachment_path: giphy?.url ?? attachment?.path ?? null,
    attachment_mime: giphy
      ? giphy.url.toLowerCase().includes(".webp")
        ? "image/webp"
        : "image/gif"
      : ((attachment?.mime as ChatImageMime | "application/pdf" | undefined) ?? null),
    attachment_bytes: giphy ? GIPHY_NOMINAL_BYTES : (attachment?.bytes ?? null),
    attachment_width: giphy ? (giphy.width ?? null) : (attachment?.width ?? null),
    attachment_height: giphy ? (giphy.height ?? null) : (attachment?.height ?? null),
  };

  const selectColumns =
    "id, conversation_id, room_id, sender_id, body, attachment_path, attachment_mime, attachment_bytes, attachment_width, attachment_height, deleted_at, created_at, reply_to_id, edited_at, pinned_at, pinned_by, kind, meta";

  let insertResult = await sb
    .from("messages")
    .insert({ ...baseRow, kind, meta })
    .select(selectColumns)
    .single();
  let storedKind: string = kind;
  let storedMeta: Record<string, unknown> = meta;
  let extended = true;

  if (insertResult.error && isMissingColumn(insertResult.error)) {
    extended = false;
    if (kind === "pdf") {
      return {
        ok: false,
        error: "PDF sharing needs the database update. Try again once it is applied.",
      };
    }
    insertResult = await sb
      .from("messages")
      .insert(baseRow)
      .select(
        "id, conversation_id, room_id, sender_id, body, attachment_path, attachment_mime, attachment_bytes, attachment_width, attachment_height, deleted_at, created_at, reply_to_id, edited_at, pinned_at, pinned_by"
      )
      .single();
    storedKind =
      attachment?.kind ??
      (attachment?.mime === "image/gif" ? "gif" : attachment ? "image" : "text");
    storedMeta = meta;
  }

  if (insertResult.error || !insertResult.data) {
    console.error("sendGroupMessage", insertResult.error);
    const text = insertResult.error?.message ?? "";
    if (text.includes("too quickly")) {
      return { ok: false, error: "You are sending messages too quickly. Try again in a moment." };
    }
    if (text.includes("messages_body_len")) {
      return {
        ok: false,
        error: `Messages are limited to ${CHAT_MAX_BODY.toLocaleString()} characters.`,
      };
    }
    if (text.includes("reply target")) {
      return { ok: false, error: "That message is not available to reply to." };
    }
    if (text.includes("row-level security") || text.includes("permission denied")) {
      return { ok: false, error: "You do not have access to post in this chat." };
    }
    return { ok: false, error: "Could not send your message. Try again." };
  }

  const row = insertResult.data as Record<string, unknown>;
  const admin = supabaseAdmin();
  const [{ data: profile }, replyProfile, attachmentSigned, avatarSigned] =
    await Promise.all([
      sb.from("profiles").select("display_name, avatar_url").eq("id", user.id).maybeSingle(),
      replyTarget
        ? sb
            .from("profiles")
            .select("display_name")
            .eq("id", replyTarget.sender_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      row.attachment_path && !isExternalChatMedia(row.attachment_path as string)
        ? admin.storage.from("chat").createSignedUrl(row.attachment_path as string, 3600)
        : Promise.resolve({ data: isExternalChatMedia(row.attachment_path as string) ? { signedUrl: row.attachment_path as string } : null }),
      sb
        .from("profiles")
        .select("avatar_url")
        .eq("id", user.id)
        .maybeSingle()
        .then(async ({ data }) => {
          const path = data?.avatar_url ?? null;
          if (!path) return { data: null };
          if (isExternalAvatarUrl(path)) return { data: { signedUrl: path } };
          const url = await resolveStorageUrl("avatars", path);
          return { data: url ? { signedUrl: url } : null };
        }),
    ]);

  const typedKind = (extended ? storedKind : storedKind) as GroupChatMessage["kind"];
  const typedMeta =
    row.meta && typeof row.meta === "object" && !Array.isArray(row.meta)
      ? (row.meta as Record<string, unknown>)
      : storedMeta;

  const replyTo: ChatReplyPreview | null = replyTarget
    ? {
        id: replyTarget.id,
        senderName: replyProfile.data?.display_name || "Member",
        body: replyTarget.body,
        hasImage: !!replyTarget.attachment_path,
        deleted: false,
      }
    : null;

  revalidatePath("/messages");
  revalidatePath(slugPath(input.slug));

  return {
    ok: true,
    message: {
      id: row.id as string,
      conversationId: row.conversation_id as string,
      senderId: row.sender_id as string,
      senderName: profile?.display_name || access.userName,
      senderAvatarUrl: avatarSigned.data?.signedUrl ?? null,
      body: row.body as string,
      attachmentPath: (row.attachment_path as string | null) ?? null,
      attachmentUrl: attachmentSigned.data?.signedUrl ?? null,
      attachmentMime: (row.attachment_mime as string | null) ?? null,
      attachmentBytes: (row.attachment_bytes as number | null) ?? null,
      attachmentWidth: (row.attachment_width as number | null) ?? null,
      attachmentHeight: (row.attachment_height as number | null) ?? null,
      createdAt: row.created_at as string,
      deletedAt: null,
      editedAt: null,
      pinnedAt: null,
      pinnedBy: null,
      replyToId: replyToId,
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

/* ---------------------------------------------------------------------- */
/* Syncing, history and signals                                           */
/* ---------------------------------------------------------------------- */

export type SyncGroupChatResult = {
  ok: boolean;
  messages: GroupChatMessage[];
  signals: GroupChatSignal[];
  pinnedSignalId: string | null;
  error?: string;
};

export async function syncGroupChatAction(
  slug: string,
  afterIso: string | null,
  roomId?: string | null,
): Promise<SyncGroupChatResult> {
  const user = await getUser();
  if (!user) {
    return { ok: false, messages: [], signals: [], pinnedSignalId: null, error: "Please sign in first." };
  }
  try {
    const data = await groupChatSync(slug, afterIso, roomId);
    return { ok: true, ...data };
  } catch (cause) {
    console.error("syncGroupChatAction", cause);
    return { ok: false, messages: [], signals: [], pinnedSignalId: null, error: "Could not refresh this chat." };
  }
}

export type LoadGroupRoomResult =
  | { ok: true; data: Extract<GroupChatData, { status: "ok" }> }
  | { ok: false; error: string };

/** Load a room's complete chat slice (messages, pins, reads) for client room switches. */
export async function loadGroupChatRoomAction(
  slug: string,
  roomId: string,
): Promise<LoadGroupRoomResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  try {
    const data = await groupChatData(slug, roomId);
    if (data.status !== "ok") return { ok: false, error: "Chat not found." };
    if (data.roomId !== roomId) return { ok: false, error: "Room not found." };
    return { ok: true, data };
  } catch (cause) {
    console.error("loadGroupChatRoomAction", cause);
    return { ok: false, error: "Could not open this room." };
  }
}

export type OlderGroupMessagesResult =
  | { ok: true; messages: GroupChatMessage[]; hasMore: boolean }
  | { ok: false; error: string };

export async function loadOlderGroupMessagesAction(
  slug: string,
  cursor: GroupChatCursor,
  roomId?: string | null,
): Promise<OlderGroupMessagesResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  try {
    const data = await groupChatOlder(slug, cursor, roomId);
    return { ok: true, ...data };
  } catch (cause) {
    console.error("loadOlderGroupMessagesAction", cause);
    return { ok: false, error: "Could not load older messages." };
  }
}

export type CreateGroupSuggyInput = {
  slug: string;
  title: string;
  description: string;
  hashtags: string[];
  durationHours: number;
  mediaPaths?: string[];
};

export type CreateGroupSuggyResult =
  | { ok: true; signalId: string; systemMessageId: string; cardMessageId: string }
  | { ok: false; error: string };

export async function createGroupSuggyAction(
  input: CreateGroupSuggyInput
): Promise<CreateGroupSuggyResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!input || typeof input.slug !== "string") {
    return { ok: false, error: "Could not post that signal. Try again." };
  }

  const limited = await actionRateLimit("messages.suggy.create", user.id, {
    limit: 12,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const title = String(input.title ?? "").trim();
  const description = String(input.description ?? "").trim();
  if (!title) return { ok: false, error: "Add a title for your signal." };
  if (title.length > 180) return { ok: false, error: "Keep the title under 180 characters." };
  if (!description) return { ok: false, error: "Add the details members will vote on." };
  if (description.length > SUGGY_RULES.maxBodyLength) {
    return { ok: false, error: "That signal is too long." };
  }
  const hours = Number(input.durationHours);
  if (hours !== 24 && hours !== 48 && hours !== 72) {
    return { ok: false, error: "Pick a 24, 48 or 72 hour vote." };
  }

  const accessResult = await memberAccess(input.slug);
  if (!accessResult.ok) return { ok: false, error: accessResult.error };
  const access = accessResult.access;
  const sb = await supabaseServer();

  const tags = (Array.isArray(input.hashtags) ? input.hashtags : [])
    .map((tag) => String(tag).trim().replace(/^#+/, "").toLowerCase())
    .filter((tag) => tag.length > 0 && tag.length <= 40)
    .slice(0, 8);
  const checkedMedia = validatePostMediaPaths(input.mediaPaths ?? [], user.id);
  if (!checkedMedia.ok) return { ok: false, error: checkedMedia.error };
  const media = checkedMedia.paths;

  const { data, error } = await sb.rpc("create_group_suggy", {
    p_conversation: access.conversationId,
    p_title: title,
    p_description: description,
    p_hashtags: tags,
    p_duration_hours: hours,
    p_media: media,
  });

  if (error) {
    console.error("createGroupSuggyAction", error);
    if (isMissingFunction(error) || isMissingColumn(error)) {
      return {
        ok: false,
        error: "Group signals need the database update. Nothing was posted.",
      };
    }
    return {
      ok: false,
      error: cleanError(error, "Could not post that signal. Try again."),
    };
  }

  const result = data as {
    signal_id?: string;
    system_message_id?: string;
    card_message_id?: string;
  } | null;
  if (!result?.signal_id || !result.card_message_id) {
    return { ok: false, error: "Could not post that signal. Try again." };
  }

  return {
    ok: true,
    signalId: result.signal_id,
    systemMessageId: result.system_message_id ?? "",
    cardMessageId: result.card_message_id,
  };
}

export type VoteGroupSignalResult =
  | { ok: true; signal: GroupChatSignal; passed: boolean }
  | { ok: false; error: string };

export async function voteGroupSignal(input: {
  slug: string;
  signalId: string;
  vote: "up" | "down" | null;
}): Promise<VoteGroupSignalResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in to vote." };
  if (!UUID_RE.test(String(input.signalId ?? ""))) {
    return { ok: false, error: "Signal not found." };
  }
  if (input.vote !== "up" && input.vote !== "down" && input.vote !== null) {
    return { ok: false, error: "Unknown vote." };
  }

  const limited = await actionRateLimit("messages.suggy.vote", user.id, {
    limit: 120,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const accessResult = await memberAccess(input.slug);
  if (!accessResult.ok) return { ok: false, error: accessResult.error };

  const sb = await supabaseServer();
  const { data, error } = await sb.rpc("vote_group_suggy", {
    p_suggy: input.signalId,
    p_vote: input.vote ?? "clear",
  });

  if (error) {
    console.error("voteGroupSignal", error);
    if (isMissingFunction(error)) {
      return {
        ok: false,
        error: "Group voting needs the database update. Your vote was not saved.",
      };
    }
    return { ok: false, error: cleanError(error, "Could not save your vote. Try again.") };
  }

  const result = data as {
    status?: string;
    upvotes?: number;
    downvotes?: number;
    pass_rate?: number;
    passed?: boolean;
  } | null;

  const snapshot = await groupChatSync(input.slug, null);
  const signal = snapshot.signals.find((entry) => entry.id === input.signalId);
  if (!signal) {
    return { ok: false, error: "Your vote was saved, but the signal could not be refreshed." };
  }

  const normalized: GroupChatSignal = {
    ...signal,
    upvotes: result?.upvotes ?? signal.upvotes,
    downvotes: result?.downvotes ?? signal.downvotes,
    status: (result?.status === "published"
      ? "published"
      : result?.status === "rejected"
        ? "rejected"
        : signal.status) as GroupSignalStatus,
    currentUserVote: input.vote,
  };

  revalidatePath("/suggy");
  revalidatePath(slugPath(input.slug));

  return {
    ok: true,
    signal: normalized,
    passed: result?.passed === true || normalized.status === "published",
  };
}

/* ---------------------------------------------------------------------- */
/* Mute, shelf, networking                                                 */
/* ---------------------------------------------------------------------- */

export type GroupFlagResult = { ok: true; value: boolean } | { ok: false; error: string };
export type GroupSimpleResult = { ok: true } | { ok: false; error: string };

export async function toggleGroupMuteAction(slug: string): Promise<GroupFlagResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  const accessResult = await memberAccess(slug);
  if (!accessResult.ok) return { ok: false, error: accessResult.error };
  const access = accessResult.access;

  const limited = await actionRateLimit("messages.mute", user.id, {
    limit: 30,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const { data: existing, error: readError } = await sb
    .from("group_mutes")
    .select("group_id")
    .eq("group_id", access.groupId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (readError) {
    console.error("toggleGroupMuteAction read", readError);
    if (isMissingTable(readError)) {
      return { ok: false, error: "Muting notifications needs the database update." };
    }
    return { ok: false, error: "Could not update notifications. Try again." };
  }

  if (existing) {
    const { error } = await sb
      .from("group_mutes")
      .delete()
      .eq("group_id", access.groupId)
      .eq("user_id", user.id);
    if (error) return { ok: false, error: "Could not update notifications. Try again." };
    revalidatePath(slugPath(slug));
    return { ok: true, value: false };
  }

  const { error } = await sb
    .from("group_mutes")
    .insert({ group_id: access.groupId, user_id: user.id });
  if (error) {
    console.error("toggleGroupMuteAction insert", error);
    return { ok: false, error: "Could not update notifications. Try again." };
  }
  revalidatePath(slugPath(slug));
  return { ok: true, value: true };
}

export type GroupShelfToggleResult =
  | { ok: true; value: boolean; shelf?: GroupShelfBook[] }
  | { ok: false; error: string };

export async function toggleGroupShelfAction(input: {
  slug: string;
  ebookId: string;
  saved: boolean;
}): Promise<GroupShelfToggleResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!UUID_RE.test(String(input.ebookId ?? ""))) {
    return { ok: false, error: "Book not found." };
  }
  const accessResult = await memberAccess(input.slug);
  if (!accessResult.ok) return { ok: false, error: accessResult.error };
  const access = accessResult.access;

  const limited = await actionRateLimit("messages.shelf", user.id, {
    limit: 90,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  if (input.saved) {
    const { error } = await sb.from("group_shelf").upsert(
      {
        group_id: access.groupId,
        ebook_id: input.ebookId,
        added_by: user.id,
      },
      { onConflict: "group_id,ebook_id", ignoreDuplicates: true }
    );
    if (error) {
      console.error("toggleGroupShelfAction save", error);
      if (isMissingTable(error)) {
        return { ok: false, error: "The group shelf needs the database update." };
      }
      return { ok: false, error: "Could not save that book to the shelf." };
    }
  } else {
    const { error } = await sb
      .from("group_shelf")
      .delete()
      .eq("group_id", access.groupId)
      .eq("ebook_id", input.ebookId);
    if (error) {
      console.error("toggleGroupShelfAction remove", error);
      return { ok: false, error: "Could not remove that book from the shelf." };
    }
  }

  revalidatePath("/messages");
  revalidatePath(slugPath(input.slug));
  const refreshed = await groupChatShelf(input.slug);
  return {
    ok: true,
    value: input.saved,
    shelf: refreshed.ok ? refreshed.shelf : undefined,
  };
}

export type LoadGroupShelfResult =
  | { ok: true; shelf: GroupShelfBook[] }
  | { ok: false; error: string };

export async function loadGroupShelfAction(
  slug: string
): Promise<LoadGroupShelfResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Sign in to view the shelf." };
  const result = await groupChatShelf(slug);
  if (!result.ok) return result;
  return { ok: true, shelf: result.shelf };
}

export type LoadShelfChoicesResult =
  | { ok: true; books: GroupShelfBook[] }
  | { ok: false; error: string };

export async function loadShelfChoicesAction(slug: string): Promise<LoadShelfChoicesResult> {
  const accessResult = await memberAccess(slug);
  if (!accessResult.ok) return { ok: false, error: accessResult.error };
  const data = await loadGroupShelfChoices(slug);
  if (!data.ok) return { ok: false, error: data.error };
  return { ok: true, books: data.books };
}

export type ToggleGroupNetworkResult =
  | { ok: true; networked: boolean }
  | { ok: false; error: string };

/**
 * Toggle a network edge from inside the group. When a new edge forms, both
 * people are in this group, so a real system line is written to its chat.
 */
export async function toggleGroupNetworkAction(
  slug: string,
  peerId: string
): Promise<ToggleGroupNetworkResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Sign in to network." };
  if (!UUID_RE.test(String(peerId ?? "")) || peerId === user.id) {
    return { ok: false, error: "Member not found." };
  }
  const accessResult = await memberAccess(slug);
  if (!accessResult.ok) return { ok: false, error: accessResult.error };
  const access = accessResult.access;

  const limited = await actionRateLimit("connections.toggle", user.id, {
    limit: 60,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const { data: peerMember } = await sb
    .from("group_members")
    .select("user_id, profiles(display_name, username)")
    .eq("group_id", access.groupId)
    .eq("user_id", peerId)
    .maybeSingle();
  if (!peerMember) return { ok: false, error: "Member not found." };
  const peerProfileRaw = peerMember.profiles as
    | { display_name: string | null; username: string | null }
    | { display_name: string | null; username: string | null }[]
    | null;
  const peerProfile = Array.isArray(peerProfileRaw) ? peerProfileRaw[0] : peerProfileRaw;
  const peerName = peerProfile?.display_name || peerProfile?.username || "Member";

  const { data, error } = await sb.rpc("toggle_network", { p_peer: peerId });
  if (error) {
    console.error("toggleGroupNetworkAction", error);
    if (isMissingFunction(error) || isMissingTable(error)) {
      return { ok: false, error: "Networking needs the database update." };
    }
    return { ok: false, error: cleanError(error, "Could not update your network. Try again.") };
  }

  const status = (data as { status?: string } | null)?.status;
  if (status === "self") return { ok: false, error: "That is your own row." };
  if (status === "not_found") return { ok: false, error: "Member not found." };
  if (status !== "networked" && status !== "removed") {
    return { ok: false, error: "Could not update your network. Try again." };
  }
  const networked = status === "networked";

  if (networked) {
    // The edge exists only after the RPC above returned "networked"; the line
    // below records that real event. Service role avoids spoofable writes.
    const admin = supabaseAdmin();
    const { error: lineError } = await admin.from("messages").insert({
      conversation_id: access.conversationId,
      sender_id: user.id,
      body: `${access.userName} networked with ${peerName}`,
      kind: "system",
      meta: { event: "networked", peerId },
    });
    if (lineError) {
      console.error("toggleGroupNetworkAction system line", lineError.message);
    }
  }

  revalidatePath(slugPath(slug));
  return { ok: true, networked };
}
