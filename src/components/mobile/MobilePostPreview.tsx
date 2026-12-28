"use client";

import type { RefObject } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Repeat2,
  Smile,
  SquarePen,
} from "lucide-react";
import {
  compactNumber,
  EMOJIS,
  type CommentItem,
  type FeedPost,
} from "./mobile-data";
import { PostText } from "./MobilePostText";
import { MobilePostMedia } from "./MobilePostMedia";
import type { SharedVideo } from "./MobileVideoPlayer";
import { OctAvatar, OctFrame } from "./octagon";

export type PreviewViewer = {
  name: string;
  handle: string;
  initials: string;
  hue: string;
  avatarUrl: string | null;
};

export function MobilePostPreview({
  post,
  viewer,
  shownComments,
  totalComments,
  liked,
  reposted,
  saved,
  likedComments,
  commentDraft,
  emojiOpen,
  sharedVideo,
  commentInputRef,
  commentsScrollRef,
  onClose,
  onMore,
  onTag,
  onAuthorClick,
  onToggleLike,
  onToggleRepost,
  onToggleSave,
  onShare,
  onExpandMedia,
  onLoadMoreComments,
  onToggleCommentLike,
  onReply,
  onMakePost,
  onDraftChange,
  onToggleEmoji,
  onInsertEmoji,
  onSubmitComment,
}: {
  post: FeedPost;
  viewer: PreviewViewer;
  shownComments: CommentItem[];
  totalComments: number;
  liked: boolean;
  reposted: boolean;
  saved: boolean;
  likedComments: Set<string>;
  commentDraft: string;
  emojiOpen: boolean;
  sharedVideo: SharedVideo;
  commentInputRef: RefObject<HTMLInputElement | null>;
  commentsScrollRef: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onMore: () => void;
  onTag: (term: string) => void;
  onAuthorClick: () => void;
  onToggleLike: () => void;
  onToggleRepost: () => void;
  onToggleSave: () => void;
  onShare: () => void;
  onExpandMedia: () => void;
  onLoadMoreComments: () => void;
  onToggleCommentLike: (id: string) => void;
  onReply: (comment: CommentItem) => void;
  onMakePost: (comment: CommentItem) => void;
  onDraftChange: (value: string) => void;
  onToggleEmoji: () => void;
  onInsertEmoji: (emoji: string) => void;
  onSubmitComment: () => void;
}) {
  const repostCount =
    Math.round(post.likes * 0.18) + (reposted ? 1 : 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Post by ${post.name}`}
      className="absolute inset-0 z-[45] flex flex-col bg-black"
    >
      <div className="flex h-12 shrink-0 items-center gap-5 border-b border-[#2f3336] bg-black px-4">
        <button
          type="button"
          aria-label="Back to feed"
          onClick={onClose}
          className="-ml-1 flex h-10 w-10 items-center justify-center text-white"
        >
          <OctFrame size={32}>
            <ArrowLeft size={18} aria-hidden="true" />
          </OctFrame>
        </button>
        <span className="text-[17px] font-extrabold text-white">Post</span>
        <button
          type="button"
          aria-label={`More options for post by ${post.name}`}
          onClick={onMore}
          className="-mr-1 ml-auto flex h-10 w-10 items-center justify-center text-[#71767b]"
        >
          <OctFrame size={32}>
            <MoreHorizontal size={18} aria-hidden="true" />
          </OctFrame>
        </button>
      </div>

      {/* Fixed post section: never scrolls, shrinks, or collapses. */}
      <div className="shrink-0 bg-black">
        <div className="flex items-center gap-3 px-4 pt-3">
          <button
            type="button"
            aria-label={`View profile of ${post.name}`}
            onClick={onAuthorClick}
            className="shrink-0"
          >
            <OctAvatar
              src={post.mine ? viewer.avatarUrl : null}
              name={post.name}
              initials={post.initials}
              hue={post.hue}
              size={40}
            />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <span className="truncate text-[15px] font-bold leading-tight text-white">
                {post.name}
              </span>
              {post.verified ? (
                <OctFrame size={20} className="text-white" label="Verified">
                  <BadgeCheck
                    size={14}
                    className="fill-white text-black"
                    aria-hidden="true"
                  />
                </OctFrame>
              ) : null}
            </div>
            <p className="truncate text-[15px] leading-tight text-[#71767b]">
              {post.handle}
            </p>
          </div>
        </div>

        <p className="mt-3 px-4 text-[17px] leading-[1.35] text-white [overflow-wrap:anywhere]">
          <PostText text={post.text} onTag={onTag} />
        </p>

        {post.quote ? (
          <div className="px-4">
            <div className="no-scrollbar mt-3 max-h-[120px] overflow-y-auto rounded-2xl border border-[#2f3336] px-3.5 py-3">
              <div className="flex items-center gap-2">
                <OctAvatar
                  name={post.quote.name}
                  initials={post.quote.initials}
                  hue={post.quote.hue}
                  size={24}
                />
                <span className="truncate text-[14px] font-bold text-white">
                  {post.quote.name}
                </span>
                <span className="min-w-0 truncate text-[14px] text-[#71767b]">
                  {post.quote.handle}
                </span>
              </div>
              <p className="mt-1.5 text-[14px] leading-[1.3] text-white [overflow-wrap:anywhere]">
                <PostText text={post.quote.text} onTag={onTag} />
              </p>
            </div>
          </div>
        ) : null}

        {post.media ? (
          <div className="px-4">
            <MobilePostMedia
              media={post.media}
              className="mt-3 aspect-video w-full"
              surface="preview"
              shared={sharedVideo}
              onExpand={onExpandMedia}
            />
          </div>
        ) : null}

        <p className="mt-3 px-4 text-[14px] text-[#71767b]">
          {post.stamp ?? (post.mine ? "Just now" : "Today")}
        </p>

        <div className="mt-3 flex items-center justify-between border-y border-[#2f3336] px-5 py-1.5 text-[#71767b]">
          <button
            type="button"
            aria-label={`Comments on post by ${post.name}`}
            onClick={() => commentInputRef.current?.focus()}
            className="flex min-h-[40px] items-center gap-1.5 py-1 pr-1 text-[13px]"
          >
            <OctFrame size={30}>
              <MessageCircle size={16} aria-hidden="true" />
            </OctFrame>
            {compactNumber(totalComments)}
          </button>
          <button
            type="button"
            aria-label={`Repost post by ${post.name}`}
            aria-pressed={reposted}
            onClick={onToggleRepost}
            className={`flex min-h-[40px] items-center gap-1.5 py-1 pr-1 text-[13px] ${
              reposted ? "font-bold text-[#00ba7c]" : ""
            }`}
          >
            <OctFrame size={30}>
              <Repeat2 size={17} aria-hidden="true" />
            </OctFrame>
            {compactNumber(repostCount)}
          </button>
          <button
            type="button"
            aria-label={`Like post by ${post.name}`}
            aria-pressed={liked}
            onClick={onToggleLike}
            className={`flex min-h-[40px] items-center gap-1.5 py-1 pr-1 text-[13px] ${
              liked ? "font-bold text-[#f91880]" : ""
            }`}
          >
            <OctFrame size={30}>
              <Heart
                size={16}
                fill={liked ? "currentColor" : "none"}
                aria-hidden="true"
              />
            </OctFrame>
            {compactNumber(post.likes + (liked ? 1 : 0))}
          </button>
          <button
            type="button"
            aria-label={`Bookmark post by ${post.name}`}
            aria-pressed={saved}
            onClick={onToggleSave}
            className={`flex h-10 w-10 items-center justify-center ${
              saved ? "text-[#e8b33d]" : ""
            }`}
          >
            <OctFrame size={30}>
              <Bookmark
                size={16}
                fill={saved ? "currentColor" : "none"}
                aria-hidden="true"
              />
            </OctFrame>
          </button>
          <button
            type="button"
            aria-label={`Share post by ${post.name}`}
            onClick={onShare}
            className="flex h-10 w-10 items-center justify-center"
          >
            <OctFrame size={30}>
              <TikTokShareIcon size={17} />
            </OctFrame>
          </button>
        </div>
      </div>

      <div className="flex shrink-0 items-baseline gap-2 border-b border-[#2f3336] bg-black px-4 py-2.5">
        <h2 className="text-[16px] font-extrabold text-white">Comments</h2>
        <span className="text-[14px] font-semibold text-[#71767b]">
          {totalComments}
        </span>
      </div>

      {/* The only scrolling area in the preview. */}
      <div
        ref={commentsScrollRef}
        className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain bg-black"
      >
        {shownComments.length > 0 ? (
          <div>
            {shownComments.map((comment) => {
              const likedComment = likedComments.has(comment.id);
              return (
                <article
                  key={comment.id}
                  className="flex gap-3 border-b border-[#2f3336] px-4 py-3"
                >
                  <OctAvatar
                    name={comment.name}
                    initials={comment.initials}
                    hue={comment.hue}
                    size={36}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <span className="truncate text-[15px] font-bold leading-tight text-white">
                        {comment.name}
                      </span>
                      <span className="min-w-0 truncate text-[15px] leading-tight text-[#71767b]">
                        {comment.handle} · {comment.time}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[15px] leading-[1.25] text-white [overflow-wrap:anywhere]">
                      <PostText text={comment.text} onTag={onTag} />
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[#71767b]">
                      <button
                        type="button"
                        aria-label={`Like comment by ${comment.name}`}
                        aria-pressed={likedComment}
                        onClick={() => onToggleCommentLike(comment.id)}
                        className={`flex min-h-[40px] items-center gap-1.5 py-0.5 text-[13px] ${
                          likedComment ? "font-bold text-[#f91880]" : ""
                        }`}
                      >
                        <OctFrame size={30}>
                          <Heart
                            size={15}
                            fill={likedComment ? "currentColor" : "none"}
                            aria-hidden="true"
                          />
                        </OctFrame>
                        {compactNumber(comment.likes + (likedComment ? 1 : 0))}
                      </button>
                      <button
                        type="button"
                        aria-label={`Reply to comment by ${comment.name}`}
                        onClick={() => onReply(comment)}
                        className="flex min-h-[40px] items-center gap-1.5 py-0.5 text-[13px] font-semibold"
                      >
                        <OctFrame size={30}>
                          <MessageCircle size={15} aria-hidden="true" />
                        </OctFrame>
                        Reply
                      </button>
                      <button
                        type="button"
                        aria-label={`Make a post on comment by ${comment.name}`}
                        onClick={() => onMakePost(comment)}
                        className="flex min-h-[40px] items-center gap-1.5 py-0.5 text-[13px] font-semibold"
                      >
                        <OctFrame size={30}>
                          <SquarePen size={15} aria-hidden="true" />
                        </OctFrame>
                        Make a post
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
            {shownComments.length < totalComments ? (
              <div className="flex justify-center px-4 py-4">
                <button
                  type="button"
                  onClick={onLoadMoreComments}
                  className="min-h-[40px] rounded-full border border-[#2f3336] px-5 py-2 text-[14px] font-extrabold text-white"
                >
                  Load more
                </button>
              </div>
            ) : (
              <p className="px-4 py-4 text-center text-[13px] font-semibold text-[#71767b]">
                You&apos;re all caught up
              </p>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center px-8 py-12 text-center">
            <OctFrame size={56} className="text-white/70">
              <MessageCircle size={24} strokeWidth={1.8} aria-hidden="true" />
            </OctFrame>
            <p className="mt-3 text-[15px] font-bold text-white">
              No comments yet
            </p>
          </div>
        )}
      </div>

      {emojiOpen ? (
        <div className="shrink-0 border-t border-[#2f3336] bg-[#121315] px-3 py-3">
          <div className="grid grid-cols-8 gap-1">
            {EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                aria-label={`Insert emoji ${emoji}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => onInsertEmoji(emoji)}
                className="flex h-11 items-center justify-center text-[18px]"
              >
                <OctFrame size={38}>{emoji}</OctFrame>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex shrink-0 items-center gap-3 border-t border-[#2f3336] bg-black px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        <OctAvatar
          src={viewer.avatarUrl}
          name={viewer.name}
          initials={viewer.initials}
          hue={viewer.hue}
          size={32}
        />
        <div className="flex min-w-0 flex-1 items-center rounded-full border border-[#2f3336] bg-[#16181c] pl-4 pr-1.5">
          <input
            ref={commentInputRef}
            value={commentDraft}
            onChange={(event) => onDraftChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                onSubmitComment();
              }
            }}
            placeholder="Add a comment"
            aria-label="Add a comment"
            className="h-10 min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-[#71767b]"
          />
          <button
            type="button"
            aria-label={emojiOpen ? "Close emoji picker" : "Open emoji picker"}
            aria-expanded={emojiOpen}
            onMouseDown={(event) => event.preventDefault()}
            onClick={onToggleEmoji}
            className="flex h-10 w-10 shrink-0 items-center justify-center text-[#71767b]"
          >
            <OctFrame size={30} variant={emojiOpen ? "honey" : "default"}>
              <Smile size={18} aria-hidden="true" />
            </OctFrame>
          </button>
        </div>
        <button
          type="button"
          onClick={onSubmitComment}
          disabled={!commentDraft.trim()}
          className="min-h-[40px] shrink-0 rounded-full bg-white px-4 py-2 text-[14px] font-extrabold text-black disabled:opacity-40"
        >
          Post
        </button>
      </div>
    </div>
  );
}

export function TikTokShareIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14.2 3.2 21 9.4l-6.8 6.2v-4.1c-4.9.1-7.9 2-10 6.1.1-6.9 3.8-11 10-11.2V3.2Z" />
    </svg>
  );
}
