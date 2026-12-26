import { cache } from "react";
import { supabaseServer } from "@/lib/supabase-server";
import { getUser } from "@/lib/auth";

export type ChatReactionUser = {
  id: string;
  name: string;
};

export type ChatReaction = {
  emoji: string;
  count: number;
  mine: boolean;
  users: ChatReactionUser[];
};

export type ChatReplyPreview = {
  id: string;
  senderName: string;
  body: string;
  hasImage: boolean;
  deleted: boolean;
  /** MIME of the replied-to attachment, when known. */
  mediaMime?: string | null;
};

export type PinnedMessage = {
  id: string;
  senderId: string;
  senderName: string;
  body: string;
  hasImage: boolean;
  createdAt: string;
  deletedAt: string | null;
};

export type ChatRead = {
  userId: string;
  lastReadAt: string;
};

export type ChatMember = {
  id: string;
  name: string;
  avatarUrl: string | null;
  role: string;
};

export type ChatMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderAvatarUrl: string | null;
  body: string;
  attachmentPath: string | null;
  attachmentUrl: string | null;
  attachmentMime: string | null;
  attachmentWidth: number | null;
  attachmentHeight: number | null;
  /** Byte size for non-image attachments (PDF) and typed chat messages. */
  attachmentBytes?: number | null;
  createdAt: string;
  deletedAt: string | null;
  editedAt: string | null;
  pinnedAt: string | null;
  pinnedBy: string | null;
  replyToId: string | null;
  replyTo: ChatReplyPreview | null;
  reactions: ChatReaction[];
  canEdit: boolean;
  canDelete: boolean;
  /** Optional typed-chat payload used by direct and group messages. */
  kind?: string;
  meta?: Record<string, unknown>;
};

export type ChatGroup = {
  id: string;
  slug: string;
  name: string;
  active: boolean;
};

export const unreadMessageCount = cache(async (): Promise<number> => {
  const user = await getUser();
  if (!user) return 0;

  const sb = await supabaseServer();
  const { data } = await sb.rpc("unread_message_count");
  return typeof data === "number" ? data : 0;
});

/**
 * Mark every conversation the signed-in member can read as seen. Visiting
 * Messages clears the sidebar count; future messages still raise it again.
 */
export async function markAllConversationsRead(): Promise<void> {
  const user = await getUser();
  if (!user) return;

  const sb = await supabaseServer();
  const { data, error } = await sb.rpc("my_conversations");
  if (error) return;
  const ids = Array.from(
    new Set(
      ((data ?? []) as { conversation_id?: string }[])
        .map((row) => row.conversation_id)
        .filter((id): id is string => !!id),
    ),
  );
  await Promise.all(
    ids.map((conversationId) =>
      sb.rpc("mark_conversation_read", { p_conversation: conversationId }),
    ),
  );
}

