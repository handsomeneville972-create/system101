"use client";

import { useState } from "react";
import {
  Heart,
  MessageCircle,
  MoreHorizontal,
  Repeat2,
  Share2,
} from "lucide-react";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import { LinkifiedText } from "@/components/ui/linkified-text";
import { PostMediaGrid } from "@/components/media/PostMediaGrid";
import { Avatar } from "./profileShared";
import type { OwnPost } from "./profileData";

const POST_MENU = ["Save post", "Copy link", "Not interested"] as const;

export type ProfilePost = OwnPost;

export function PostCard({
  post,
  showToast,
  onOpenProfile,
}: {
  post: ProfilePost;
  showToast: (message: string) => void;
  onOpenProfile?: (person: {
    name: string;
    handle?: string;
    avatar?: string;
    note?: string;
  }) => void;
}) {
  const [liked, setLiked] = useState(false);
  const [reposted, setReposted] = useState(false);
  const [menu, setMenu] = useState(false);

  const openPostProfile = () => {
    onOpenProfile?.({
      name: post.name,
      handle: post.handle,
      avatar: post.avatar,
      note: post.tone,
    });
  };

  return (
    <article className="card static-card relative p-5">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={openPostProfile}
          aria-label={`View ${post.name}'s profile`}
          title={`View ${post.name}'s profile`}
          className="shrink-0 cursor-pointer rounded-full"
        >
          <Avatar name={post.name} src={post.avatar} tone={post.tone} size={46} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold leading-tight">
            <button
              type="button"
              onClick={openPostProfile}
              aria-label={`View ${post.name}'s profile`}
              className="cursor-pointer hover:underline"
            >
              {post.name}
            </button>{" "}
            <span className="font-semibold text-[var(--muted)]">
              {post.handle} · {post.time}
            </span>
          </p>
          {post.text.trim() ? (
            <p className="mt-2 text-[15px] leading-relaxed text-zinc-200 [overflow-wrap:anywhere]">
              <LinkifiedText text={post.text} />
            </p>
          ) : null}
          {post.tags ? (
            <p className="mt-2 text-[13px] font-semibold text-[var(--silver)]">
              {post.tags}
            </p>
          ) : null}
          {post.media && post.media.length > 0 ? (
            <div className="mt-3">
              <PostMediaGrid
                media={post.media.slice(0, 4)}
                alt={`${post.name} post image`}
                title={`${post.name}'s post`}
              />
            </div>
          ) : null}
          <div className="mt-4 flex items-center gap-6 text-[13px] font-semibold text-[var(--muted)]">
            <button
              type="button"
              aria-label="Like"
              aria-pressed={liked}
              onClick={() => setLiked((value) => !value)}
              className="inline-flex items-center gap-1.5 transition hover:text-white"
            >
              <Heart
                size={17}
                className={liked ? "fill-white text-white" : ""}
                aria-hidden="true"
              />{" "}
              {post.likes + (liked ? 1 : 0)}
            </button>
            <button
              type="button"
              aria-label="Comment"
              onClick={() => showToast("Comments open in the full app")}
              className="inline-flex items-center gap-1.5 transition hover:text-white"
            >
              <MessageCircle size={17} aria-hidden="true" /> {post.comments}
            </button>
            <button
              type="button"
              aria-label="Repost"
              aria-pressed={reposted}
              onClick={() => setReposted((value) => !value)}
              className="inline-flex items-center gap-1.5 transition hover:text-white"
            >
              <Repeat2
                size={17}
                className={reposted ? "text-white" : ""}
                aria-hidden="true"
              />{" "}
              {post.reposts + (reposted ? 1 : 0)}
            </button>
            <button
              type="button"
              aria-label="Share post"
              onClick={() => showToast("Link copied")}
              className="transition hover:text-white"
            >
              <Share2 size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="relative shrink-0">
          <button
            type="button"
            aria-label="Post actions"
            aria-expanded={menu}
            aria-haspopup="menu"
            onClick={() => setMenu((value) => !value)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--surface-3)] hover:text-white"
          >
            <MoreHorizontal size={18} aria-hidden="true" />
          </button>
          {menu ? (
            <AnchoredMenu
              label={`${post.name} post actions`}
              className="right-0 top-[calc(100%+6px)] w-48"
              innerClassName="rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] p-1.5 shadow-2xl"
              onClose={() => setMenu(false)}
            >
              {POST_MENU.map((label) => (
                <button
                  key={label}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenu(false);
                    showToast(label);
                  }}
                  className="block w-full rounded-xl px-3 py-2.5 text-left text-[14px] font-semibold text-zinc-100 transition hover:bg-[var(--surface-3)]"
                >
                  {label}
                </button>
              ))}
            </AnchoredMenu>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export default PostCard;
