import { chatDayLabel } from "@/lib/chat";
import type { ChatMessage } from "@/lib/data/messages";

export const CHAT_GROUP_AVATAR = 38;
export const CHAT_SENDER_AVATAR = 34;
export const CHAT_GROUP_WINDOW_MS = 5 * 60_000;
export const CHAT_MEDIA_MAX_WIDTH = 320;
export const CHAT_MEDIA_MAX_HEIGHT = 400;

export const CHAT_EMOJIS = [
  "😀",
  "😂",
  "🙂",
  "😍",
  "🔥",
  "💯",
  "👏",
  "🙌",
  "👍",
  "👀",
  "🤝",
  "🚀",
  "✅",
  "💡",
  "📌",
  "🎯",
  "❤️",
  "😅",
  "😮",
  "😢",
  "🤔",
  "🙏",
  "✨",
  "⚡",
  "🌱",
  "📚",
  "💼",
  "🧠",
  "☕",
  "🎉",
  "😎",
] as const;

export type PendingSend = {
  id: string;
  body: string;
  previewUrl: string | null;
  createdAt: string;
};

export type MessageCluster = {
  key: string;
  senderId: string;
  mine: boolean;
  messages: ChatMessage[];
};

export type TimelineEntry =
  | { kind: "day"; key: string; label: string }
  | { kind: "unread"; key: string }
  | { kind: "cluster"; key: string; cluster: MessageCluster };

export function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function fittedMediaSize(
  width: number | null,
  height: number | null
): { width: number; height: number } | null {
  if (!width || !height || width <= 0 || height <= 0) return null;
  const scale = Math.min(1, CHAT_MEDIA_MAX_WIDTH / width, CHAT_MEDIA_MAX_HEIGHT / height);
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

export function mediaExtension(mime: string | null): string {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  if (mime === "image/gif") return "gif";
  return "jpg";
}

export function mediaLabel(mime: string): string {
  if (mime === "image/png") return "PNG";
  if (mime === "image/webp") return "WebP";
  if (mime === "image/gif") return "GIF";
  return "JPEG";
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export async function imageSize(
  file: File
): Promise<{ width: number | null; height: number | null }> {
  try {
    const bitmap = await createImageBitmap(file);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    return new Promise<{ width: number | null; height: number | null }>((resolve) => {
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        resolve({ width: image.naturalWidth, height: image.naturalHeight });
        URL.revokeObjectURL(url);
      };
      image.onerror = () => {
        resolve({ width: null, height: null });
        URL.revokeObjectURL(url);
      };
      image.src = url;
    });
  }
}

export async function downloadMedia(url: string, filename: string): Promise<void> {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Download failed");
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1_000);
  } catch {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

/**
 * Groups consecutive messages by sender when they land inside the same
 * five-minute window and the same day, and inserts the day + unread dividers.
 */
export function buildTimeline(
  messages: ChatMessage[],
  meId: string,
  unreadAfter: string | null
): TimelineEntry[] {
  const entries: TimelineEntry[] = [];
  let cluster: MessageCluster | null = null;
  let previous: ChatMessage | null = null;
  let previousDay: string | null = null;
  let unreadShown = false;
  const unreadAt = unreadAfter ? Date.parse(unreadAfter) : Number.NEGATIVE_INFINITY;

  const flush = () => {
    if (!cluster) return;
    entries.push({ kind: "cluster", key: cluster.key, cluster });
    cluster = null;
  };

  for (const message of messages) {
    const day = chatDayLabel(message.createdAt);
    const dayChanged = day !== previousDay;

    if (dayChanged) {
      flush();
      entries.push({ kind: "day", key: `day-${message.id}`, label: day });
    }

    const isUnread =
      !unreadShown &&
      !message.deletedAt &&
      message.senderId !== meId &&
      (!Number.isNaN(unreadAt) ? Date.parse(message.createdAt) > unreadAt : true);

    if (isUnread) {
      flush();
      entries.push({ kind: "unread", key: `unread-${message.id}` });
      unreadShown = true;
    }

    const previousTime = previous ? Date.parse(previous.createdAt) : 0;
    const currentTime = Date.parse(message.createdAt);
    const canGroup =
      cluster !== null &&
      !dayChanged &&
      !isUnread &&
      previous !== null &&
      previous.senderId === message.senderId &&
      currentTime - previousTime <= CHAT_GROUP_WINDOW_MS;

    if (!canGroup) {
      flush();
      cluster = {
        key: `cluster-${message.id}`,
        senderId: message.senderId,
        mine: message.senderId === meId,
        messages: [message],
      };
    } else {
      cluster!.messages.push(message);
    }

    previous = message;
    previousDay = day;
  }

  flush();
  return entries;
}
