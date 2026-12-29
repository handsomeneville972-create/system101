"use client";

export type PostEngagementPatch = {
  liked?: boolean;
  likeCount?: number;
  saved?: boolean;
  reposted?: boolean;
  repostCount?: number;
  replyCount?: number;
};

export const POST_ENGAGEMENT_EVENT = "ds:post-engagement";
const STORAGE_KEY = "ds.post-engagement.v1";

let cache: Record<string, PostEngagementPatch> | null = null;

function readCache(): Record<string, PostEngagementPatch> {
  if (typeof window === "undefined") return {};
  if (cache) return cache;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    cache = raw ? (JSON.parse(raw) as Record<string, PostEngagementPatch>) : {};
  } catch {
    cache = {};
  }
  return cache ?? {};
}

function persistCache() {
  if (typeof window === "undefined" || !cache) return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Storage may be unavailable.
  }
}

export function getPostEngagement(postId: string): PostEngagementPatch | null {
  return readCache()[postId] ?? null;
}

export function updatePostEngagement(
  postId: string,
  patch: PostEngagementPatch,
) {
  if (!postId) return;
  const all = readCache();
  const next = { ...(all[postId] ?? {}), ...patch };
  all[postId] = next;
  persistCache();
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(POST_ENGAGEMENT_EVENT, {
        detail: { postId, ...next },
      }),
    );
  }
}

export function clearPostEngagement(postId: string) {
  const all = readCache();
  if (!(postId in all)) return;
  delete all[postId];
  persistCache();
}

export function applyPostEngagement<
  T extends {
    id: string;
    likedByMe?: boolean;
    likeCount?: number;
    savedByMe?: boolean;
    repostedByMe?: boolean;
    repostCount?: number;
    replyCount?: number;
  },
>(post: T): T {
  const patch = getPostEngagement(post.id);
  if (!patch) return post;
  return {
    ...post,
    ...(patch.liked !== undefined ? { likedByMe: patch.liked } : {}),
    ...(patch.likeCount !== undefined ? { likeCount: patch.likeCount } : {}),
    ...(patch.saved !== undefined ? { savedByMe: patch.saved } : {}),
    ...(patch.reposted !== undefined ? { repostedByMe: patch.reposted } : {}),
    ...(patch.repostCount !== undefined ? { repostCount: patch.repostCount } : {}),
    ...(patch.replyCount !== undefined ? { replyCount: patch.replyCount } : {}),
  };
}
