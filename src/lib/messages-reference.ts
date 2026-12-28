/**
 * Shared presentation types + pure helpers for Messages and Group Chat.
 * All conversation/contact data comes from Supabase now; no seed contacts
 * or local avatar assets live here.
 */

export const MESSAGES_LOGO = "/messages/logo.jpg";

export type MessagePresence =
  | "active"
  | "minutes"
  | "earlier-today"
  | "yesterday"
  | "hidden";

export type MessagePerson = {
  name: string;
  presence: MessagePresence;
};

export type ChatMessageKind = "text" | "image" | "gif" | "pdf" | "call" | "system";

export type ChatMsg = {
  id: string;
  own: boolean;
  name: string;
  avatar: string;
  text: string;
  /** Display timestamp shown under a bubble and in the conversation list. */
  time: string;
  online?: boolean;
  reaction?: string;
  replyTo?: string;
  kind?: ChatMessageKind;
  attachmentUrl?: string | null;
  attachmentMime?: string | null;
  filename?: string | null;
  createdAt?: string;
  pending?: boolean;
  failed?: boolean;
  meta?: Record<string, unknown>;
  conversationId?: string | null;
  peerId?: string | null;
  senderId?: string | null;
  reactions?: import("@/lib/data/messages").ChatReaction[];
  canDelete?: boolean;
  canEdit?: boolean;
  deletedAt?: string | null;
  editedAt?: string | null;
  pinnedAt?: string | null;
  receipt?: "sent" | "read";
  replyToId?: string | null;
  roomId?: string | null;
};

function startOfDay(timestamp: number): number {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

/** Live wording for the header status line. */
export function presenceText(
  person: Pick<MessagePerson, "presence"> | null | undefined,
  now: number | null,
  typing = false,
): string | null {
  if (typing) return "typing…";
  if (!person || person.presence === "hidden") return null;
  if (person.presence === "active") return "Active now";
  if (now === null) return null;
  if (person.presence === "minutes") return "Active 12m ago";

  const dayStart = startOfDay(now);
  if (person.presence === "earlier-today") {
    const candidate = now - 3 * 3_600_000;
    const seen = candidate >= dayStart ? candidate : dayStart + 5 * 60_000;
    const time = new Date(seen).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
    return `Last online today at ${time}`;
  }

  const candidate = dayStart - 30 * 60_000;
  const seen = now - candidate < 3_600_000 ? now - 23 * 3_600_000 : candidate;
  const time = new Date(seen).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
  return `Last online yesterday at ${time}`;
}

/** Single-line preview text for a conversation row. */
export function messagePreview(message: ChatMsg | undefined): string {
  if (!message) return "";
  const body = message.text.trim();
  if (message.kind === "system") return body || "Chat updated";
  const prefix = message.own ? "You: " : "";
  if (body) return `${prefix}${body}`;
  if (message.kind === "gif") return `${prefix}GIF`;
  if (message.kind === "image") return `${prefix}Photo`;
  if (message.kind === "pdf") return `${prefix}PDF`;
  if (message.kind === "call") return `${prefix}Call`;
  return `${prefix}Message`;
}

export function lastThreadMessage(thread: ChatMsg[] | undefined): ChatMsg | undefined {
  return thread && thread.length > 0 ? thread[thread.length - 1] : undefined;
}

/** 24-hour clock label (08:52) used for new messages and real persisted rows. */
export function clockTime(value: Date | string = new Date()): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}
