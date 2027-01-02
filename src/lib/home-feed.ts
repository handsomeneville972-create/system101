/**
 * Pure Home feed types and rules. Kept free of server imports so client
 * components can use them without pulling in the Supabase server client.
 */

export const HOME_FEED_PAGE_SIZE = 12;
export const HOME_POST_MAX_LENGTH = 1200;
export const HOME_REPLY_MAX_LENGTH = 500;
export const HOME_REPLY_PREVIEW = 3;
export const POST_REPLY_PAGE_SIZE = 8;

export type HomeFeedPerson = {
  id: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
  verified?: boolean;
  premiumBadge?: boolean;
};

export type HomePostReply = {
  id: string;
  postId?: string;
  parentReplyId?: string | null;
  body: string;
  createdAt: string;
  author: HomeFeedPerson;
  likeCount?: number;
  likedByMe?: boolean;
  childCount?: number;
  media?: string[];
};

export type HomeVideo = {
  url: string;
  durationSeconds: number | null;
};

export type HomePost = {
  id: string;
  body: string;
  hashtags: string[];
  media: string[];
  mediaUrls: string[];
  mediaIds: string[];
  video?: HomeVideo | null;
  createdAt: string;
  author: HomeFeedPerson;
  likeCount: number;
  likedByMe: boolean;
  savedByMe: boolean;
  repostedByMe: boolean;
  repostCount: number;
  replyCount: number;
  replies: HomePostReply[];
  isMine: boolean;
};

export type HomeFeedPage = {
  items: HomePost[];
  nextCursor: string | null;
};

export type ProfilePost = {
  id: string;
  body: string;
  hashtags: string[];
  media: string[];
  video?: HomeVideo | null;
  createdAt: string;
  likeCount?: number;
  likedByMe?: boolean;
  savedByMe?: boolean;
  repostedByMe?: boolean;
  repostCount?: number;
  replyCount?: number;
  replies?: HomePostReply[];
};

export function extractHashtags(body: string): string[] {
  const found = body.match(/#[\p{L}\p{N}_-]+/gu) ?? [];
  const tags = found
    .map((tag) => tag.replace(/^#/, "").toLowerCase())
    .filter(Boolean);
  return Array.from(new Set(tags)).slice(0, 8);
}

export function postMatchesQuery(post: HomePost, query: string): boolean {
  const needle = query.trim().replace(/^#/, "").toLowerCase();
  if (!needle) return true;
  return (
    post.body.toLowerCase().includes(needle) ||
    post.hashtags.some((tag) => tag.includes(needle)) ||
    post.author.name.toLowerCase().includes(needle) ||
    (post.author.username ?? "").toLowerCase().includes(needle)
  );
}

export function relativeTime(iso: string, now: number): string {
  const time = new Date(iso).getTime();
  if (!Number.isFinite(time)) return "";
  const diff = Math.max(0, now - time);
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(time).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export type PostConversationReply = {
  id: string;
  postId: string;
  parentReplyId: string | null;
  body: string;
  createdAt: string;
  author: HomeFeedPerson;
  likeCount: number;
  likedByMe: boolean;
  childCount: number;
  media: string[];
};

export type PostConversationData = {
  rootPost: HomePost;
  /** Replies above the focal reply: root-child -> ... -> direct parent. */
  ancestorReplies: PostConversationReply[];
  /** Focal reply when the conversation is opened at a reply. */
  focalReply: PostConversationReply | null;
  /** Direct replies to the focal post / focal reply. */
  replies: PostConversationReply[];
  repliesNextOffset: number | null;
  totalReplyCount: number;
  /** Total replies on the focal node (post or reply). */
  focalReplyCount: number;
};

export type ReplyPage = {
  items: PostConversationReply[];
  nextOffset: number | null;
};

export type ProfileRepost = {
  post: HomePost;
  repostedAt: string;
};
