"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CornerDownRight, Heart, Send, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/cn";
import {
  HOME_REPLY_MAX_LENGTH,
  relativeTime,
  type HomeFeedPerson,
  type HomePost,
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
}: {
  post: HomePost;
  viewer: HomeFeedPerson | null;
  now: number;
}) {
  const router = useRouter();
  const [liked, setLiked] = useState(post.likedByMe);
  const [likes, setLikes] = useState(post.likeCount);
  const [replyOpen, setReplyOpen] = useState(false);
  const [reply, setReply] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const like = () => {
    const next = !liked;
    setLiked(next);
    setLikes((count) => Math.max(0, count + (next ? 1 : -1)));
    startTransition(async () => {
      const result = await toggleHomePostLike(post.id, next);
      if (!result.ok) {
        setLiked(!next);
        setLikes((count) => Math.max(0, count + (next ? -1 : 1)));
      }
    });
  };

  const sendReply = () => {
    const value = reply.trim();
    if (!value) return;
    setError(null);
    startTransition(async () => {
      const result = await replyToHomePost(post.id, value);
      if (!result.ok) {
        setError(result.error ?? "Could not post your reply.");
        return;
      }
      setReply("");
      setReplyOpen(false);
      router.refresh();
    });
  };

  const remove = () => {
    startTransition(async () => {
      const result = await deleteHomePost(post.id);
      if (!result.ok) {
        setError(result.error ?? "Could not delete that post.");
        return;
      }
      router.refresh();
    });
  };

  return (
    <article className="card p-4 sm:p-5">
      <header className="flex items-start gap-3">
        <Avatar
          name={post.author.name}
          src={post.author.avatarUrl}
          size={44}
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

      <PostBody body={post.body} />

      <div className="mt-3 flex items-center gap-1 border-t border-white/[0.06] pt-3">
        <button
          type="button"
          onClick={like}
          aria-pressed={liked}
          aria-label={liked ? "Remove like" : `Like ${post.author.name}'s post`}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40",
            liked ? "text-white" : "text-zinc-400 hover:bg-white/[0.06] hover:text-white"
          )}
        >
          <Heart className="h-4 w-4" fill={liked ? "currentColor" : "none"} aria-hidden />
          {likes}
        </button>

        <button
          type="button"
          onClick={() => setReplyOpen((open) => !open)}
          aria-expanded={replyOpen}
          className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <CornerDownRight className="h-4 w-4" aria-hidden />
          {post.replyCount}
        </button>

        {post.isMine ? (
          <button
            type="button"
            onClick={remove}
            disabled={pending}
            aria-label="Delete your post"
            className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" aria-hidden />
          </button>
        ) : null}
      </div>

      {post.replies.length > 0 ? (
        <ul className="mt-2 flex flex-col gap-2.5 border-t border-white/[0.06] pt-3">
          {post.replies.map((item) => (
            <li key={item.id} className="flex items-start gap-2.5">
              <Avatar
                name={item.author.name}
                src={item.author.avatarUrl}
                size={30}
              />
              <p className="min-w-0 text-[13.5px] leading-relaxed text-zinc-200 [overflow-wrap:anywhere]">
                <span className="font-semibold text-white">{item.author.name}</span>{" "}
                {item.body}
              </p>
            </li>
          ))}
          {post.replyCount > post.replies.length ? (
            <li className="pl-[42px] text-xs text-zinc-500">
              +{post.replyCount - post.replies.length} more{" "}
              {post.replyCount - post.replies.length === 1 ? "reply" : "replies"}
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
                sendReply();
              }
            }}
            placeholder={`Reply to ${post.author.name.split(" ")[0]}`}
            className="min-w-0 flex-1 rounded-full border border-white/[0.1] bg-white/[0.03] px-4 py-2.5 text-sm text-zinc-100 outline-none focus:border-white/40"
          />
          <button
            type="button"
            onClick={sendReply}
            disabled={pending || !reply.trim()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 disabled:opacity-50"
          >
            Reply
            <Send className="h-3 w-3" aria-hidden />
          </button>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="mt-2 text-xs text-zinc-300">
          {error}
        </p>
      ) : null}
    </article>
  );
}
