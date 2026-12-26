"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  deleteHomePost,
  loadMoreHomePosts,
  replyToHomePost,
  toggleHomePostLike,
  toggleHomePostSave,
} from "@/lib/actions/home-posts";
import type { HomePost } from "@/lib/home-feed";
import { PostCard } from "./PostCard";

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
  onNavigate: (section: "profile" | "suggy") => void;
};

export function HomePage({
  viewer,
  initialFeed,
  initialCursor,
  onNavigate,
}: HomePageProps) {
  const router = useRouter();
  const [toast, setToast] = useState<string | null>(null);
  const [posts, setPosts] = useState<HomePost[]>(initialFeed);
  const [cursor, setCursor] = useState<string | null>(initialCursor);
  const [loadingMore, setLoadingMore] = useState(false);
  const toastTimer = useRef<number | undefined>(undefined);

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

  useEffect(() => {
    setPosts(initialFeed);
    setCursor(initialCursor);
  }, [initialFeed, initialCursor]);

  const handleLike = useCallback(
    async (post: HomePost, liked: boolean) => {
      const result = await toggleHomePostLike(post.id, liked);
      if (!result.ok) {
        showToast(result.error ?? "Could not update that like.");
        router.refresh();
        return;
      }
      setPosts((previous) =>
        previous.map((item) =>
          item.id === post.id
            ? {
                ...item,
                likedByMe: liked,
                likeCount: Math.max(0, item.likeCount + (liked ? 1 : -1)),
              }
            : item,
        ),
      );
    },
    [router, showToast],
  );

  const handleReply = useCallback(
    async (post: HomePost, body: string) => {
      const result = await replyToHomePost(post.id, body);
      if (!result.ok) {
        showToast(result.error ?? "Could not post that reply.");
        return false;
      }
      setPosts((previous) =>
        previous.map((item) =>
          item.id === post.id
            ? {
                ...item,
                replyCount: item.replyCount + 1,
                replies: [
                  ...item.replies,
                  {
                    id: result.reply.id,
                    body: result.reply.body,
                    createdAt: result.reply.createdAt,
                    author: {
                      id: result.reply.author.id,
                      name: result.reply.author.name || viewer.name,
                      username: result.reply.author.username,
                      avatarUrl: result.reply.author.avatarUrl ?? viewer.avatarUrl,
                    },
                  },
                ].slice(-3),
              }
            : item,
        ),
      );
      showToast("Reply posted");
      return true;
    },
    [showToast, viewer.avatarUrl, viewer.name],
  );

  const handleSave = useCallback(
    async (post: HomePost, saved: boolean) => {
      const result = await toggleHomePostSave(post.id, saved);
      if (!result.ok) {
        showToast(result.error ?? "Could not update that bookmark.");
        return;
      }
      setPosts((previous) =>
        previous.map((item) =>
          item.id === post.id ? { ...item, savedByMe: saved } : item,
        ),
      );
      showToast(saved ? "Saved to bookmarks" : "Removed from bookmarks");
    },
    [showToast],
  );

  const handleDelete = useCallback(
    async (post: HomePost) => {
      const result = await deleteHomePost(post.id);
      if (!result.ok) {
        showToast(result.error ?? "Could not delete that post.");
        return;
      }
      setPosts((previous) => previous.filter((item) => item.id !== post.id));
      showToast("Post deleted");
    },
    [showToast],
  );

  const handleLoadMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await loadMoreHomePosts(cursor);
      setPosts((previous) => [...previous, ...page.items]);
      setCursor(page.nextCursor);
    } catch {
      showToast("Could not load older posts.");
    } finally {
      setLoadingMore(false);
    }
  };

  const openProfile = (person: { name: string; handle?: string; avatar?: string | null }) => {
    if (
      (person.handle && person.handle.toLowerCase() === viewer.handle.toLowerCase()) ||
      person.name === viewer.name
    ) {
      onNavigate("profile");
      return;
    }
    const handle = person.handle?.replace(/^@+/, "");
    if (handle) router.push(`/@${handle}`);
    else showToast("Profile unavailable");
  };

  const refresh = () => router.refresh();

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
          posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onOpenProfile={openProfile}
              showToast={showToast}
              onLike={handleLike}
              onReply={handleReply}
              onSave={handleSave}
              onDelete={handleDelete}
              onRefresh={refresh}
            />
          ))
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
