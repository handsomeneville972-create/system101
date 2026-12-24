"use client";

import { useState } from "react";
import Link from "next/link";
import { CornerDownRight, Heart, Send, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { PostMediaGrid } from "@/components/media/PostMediaGrid";
import { cn } from "@/lib/cn";
import {
  HOME_REPLY_MAX_LENGTH,
  relativeTime,
  type HomeFeedPerson,
  type HomePost,
  type HomePostReply,
} from "@/lib/home-feed";
import {
  deleteHomePost,
  replyToHomePost,
  toggleHomePostLike,
} from "@/lib/actions/home-posts";

function PostBody({ body }: { body: string }) {
  const parts = body.split(/(#[\p{L}\p{N}_-]+)/gu);
  return (
    <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-zinc-100 [overflow-wrap:anywhere]">
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <span key={index} className="text-white/70">
            {part}
          </span>
        ) : (
          <span key={index}>{part}</span>
        )
      )}
    </p>
  );
}

function ProfileLink({
  person,
  children,
}: {
  person: HomeFeedPerson;
  children: React.ReactNode;
}) {
  if (!person.username) return <>{children}</>;
  return (
    <Link
      href={`/${person.username}`}
      className="transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
    >
      {children}
    </Link>
  );
}

export function PostCard({
  post,
  viewer,
  now,
  onDeleted,
}: {
  post: HomePost;
  viewer: HomeFeedPerson | null;
  now: number;
  onDeleted?: (id: string) => void;
}) {
  const [liked, setLiked] = useState(post.likedByMe);
  const [likes, setLikes] = useState(post.likeCount);
  const [replyOpen, setReplyOpen] = useState(false);
  const [reply, setReply] = useState("");
  const [replies, setReplies] = useState<HomePostReply[]>(post.replies);
  const [replyCount, setReplyCount] = useState(post.replyCount);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [removed, setRemoved] = useState(false);

  const like = () => {
    const next = !liked;
    setLiked(next);
    setLikes((count) => Math.max(0, count + (next ? 1 : -1)));
    void toggleHomePostLike(post.id, next).then((result) => {
      if (!result.ok) {
        setLiked(!next);
        setLikes((count) => Math.max(0, count + (next ? -1 : 1)));
      }
    });
  };

  const sendReply = async () => {
    const value = reply.trim();
    if (!value || pending) return;
    setError(null);
    setPending(true);
    try {
      const result = await replyToHomePost(post.id, value);
      if (!result.ok) {
        setError(result.error ?? "Could not post your reply.");
        return;
      }
      setReplies((current) => [...current, result.reply]);
      setReplyCount((count) => count + 1);
      setReply("");
      setReplyOpen(false);
    } catch {
      setError("Could not post your reply.");
    } finally {
      setPending(false);
    }
  };

  const remove = async () => {
    if (pending) return;
    setError(null);
    setPending(true);
    setRemoved(true);
    try {
      const result = await deleteHomePost(post.id);
      if (!result.ok) {
        setRemoved(false);
        setError(result.error ?? "Could not delete that post.");
        return;
      }
      onDeleted?.(post.id);
    } catch {
      setRemoved(false);
      setError("Could not delete that post.");
    } finally {
      setPending(false);
    }
  };

  if (removed) return null;

  return (
    <article className="card static-card p-4 sm:p-5">
      <header className="flex items-start gap-3">
        <Avatar
          name={post.author.name}
          src={post.author.avatarUrl}
          size={46}
          href={post.author.username ? `/${post.author.username}` : undefined}
        />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
            <ProfileLink person={post.author}>
              <span className="font-semibold text-white">{post.author.name}</span>
            </ProfileLink>
            {post.author.username ? (
              <span className="text-xs text-zinc-500">@{post.author.username}</span>
            ) : null}
            <time
              dateTime={post.createdAt}
              className="ml-auto shrink-0 text-xs text-zinc-500"
            >
              {relativeTime(post.createdAt, now)}
            </time>
          </p>
        </div>
      </header>

      {post.body ? <PostBody body={post.body} /> : null}
      {post.media.length > 0 ? (
        <div className="mt-3.5">
          <PostMediaGrid
            media={post.media}
            alt={`Photo from ${post.author.name}`}
            title={`${post.author.name}'s post`}
          />
        </div>
      ) : null}

      <div className="mt-3 flex items-center gap-1 border-t border-white/[0.08] pt-3">
        <button
          type="button"
          onClick={like}
          aria-pressed={liked}
          aria-label={liked ? "Remove like" : `Like ${post.author.name}'s post`}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
            liked ? "text-white" : "text-zinc-400 hover:bg-white/[0.06] hover:text-white"
          )}
        >
          <Heart className="h-[17px] w-[17px]" fill={liked ? "currentColor" : "none"} aria-hidden />
          {likes}
        </button>

        <button
          type="button"
          onClick={() => setReplyOpen((open) => !open)}
          aria-expanded={replyOpen}
          aria-label="Comment"
          className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <CornerDownRight className="h-4 w-4" aria-hidden />
          {replyCount}
        </button>

        {post.isMine ? (
          <button
            type="button"
            onClick={() => void remove()}
            disabled={pending}
            aria-label="Delete your post"
            className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" aria-hidden />
          </button>
        ) : null}
      </div>

      {replies.length > 0 ? (
        <ul className="mt-2 flex flex-col gap-2.5 border-t border-white/[0.06] pt-3">
          {replies.slice(0, 3).map((item) => (
            <li key={item.id} className="flex items-start gap-2.5">
              <Avatar
                name={item.author.name}
                src={item.author.avatarUrl}
                size={30}
                href={item.author.username ? `/${item.author.username}` : undefined}
              />
              <p className="min-w-0 text-[13.5px] leading-relaxed text-zinc-200 [overflow-wrap:anywhere]">
                <span className="font-semibold text-white">{item.author.name}</span>{" "}
                {item.body}
              </p>
            </li>
          ))}
          {replyCount > Math.min(replies.length, 3) ? (
            <li className="pl-[42px] text-xs text-zinc-500">
              +{replyCount - Math.min(replies.length, 3)} more{" "}
              {replyCount - Math.min(replies.length, 3) === 1 ? "reply" : "replies"}
            </li>
          ) : null}
        </ul>
      ) : null}

      {replyOpen ? (
        <div className="mt-3 flex items-center gap-2.5 border-t border-white/[0.06] pt-3">
          <Avatar name={viewer?.name ?? "You"} src={viewer?.avatarUrl} size={34} />
          <label htmlFor={`reply-${post.id}`} className="sr-only">
            Reply to {post.author.name}
          </label>
          <input
            id={`reply-${post.id}`}
            autoFocus
            value={reply}
            maxLength={HOME_REPLY_MAX_LENGTH}
            onChange={(event) => {
              setReply(event.target.value);
              setError(null);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void sendReply();
              }
            }}
            placeholder={`Reply to ${post.author.name.split(" ")[0]}`}
            className="ds-reply-input min-w-0 flex-1"
          />
          <button
            type="button"
            onClick={() => void sendReply()}
            disabled={pending || !reply.trim()}
            className="ds-post-btn post-btn shrink-0"
          >
            {pending ? "Sending…" : "Reply"}
            <Send className="plane h-3 w-3" aria-hidden />
          </button>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="mt-2 text-xs text-red-300">
          {error}
        </p>
      ) : null}
    </article>
  );
}
