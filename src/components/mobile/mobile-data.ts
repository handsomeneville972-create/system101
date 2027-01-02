export type MobilePillar = "Posts" | "Signals" | "Shelf" | "Apps";
export type MobileScreen = "home" | "guilds" | "networking";
export type VideoSurface = "feed" | "preview" | "viewer";

export type QuoteRef = {
  name: string;
  handle: string;
  initials: string;
  hue: string;
  text: string;
};

export type FeedMedia = {
  src: string;
  alt: string;
  kind: "image" | "video";
  poster?: string;
};

export type FeedPost = {
  id: string;
  name: string;
  handle: string;
  time: string;
  hue: string;
  initials: string;
  verified: boolean;
  premiumBadge?: boolean;
  text: string;
  media?: FeedMedia;
  likes: number;
  comments: number;
  quote?: QuoteRef;
  mine?: boolean;
  stamp?: string;
  real?: boolean;
  profileId?: string;
  avatarUrl?: string | null;
  likedByMe?: boolean;
  savedByMe?: boolean;
  repostedByMe?: boolean;
  repostCount?: number;
  replyCount?: number;
};

export type CommentItem = {
  id: string;
  name: string;
  handle: string;
  initials: string;
  hue: string;
  text: string;
  time: string;
  likes: number;
  mine?: boolean;
};

export const FEED_TEXT_LIMIT = 240;

export const EMOJIS = [
  "😀", "😂", "😍", "🥰", "😎", "🤔", "🙌", "👏",
  "🔥", "💯", "✨", "🚀", "❤️", "💡", "📚", "📈",
  "🎯", "👀", "🤝", "🙏", "😅", "😭", "😮", "🤯",
  "🤩", "😴", "🌙", "☀️", "⚡", "💎", "🏆", "💬",
];

export function compactNumber(n: number): string {
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, "")}M`;
  }
  if (n >= 1000) {
    return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "")}K`;
  }
  return `${n}`;
}

export function formatVideoTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
}
