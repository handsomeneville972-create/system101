/**
 * Canonical Messages presentation data + shared types.
 *
 * The people, conversation order, unread counts and seed threads come from the
 * De'System Messages reference. Real Supabase direct-message persistence stays
 * in `src/lib/data/direct-messages.ts`; this file is the single source of truth
 * for the reference conversation list and its presence rules.
 */

export const MESSAGES_OWN_AVATAR = "/messages/own-avatar.webp";
export const MESSAGES_LOGO = "/messages/logo.jpg";

export type MessagePresence = "active" | "minutes" | "earlier-today" | "yesterday" | "hidden";

export type MessagePerson = {
  id: string;
  name: string;
  /** Handle with the leading @, e.g. `@scorptec_comps`. */
  handle: string;
  /** Username without the leading @, used for `/messages/dm/<username>`. */
  username: string;
  avatar: string;
  note: string;
  presence: MessagePresence;
};

export type ChatMessageKind = "text" | "image" | "gif" | "pdf";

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
};

export type ReferenceConversation = MessagePerson & {
  unread: number;
};

export const REFERENCE_PEOPLE: Record<string, MessagePerson> = {
  scorptec: {
    id: "scorptec",
    name: "Scorptec Comps",
    handle: "@scorptec_comps",
    username: "scorptec_comps",
    avatar: MESSAGES_LOGO,
    note: "Business and Startups",
    presence: "active",
  },
  maya: {
    id: "maya",
    name: "Maya",
    handle: "@maya_builds",
    username: "maya_builds",
    avatar: "/messages/maya-avatar.webp",
    note: "Coding Circle KE",
    presence: "active",
  },
  zara: {
    id: "zara",
    name: "Zara",
    handle: "@zara_codes",
    username: "zara_codes",
    avatar: "/messages/zara-avatar.webp",
    note: "Coding Circle KE",
    presence: "active",
  },
  brian: {
    id: "brian",
    name: "Brian",
    handle: "@brianbuilds",
    username: "brianbuilds",
    avatar: "/messages/brian-avatar.webp",
    note: "Founders Web",
    presence: "earlier-today",
  },
  amina: {
    id: "amina",
    name: "Amina",
    handle: "@amina_designs",
    username: "amina_designs",
    avatar: "/messages/amina-avatar.webp",
    note: "Design Arena",
    presence: "minutes",
  },
  kian: {
    id: "kian",
    name: "Kian",
    handle: "@kian_ships",
    username: "kian_ships",
    avatar: "/messages/kian-avatar.webp",
    note: "Founders Web",
    presence: "yesterday",
  },
  devon: {
    id: "devon",
    name: "Devon",
    handle: "@devon_ops",
    username: "devon_ops",
    avatar: "/messages/devon-avatar.webp",
    note: "Mobile Makers",
    presence: "hidden",
  },
};

export const REFERENCE_CONVERSATION_IDS = [
  "scorptec",
  "maya",
  "zara",
  "brian",
  "amina",
  "kian",
  "devon",
] as const;

const REFERENCE_UNREAD: Record<string, number> = {
  scorptec: 2,
  maya: 0,
  zara: 1,
  brian: 0,
  amina: 0,
  kian: 0,
  devon: 0,
};

export const REFERENCE_CONVERSATIONS: ReferenceConversation[] =
  REFERENCE_CONVERSATION_IDS.map((id) => ({
    ...REFERENCE_PEOPLE[id],
    unread: REFERENCE_UNREAD[id] ?? 0,
  }));

export const REFERENCE_THREADS: Record<string, ChatMsg[]> = {
  scorptec: [
    {
      id: "dm-s1",
      own: false,
      name: "Scorptec Comps",
      avatar: MESSAGES_LOGO,
      text: "Captain, your network post reached our founders circle. The signal is strong.",
      time: "08:40",
      online: true,
    },
    {
      id: "dm-s2",
      own: false,
      name: "Scorptec Comps",
      avatar: MESSAGES_LOGO,
      text: "We are opening two build slots this month. Want the first look?",
      time: "08:41",
      online: true,
    },
    {
      id: "dm-s3",
      own: true,
      name: "Captain Levi",
      avatar: MESSAGES_OWN_AVATAR,
      text: "Send the brief through. If it passes the web, we move.",
      time: "08:52",
    },
  ],
  maya: [
    {
      id: "dm-m1",
      own: false,
      name: "Maya",
      avatar: "/messages/maya-avatar.webp",
      text: "Onboarding flow is live. Your review caught the edge case, thank you.",
      time: "Yesterday",
      online: true,
    },
    {
      id: "dm-m2",
      own: true,
      name: "Captain Levi",
      avatar: MESSAGES_OWN_AVATAR,
      text: "That is the network working. Ship the next signal.",
      time: "Yesterday",
    },
  ],
  zara: [
    {
      id: "dm-z1",
      own: false,
      name: "Zara",
      avatar: "/messages/zara-avatar.webp",
      text: "Study Sprint passed 90% in the circle vote.",
      time: "Mon",
      online: true,
    },
  ],
  brian: [
    {
      id: "dm-b1",
      own: false,
      name: "Brian",
      avatar: "/messages/brian-avatar.webp",
      text: "Matatu Tracker fare alerts are live on three routes.",
      time: "Sun",
    },
    {
      id: "dm-b2",
      own: true,
      name: "Captain Levi",
      avatar: MESSAGES_OWN_AVATAR,
      text: "Push it as a Suggy to Founders Web and let them vote.",
      time: "Sun",
    },
  ],
  amina: [
    {
      id: "dm-a1",
      own: false,
      name: "Amina",
      avatar: "/messages/amina-avatar.webp",
      text: "The type clinic teardown is recorded. Sharing it with Design Arena.",
      time: "Sat",
    },
  ],
  kian: [
    {
      id: "dm-k1",
      own: false,
      name: "Kian",
      avatar: "/messages/kian-avatar.webp",
      text: "First ten users session notes are in. Network problem, confirmed.",
      time: "Fri",
    },
  ],
  devon: [
    {
      id: "dm-d1",
      own: false,
      name: "Devon",
      avatar: "/messages/devon-avatar.webp",
      text: "Rain alerts held up through the storm. Shamba feedback is gold.",
      time: "Thu",
    },
  ],
};

export function referencePersonByUsername(username: string | null | undefined) {
  const handle = (username ?? "").trim().replace(/^@+/, "").toLowerCase();
  if (!handle) return null;
  return (
    Object.values(REFERENCE_PEOPLE).find((person) => person.username === handle) ?? null
  );
}

export function isReferenceActiveNow(person: Pick<MessagePerson, "presence">): boolean {
  return person.presence === "active";
}

function startOfDay(timestamp: number): number {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

/** Live wording for the header status line; matches the reference presence rules. */
export function presenceText(
  person: Pick<MessagePerson, "presence">,
  now: number | null,
  typing = false
): string | null {
  if (typing) return "typing…";
  if (person.presence === "active") return "Active now";
  if (person.presence === "hidden" || now === null) return null;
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
  const prefix = message.own ? "You: " : "";
  const body = message.text.trim();
  if (body) return `${prefix}${body}`;
  if (message.kind === "gif") return `${prefix}GIF`;
  if (message.kind === "image") return `${prefix}Photo`;
  if (message.kind === "pdf") return `${prefix}PDF`;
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

/** Local sent-message overlay for reference contacts that have no DB profile. */
export type SentOverlay = Record<string, ChatMsg[]>;

export function isChatMsg(value: unknown): value is ChatMsg {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === "string" &&
    typeof row.text === "string" &&
    typeof row.time === "string" &&
    typeof row.own === "boolean"
  );
}
