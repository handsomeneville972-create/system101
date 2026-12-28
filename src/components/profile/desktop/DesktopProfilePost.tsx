"use client";

import { useEffect, useState } from "react";
import {
  Bookmark,
  Copy,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Repeat2,
  Send,
  Trash2,
} from "lucide-react";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import { LinkifiedText } from "@/components/ui/linkified-text";
import { MediaLightbox } from "@/components/media/MediaLightbox";
import {
  deleteHomePost,
  replyToHomePost,
  toggleHomePostLike,
  toggleHomePostSave,
} from "@/lib/actions/home-posts";
import { relativeTime, type ProfilePost } from "@/lib/home-feed";
import { profilePath } from "@/lib/urls";
import {
  DPAvatar,
  copyThreadText,
  shareThreadLink,
} from "./DesktopProfileShared";

export function DesktopProfilePost({
  post,
  author,
  isOwn,
  showToast,
  onDeleted,
}: {
  post: ProfilePost;
  author: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string | null;
  };
  isOwn: boolean;
  showToast: (message: string) => void;
  onDeleted?: (postId: string) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [liked, setLiked] = useState(Boolean(post.likedByMe));
  const [likeCount, setLikeCount] = useState(post.likeCount ?? 0);
  const [saved, setSaved] = useState(Boolean(post.savedByMe));
  const [reposted, setReposted] = useState(false);
  const [repostCount, setRepostCount] = useState(0);
  const [replies, setReplies] = useState(post.replies ?? []);
  const [replyCount, setReplyCount] = useState(
    post.replyCount ?? post.replies?.length ?? 0,
  );
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [deleted, setDeleted] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setNow(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (deleted) return null;

  const handle = `@${author.username}`;
  const when = now !== null ? relativeTime(post.createdAt, now) : "";

  const toggleLike = () => {
    const next = !liked;
    const previousCount = likeCount;
    setLiked(next);
    setLikeCount((value) => Math.max(0, value + (next ? 1 : -1)));
    void toggleHomePostLike(post.id, next).then((result) => {
      if (!result.ok) {
        setLiked(!next);
        setLikeCount(previousCount);
        showToast(result.error ?? "Could not update that like.");
      }
    });
  };

  const toggleSave = () => {
    const next = !saved;
    setSaved(next);
    void toggleHomePostSave(post.id, next).then((result) => {
      if (!result.ok) {
        setSaved(!next);
        showToast(result.error ?? "Could not update that bookmark.");
      }
    });
  };

  const toggleRepost = () => {
    const next = !reposted;
    setReposted(next);
    setRepostCount((value) => Math.max(0, value + (next ? 1 : -1)));
  };

  const share = async () => {
    setMenuOpen(false);
    const result = await shareThreadLink(
      profilePath(author.username) ?? "/profile",
      post.body.slice(0, 80) || author.name,
    );
    if (result === "copied") showToast("Link copied");
    else if (result === "error") showToast("Share is unavailable here");
  };

  const copyText = async () => {
    setMenuOpen(false);
    const ok = await copyThreadText(post.body);
    showToast(ok ? "Post text copied" : "Copy is unavailable here");
  };

  const remove = async () => {
    setMenuOpen(false);
    const result = await deleteHomePost(post.id);
    if (!result.ok) {
      showToast(result.error ?? "Could not delete that post.");
      return;
    }
    setDeleted(true);
    onDeleted?.(post.id);
    showToast("Post deleted");
  };

  const submitReply = async () => {
    const body = replyText.trim();
    if (!body || submitting) return;
    setSubmitting(true);
    try {
      const result = await replyToHomePost(post.id, body);
      if (!result.ok) {
        showToast(result.error ?? "Could not post that reply.");
        return;
      }
      if ("reply" in result && result.reply) {
        setReplies((current) => [...current, result.reply]);
      }
      setReplyCount((value) => value + 1);
      setReplyText("");
      showToast("Reply posted");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <article className="dp-post" data-post-id={post.id}>
      <div className="dp-post-rail">
        <DPAvatar
          src={author.avatarUrl}
          name={author.name}
          size={56}
          className="dp-post-avatar"
        />
        <span className="dp-post-anchor" aria-hidden="true" />
      </div>

      <div className="dp-post-main">
        <div className="dp-post-byline">
          <span className="dp-post-name">{author.name}</span>
          <span className="dp-post-meta">
            {handle}
            {when ? ` · ${when}` : ""}
          </span>
          <span className="dp-post-more-wrap">
            <button
              type="button"
              className="dp-post-more"
              aria-label={`Post actions for ${author.name}`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <MoreHorizontal size={21} aria-hidden="true" />
            </button>
            {menuOpen ? (
              <AnchoredMenu
                label="Post actions"
                className="right-0 top-[calc(100%+4px)] w-48"
                innerClassName="dp-popover"
                onClose={() => setMenuOpen(false)}
              >
                <button
                  type="button"
                  role="menuitem"
                  className="dp-menu-item"
                  onClick={() => void copyText()}
                >
                  <Copy size={16} aria-hidden="true" />
                  Copy text
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="dp-menu-item"
                  onClick={() => void share()}
                >
                  <Send size={16} aria-hidden="true" />
                  Share
                </button>
                {isOwn ? (
                  <button
                    type="button"
                    role="menuitem"
                    className="dp-menu-item dp-menu-item--danger"
                    onClick={() => void remove()}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                    Delete post
                  </button>
                ) : null}
              </AnchoredMenu>
            ) : null}
          </span>
        </div>

        {post.body.trim() ? (
          <p className="dp-post-text">
            <LinkifiedText text={post.body} />
          </p>
        ) : null}

        {post.media.length > 0 ? (
          <div
            className="dp-post-media"
            data-count={Math.min(post.media.length, 4)}
          >
            {post.media.slice(0, 4).map((url, index) => (
              <button
                key={`${url}-${index}`}
                type="button"
                className="dp-post-media-cell"
                aria-label={`Open image ${index + 1} of ${Math.min(post.media.length, 4)}`}
                onClick={() => setLightbox(index)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={`${author.name} post image ${index + 1}`}
                  loading="lazy"
                  draggable={false}
                />
              </button>
            ))}
          </div>
        ) : null}

        <div className="dp-post-actions">
          <button
            type="button"
            className="dp-post-action"
            aria-label={`Comments on post by ${author.name}`}
            aria-expanded={replyOpen}
            onClick={() => setReplyOpen((open) => !open)}
          >
            <MessageCircle size={20} strokeWidth={1.65} aria-hidden="true" />
            <span>{replyCount}</span>
          </button>
          <button
            type="button"
            className="dp-post-action"
            aria-label={`Repost post by ${author.name}`}
            aria-pressed={reposted}
            data-active={reposted ? "true" : "false"}
            onClick={toggleRepost}
          >
            <Repeat2 size={20} strokeWidth={1.65} aria-hidden="true" />
            <span>{repostCount}</span>
          </button>
          <button
            type="button"
            className="dp-post-action"
            aria-label={`Like post by ${author.name}`}
            aria-pressed={liked}
            data-active={liked ? "true" : "false"}
            onClick={toggleLike}
          >
            <Heart
              size={20}
              strokeWidth={1.65}
              fill={liked ? "currentColor" : "none"}
              aria-hidden="true"
            />
            <span>{likeCount}</span>
          </button>
          <button
            type="button"
            className="dp-post-action"
            aria-label={saved ? "Remove from bookmarks" : "Bookmark post"}
            aria-pressed={saved}
            data-active={saved ? "true" : "false"}
            onClick={toggleSave}
          >
            <Bookmark
              size={20}
              strokeWidth={1.65}
              fill={saved ? "currentColor" : "none"}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            className="dp-post-action"
            aria-label={`Share post by ${author.name}`}
            onClick={() => void share()}
          >
            <Send size={20} strokeWidth={1.65} aria-hidden="true" />
          </button>
        </div>

        {replyOpen ? (
          <div className="dp-post-replies">
            {replies.map((reply) => (
              <div key={reply.id} className="dp-post-reply">
                <DPAvatar
                  src={reply.author.avatarUrl}
                  name={reply.author.name}
                  size={30}
                />
                <div className="min-w-0 flex-1">
                  <p className="dp-post-reply-byline">
                    <span>{reply.author.name}</span>
                    {reply.author.username ? (
                      <span className="dp-post-reply-handle">
                        @{reply.author.username}
                      </span>
                    ) : null}
                  </p>
                  <p className="dp-post-reply-text">
                    <LinkifiedText text={reply.body} />
                  </p>
                </div>
              </div>
            ))}
            <div className="dp-post-reply-form">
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
                className="dp-post-reply-input"
              />
              <button
                type="button"
                disabled={submitting || !replyText.trim()}
                onClick={() => void submitReply()}
                className="dp-post-reply-submit"
              >
                {submitting ? "Posting…" : "Reply"}
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {lightbox !== null && post.media.length > 0 ? (
        <MediaLightbox
          urls={post.media.slice(0, 4)}
          index={lightbox}
          onIndex={setLightbox}
          onClose={() => setLightbox(null)}
          title={`${author.name}'s post`}
        />
      ) : null}
    </article>
  );
}

export default DesktopProfilePost;