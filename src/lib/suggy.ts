/**
 * Suggy showcase rules and pure helpers.
 *
 * The backend settles a signal when every group member has voted or when the
 * 48 hour window ends, at 80% approval. There is no separate fixed vote count,
 * so `minVotes` only guards against a signal with no votes at all.
 */
export const SUGGY_RULES = {
  passThresholdPct: 80,
  minVotes: 1,
  votingWindowHours: 48,
  pageSize: 20,
  maxBodyLength: 4000,
  maxCommentLength: 1000,
} as const;

export type SuggyVote = "up" | "down" | null;

export type SuggyPerson = {
  id: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
  verified?: boolean;
};

export type SuggyListItem = {
  label: string;
  meta?: string;
};

export type SuggyComment = {
  id: string;
  body: string;
  createdAt: string;
  author: SuggyPerson;
};

export type SuggyGroupSummary = {
  id: string;
  name: string;
  slug: string;
  handle: string;
  isJoined: boolean;
  role: string | null;
};

export type SuggySignal = {
  id: string;
  title: string;
  body: string;
  listItems: SuggyListItem[];
  media: string[];
  hashtags: string[];
  createdAt: string;
  group: SuggyGroupSummary;
  author: SuggyPerson;
  upvotes: number;
  downvotes: number;
  currentUserVote: SuggyVote;
  commentCount: number;
  comments: SuggyComment[];
  viewCount: number;
  saved: boolean;
  voters: SuggyPerson[];
  status: string;
};

export type SuggyPage = {
  items: SuggySignal[];
  nextCursor: string | null;
};

export type SuggyTab = "passed" | "groups" | "top" | "newest";

export const SUGGY_TABS: { value: SuggyTab; label: string }[] = [
  { value: "passed", label: "Passed" },
  { value: "groups", label: "My groups" },
  { value: "top", label: "Top rated" },
  { value: "newest", label: "Newest" },
];

export function signalVoteTotal(upvotes: number, downvotes: number): number {
  return upvotes + downvotes;
}

export function passRatePct(upvotes: number, downvotes: number): number {
  const total = upvotes + downvotes;
  if (total <= 0) return 0;
  return Math.round((upvotes / total) * 100);
}

/**
 * A signal is shown only when the data layer confirms it passed the same
 * threshold the backend uses. Call this in the data layer, never for styling.
 */
export function isPassedSignal(upvotes: number, downvotes: number): boolean {
  const total = signalVoteTotal(upvotes, downvotes);
  if (total < SUGGY_RULES.minVotes) return false;
  return passRatePct(upvotes, downvotes) >= SUGGY_RULES.passThresholdPct;
}

export function groupHandle(slug: string): string {
  return `@${slug}`;
}

export function normalizeTag(tag: string): string {
  return tag.trim().replace(/^#+/, "").toLowerCase();
}

function cleanLine(line: string): string {
  return line.replace(/\s+/g, " ").trim();
}

function parseBullet(line: string): SuggyListItem | null {
  const rest = cleanLine(line.replace(/^[•\-*]\s*/, ""));
  if (!rest) return null;

  const star = /\(([^()]*?\bstars?\b[^()]*)\)\s*\.?$/i.exec(rest);
  let label = star ? rest.slice(0, star.index) : rest;
  label = label.replace(/[.\s]+$/, "").trim();
  if (!label) return null;

  const meta = star
    ? cleanLine(star[1].replace(/^\+/, "").replace(/\s+today$/i, ""))
    : undefined;

  return meta ? { label, meta } : { label };
}

/**
 * The old rows store the title as the first description line and list content
 * as bullet lines. Strip the repeated title, turn bullets into rows and keep
 * the remaining prose as the body.
 */
export function parseSignalCopy(
  title: string,
  description: string | null
): { body: string; listItems: SuggyListItem[] } {
  const raw = (description ?? "").replace(/\r\n?/g, "\n");
  if (!raw.trim()) return { body: "", listItems: [] };

  const bodyLines: string[] = [];
  const listItems: SuggyListItem[] = [];
  let firstContentSeen = false;

  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (bodyLines.length > 0) bodyLines.push("");
      continue;
    }

    if (!firstContentSeen) {
      firstContentSeen = true;
      if (cleanLine(trimmed).toLowerCase() === cleanLine(title).toLowerCase()) {
        continue;
      }
    }

    if (/^[•\-*]\s+/.test(trimmed)) {
      const item = parseBullet(trimmed);
      if (item) {
        listItems.push(item);
        continue;
      }
    }

    bodyLines.push(trimmed);
  }

  const body = bodyLines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return { body, listItems };
}

export function formatRelativeTime(iso: string, now: number): string {
  const time = new Date(iso).getTime();
  if (!Number.isFinite(time)) return "";
  const diff = Math.max(0, now - time);
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return `${Math.max(1, minutes)}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

export function formatViewCount(count: number): string {
  const n = Math.max(0, Math.floor(count));
  if (n < 1000) return String(n);
  if (n < 1_000_000) {
    const k = n / 1000;
    return `${k >= 10 ? Math.round(k) : k.toFixed(1).replace(/\.0$/, "")}k`;
  }
  const m = n / 1_000_000;
  return `${m >= 10 ? Math.round(m) : m.toFixed(1).replace(/\.0$/, "")}m`;
}

export function formatResultCount(count: number): string {
  return `${count} ${count === 1 ? "result" : "results"}`;
}

export function signalMatchesQuery(signal: SuggySignal, query: string): boolean {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return true;
  const needle = trimmed.replace(/^#/, "");

  const haystack = [
    signal.title,
    signal.body,
    signal.group.name,
    signal.group.slug,
    signal.group.handle,
    signal.author.name,
    signal.author.username ?? "",
    ...signal.hashtags,
    ...signal.hashtags.map((tag) => `#${tag}`),
  ]
    .join(" ")
    .toLowerCase();

  return haystack.includes(trimmed) || (needle.length > 0 && haystack.includes(needle));
}

export function filterAndSortSignals(
  signals: SuggySignal[],
  tab: SuggyTab,
  query: string
): SuggySignal[] {
  let list = signals.filter((signal) => signalMatchesQuery(signal, query));

  if (tab === "groups") {
    list = list.filter((signal) => signal.group.isJoined);
  }

  if (tab === "top") {
    list = [...list].sort((a, b) => {
      const rate = passRatePct(b.upvotes, b.downvotes) - passRatePct(a.upvotes, a.downvotes);
      if (rate !== 0) return rate;
      const votes =
        signalVoteTotal(b.upvotes, b.downvotes) - signalVoteTotal(a.upvotes, a.downvotes);
      if (votes !== 0) return votes;
      return b.createdAt.localeCompare(a.createdAt);
    });
  } else if (tab === "newest") {
    list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  return list;
}

export function signalShareUrl(id: string): string {
  if (typeof window === "undefined") return `/suggy/${id}`;
  return `${window.location.origin}/suggy/${id}`;
}
