"use client";

import { useEffect, useState } from "react";
import { Bookmark, Heart, MessageCircle, MoreHorizontal, Send, Share2, Trash2 } from "lucide-react";
import { PostMediaGrid } from "@/components/media/PostMediaGrid";
import { LinkifiedText } from "@/components/ui/linkified-text";
import { Avatar } from "@/components/ui/avatar";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import { relativeTime, type HomePost } from "@/lib/home-feed";
import { profilePath } from "@/lib/urls";

export function PostCard({
  post,
  onOpenProfile,
  showToast,
  onLike,
  onReply,
  onSave,
  onDelete,
  onRefresh,
}: {
  post: HomePost;
  onOpenProfile?: (person: { name: string; handle?: string; avatar?: string | null }) => void;
  showToast: (message: string) => void;
  onLike: (post: HomePost, liked: boolean) => void | Promise<void>;
  onReply: (post: HomePost, body: string) => Promise<boolean | void> | boolean | void;
  onSave?: (post: HomePost, saved: boolean) => void | Promise<void>;
  onDelete?: (post: HomePost) => void | Promise<void>;
  onRefresh?: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [liked, setLiked] = useState(post.likedByMe);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [saved, setSaved] = useState(post.savedByMe);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => setNow(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, []);
  const handle = post.author.username ? `@${post.author.username}` : "";
  const href = profilePath(post.author.username) ?? "/profile";
  const when = now !== null ? relativeTime(post.createdAt, now) : "";

  const toggleLike = () => {
    const next = !liked;
    setLiked(next);
    setLikeCount((value) => Math.max(0, value + (next ? 1 : -1)));
    void onLike(post, next);
  };

  const toggleSave = () => {
    if (!onSave) {
      showToast("Sign in to save posts");
      return;
    }
    const next = !saved;
    setSaved(next);
    void onSave(post, next);
  };

  const submitReply = async () => {
    const text = replyText.trim();
    if (!text || submitting) return;
    setSubmitting(true);
    try {
      const ok = await onReply(post, text);
      if (ok !== false) {
        setReplyText("");
        setReplyOpen(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const copyText = async () => {
    setMenuOpen(false);
    try {
      await navigator.clipboard.writeText(post.body);
      showToast("Post text copied");
    } catch {
      showToast("Copy is unavailable here");
    }
  };

  const share = async () => {
    setMenuOpen(false);
    const url = `${window.location.origin}${href}`;
    try {
      if (navigator.share) await navigator.share({ text: post.body, url });
      else {
        await navigator.clipboard.writeText(url);
        showToast("Link copied");
      }
    } catch {
      // User dismissed the share sheet.
    }
  };

  return (
    <article className="card static-card relative p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <button
          type="button"
          aria-label={`View ${post.author.name}'s profile`}
          onClick={() =>
            onOpenProfile?.({
              name: post.author.name,
              handle,
              avatar: post.author.avatarUrl,
            })
          }
          className="shrink-0 rounded-full"
        >
          <Avatar src={post.author.avatarUrl} name={post.author.name} size={46} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <button
              type="button"
              onClick={() =>
                onOpenProfile?.({
                  name: post.author.name,
                  handle,
                  avatar: post.author.avatarUrl,
                })
              }
              className="card-title cursor-pointer text-[15px] font-bold tracking-tight hover:underline"
            >
              {post.author.name}
            </button>
            <span className="truncate text-[13px] text-[var(--muted)]">
              {handle ? `${handle} · ${when}` : when}
            </span>
          </p>
        </div>
        <div className="relative">
          <button
            type="button"
            aria-label="Post actions"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--silver)] transition hover:bg-[var(--surface-3)] hover:text-white"
          >
            <MoreHorizontal size={18} aria-hidden />
          </button>
          {menuOpen ? (
            <AnchoredMenu label="Post actions" className="right-0 top-[calc(100%+6px)] w-48" onClose={() => setMenuOpen(false)}>
              <button type="button" role="menuitem" onClick={copyText} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] font-semibold text-zinc-200 hover:bg-[var(--surface-3)]">
                Copy text
              </button>
              <button type="button" role="menuitem" onClick={share} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] font-semibold text-zinc-200 hover:bg-[var(--surface-3)]">
                <Share2 size={15} aria-hidden /> Share
              </button>
              {post.isMine && onDelete ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    void onDelete(post);
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] font-semibold text-red-400 hover:bg-[var(--surface-3)]"
                >
                  <Trash2 size={15} aria-hidden /> Delete post
                </button>
              ) : null}
            </AnchoredMenu>
          ) : null}
        </div>
      </div>

      {post.body.trim() ? (
        <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-zinc-100 [overflow-wrap:anywhere]">
          <LinkifiedText text={post.body} />
        </p>
      ) : null}
      {post.hashtags.length > 0 ? (
        <p className="mt-2 text-[14px] font-medium text-zinc-300">
          {post.hashtags.map((tag) => `#${tag}`).join(" ")}
        </p>
      ) : null}
      {post.media.length > 0 ? (
        <div className="mt-3.5">
          <PostMediaGrid media={post.media} alt={`${post.author.name} post image`} title={`${post.author.name}'s post`} />
        </div>
      ) : null}

      <div className="card-stats mt-3.5 flex items-center gap-1 border-t border-[var(--line)] pt-2.5">
        <button
          type="button"
          aria-label="Like"
          aria-pressed={liked}
          onClick={toggleLike}
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[13px] font-semibold transition hover:bg-[var(--surface-3)] ${liked ? "text-white" : "text-[var(--silver)]"}`}
        >
          <Heart size={17} className={liked ? "fill-white" : ""} aria-hidden /> {likeCount}
        </button>
        <button
          type="button"
          aria-label="Reply"
          onClick={() => setReplyOpen((open) => !open)}
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[13px] font-semibold text-[var(--silver)] transition hover:bg-[var(--surface-3)]"
        >
          <MessageCircle size={17} aria-hidden /> {post.replyCount}
        </button>
        <button
          type="button"
          aria-label={saved ? "Remove from saved" : "Save post"}
          aria-pressed={saved}
          onClick={toggleSave}
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[13px] font-semibold transition hover:bg-[var(--surface-3)] ${saved ? "text-white" : "text-[var(--silver)]"}`}
        >
          <Bookmark size={16} className={saved ? "fill-white" : ""} aria-hidden />
          {saved ? "Saved" : "Save"}
        </button>
        <button
          type="button"
          aria-label="Share post"
          onClick={share}
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[13px] font-semibold text-[var(--silver)] transition hover:bg-[var(--surface-3)]"
        >
          <Send size={16} aria-hidden /> Share
        </button>
        {onRefresh ? (
          <button type="button" onClick={onRefresh} className="ml-auto text-[12px] font-semibold text-[var(--muted)] hover:text-white">
            Refresh
          </button>
        ) : null}
      </div>

      {post.replies.length > 0 || replyOpen || post.replyCount > 0 ? (
        <div className="mt-3 border-t border-[var(--line)] pt-3">
          {post.replies.map((reply) => (
            <div key={reply.id} className="mb-2 flex items-start gap-2.5">
              <Avatar src={reply.author.avatarUrl} name={reply.author.name} size={28} />
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-semibold text-zinc-200">
                  {reply.author.name}
                  {reply.author.username ? (
                    <span className="ml-1 font-normal text-[var(--muted)]">@{reply.author.username}</span>
                  ) : null}
                </p>
                <p className="text-[13px] leading-relaxed text-[var(--silver)] [overflow-wrap:anywhere]">
                  <LinkifiedText text={reply.body} />
                </p>
              </div>
            </div>
          ))}
          {!replyOpen && post.replyCount > post.replies.length ? (
            <button type="button" onClick={() => setReplyOpen(true)} className="text-[12px] font-semibold text-[var(--accent)]">
              View {post.replyCount - post.replies.length} more replies
            </button>
          ) : null}
          {replyOpen ? (
            <div className="mt-2 flex items-center gap-2">
              <input
                value={replyText}
                onChange={(event) => setReplyText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void submitReply();
                  }
                }}
                placeholder="Write a reply"
                aria-label="Write a reply"
                className="min-w-0 flex-1 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-4 py-2 text-[13px] text-zinc-100 outline-none placeholder:text-[var(--muted)] focus:border-[var(--line-strong)]"
              />
              <button
                type="button"
                disabled={submitting || !replyText.trim()}
                onClick={() => void submitReply()}
                className="rounded-full bg-white px-4 py-2 text-[12px] font-bold text-zinc-950 disabled:opacity-40"
              >
                {submitting ? "Posting…" : "Reply"}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

export default PostCard;
