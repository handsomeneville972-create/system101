"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  deleteHomePost,
  loadMoreHomePosts,
} from "@/lib/actions/home-posts";
import type { HomePost } from "@/lib/home-feed";
import type { ActiveAdCampaign } from "@/lib/data/app-ads";
import { HomeVideoAdCard } from "@/components/ads/HomeVideoAdCard";
import {
  applyPostEngagement,
  clearPostEngagement,
  getPostEngagement,
  POST_ENGAGEMENT_EVENT,
} from "@/lib/post-engagement-cache";
import {
  readHomeFeedState,
  saveHomeFeedState,
} from "@/lib/feed-state";
import { postPath } from "@/lib/urls";
import { SocialPostCard } from "@/components/social/SocialPostCard";
import { PostMediaViewer } from "@/components/media/PostMediaViewer";

export type HomeViewer = {
  id: string;
  name: string;
  handle: string;
  avatarUrl: string | null;
  bio: string;
};

export type HomePageProps = {
  viewer: HomeViewer;
  initialFeed: HomePost[];
  initialCursor: string | null;
  homeAd?: ActiveAdCampaign | null;
  onNavigate: (section: "profile" | "suggy") => void;
};

type EngagementDetail = {
  postId?: string;
  liked?: boolean;
  likeCount?: number;
  saved?: boolean;
  reposted?: boolean;
  repostCount?: number;
  replyCount?: number;
};

function mergeEngagement(post: HomePost, detail: EngagementDetail): HomePost {
  if (detail.postId !== post.id) return post;
  return {
    ...post,
    ...(detail.liked !== undefined ? { likedByMe: detail.liked } : {}),
    ...(detail.likeCount !== undefined ? { likeCount: detail.likeCount } : {}),
    ...(detail.saved !== undefined ? { savedByMe: detail.saved } : {}),
    ...(detail.reposted !== undefined ? { repostedByMe: detail.reposted } : {}),
    ...(detail.repostCount !== undefined ? { repostCount: detail.repostCount } : {}),
    ...(detail.replyCount !== undefined ? { replyCount: detail.replyCount } : {}),
  };
}

export function HomePage({
  viewer,
  initialFeed,
  initialCursor,
  homeAd = null,
}: HomePageProps) {
  const router = useRouter();
  const [toast, setToast] = useState<string | null>(null);
  const [mediaViewer, setMediaViewer] = useState<{
    src: string;
    kind: "image" | "video";
    alt: string;
    width?: number | null;
    height?: number | null;
  } | null>(null);
  const [posts, setPosts] = useState<HomePost[]>(() =>
    initialFeed.map(applyPostEngagement),
  );
  const [cursor, setCursor] = useState<string | null>(initialCursor);
  const [loadingMore, setLoadingMore] = useState(false);
  const toastTimer = useRef<number | undefined>(undefined);
  const postsRef = useRef(posts);
  const cursorRef = useRef(cursor);
  const restoredRef = useRef(false);
  const readyRef = useRef(false);
  const saveTimer = useRef<number | null>(null);
  const scrollRestoreTimer = useRef<number | null>(null);
  const restoreStartTimer = useRef<number | null>(null);
  const restoreReadyTimer = useRef<number | null>(null);

  useEffect(() => {
    postsRef.current = posts;
  }, [posts]);
  useEffect(() => {
    cursorRef.current = cursor;
  }, [cursor]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const persistFeedState = useCallback(() => {
    if (!readyRef.current) return;
    let anchorId: string | null = null;
    let anchorOffset: number | null = null;
    const nodes = document.querySelectorAll<HTMLElement>("article[data-post-id]");
    for (const node of nodes) {
      const rect = node.getBoundingClientRect();
      if (rect.width > 0 && rect.bottom > 84) {
        anchorId = node.getAttribute("data-post-id");
        anchorOffset = rect.top;
        break;
      }
    }
    saveHomeFeedState(viewer.id, {
      posts: postsRef.current,
      cursor: cursorRef.current,
      scrollY: window.scrollY,
      anchorId,
      anchorOffset,
    });
  }, [viewer.id]);

  const restoreScroll = useCallback(
    (saved: NonNullable<ReturnType<typeof readHomeFeedState>>) => {
      const apply = () => {
        const anchor =
          saved.anchorId &&
          Array.from(
            document.querySelectorAll<HTMLElement>(
              `article[data-post-id="${CSS.escape(saved.anchorId)}"]`,
            ),
          ).find((node) => node.getBoundingClientRect().width > 0);
        if (anchor && saved.anchorOffset !== null) {
          const delta = anchor.getBoundingClientRect().top - saved.anchorOffset;
          window.scrollTo(0, Math.max(0, window.scrollY + delta));
        } else {
          window.scrollTo(0, Math.max(0, saved.scrollY));
        }
      };
      apply();
      window.requestAnimationFrame(() => {
        apply();
        window.requestAnimationFrame(apply);
      });
      if (scrollRestoreTimer.current !== null) {
        window.clearTimeout(scrollRestoreTimer.current);
      }
      scrollRestoreTimer.current = window.setTimeout(apply, 180);
    },
    [],
  );

  // Restore the timeline (posts, pagination, scroll anchor) when returning
  // from a conversation or profile. The server feed stays untouched until
  // the member explicitly refreshes or navigates to a new page.
  useEffect(() => {
    // Runs on mount and whenever Next reactivates this cached route on
    // back/forward, so the latest session timeline is always restored.
    const saved = readHomeFeedState(viewer.id);
    if (saved && saved.posts.length > 0) {
      restoredRef.current = true;
      const restoredPosts = saved.posts.map((post) => {
        const patch = getPostEngagement(post.id);
        return patch ? applyPostEngagement(post) : post;
      });
      if (restoreStartTimer.current !== null) {
        window.clearTimeout(restoreStartTimer.current);
      }
      if (restoreReadyTimer.current !== null) {
        window.clearTimeout(restoreReadyTimer.current);
      }
      restoreStartTimer.current = window.setTimeout(() => {
        restoreStartTimer.current = null;
        setPosts(restoredPosts);
        setCursor(saved.cursor);
        restoreReadyTimer.current = window.setTimeout(() => {
          restoreReadyTimer.current = null;
          restoreScroll(saved);
          readyRef.current = true;
        }, 40);
      }, 0);
    } else if (!readyRef.current) {
      readyRef.current = true;
    }
    return () => {
      if (scrollRestoreTimer.current !== null) {
        window.clearTimeout(scrollRestoreTimer.current);
        scrollRestoreTimer.current = null;
      }
      if (restoreStartTimer.current !== null) {
        window.clearTimeout(restoreStartTimer.current);
        restoreStartTimer.current = null;
      }
      if (restoreReadyTimer.current !== null) {
        window.clearTimeout(restoreReadyTimer.current);
        restoreReadyTimer.current = null;
      }
    };
  }, [restoreScroll, viewer.id]);

  useEffect(() => {
    if (restoredRef.current) {
      restoredRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      setPosts(initialFeed.map(applyPostEngagement));
      setCursor(initialCursor);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialFeed, initialCursor]);

  useEffect(() => {
    if (!readyRef.current) return;
    persistFeedState();
  }, [persistFeedState, posts, cursor]);

  useEffect(() => {
    const onScroll = () => {
      if (!readyRef.current) return;
      if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
      saveTimer.current = window.setTimeout(() => {
        saveTimer.current = null;
        persistFeedState();
      }, 140);
    };
    const onPageHide = () => persistFeedState();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", onPageHide);
      if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    };
  }, [persistFeedState]);

  useEffect(() => {
    const onEngagement = (event: Event) => {
      const detail = (event as CustomEvent<EngagementDetail>).detail;
      if (!detail?.postId) return;
      setPosts((previous) =>
        previous.map((item) => mergeEngagement(item, detail)),
      );
    };
    window.addEventListener(POST_ENGAGEMENT_EVENT, onEngagement);
    return () => window.removeEventListener(POST_ENGAGEMENT_EVENT, onEngagement);
  }, []);

  const handleDelete = useCallback(
    async (post: HomePost) => {
      const result = await deleteHomePost(post.id);
      if (!result.ok) {
        showToast(result.error ?? "Could not delete that post.");
        return;
      }
      clearPostEngagement(post.id);
      setPosts((previous) => previous.filter((item) => item.id !== post.id));
      showToast("Post deleted");
    },
    [showToast],
  );

  const handleOpenPost = useCallback(
    (post: HomePost) => {
      persistFeedState();
      router.push(postPath(post.id));
    },
    [persistFeedState, router],
  );

  const handleExpandMedia = useCallback(
    (src: string, kind: "image" | "video", alt: string, width?: number | null, height?: number | null) => {
      persistFeedState();
      setMediaViewer({ src, kind, alt, width, height });
    },
    [persistFeedState],
  );

  const handleCloseMediaViewer = useCallback(() => {
    setMediaViewer(null);
  }, []);

  const handleLoadMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await loadMoreHomePosts(cursor);
      setPosts((previous) => {
        const seen = new Set(previous.map((item) => item.id));
        const next = page.items
          .filter((item) => !seen.has(item.id))
          .map((item) => {
            const cached = getPostEngagement(item.id);
            return cached ? applyPostEngagement(item) : item;
          });
        return [...previous, ...next];
      });
      setCursor(page.nextCursor);
    } catch {
      showToast("Could not load older posts.");
    } finally {
      setLoadingMore(false);
    }
  };

  const refresh = useCallback(() => router.refresh(), [router]);

  const postList = useMemo(() => {
    const adIndex = posts.length > 0 ? Math.min(1, posts.length - 1) : -1;
    return posts.flatMap((post, index) => {
      const card = (
        <SocialPostCard
          key={post.id}
          post={post}
          showToast={showToast}
          onDelete={handleDelete}
          onOpen={handleOpenPost}
          onRefresh={refresh}
          onExpandMedia={handleExpandMedia}
        />
      );
      if (homeAd && index === adIndex) {
        return [
          <Fragment key={`${post.id}-wrap`}>
            {card}
            <HomeVideoAdCard campaign={homeAd} variant="desktop" />
          </Fragment>,
        ];
      }
      return [card];
    });
  }, [handleDelete, handleExpandMedia, handleOpenPost, homeAd, posts, refresh, showToast]);

  return (
    <div className="min-h-screen w-full">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-neutral-800 bg-black/85 px-4 py-3 backdrop-blur-xl">
        <h1 className="text-xl font-bold tracking-tight">Home</h1>
      </header>

      <div className="flex flex-col gap-4 p-3 sm:p-4">
        {posts.length === 0 ? (
          <section className="rounded-2xl border border-neutral-800 bg-neutral-950 p-8 text-center">
            <h2 className="text-lg font-bold">No posts yet</h2>
            <p className="mt-1 text-sm text-neutral-500">
              Use Upload in the sidebar to share the first update.
            </p>
          </section>
        ) : (
          postList
        )}

        {cursor ? (
          <button
            type="button"
            onClick={() => void handleLoadMore()}
            disabled={loadingMore}
            className="mx-auto rounded-full bg-neutral-900 px-5 py-2.5 text-[13px] font-bold text-zinc-100 transition hover:bg-neutral-800 disabled:opacity-50"
          >
            {loadingMore ? "Loading…" : "Load older posts"}
          </button>
        ) : null}
      </div>

      {mediaViewer ? (
        <PostMediaViewer
          src={mediaViewer.src}
          kind={mediaViewer.kind}
          alt={mediaViewer.alt}
          width={mediaViewer.width}
          height={mediaViewer.height}
          onClose={handleCloseMediaViewer}
          title="Media"
        />
      ) : null}

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="toast-in fixed bottom-24 left-1/2 z-[90] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full border border-neutral-800 bg-neutral-900 px-5 py-2.5 text-center text-[14px] font-semibold text-white shadow-2xl md:bottom-6"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}

export default HomePage;
