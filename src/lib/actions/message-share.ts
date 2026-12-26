"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { actionRateLimit } from "@/lib/action-limit";
import { isExternalAvatarUrl } from "@/lib/avatar-url";
import { isExternalChatMedia, isGiphyMediaUrl } from "@/lib/chat-media";
import { resolveStorageUrls } from "@/lib/media-signing";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FORWARDABLE_KINDS = new Set(["text", "image", "gif", "pdf"]);
const MAX_FORWARD_TARGETS = 10;
const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "application/pdf": "pdf",
};

export type ForwardTarget = {
  id: string;
  kind: "direct" | "group";
  title: string;
  subtitle: string;
  avatarUrl: string | null;
  groupActive: boolean;
};

export type ForwardMessageResult =
  | {
      ok: true;
      forwarded: { targetId: string; title: string }[];
      failed: { targetId: string; title?: string; error: string }[];
    }
  | { ok: false; error: string };

type InboxRpcRow = {
  conversation_id: string;
  kind?: string | null;
  group_slug: string | null;
  group_name: string | null;
  group_active: boolean | null;
  peer_id?: string | null;
  peer_username?: string | null;
  peer_avatar_url?: string | null;
};

function sourceKind(row: {
  kind?: unknown;
  attachment_mime?: unknown;
  body?: unknown;
}): "text" | "image" | "gif" | "pdf" | null {
  const raw = typeof row.kind === "string" ? row.kind : "";
  if (FORWARDABLE_KINDS.has(raw)) {
    return raw as "text" | "image" | "gif" | "pdf";
  }
  if (raw) return null;
  const mime = typeof row.attachment_mime === "string" ? row.attachment_mime : "";
  if (mime === "application/pdf") return "pdf";
  if (mime === "image/gif") return "gif";
  if (mime.startsWith("image/")) return "image";
  return typeof row.body === "string" && row.body.trim() ? "text" : null;
}

function safeStoragePathForMessage(
  path: string,
  conversationId: string,
  senderId: string,
): boolean {
  if (!path || path.length > 512) return false;
  if (
    path.startsWith("/") ||
    path.includes("\\") ||
    path.includes("..") ||
    path.includes("\0")
  ) {
    return false;
  }
  const segments = path.split("/");
  if (segments.length !== 3) return false;
  if (segments[0] !== conversationId || segments[1] !== senderId) return false;
  if (!segments[2] || segments[2].length > 180) return false;
  return true;
}

async function copyChatAttachment(
  sourcePath: string,
  destPath: string,
  contentType: string,
): Promise<boolean> {
  const admin = supabaseAdmin();
  const storage = admin.storage.from("chat");
  const copied = await storage.copy(sourcePath, destPath);
  if (!copied.error) return true;

  // Fallback for storage backends/builds without server-side copy.
  const downloaded = await storage.download(sourcePath);
  if (downloaded.error || !downloaded.data) return false;
  const uploaded = await storage.upload(destPath, downloaded.data, {
    contentType,
    upsert: false,
  });
  return !uploaded.error;
}

async function avatarMap(
  paths: (string | null | undefined)[],
): Promise<Record<string, string>> {
  const unique = Array.from(
    new Set(
      paths.filter(
        (path): path is string => !!path && !isExternalAvatarUrl(path),
      ),
    ),
  );
  const result: Record<string, string> = {};
  for (const path of paths) {
    if (path && isExternalAvatarUrl(path)) result[path] = path;
  }
  if (unique.length === 0) return result;
  const resolved = await resolveStorageUrls("avatars", unique);
  return { ...result, ...resolved };
}

/** Existing direct and group conversations the viewer can forward into. */
export async function listForwardTargetsAction(): Promise<
  { ok: true; targets: ForwardTarget[] } | { ok: false; error: string }
> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };

  const sb = await supabaseServer();
  const { data, error } = await sb.rpc("my_conversations");
  if (error) {
    console.error("listForwardTargetsAction", error.message);
    return { ok: false, error: "Could not load conversations." };
  }

  const rows = ((data ?? []) as InboxRpcRow[]).filter(
    (row) => row.conversation_id && (row.kind === "direct" || row.kind === "group"),
  );
  const avatars = await avatarMap(rows.map((row) => row.peer_avatar_url));
  const targets: ForwardTarget[] = rows.map((row) => {
    const kind: "direct" | "group" = row.kind === "group" ? "group" : "direct";
    if (kind === "group") {
      return {
        id: row.conversation_id,
        kind,
        title: row.group_name?.trim() || "Group chat",
        subtitle: "Group chat",
        avatarUrl: null,
        groupActive: row.group_active !== false,
      };
    }
    const handle = row.peer_username ? `@${row.peer_username}` : "Direct message";
    return {
      id: row.conversation_id,
      kind,
      title: row.group_name?.trim() || row.peer_username || "Member",
      subtitle: handle,
      avatarUrl: row.peer_avatar_url
        ? avatars[row.peer_avatar_url] ?? null
        : null,
      groupActive: true,
    };
  });

  return { ok: true, targets };
}

/**
 * Forward one existing message to one or more of the sender's conversations.
 * Membership is checked on both source and destination via RLS; private chat
 * attachments are copied into the destination conversation's sender folder so
 * recipients never receive access to the source conversation's object path.
 */
export async function forwardMessageAction(input: {
  messageId: string;
  targetConversationIds: string[];
}): Promise<ForwardMessageResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!input || typeof input !== "object") {
    return { ok: false, error: "Could not forward that message." };
  }
  const messageId = String(input.messageId ?? "");
  if (!UUID_RE.test(messageId)) {
    return { ok: false, error: "Message not found." };
  }
  const targetIds = Array.from(
    new Set(
      (Array.isArray(input.targetConversationIds)
        ? input.targetConversationIds
        : []
      )
        .map((value) => String(value ?? ""))
        .filter((value) => UUID_RE.test(value)),
    ),
  );
  if (targetIds.length === 0) {
    return { ok: false, error: "Choose at least one conversation." };
  }
  if (targetIds.length > MAX_FORWARD_TARGETS) {
    return {
      ok: false,
      error: `Choose up to ${MAX_FORWARD_TARGETS} conversations at a time.`,
    };
  }

  const limited = await actionRateLimit("messages.forward", user.id, {
    limit: 30,
    windowMs: 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const { data: source, error: sourceError } = await sb
    .from("messages")
    .select(
      "id, conversation_id, sender_id, body, attachment_path, attachment_mime, attachment_bytes, attachment_width, attachment_height, kind, meta, deleted_at",
    )
    .eq("id", messageId)
    .maybeSingle();
  if (sourceError) {
    console.error("forwardMessageAction source", sourceError.message);
    return { ok: false, error: "Could not forward that message." };
  }
  if (!source || source.deleted_at) {
    return { ok: false, error: "Message not found." };
  }

  const kind = sourceKind(source);
  if (!kind) {
    return {
      ok: false,
      error: "Only text, image, GIF and PDF messages can be forwarded.",
    };
  }
  const body = typeof source.body === "string" ? source.body : "";
  const rawAttachmentPath =
    typeof source.attachment_path === "string" && source.attachment_path.trim()
      ? source.attachment_path.trim()
      : null;
  const attachmentMime =
    typeof source.attachment_mime === "string" && source.attachment_mime
      ? source.attachment_mime
      : null;
  const externalAttachment =
    !!rawAttachmentPath && isExternalChatMedia(rawAttachmentPath);
  const storageAttachment =
    !!rawAttachmentPath && !externalAttachment ? rawAttachmentPath : null;

  if (kind === "text" && !body.trim()) {
    return { ok: false, error: "This message has no content to forward." };
  }
  if (
    kind !== "text" &&
    !rawAttachmentPath
  ) {
    return { ok: false, error: "This attachment is no longer available." };
  }
  if (externalAttachment && kind === "gif" && !isGiphyMediaUrl(rawAttachmentPath!)) {
    return { ok: false, error: "This attachment cannot be forwarded." };
  }
  if (
    storageAttachment &&
    (!attachmentMime ||
      !safeStoragePathForMessage(
        storageAttachment,
        String(source.conversation_id),
        String(source.sender_id),
      ))
  ) {
    return { ok: false, error: "This attachment cannot be forwarded." };
  }

  // Destinations are filtered through conversations RLS: non-member target ids
  // are never returned and are reported as failed without touching storage.
  const { data: allowedRows, error: targetError } = await sb
    .from("conversations")
    .select("id, kind")
    .in("id", targetIds);
  if (targetError) {
    console.error("forwardMessageAction targets", targetError.message);
    return { ok: false, error: "Could not load those conversations." };
  }
  const allowed = new Map(
    ((allowedRows ?? []) as { id: string; kind: string }[]).map((row) => [
      row.id,
      row.kind,
    ]),
  );
  const failed: { targetId: string; title?: string; error: string }[] = [];
  for (const targetId of targetIds) {
    if (!allowed.has(targetId)) {
      failed.push({
        targetId,
        error: "You do not have access to this conversation.",
      });
    }
  }
  const permittedTargets = targetIds.filter((id) => allowed.has(id));
  if (permittedTargets.length === 0) {
    return {
      ok: true,
      forwarded: [],
      failed,
    };
  }

  const [{ data: senderProfile }, { data: targetRows }] = await Promise.all([
    sb
      .from("profiles")
      .select("display_name, username")
      .eq("id", source.sender_id)
      .maybeSingle(),
    sb.rpc("my_conversations"),
  ]);
  const senderName =
    senderProfile?.display_name?.trim() ||
    senderProfile?.username ||
    "Member";
  const targetTitles = new Map<string, string>();
  for (const row of (targetRows ?? []) as InboxRpcRow[]) {
    if (row.conversation_id) {
      targetTitles.set(
        row.conversation_id,
        row.kind === "group"
          ? row.group_name?.trim() || "Group chat"
          : row.group_name?.trim() || row.peer_username || "Direct message",
      );
    }
  }

  const sourceMeta =
    source.meta && typeof source.meta === "object" && !Array.isArray(source.meta)
      ? (source.meta as Record<string, unknown>)
      : {};
  const forwardedMeta: Record<string, unknown> = {
    ...sourceMeta,
    forwarded: {
      messageId: source.id as string,
      senderId: source.sender_id as string,
      senderName,
    },
  };
  // Replies are not carried across conversations; forwarded content starts
  // as a normal message in the destination.
  const admin = supabaseAdmin();
  const forwarded: { targetId: string; title: string }[] = [];

  for (const targetId of permittedTargets) {
    const title = targetTitles.get(targetId) ?? "Conversation";
    let destPath: string | null = null;
    let attachmentPath: string | null = rawAttachmentPath;
    let attachmentBytes: number | null =
      typeof source.attachment_bytes === "number"
        ? source.attachment_bytes
        : null;
    let attachmentWidth: number | null =
      typeof source.attachment_width === "number"
        ? source.attachment_width
        : null;
    let attachmentHeight: number | null =
      typeof source.attachment_height === "number"
        ? source.attachment_height
        : null;

    if (storageAttachment) {
      const ext = EXT_BY_MIME[attachmentMime!] ?? null;
      if (!ext) {
        failed.push({
          targetId,
          title,
          error: "This attachment cannot be forwarded.",
        });
        continue;
      }
      destPath = `${targetId}/${user.id}/${randomUUID()}.${ext}`;
      const copied = await copyChatAttachment(
        storageAttachment,
        destPath,
        attachmentMime!,
      );
      if (!copied) {
        failed.push({
          targetId,
          title,
          error: "Could not copy this attachment. Try again.",
        });
        destPath = null;
        continue;
      }
      attachmentPath = destPath;
    } else if (externalAttachment) {
      attachmentBytes = null;
      attachmentWidth =
        typeof source.attachment_width === "number"
          ? source.attachment_width
          : null;
      attachmentHeight =
        typeof source.attachment_height === "number"
          ? source.attachment_height
          : null;
    } else {
      attachmentBytes = null;
      attachmentWidth = null;
      attachmentHeight = null;
      attachmentPath = null;
    }

    const { error: insertError } = await sb.from("messages").insert({
      conversation_id: targetId,
      sender_id: user.id,
      body,
      reply_to_id: null,
      attachment_path: attachmentPath,
      attachment_mime: attachmentPath ? attachmentMime : null,
      attachment_bytes: attachmentPath ? attachmentBytes : null,
      attachment_width: attachmentPath ? attachmentWidth : null,
      attachment_height: attachmentPath ? attachmentHeight : null,
      kind,
      meta: forwardedMeta,
    });

    if (insertError) {
      if (destPath) {
        await admin.storage.from("chat").remove([destPath]).catch(() => {});
      }
      console.error("forwardMessageAction insert", insertError.message);
      const message = insertError.message ?? "";
      failed.push({
        targetId,
        title,
        error: /too quickly/i.test(message)
          ? "You are sending messages too quickly. Try again in a moment."
          : "Could not forward to this conversation.",
      });
      continue;
    }
    forwarded.push({ targetId, title });
  }

  if (forwarded.length > 0) {
    revalidatePath("/messages");
    revalidatePath("/groups");
  }
  return { ok: true, forwarded, failed };
}
