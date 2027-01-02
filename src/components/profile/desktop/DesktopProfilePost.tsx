"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { ImageLoadingPlaceholder } from "@/components/ui/image-loading-placeholder";
import { VideoLoadingIndicator } from "@/components/ui/video-loading-indicator";
import { ProfilePreviewTrigger } from "@/components/social/ProfilePreviewTrigger";
import { PremiumBadge, VerifiedBadge } from "@/components/social/UserBadges";
import { usePostEngagement } from "@/components/social/usePostEngagement";
import { deleteHomePost } from "@/lib/actions/home-posts";
import { relativeTime, type ProfilePost } from "@/lib/home-feed";
import {
  copySocialLink,
  copySocialText,
  shareSocialLink,
} from "@/lib/social-share";
import { postPath, profilePath } from "@/lib/urls";
import { DPAvatar } from "./DesktopProfileShared";

function isInteractive(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'a, button, [role="button"], [data-profile-trigger], [data-no-post-open]',
    ),
  );
}

export function DesktopProfilePost({
  post,
  author,
  isOwn,
  showToast,
}: {
  post: ProfilePost;
  author: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string | null;
    verified?: boolean;
    premiumBadge?: boolean;
  };
  isOwn: boolean;
  showToast: (message: string) => void;
  onDeleted?: (postId: string) => void;
}) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [deleted, setDeleted] = useState(false);

  const engagement = usePostEngagement({
    id: post.id,
    likedByMe: Boolean(post.likedByMe),
    likeCount: post.likeCount ?? 0,
    savedByMe: Boolean(post.savedByMe),
    repostedByMe: Boolean(post.repostedByMe),
    repostCount: post.repostCount ?? 0,
    replyCount: post.replyCount ?? 0,
    showToast,
  });

  useEffect(() => {
    const timer = window.setTimeout(() => setNow(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (deleted) return null;

  const handle = `@${author.username}`;
  const when = now !== null ? relativeTime(post.createdAt, now) : "";
  const profileHref = profilePath(author.username) ?? "/profile";
  const path = postPath(post.id);

  const openPost = () => router.push(path);

  const share = async () => {
    setMenuOpen(false);
    const result = await shareSocialLink(
      path,
      author.name,
      post.body.slice(0, 100) || author.name,
    );
    if (result === "copied") showToast("Link copied");
    else if (result === "error") showToast("Share is unavailable here");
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

  const remove = async () => {
    setMenuOpen(false);
    const result = await deleteHomePost(post.id);
    if (!result.ok) {
      showToast(result.error ?? "Could not delete that post.");
      return;
    }
    setDeleted(true);
    showToast("Post deleted");
  };

  return (
    <article
      className="dp-post"
      data-post-id={post.id}
      data-open-post="true"
      onClick={(event) => {
        if (isInteractive(event.target)) return;
        if (window.getSelection()?.toString()) return;
        openPost();
      }}
    >
      <div className="dp-post-rail">
        <ProfilePreviewTrigger
          profileId={author.id}
          username={author.username}
          name={author.name}
          href={profileHref}
          ariaLabel={`View ${author.name}'s profile`}
          className="inline-flex rounded-[18px]"
        >
          <DPAvatar
            src={author.avatarUrl}
            name={author.name}
            size={56}
            className="dp-post-avatar"
          />
        </ProfilePreviewTrigger>
        <span className="dp-post-anchor" aria-hidden="true" />
      </div>

      <div className="dp-post-main">
        <div className="dp-post-byline">
          <ProfilePreviewTrigger
            profileId={author.id}
            username={author.username}
            name={author.name}
            href={profileHref}
            className="dp-post-name sp-post-author-link"
          >
            {author.name}
          </ProfilePreviewTrigger>
          {author.verified ? <VerifiedBadge size={15} /> : null}
          {author.premiumBadge ? <PremiumBadge compact /> : null}
          <span className="dp-post-meta">
            <ProfilePreviewTrigger
              profileId={author.id}
              username={author.username}
              name={author.name}
              href={profileHref}
              className="sp-post-author-link"
            >
              {handle}
            </ProfilePreviewTrigger>
            {when ? (
              <>
                {" · "}
                <Link
                  href={path}
                  className="sp-post-author-link"
                  onClick={(event) => event.stopPropagation()}
                >
                  {when}
                </Link>
              </>
            ) : null}
          </span>
          <span className="dp-post-more-wrap">
            <button
              type="button"
              className="dp-post-more"
              aria-label={`Post actions for ${author.name}`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={(event) => {
                event.stopPropagation();
                setMenuOpen((open) => !open);
              }}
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
                  onClick={() => void copyLink()}
                >
                  <Copy size={16} aria-hidden="true" />
                  Copy link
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
            data-no-post-open
            onClick={(event) => event.stopPropagation()}
          >
            {post.media.slice(0, 4).map((url, index) => (
              <button
                key={`${url}-${index}`}
                type="button"
                className="dp-post-media-cell"
                aria-label={`Open image ${index + 1} of ${Math.min(post.media.length, 4)}`}
                onClick={(event) => {
                  event.stopPropagation();
                  setLightbox(index);
                }}
              >
                <ImageLoadingPlaceholder
                  src={url}
                  alt={`${author.name} post image ${index + 1}`}
                  className="block h-auto w-full object-contain"
                  aspectRatio="16/9"
                />
              </button>
            ))}
          </div>
        ) : null}

        {post.video?.url ? (
          <div
            className="dp-post-video-wrap"
            data-no-post-open
            onClick={(event) => event.stopPropagation()}
          >
            <VideoLoadingIndicator
              src={post.video.url}
              alt={`Video by ${author.name}`}
              maxHeight="520px"
              className="w-full rounded-2xl border border-white/10 bg-black object-contain"
              controls={true}
            />
          </div>
        ) : null}

        <div
          className="dp-post-actions"
          data-no-post-open
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            className="dp-post-action"
            aria-label={`Comments on post by ${author.name}`}
            onClick={() => router.push(`${path}?compose=1`)}
          >
            <MessageCircle size={20} strokeWidth={1.65} aria-hidden="true" />
            <span>{engagement.replyCount}</span>
          </button>
          <button
            type="button"
            className="dp-post-action"
            aria-label={
              engagement.reposted
                ? `Remove repost of post by ${author.name}`
                : `Repost post by ${author.name}`
            }
            aria-pressed={engagement.reposted}
            data-active={engagement.reposted ? "true" : "false"}
            onClick={() => void engagement.toggleRepost()}
          >
            <Repeat2 size={20} strokeWidth={1.65} aria-hidden="true" />
            <span>{engagement.repostCount}</span>
          </button>
          <button
            type="button"
            className="dp-post-action"
            aria-label={
              engagement.liked
                ? `Unlike post by ${author.name}`
                : `Like post by ${author.name}`
            }
            aria-pressed={engagement.liked}
            data-active={engagement.liked ? "true" : "false"}
            onClick={() => void engagement.toggleLike()}
          >
            <Heart
              size={20}
              strokeWidth={1.65}
              fill={engagement.liked ? "currentColor" : "none"}
              aria-hidden="true"
            />
            <span>{engagement.likeCount}</span>
          </button>
          <button
            type="button"
            className="dp-post-action"
            aria-label={
              engagement.saved ? "Remove from bookmarks" : "Bookmark post"
            }
            aria-pressed={engagement.saved}
            data-active={engagement.saved ? "true" : "false"}
            onClick={() => void engagement.toggleSave()}
          >
            <Bookmark
              size={20}
              strokeWidth={1.65}
              fill={engagement.saved ? "currentColor" : "none"}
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
