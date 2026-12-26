"use client";

import { useState } from "react";
import {
  FileText,
  Flag,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Repeat2,
  Send,
  Share2,
  UserRound,
  VolumeX,
} from "lucide-react";
import { PostMediaGrid } from "@/components/media/PostMediaGrid";
import { LinkifiedText } from "@/components/ui/linkified-text";
import {
  Avatar,
  MenuItem,
  MenuShell,
} from "./homeShared";
import {
  HOME_OWN_AVATAR,
  HOME_PROFILE,
  people,
  type HomeProfileDetail,
  type Post,
} from "./homeData";

export function PostCard({
  post,
  openMenu,
  setOpenMenu,
  showToast,
  onOpenProfile,
}: {
  post: Post;
  openMenu: string | null;
  setOpenMenu: (value: string | null) => void;
  showToast: (message: string) => void;
  onOpenProfile?: (detail: HomeProfileDetail) => void;
}) {
  const [liked, setLiked] = useState(false);
  const [reposted, setReposted] = useState(false);
  const [commentOpen, setCommentOpen] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [comments, setComments] = useState<string[]>([]);
  const menuOpen = openMenu === `post-${post.id}`;
  const firstName = post.name.split(" ")[0];
  const media = (
    post.media && post.media.length > 0
      ? post.media
      : post.photo
        ? [post.photo]
        : []
  )
    .filter(Boolean)
    .slice(0, 4);

  const copyText = () => {
    setOpenMenu(null);
    const value = `${post.text} ${post.tags}`.trim();
    const fallbackCopy = () => {
      const area = document.createElement("textarea");
      area.value = value;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy");
        showToast("Post text copied");
      } catch {
        showToast("Copy is unavailable here");
      }
      document.body.removeChild(area);
    };
    let settled = false;
    const finish = (copied: boolean) => {
      if (settled) return;
      settled = true;
      if (copied) showToast("Post text copied");
      else fallbackCopy();
    };
    try {
      if (!navigator.clipboard?.writeText) {
        finish(false);
        return;
      }
      navigator.clipboard
        .writeText(value)
        .then(() => finish(true))
        .catch(() => finish(false));
      // Some browsers leave clipboard permission pending without focus.
      window.setTimeout(() => finish(false), 250);
    } catch {
      finish(false);
    }
  };

  const addComment = () => {
    if (!commentText.trim()) {
      showToast("Write a reply first");
      return;
    }
    setComments((current) => [...current, commentText.trim()]);
    setCommentText("");
    showToast("Comment posted");
  };

  return (
    <article className="card static-card relative p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <Avatar
          src={post.avatar}
          name={post.name}
          size={46}
          handle={post.handle}
          onProfile={onOpenProfile}
        />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <button
              type="button"
              aria-label={`View ${post.name}'s profile`}
              onClick={(event) => {
                event.stopPropagation();
                onOpenProfile?.({
                  name: post.name,
                  handle: post.handle,
                  avatar: post.avatar,
                });
              }}
              className="card-title cursor-pointer text-[15px] font-bold tracking-tight"
            >
              {post.name}
            </button>
            <span className="truncate text-[13px] text-[var(--muted)]">
              {post.handle} · {post.time}
            </span>
          </p>
        </div>
        <div className="relative shrink-0">
          <button
            type="button"
            aria-label={`More actions for ${post.name}'s post`}
            aria-expanded={menuOpen}
            onClick={() =>
              setOpenMenu(menuOpen ? null : `post-${post.id}`)
            }
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--silver)] transition hover:bg-[var(--surface-3)] hover:text-white"
          >
            <MoreHorizontal size={19} aria-hidden="true" />
          </button>
          {menuOpen ? (
            <MenuShell
              label={`${post.name} post actions`}
              className="right-0 top-[calc(100%+6px)]"
            >
              <MenuItem
                label="View profile"
                icon={<UserRound size={16} />}
                onClick={() => {
                  setOpenMenu(null);
                  onOpenProfile?.({
                    name: post.name,
                    handle: post.handle,
                    avatar: post.avatar,
                  });
                }}
              />
              <MenuItem
                label="Copy post text"
                icon={<FileText size={16} />}
                onClick={copyText}
              />
              <MenuItem
                label={`Mute ${firstName}`}
                icon={<VolumeX size={16} />}
                onClick={() => {
                  setOpenMenu(null);
                  showToast(`${firstName} muted for 30 days`);
                }}
              />
              <div className="mx-2 my-1.5 border-t border-[var(--line)]" />
              <MenuItem
                label="Report"
                icon={<Flag size={16} />}
                danger
                onClick={() => {
                  setOpenMenu(null);
                  showToast("Report sent to the network team");
                }}
              />
            </MenuShell>
          ) : null}
        </div>
      </div>

      {post.text.trim() ? (
        <p className="mt-3 text-[15px] leading-relaxed text-zinc-100 [overflow-wrap:anywhere]">
          <LinkifiedText text={post.text} />
        </p>
      ) : null}
      {post.tags ? (
        <p className="mt-2 text-[14px] font-medium text-zinc-300">
          {post.tags}
        </p>
      ) : null}
      {media.length > 0 ? (
        <div className="mt-3.5">
          <PostMediaGrid
            media={media}
            alt={`${post.name} post image`}
            title={`${post.name}'s post`}
          />
        </div>
      ) : null}

      <div className="card-stats mt-3.5 flex items-center gap-1 border-t border-[var(--line)] pt-2.5">
        <button
          type="button"
          aria-label="Like"
          aria-pressed={liked}
          onClick={() => setLiked((value) => !value)}
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[13px] font-semibold transition hover:bg-[var(--surface-3)] ${
            liked ? "text-white" : "text-[var(--silver)]"
          }`}
        >
          <Heart
            size={17}
            className={liked ? "fill-white" : ""}
            aria-hidden="true"
          />{" "}
          {post.likes + (liked ? 1 : 0)}
        </button>
        <button
          type="button"
          aria-label="Comment"
          aria-expanded={commentOpen}
          onClick={() => setCommentOpen((value) => !value)}
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[13px] font-semibold text-[var(--silver)] transition hover:bg-[var(--surface-3)] hover:text-white"
        >
          <MessageCircle size={17} aria-hidden="true" />{" "}
          {post.comments + comments.length}
        </button>
        <button
          type="button"
          aria-label="Repost"
          aria-pressed={reposted}
          onClick={() => {
            setReposted((value) => !value);
            showToast(
              reposted ? "Repost removed" : "Reposted to your network"
            );
          }}
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[13px] font-semibold transition hover:bg-[var(--surface-3)] ${
            reposted ? "text-white" : "text-[var(--silver)]"
          }`}
        >
          <Repeat2 size={17} aria-hidden="true" />{" "}
          {post.reposts + (reposted ? 1 : 0)}
        </button>
        <button
          type="button"
          aria-label={`Share ${post.name}'s post`}
          onClick={copyText}
          className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--silver)] transition hover:bg-[var(--surface-3)] hover:text-white"
        >
          <Share2 size={17} aria-hidden="true" />
        </button>
      </div>

      {comments.length > 0 ? (
        <ul className="mt-2 flex flex-col gap-2.5 border-t border-[var(--line)] pt-3">
          {comments.map((comment, index) => (
            <li key={index} className="flex items-start gap-2.5">
              <Avatar
                src={HOME_OWN_AVATAR}
                name={HOME_PROFILE.name}
                handle={HOME_PROFILE.handle}
                size={30}
                onProfile={onOpenProfile}
              />
              <p className="min-w-0 text-[14px] leading-relaxed [overflow-wrap:anywhere]">
                <span className="font-bold">Captain Levi</span>{" "}
                <span className="text-zinc-200">
                  <LinkifiedText text={comment} />
                </span>
              </p>
            </li>
          ))}
        </ul>
      ) : null}

      {commentOpen ? (
        <ul
          className="mt-2 flex flex-col gap-2.5 border-t border-[var(--line)] pt-3"
          aria-label="Comments"
        >
          {[people.zara, people.devon]
            .filter((person) => person.name !== post.name)
            .slice(0, 2)
            .map((person, index) => (
              <li key={person.id} className="flex items-start gap-2.5">
                <Avatar
                  src={person.avatar}
                  name={person.name}
                  size={30}
                  handle={person.handle}
                  note={person.note}
                  onProfile={onOpenProfile}
                />
                <p className="min-w-0 text-[14px] leading-relaxed [overflow-wrap:anywhere]">
                  <span className="font-bold">{person.name}</span>{" "}
                  <span className="text-zinc-200">
                    {index === 0
                      ? "Strong signal. This is exactly how the web should work."
                      : "Reviewed and shipped with the network — counted in."}
                  </span>
                </p>
              </li>
            ))}
        </ul>
      ) : null}
      {commentOpen ? (
        <div className="mt-3 flex items-center gap-2.5 border-t border-[var(--line)] pt-3">
          <Avatar
            src={HOME_OWN_AVATAR}
            name={HOME_PROFILE.name}
            handle={HOME_PROFILE.handle}
            size={34}
            onProfile={onOpenProfile}
          />
          <input
            autoFocus
            value={commentText}
            onChange={(event) => setCommentText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") addComment();
            }}
            placeholder={`Reply to ${firstName}`}
            aria-label={`Reply to ${firstName}`}
            className="min-w-0 flex-1 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-4 py-2.5 text-[14px] outline-none"
          />
          <button
            type="button"
            onClick={addComment}
            className="post-btn inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-[13px] font-bold text-zinc-950 transition hover:bg-zinc-200"
          >
            Reply <Send size={13} className="plane" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </article>
  );
}
