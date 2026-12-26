/**
 * Inbox presentation helpers.
 *
 * Everything here is pure: the shape comes from the notifications table, the
 * labels come from real timestamps. No sample notifications live in this file.
 */

export type InboxItem = {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  href: string;
  read_at: string | null;
  created_at: string;
  actor: {
    id: string;
    name: string;
    username: string | null;
    avatarUrl: string | null;
  } | null;
  group: { id: string; name: string; slug: string } | null;
  joinRequest: { id: string; reason: string; status: string } | null;
  canDecide: boolean;
  rating: number | null;
};

export type InboxTypeFilter = "all" | "joins" | "reviews" | "signals" | "members";
export type InboxSegment = "all" | "unread" | "action";

export const INBOX_TYPES: { value: InboxTypeFilter; label: string }[] = [
  { value: "all", label: "All types" },
  { value: "joins", label: "Joins" },
  { value: "reviews", label: "Reviews" },
  { value: "signals", label: "Signals" },
  { value: "members", label: "Members" },
];

const MEMBER_KINDS = new Set([
  "member_joined",
  "member_added",
  "role_changed",
  "leader_assigned",
  "group_invite_accepted",
  "group_invite_declined",
]);

export function inboxTypeOf(kind: string): Exclude<InboxTypeFilter, "all"> | null {
  if (kind === "join_request") return "joins";
  if (kind === "review") return "reviews";
  if (kind.startsWith("suggy_")) return "signals";
  if (MEMBER_KINDS.has(kind)) return "members";
  return null;
}

export function isActionItem(item: InboxItem): boolean {
  return (
    item.canDecide &&
    item.kind === "join_request" &&
    item.joinRequest?.status === "pending"
  );
}

export function isUnread(item: InboxItem): boolean {
  return !item.read_at;
}

export function inboxStatusLine(unread: number, action: number): string {
  if (unread === 0) return "All caught up.";
  const unreadPart = `${unread} unread`;
  if (action === 0) return unreadPart;
  return `${unreadPart} · ${action} ${action === 1 ? "needs" : "need"} action`;
}

/** Compact time label: 5m, 3h, 2d, Dec 9, Dec 9, 2025. */
export function inboxTime(iso: string, nowMs: number): string {
  const date = new Date(iso);
  const diff = Math.max(0, nowMs - date.getTime());
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return `${Math.max(1, minutes)}m`;
  const hours = Math.floor(diff / 3_600_000);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(diff / 86_400_000);
  if (days < 7) return `${days}d`;

  const sameYear = date.getFullYear() === new Date(nowMs).getFullYear();
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: sameYear ? undefined : "numeric",
  });
}

function localDayKey(iso: string): string {
  const date = new Date(iso);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

export function isToday(iso: string, nowMs: number): boolean {
  return localDayKey(iso) === localDayKey(new Date(nowMs).toISOString());
}

/** The visible list after the segmented control, type chip and search. */
export function filterInbox(
  items: InboxItem[],
  options: {
    segment: InboxSegment;
    type: InboxTypeFilter;
    query: string;
  }
): InboxItem[] {
  const needle = options.query.trim().toLowerCase();
  return items.filter((item) => {
    if (options.segment === "unread" && !isUnread(item)) return false;
    if (options.segment === "action" && !isActionItem(item)) return false;
    if (options.type !== "all" && inboxTypeOf(item.kind) !== options.type) {
      return false;
    }
    if (needle && !searchText(item).includes(needle)) return false;
    return true;
  });
}

export function searchText(item: InboxItem): string {
  return [
    item.title,
    item.body ?? "",
    item.actor?.name ?? "",
    item.actor?.username ?? "",
    item.group?.name ?? "",
  ]
    .join(" ")
    .toLowerCase();
}

export type InboxEntry = {
  item: InboxItem;
  collapsed: InboxItem[];
};

export type InboxDayGroup = {
  key: "today" | "earlier";
  label: string;
  entries: InboxEntry[];
};

function collapseKey(item: InboxItem): string | null {
  if (!MEMBER_KINDS.has(item.kind)) return null;
  if (!item.actor || !item.group) return null;
  return `${item.actor.id}:${item.group.id}:${localDayKey(item.created_at)}`;
}

/**
 * Collapse same-day events about the same actor, group and outcome into one
 * card. Pending join requests are never collapsed.
 */
export function collapseInbox(items: InboxItem[]): InboxEntry[] {
  const entries: InboxEntry[] = [];
  const buckets = new Map<string, InboxEntry>();

  for (const item of items) {
    const key = collapseKey(item);
    if (!key) {
      entries.push({ item, collapsed: [] });
      continue;
    }
    const existing = buckets.get(key);
    if (!existing) {
      const entry: InboxEntry = { item, collapsed: [] };
      buckets.set(key, entry);
      entries.push(entry);
      continue;
    }
    // Keep "Invite accepted" as the face of a joined event when both exist.
    if (item.kind === "group_invite_accepted" && existing.item.kind !== "group_invite_accepted") {
      existing.collapsed.push(existing.item);
      existing.item = item;
    } else {
      existing.collapsed.push(item);
    }
  }

  // Newest first inside each entry.
  for (const entry of entries) {
    entry.collapsed.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }
  return entries;
}

export function groupByDay(entries: InboxEntry[], nowMs: number): InboxDayGroup[] {
  const today: InboxEntry[] = [];
  const earlier: InboxEntry[] = [];
  for (const entry of entries) {
    if (isToday(entry.item.created_at, nowMs)) today.push(entry);
    else earlier.push(entry);
  }
  const groups: InboxDayGroup[] = [
    { key: "today", label: "Today", entries: today },
    { key: "earlier", label: "Earlier", entries: earlier },
  ];
  return groups.filter((group) => group.entries.length > 0);
}

/** Bold actor and object names inside the stored body text. */
export function bodyParts(
  body: string,
  names: (string | null | undefined)[]
): { text: string; strong: boolean }[] {
  const needles = Array.from(
    new Set(names.filter((name): name is string => !!name && name.trim().length > 0))
  ).sort((a, b) => b.length - a.length);
  if (needles.length === 0) return [{ text: body, strong: false }];

  const pattern = new RegExp(`(${needles.map(escapeRegExp).join("|")})`, "g");
  return body
    .split(pattern)
    .filter((part) => part.length > 0)
    .map((part) => ({ text: part, strong: needles.includes(part) }));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
