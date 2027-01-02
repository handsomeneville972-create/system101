"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Copy,
  Heart,
  Link2,
  MessageCircle,
  MoreHorizontal,
  Repeat2,
  Send,
  Share2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import { LinkifiedText } from "@/components/ui/linkified-text";
import { PostMedia } from "@/components/media/PostMedia";
import { PostMediaGrid } from "@/components/media/PostMediaGrid";
import { ProfilePreviewTrigger } from "@/components/social/ProfilePreviewTrigger";
import { PremiumBadge, VerifiedBadge } from "@/components/social/UserBadges";
import { usePostEngagement } from "@/components/social/usePostEngagement";
import { editHomePost } from "@/lib/actions/home-posts";
import { copySocialLink, copySocialText, shareSocialLink } from "@/lib/social-share";
import { relativeTime, type HomePost } from "@/lib/home-feed";
import { postPath, profilePath } from "@/lib/urls";

export function formatPostDate(iso: string): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "";
  return date.toLocaleString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'a, button, input, textarea, select, [role="button"], [role="menuitem"], [data-profile-trigger], [data-no-post-open]',
    ),
  );
}

export function SocialPostCard({
  post,
  variant = "feed",
  showToast,
  onDelete,
  onOpen,
  onReply,
  onRefresh,
  repostedBy,
  onExpandMedia,
}: {
  post: HomePost;
  variant?: "feed" | "detail";
  showToast: (message: string) => void;
  onDelete?: (post: HomePost) => void | Promise<void>;
  onOpen?: (post: HomePost) => void;
  onReply?: (post: HomePost) => void;
  onRefresh?: () => void;
  repostedBy?: string | null;
  /** Opens the immersive media viewer for a post attachment. */
  onExpandMedia?: (
    src: string,
    kind: "image" | "video",
    alt: string,
    width?: number | null,
    height?: number | null,
  ) => void;
}) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(post.body);
  const [editBusy, setEditBusy] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const engagement = usePostEngagement({
    id: post.id,
    likedByMe: post.likedByMe,
    likeCount: post.likeCount,
    savedByMe: post.savedByMe,
    repostedByMe: post.repostedByMe,
    repostCount: post.repostCount,
    replyCount: post.replyCount,
    showToast,
  });

  useEffect(() => {
    const timer = window.setTimeout(() => setNow(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const handle = post.author.username ? `@${post.author.username}` : "";
  const profileHref = profilePath(post.author.username) ?? `/@${post.author.id}`;
  const when = now !== null ? relativeTime(post.createdAt, now) : "";
  const path = postPath(post.id);

  const openPost = useCallback(() => {
    if (onOpen) onOpen(post);
    else router.push(path);
  }, [onOpen, path, post, router]);

  const openReply = useCallback(
    (event: React.MouseEvent) => {
      event.stopPropagation();
      if (onReply) onReply(post);
      else router.push(`${path}?compose=1`);
    },
    [onReply, path, post, router],
  );

  const handleArticleClick = (event: React.MouseEvent<HTMLElement>) => {
    if (variant !== "feed") return;
    if (isInteractiveTarget(event.target)) return;
    if (window.getSelection()?.toString()) return;
    openPost();
  };

  const saveEdit = async () => {
    if (editBusy) return;
    setEditBusy(true);
    try {
      const result = await editHomePost(post.id, editText);
      if (!result.ok) {
        showToast(result.error ?? "Could not edit that post.");
        return;
      }
      setEditing(false);
      showToast("Post updated");
      router.refresh();
    } finally {
      setEditBusy(false);
    }
  };

  const copyText = async () => {
    setMenuOpen(false);
    const ok = await copySocialText(post.body);
    showToast(ok ? "Post text copied" : "Copy is unavailable here");
  };

  const copyLink = async () => {
    setMenuOpen(false);
    const ok = await copySocialLink(path);
    showToast(ok ? "Link copied" : "Copy is unavailable here");
  };

  const share = async (event?: React.MouseEvent) => {
    event?.stopPropagation();
    setMenuOpen(false);
    const result = await shareSocialLink(
      path,
      post.author.name,
      post.body.slice(0, 120) || post.author.name,
    );
    if (result === "copied") showToast("Link copied");
    else if (result === "error") showToast("Share is unavailable here");
  };

  const authorAvatar = (
    <ProfilePreviewTrigger
      profileId={post.author.id}
      username={post.author.username}
      name={post.author.name}
      href={profileHref}
      ariaLabel={`View ${post.author.name}'s profile`}
      className={
        variant === "detail"
          ? "sp-thread-avatar-link"
          : "shrink-0 rounded-full"
      }
    >
      <Avatar
        src={post.author.avatarUrl}
        name={post.author.name}
        size={variant === "detail" ? 52 : 46}
      />
    </ProfilePreviewTrigger>
  );

  const nameNode = (
    <ProfilePreviewTrigger
      profileId={post.author.id}
      username={post.author.username}
      name={post.author.name}
      href={profileHref}
      className={
        variant === "detail"
          ? "sp-detail-name sp-post-author-link"
          : "card-title sp-post-author-link text-[15px] font-bold tracking-tight"
      }
    >
      {post.author.name}
    </ProfilePreviewTrigger>
  );

  const menu = menuOpen ? (
    <AnchoredMenu
      label="Post actions"
      className="right-0 top-[calc(100%+6px)] w-48"
      onClose={() => setMenuOpen(false)}
    >
      <button
        type="button"
        role="menuitem"
        onClick={() => void copyText()}
        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] font-semibold text-zinc-200 hover:bg-white/10"
      >
        <Copy size={15} aria-hidden="true" /> Copy text
      </button>
      <button
        type="button"
        role="menuitem"
        onClick={() => void copyLink()}
        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] font-semibold text-zinc-200 hover:bg-white/10"
      >
        <Link2 size={15} aria-hidden="true" /> Copy link
      </button>
      <button
        type="button"
        role="menuitem"
        onClick={(event) => void share(event)}
        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] font-semibold text-zinc-200 hover:bg-white/10"
      >
        <Share2 size={15} aria-hidden="true" /> Share
      </button>
      {post.isMine ? (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setMenuOpen(false);
            setEditText(post.body);
            setEditing(true);
          }}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] font-semibold text-zinc-200 hover:bg-white/10"
        >
          Edit post
        </button>
      ) : null}
      {post.isMine && onDelete ? (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setMenuOpen(false);
            void onDelete(post);
          }}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] font-semibold text-red-400 hover:bg-white/10"
        >
          <Trash2 size={15} aria-hidden="true" /> Delete post
        </button>
      ) : null}
    </AnchoredMenu>
  ) : null;

  if (variant === "detail") {
    return (
      <article className="sp-detail-card" data-post-id={post.id} data-variant="detail">
        <div className="sp-detail-rail">{authorAvatar}</div>
        <div className="sp-detail-main">
          <div className="sp-detail-byline">
            {nameNode}
            {post.author.verified ? <VerifiedBadge size={15} /> : null}
            {post.author.premiumBadge ? <PremiumBadge compact /> : null}
            {handle ? (
              <ProfilePreviewTrigger
                profileId={post.author.id}
                username={post.author.username}
                name={post.author.name}
                href={profileHref}
                className="sp-detail-meta sp-post-author-link"
              >
                {handle}
              </ProfilePreviewTrigger>
            ) : null}
            <div className="relative ml-auto" ref={menuRef}>
              <button
                type="button"
                aria-label="Post actions"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={(event) => {
                  event.stopPropagation();
                  setMenuOpen((open) => !open);
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--silver)] transition hover:bg-white/10 hover:text-white"
              >
                <MoreHorizontal size={18} aria-hidden="true" />
              </button>
              {menu}
            </div>
          </div>

          {editing ? (
            <div className="mt-2 rounded-2xl border border-white/12 bg-white/[0.03] p-2.5" data-no-post-open onClick={(event) => event.stopPropagation()}>
              <textarea
                value={editText}
                onChange={(event) => setEditText(event.target.value)}
                rows={4}
                aria-label="Edit post text"
                className="w-full resize-y rounded-xl border border-white/10 bg-black px-3 py-2 text-[14px] leading-relaxed text-white outline-none focus:border-white/30"
              />
              <div className="mt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setEditing(false)} className="rounded-full border border-white/15 px-3.5 py-1.5 text-[12px] font-bold text-zinc-300 hover:bg-white/10">
                  Cancel
                </button>
                <button type="button" disabled={editBusy} onClick={() => void saveEdit()} className="rounded-full bg-white px-4 py-1.5 text-[12px] font-extrabold text-zinc-950 disabled:opacity-50">
                  {editBusy ? "Saving…" : "Save"}
                </button>
              </div>
            </div>
          ) : post.body.trim() ? (
            <p className="sp-detail-text">
              <LinkifiedText text={post.body} />
            </p>
          ) : null}

          {post.hashtags.length > 0 ? (
            <div className="sp-detail-hashtags">
              {post.hashtags.map((tag) => (
                <span key={tag}>#{tag}</span>
              ))}
            </div>
          ) : null}

          {post.media.length > 0 ? (
            <div
              className="sp-detail-media"
              onClick={(event) => event.stopPropagation()}
              data-no-post-open
            >
              <PostMediaGrid
                media={post.media}
                alt={`${post.author.name} post image`}
                title={`${post.author.name}'s post`}
              />
            </div>
          ) : null}
          {post.video?.url ? (
            <div
              className="sp-detail-media"
              onClick={(event) => event.stopPropagation()}
              data-no-post-open
            >
              <PostMedia
                src={post.video.url}
                alt={`Video by ${post.author.name}`}
                kind="video"
                mode="detail"
                controls={true}
                muted={true}
                playsInline={true}
                className="w-full"
                onExpand={() => {
                  onExpandMedia?.(
                    post.video?.url ?? "",
                    "video",
                    `Video by ${post.author.name}`,
                    null,
                    null,
                  );
                }}
              />
            </div>
          ) : null}

          <p className="sp-detail-time" suppressHydrationWarning>
            <time dateTime={post.createdAt}>{formatPostDate(post.createdAt)}</time>
            <span aria-hidden="true">·</span>
            <Link href={path} onClick={(event) => event.stopPropagation()}>
              Post
            </Link>
          </p>

          <div
            className="sp-detail-actions"
            data-no-post-open
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="sp-detail-action"
              aria-label={`Reply to post by ${post.author.name}`}
              onClick={openReply}
            >
              <MessageCircle size={19} strokeWidth={1.75} aria-hidden="true" />
              <span>{engagement.replyCount}</span>
            </button>
            <button
              type="button"
              className="sp-detail-action"
              aria-label={
                engagement.reposted
                  ? `Remove repost of post by ${post.author.name}`
                  : `Repost post by ${post.author.name}`
              }
              aria-pressed={engagement.reposted}
              data-active={engagement.reposted ? "true" : "false"}
              onClick={(event) => {
                event.stopPropagation();
                void engagement.toggleRepost();
              }}
            >
              <Repeat2 size={20} strokeWidth={1.75} aria-hidden="true" />
              <span>{engagement.repostCount}</span>
            </button>
            <button
              type="button"
              className="sp-detail-action"
              aria-label={
                engagement.liked
                  ? `Unlike post by ${post.author.name}`
                  : `Like post by ${post.author.name}`
              }
              aria-pressed={engagement.liked}
              data-active={engagement.liked ? "true" : "false"}
              onClick={(event) => {
                event.stopPropagation();
                void engagement.toggleLike();
              }}
            >
              <Heart
                size={19}
                strokeWidth={1.75}
                fill={engagement.liked ? "currentColor" : "none"}
                aria-hidden="true"
              />
              <span>{engagement.likeCount}</span>
            </button>
            <button
              type="button"
              className="sp-detail-action"
              aria-label={
                engagement.saved ? "Remove from bookmarks" : "Bookmark post"
              }
              aria-pressed={engagement.saved}
              data-active={engagement.saved ? "true" : "false"}
              onClick={(event) => {
                event.stopPropagation();
                void engagement.toggleSave();
              }}
            >
              <Bookmark
                size={19}
                strokeWidth={1.75}
                fill={engagement.saved ? "currentColor" : "none"}
                aria-hidden="true"
              />
              <span className="sr-only">
                {engagement.saved ? "Saved" : "Bookmark"}
              </span>
            </button>
            <button
              type="button"
              className="sp-detail-action"
              aria-label={`Share post by ${post.author.name}`}
              onClick={(event) => void share(event)}
            >
              <Send size={19} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <Link
              href={`/keenlea?context=${path}`}
              className="sp-detail-action"
              aria-label="Ask Keenlea about this post"
              title="Ask Keenlea about this post (local model)"
              onClick={(event) => event.stopPropagation()}
            >
              <Sparkles size={19} strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className="card static-card sp-feed-card relative p-4 sm:p-5"
      data-post-id={post.id}
      onClick={handleArticleClick}
    >
      {repostedBy ? (
        <p className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold text-[var(--muted)]">
          <Repeat2 size={13} aria-hidden="true" /> {repostedBy} reposted
        </p>
      ) : null}
      <div className="flex items-start gap-3">
        {authorAvatar}
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2">
            {nameNode}
            {post.author.verified ? <VerifiedBadge size={15} /> : null}
            {post.author.premiumBadge ? <PremiumBadge compact /> : null}
            <span className="truncate text-[13px] text-[var(--muted)]">
              {handle ? (
                <>
                  <ProfilePreviewTrigger
                    profileId={post.author.id}
                    username={post.author.username}
                    name={post.author.name}
                    href={profileHref}
                    className="sp-post-author-link"
                  >
                    {handle}
                  </ProfilePreviewTrigger>{" "}
                  ·{" "}
                </>
              ) : null}
              <Link
                href={path}
                className="sp-post-author-link"
                onClick={(event) => event.stopPropagation()}
              >
                {when}
              </Link>
            </span>
          </p>
        </div>
        <div className="relative">
          <button
            type="button"
            aria-label="Post actions"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={(event) => {
              event.stopPropagation();
              setMenuOpen((open) => !open);
            }}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--silver)] transition hover:bg-[var(--surface-3)] hover:text-white"
          >
            <MoreHorizontal size={18} aria-hidden="true" />
          </button>
          {menu}
        </div>
      </div>

      {editing ? (
        <div className="mt-3 rounded-2xl border border-white/12 bg-white/[0.03] p-2.5" data-no-post-open onClick={(event) => event.stopPropagation()}>
          <textarea
            value={editText}
            onChange={(event) => setEditText(event.target.value)}
            rows={4}
            aria-label="Edit post text"
            className="w-full resize-y rounded-xl border border-white/10 bg-black px-3 py-2 text-[14px] leading-relaxed text-white outline-none focus:border-white/30"
          />
          <div className="mt-2 flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(false)} className="rounded-full border border-white/15 px-3.5 py-1.5 text-[12px] font-bold text-zinc-300 hover:bg-white/10">
              Cancel
            </button>
            <button type="button" disabled={editBusy} onClick={() => void saveEdit()} className="rounded-full bg-white px-4 py-1.5 text-[12px] font-extrabold text-zinc-950 disabled:opacity-50">
              {editBusy ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      ) : post.body.trim() ? (
        <p className="sp-post-body mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-zinc-100 [overflow-wrap:anywhere]">
          <LinkifiedText text={post.body} />
        </p>
      ) : null}
      {post.hashtags.length > 0 ? (
        <p className="sp-post-hashtags">
          {post.hashtags.map((tag) => (
            <span key={tag}>#{tag}</span>
          ))}
        </p>
      ) : null}
      {post.media.length > 0 ? (
        <div
          className="mt-3.5"
          onClick={(event) => event.stopPropagation()}
          data-no-post-open
        >
          <PostMediaGrid
            media={post.media}
            alt={`${post.author.name} post image`}
            title={`${post.author.name}'s post`}
          />
        </div>
      ) : null}
      {post.video?.url ? (
        <div className="mt-3.5" onClick={(event) => event.stopPropagation()} data-no-post-open>
          <PostMedia
            src={post.video.url}
            alt={`Video by ${post.author.name}`}
            kind="video"
            mode="compact"
            controls={true}
            muted={true}
            playsInline={true}
            className="w-full"
            onExpand={() => {
              onExpandMedia?.(
                post.video?.url ?? "",
                "video",
                `Video by ${post.author.name}`,
                null,
                null,
              );
            }}
          />
        </div>
      ) : null}

      <div
        className="card-stats mt-3.5 flex items-center gap-1 border-t border-[var(--line)] pt-2.5"
        data-no-post-open
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sp-post-actions">
          <button
            type="button"
            aria-label={
              engagement.liked
                ? `Unlike post by ${post.author.name}`
                : `Like post by ${post.author.name}`
            }
            aria-pressed={engagement.liked}
            data-active={engagement.liked ? "true" : "false"}
            onClick={(event) => {
              event.stopPropagation();
              void engagement.toggleLike();
            }}
            className="sp-post-action"
          >
            <Heart
              size={17}
              className={engagement.liked ? "fill-white" : ""}
              aria-hidden="true"
            />
            <span>{engagement.likeCount}</span>
          </button>
          <button
            type="button"
            aria-label={`Reply to post by ${post.author.name}`}
            onClick={openReply}
            className="sp-post-action"
          >
            <MessageCircle size={17} aria-hidden="true" />
            <span>{engagement.replyCount}</span>
          </button>
          <button
            type="button"
            aria-label={
              engagement.reposted
                ? `Remove repost of post by ${post.author.name}`
                : `Repost post by ${post.author.name}`
            }
            aria-pressed={engagement.reposted}
            data-active={engagement.reposted ? "true" : "false"}
            onClick={(event) => {
              event.stopPropagation();
              void engagement.toggleRepost();
            }}
            className="sp-post-action"
          >
            <Repeat2 size={18} aria-hidden="true" />
            <span>{engagement.repostCount}</span>
          </button>
          <button
            type="button"
            aria-label={engagement.saved ? "Remove from saved" : "Save post"}
            aria-pressed={engagement.saved}
            data-active={engagement.saved ? "true" : "false"}
            onClick={(event) => {
              event.stopPropagation();
              void engagement.toggleSave();
            }}
            className="sp-post-action"
          >
            <Bookmark
              size={16}
              className={engagement.saved ? "fill-white" : ""}
              aria-hidden="true"
            />
            <span>{engagement.saved ? "Saved" : "Save"}</span>
          </button>
          <button
            type="button"
            aria-label={`Share post by ${post.author.name}`}
            onClick={(event) => void share(event)}
            className="sp-post-action"
          >
            <Send size={16} aria-hidden="true" />
            <span>Share</span>
          </button>
          <Link
            href={`/keenlea?context=${path}`}
            aria-label="Ask Keenlea about this post"
            onClick={(event) => event.stopPropagation()}
            className="sp-post-action"
          >
            <Sparkles size={16} aria-hidden="true" />
            <span>Keenlea</span>
          </Link>
          {onRefresh ? (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onRefresh();
              }}
              className="ml-auto px-2 text-[12px] font-semibold text-[var(--muted)] hover:text-white"
            >
              Refresh
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export default SocialPostCard;
