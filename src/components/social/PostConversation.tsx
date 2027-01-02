"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Heart,
  ImagePlus,
  Loader2,
  MessageCircle,
  Send,
  X,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { MediaUploader } from "@/components/media/MediaUploader";
import { OptimizedImage } from "@/components/media/OptimizedImage";
import { PostMediaGrid } from "@/components/media/PostMediaGrid";
import { LinkifiedText } from "@/components/ui/linkified-text";
import { ProfilePreviewTrigger } from "@/components/social/ProfilePreviewTrigger";
import { PremiumBadge, VerifiedBadge } from "@/components/social/UserBadges";
import { SocialPostCard, formatPostDate } from "@/components/social/SocialPostCard";
import { PostMediaViewer } from "@/components/media/PostMediaViewer";
import {
  loadMoreHomeReplies,
  replyToHomePost,
  toggleHomeReplyLike,
} from "@/lib/actions/home-posts";
import {
  HOME_REPLY_MAX_LENGTH,
  relativeTime,
  type HomePost,
  type PostConversationData,
  type PostConversationReply,
} from "@/lib/home-feed";
import { updatePostEngagement } from "@/lib/post-engagement-cache";
import { shareSocialLink } from "@/lib/social-share";
import { postPath, profilePath } from "@/lib/urls";

type Viewer = {
  id: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
};

type ReplyingTarget = {
  id: string;
  name: string;
  username: string | null;
};

function sortReplyIds(ids: string[], map: Record<string, PostConversationReply>): string[] {
  return Array.from(new Set(ids)).sort((a, b) => {
    const ra = map[a];
    const rb = map[b];
    if (!ra || !rb) return 0;
    const ta = Date.parse(ra.createdAt);
    const tb = Date.parse(rb.createdAt);
    if (ta !== tb) return ta - tb;
    return ra.id.localeCompare(rb.id);
  });
}

function ReplySkeleton({ count = 2 }: { count?: number }) {
  return (
    <div aria-label="Loading replies" role="status">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="sp-thread-skeleton">
          <span className="sp-skeleton sp-thread-skeleton-circle" />
          <div className="sp-thread-skeleton-lines">
            <span className="sp-skeleton sp-thread-skeleton-line is-name" />
            <span className="sp-skeleton sp-thread-skeleton-line" />
            <span className="sp-skeleton sp-thread-skeleton-line is-short" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PostConversation({
  initialData,
  viewer,
  postId,
  autoFocusComposer = false,
}: {
  initialData: PostConversationData;
  viewer: Viewer;
  postId: string;
  autoFocusComposer?: boolean;
}) {
  const router = useRouter();
  const [rootPost, setRootPost] = useState<HomePost>(initialData.rootPost);
  const ancestors = initialData.ancestorReplies;
  const focalReplyId = initialData.focalReply?.id ?? null;

  const [replyMap, setReplyMap] = useState<Record<string, PostConversationReply>>(() => {
    const map: Record<string, PostConversationReply> = {};
    if (initialData.focalReply) map[initialData.focalReply.id] = initialData.focalReply;
    for (const reply of initialData.ancestorReplies) map[reply.id] = reply;
    for (const reply of initialData.replies) map[reply.id] = reply;
    return map;
  });
  const [childrenByParent, setChildrenByParent] = useState<Record<string, string[]>>(() => ({
    focal: initialData.replies.map((reply) => reply.id),
  }));
  const [nextOffsets, setNextOffsets] = useState<Record<string, number | null>>(() => ({
    focal: initialData.repliesNextOffset,
  }));
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [loadingKeys, setLoadingKeys] = useState<Set<string>>(() => new Set());
  const [loadErrors, setLoadErrors] = useState<Record<string, string>>({});
  const [replyingTo, setReplyingTo] = useState<ReplyingTarget | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replyMediaPaths, setReplyMediaPaths] = useState<string[]>([]);
  const [replyMediaOpen, setReplyMediaOpen] = useState(false);
  const [replyMediaBusy, setReplyMediaBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [composerError, setComposerError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const [mediaViewer, setMediaViewer] = useState<{
    src: string;
    kind: "image" | "video";
    alt: string;
    width?: number | null;
    height?: number | null;
  } | null>(null);

  const replyMapRef = useRef(replyMap);
  const childrenRef = useRef(childrenByParent);
  const nextOffsetsRef = useRef(nextOffsets);
  const loadingRef = useRef<Set<string>>(new Set());
  const likeBusyRef = useRef<Set<string>>(new Set());
  const composerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    replyMapRef.current = replyMap;
  }, [replyMap]);
  useEffect(() => {
    childrenRef.current = childrenByParent;
  }, [childrenByParent]);
  useEffect(() => {
    nextOffsetsRef.current = nextOffsets;
  }, [nextOffsets]);

  useEffect(() => {
    const timer = window.setTimeout(() => setNow(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const focusComposer = useCallback(
    (target?: ReplyingTarget | null) => {
      if (target) setReplyingTo(target);
      setComposerError(null);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      composerRef.current?.scrollIntoView({
        block: "nearest",
        behavior: reduced ? "auto" : "smooth",
      });
      window.requestAnimationFrame(() => {
        textareaRef.current?.focus({ preventScroll: true });
      });
    },
    [],
  );

  useEffect(() => {
    if (!autoFocusComposer) return;
    const frame = window.requestAnimationFrame(() => {
      textareaRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [autoFocusComposer]);

  const loadChildren = useCallback(
    async (parentKey: string, offset: number, mode: "replace" | "append") => {
      if (loadingRef.current.has(parentKey)) return;
      loadingRef.current.add(parentKey);
      setLoadingKeys(new Set(loadingRef.current));
      setLoadErrors((previous) => {
        if (!(parentKey in previous)) return previous;
        const next = { ...previous };
        delete next[parentKey];
        return next;
      });
      try {
        const parentReplyId = parentKey === "focal" ? focalReplyId : parentKey;
        const result = await loadMoreHomeReplies(postId, parentReplyId, offset);
        if (!result.ok) {
          setLoadErrors((previous) => ({
            ...previous,
            [parentKey]: result.error || "Could not load replies.",
          }));
          return;
        }
        const { items, nextOffset } = result.page;
        setReplyMap((previous) => {
          const next = { ...previous };
          for (const item of items) next[item.id] = item;
          replyMapRef.current = next;
          return next;
        });
        setChildrenByParent((previous) => {
          const existing = previous[parentKey] ?? [];
          const merged =
            mode === "replace"
              ? items.map((item) => item.id)
              : Array.from(new Set([...existing, ...items.map((item) => item.id)]));
          const sorted = sortReplyIds(merged, {
            ...replyMapRef.current,
            ...Object.fromEntries(items.map((item) => [item.id, item])),
          });
          const next = { ...previous, [parentKey]: sorted };
          childrenRef.current = next;
          return next;
        });
        setNextOffsets((previous) => {
          const next = { ...previous, [parentKey]: nextOffset };
          nextOffsetsRef.current = next;
          return next;
        });
        if (mode === "replace") {
          setExpanded((previous) => {
            if (previous.has(parentKey)) return previous;
            const next = new Set(previous);
            next.add(parentKey);
            return next;
          });
        }
      } catch {
        setLoadErrors((previous) => ({
          ...previous,
          [parentKey]: "Could not load replies.",
        }));
      } finally {
        loadingRef.current.delete(parentKey);
        setLoadingKeys(new Set(loadingRef.current));
      }
    },
    [focalReplyId, postId],
  );

  const toggleExpand = useCallback(
    (reply: PostConversationReply) => {
      const key = reply.id;
      if (expanded.has(key)) {
        setExpanded((previous) => {
          const next = new Set(previous);
          next.delete(key);
          return next;
        });
        return;
      }
      setExpanded((previous) => {
        const next = new Set(previous);
        next.add(key);
        return next;
      });
      if (!(key in childrenRef.current) || (childrenRef.current[key]?.length ?? 0) === 0) {
        if (reply.childCount > 0) {
          void loadChildren(key, 0, "replace");
        }
      }
    },
    [expanded, loadChildren],
  );

  const toggleReplyLike = useCallback(
    async (replyId: string) => {
      if (likeBusyRef.current.has(replyId)) return;
      const current = replyMapRef.current[replyId];
      if (!current) return;
      likeBusyRef.current.add(replyId);
      const previous = { likedByMe: current.likedByMe, likeCount: current.likeCount };
      const next = !current.likedByMe;
      const optimistic: PostConversationReply = {
        ...current,
        likedByMe: next,
        likeCount: Math.max(0, current.likeCount + (next ? 1 : -1)),
      };
      setReplyMap((previousMap) => {
        const map = { ...previousMap, [replyId]: optimistic };
        replyMapRef.current = map;
        return map;
      });
      try {
        const result = await toggleHomeReplyLike(replyId, next);
        if (!result.ok) {
          setReplyMap((previousMap) => {
            const base = previousMap[replyId] ?? current;
            const map = {
              ...previousMap,
              [replyId]: { ...base, ...previous },
            };
            replyMapRef.current = map;
            return map;
          });
          showToast(result.error ?? "Could not update that like.");
        }
      } catch {
        setReplyMap((previousMap) => {
          const base = previousMap[replyId] ?? current;
          const map = {
            ...previousMap,
            [replyId]: { ...base, ...previous },
          };
          replyMapRef.current = map;
          return map;
        });
        showToast("Could not update that like.");
      } finally {
        likeBusyRef.current.delete(replyId);
      }
    },
    [showToast],
  );

  const shareReply = useCallback(
    async (reply: PostConversationReply) => {
      const result = await shareSocialLink(
        `${postPath(postId)}?reply=${reply.id}`,
        reply.author.name,
        reply.body.slice(0, 120),
      );
      if (result === "copied") showToast("Link copied");
      else if (result === "error") showToast("Share is unavailable here");
    },
    [postId, showToast],
  );

  const submitReply = useCallback(async () => {
    const text = replyText.trim();
    if ((!text && replyMediaPaths.length === 0) || sending || replyMediaBusy) return;
    if (text.length > HOME_REPLY_MAX_LENGTH) {
      setComposerError(
        `Replies are limited to ${HOME_REPLY_MAX_LENGTH.toLocaleString()} characters.`,
      );
      return;
    }
    setSending(true);
    setComposerError(null);
    const parentTarget = replyingTo;
    const parentReplyId = parentTarget?.id ?? focalReplyId ?? null;
    try {
      const result = await replyToHomePost(postId, text, parentReplyId, replyMediaPaths);
      if (!result.ok) {
        setComposerError(result.error ?? "Could not post your reply.");
        return;
      }
      const created = result.reply;
      const newReply: PostConversationReply = {
        id: created.id,
        postId: created.postId ?? postId,
        parentReplyId: created.parentReplyId ?? parentReplyId,
        body: created.body,
        createdAt: created.createdAt,
        author: {
          id: created.author.id || viewer.id,
          name: created.author.name || viewer.name,
          username: created.author.username ?? viewer.username,
          avatarUrl: created.author.avatarUrl ?? viewer.avatarUrl,
        },
        likeCount: 0,
        likedByMe: false,
        childCount: 0,
        media: created.media ?? [],
      };
      const parentKey = parentTarget?.id ?? "focal";
      setReplyMap((previous) => {
        const map = { ...previous, [newReply.id]: newReply };
        if (parentTarget) {
          const parent = map[parentTarget.id];
          if (parent) {
            map[parentTarget.id] = {
              ...parent,
              childCount: parent.childCount + 1,
            };
          }
        }
        replyMapRef.current = map;
        return map;
      });
      setChildrenByParent((previous) => {
        const existing = previous[parentKey] ?? [];
        const merged = Array.from(new Set([...existing, newReply.id]));
        const next = {
          ...previous,
          [parentKey]: sortReplyIds(merged, {
            ...replyMapRef.current,
            [newReply.id]: newReply,
          }),
        };
        childrenRef.current = next;
        return next;
      });
      if (parentTarget) {
        setExpanded((previous) => {
          if (previous.has(parentTarget.id)) return previous;
          const next = new Set(previous);
          next.add(parentTarget.id);
          return next;
        });
        setNextOffsets((previous) => ({
          ...previous,
          [parentTarget.id]: previous[parentTarget.id] ?? 0,
        }));
      }
      if (!parentTarget && focalReplyId) {
        setReplyMap((previous) => {
          const parent = previous[focalReplyId];
          if (!parent) return previous;
          const map = {
            ...previous,
            [focalReplyId]: { ...parent, childCount: parent.childCount + 1 },
          };
          replyMapRef.current = map;
          return map;
        });
      }
      const nextReplyCount = rootPost.replyCount + 1;
      setRootPost((previous) => ({ ...previous, replyCount: nextReplyCount }));
      updatePostEngagement(postId, { replyCount: nextReplyCount });
      setReplyText("");
      setReplyingTo(null);
      setReplyMediaPaths([]);
      setReplyMediaOpen(false);
      showToast("Reply posted");
      if (textareaRef.current) textareaRef.current.style.height = "";
    } catch {
      setComposerError("Could not post your reply. Try again.");
    } finally {
      setSending(false);
    }
  }, [focalReplyId, postId, replyMediaBusy, replyMediaPaths, replyText, replyingTo, rootPost.replyCount, sending, showToast, viewer]);

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      const referrer = document.referrer;
      if (!referrer) {
        router.back();
        return;
      }
      try {
        if (new URL(referrer).origin === window.location.origin) {
          router.back();
          return;
        }
      } catch {
        // Fall through to home.
      }
    }
    router.push("/home");
  };

  const handleExpandMedia = useCallback(
    (src: string, kind: "image" | "video", alt: string, width?: number | null, height?: number | null) => {
      setMediaViewer({ src, kind, alt, width, height });
    },
    [],
  );

  const handleCloseMediaViewer = useCallback(() => {
    setMediaViewer(null);
  }, []);

  const focalReply = focalReplyId ? replyMap[focalReplyId] ?? initialData.focalReply : null;
  const activeReplyIds = childrenByParent.focal ?? [];
  const loadingTop = loadingKeys.has("focal");
  const topError = loadErrors.focal ?? null;
  const nextTopOffset = nextOffsets.focal ?? null;
  const hasTopMore = nextTopOffset !== null && nextTopOffset !== undefined;
  const emptyReplies = activeReplyIds.length === 0 && !loadingTop && !hasTopMore;

  const renderReply = (replyId: string, depth: number) => {
    const reply = replyMap[replyId];
    if (!reply) return null;
    const childrenIds = childrenByParent[replyId] ?? [];
    const isExpanded = expanded.has(replyId);
    const isLoadingChildren = loadingKeys.has(replyId);
    const childError = loadErrors[replyId] ?? null;
    const childNext = nextOffsets[replyId] ?? null;
    const canExpand = reply.childCount > 0 || childrenIds.length > 0 || isLoadingChildren;
    const hasMoreChildren =
      childNext !== null && (reply.childCount > childrenIds.length || childrenIds.length === 0);
    const when = now !== null ? relativeTime(reply.createdAt, now) : "";
    const profileHref = profilePath(reply.author.username) ?? `/@${reply.author.id}`;
    const replyPath = `${postPath(postId)}?reply=${reply.id}`;
    const parentReply = reply.parentReplyId ? replyMap[reply.parentReplyId] : null;

    return (
      <div
        key={reply.id}
        className={`sp-thread-item${depth === 0 ? " sp-thread-item--top" : ""}`}
        data-reply-id={reply.id}
        data-depth={depth}
      >
        <div className="sp-thread-rail">
          <ProfilePreviewTrigger
            profileId={reply.author.id}
            username={reply.author.username}
            name={reply.author.name}
            href={profileHref}
            ariaLabel={`View ${reply.author.name}'s profile`}
            className="sp-thread-avatar-link"
          >
            <Avatar
              src={reply.author.avatarUrl}
              name={reply.author.name}
              size={depth === 0 ? 40 : 34}
            />
          </ProfilePreviewTrigger>
          <span className="sp-thread-line" aria-hidden="true" />
        </div>
        <div className="sp-thread-main">
          <div className="sp-thread-byline">
            <ProfilePreviewTrigger
              profileId={reply.author.id}
              username={reply.author.username}
              name={reply.author.name}
              href={profileHref}
              className="sp-thread-name sp-post-author-link"
            >
              {reply.author.name}
            </ProfilePreviewTrigger>
            {reply.author.verified ? <VerifiedBadge size={14} /> : null}
            {reply.author.premiumBadge ? <PremiumBadge compact /> : null}
            {reply.author.username ? (
              <ProfilePreviewTrigger
                profileId={reply.author.id}
                username={reply.author.username}
                name={reply.author.name}
                href={profileHref}
                className="sp-thread-handle sp-post-author-link"
              >
                @{reply.author.username}
              </ProfilePreviewTrigger>
            ) : null}
            <Link
              href={replyPath}
              className="sp-thread-time"
              onClick={(event) => event.stopPropagation()}
            >
              {when}
            </Link>
          </div>
          {parentReply && depth > 0 ? (
            <p className="sp-thread-replying">
              Replying to{" "}
              <Link href={`${postPath(postId)}?reply=${parentReply.id}`}>
                @{parentReply.author.username ?? parentReply.author.name}
              </Link>
            </p>
          ) : null}
          <p
            className="sp-thread-text"
            data-clickable="true"
            onClick={(event) => {
              const target = event.target as Element | null;
              if (target?.closest("a, button")) return;
              if (window.getSelection()?.toString()) return;
              router.push(replyPath);
            }}
          >
            <LinkifiedText text={reply.body} />
          </p>
          {reply.media && reply.media.length > 0 ? (
            <div className="mt-2" data-no-post-open onClick={(event) => event.stopPropagation()}>
              <PostMediaGrid
                media={reply.media}
                alt={`${reply.author.name} reply image`}
                title={`Reply by ${reply.author.name}`}
              />
            </div>
          ) : null}
          <div className="sp-thread-actions">
            <button
              type="button"
              className="sp-thread-action"
              aria-label={`Reply to ${reply.author.name}`}
              onClick={() =>
                focusComposer({
                  id: reply.id,
                  name: reply.author.name,
                  username: reply.author.username,
                })
              }
            >
              <MessageCircle size={15} strokeWidth={1.8} aria-hidden="true" />
              Reply
            </button>
            <button
              type="button"
              className="sp-thread-action"
              aria-label={
                reply.likedByMe
                  ? `Unlike reply by ${reply.author.name}`
                  : `Like reply by ${reply.author.name}`
              }
              aria-pressed={reply.likedByMe}
              onClick={() => void toggleReplyLike(reply.id)}
            >
              <Heart
                size={15}
                strokeWidth={1.8}
                fill={reply.likedByMe ? "currentColor" : "none"}
                aria-hidden="true"
              />
              {reply.likeCount}
            </button>
            <button
              type="button"
              className="sp-thread-action"
              aria-label={`Share reply by ${reply.author.name}`}
              onClick={() => void shareReply(reply)}
            >
              <Send size={14} strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>

          {canExpand ? (
            <button
              type="button"
              className="sp-thread-expand"
              aria-expanded={isExpanded}
              aria-label={
                isExpanded
                  ? `Collapse replies to ${reply.author.name}`
                  : `View replies to ${reply.author.name}`
              }
              onClick={() => toggleExpand(reply)}
            >
              {isExpanded ? (
                <ChevronUp size={14} aria-hidden="true" />
              ) : (
                <ChevronDown size={14} aria-hidden="true" />
              )}
              {isExpanded
                ? "Hide replies"
                : `View ${Math.max(reply.childCount, childrenIds.length)} ${
                    Math.max(reply.childCount, childrenIds.length) === 1
                      ? "reply"
                      : "replies"
                  }`}
            </button>
          ) : null}

          {isExpanded ? (
            <div className="sp-thread-children">
              {isLoadingChildren && childrenIds.length === 0 ? <ReplySkeleton count={1} /> : null}
              {depth < 6
                ? childrenIds.map((childId) => renderReply(childId, depth + 1))
                : childrenIds.map((childId) => {
                    const child = replyMap[childId];
                    if (!child) return null;
                    return (
                      <div key={childId} className="sp-thread-item" data-reply-id={childId}>
                        <div className="sp-thread-main">
                          <Link href={`${postPath(postId)}?reply=${childId}`} className="sp-thread-time">
                            Open reply from {child.author.name}
                          </Link>
                        </div>
                      </div>
                    );
                  })}
              {childError ? (
                <div className="sp-thread-error" role="alert">
                  {childError}
                  <button
                    type="button"
                    className="sp-thread-more-btn"
                    onClick={() => void loadChildren(replyId, childNext ?? 0, "append")}
                  >
                    Try again
                  </button>
                </div>
              ) : null}
              {!isLoadingChildren && hasMoreChildren && !childError ? (
                <div className="sp-thread-more">
                  <button
                    type="button"
                    className="sp-thread-more-btn"
                    onClick={() =>
                      void loadChildren(replyId, childNext ?? 0, "append")
                    }
                  >
                    View more replies
                  </button>
                </div>
              ) : null}
              {isLoadingChildren && childrenIds.length > 0 ? <ReplySkeleton count={1} /> : null}
            </div>
          ) : null}
        </div>
      </div>
    );
  };

  const renderAncestor = (
    item:
      | { kind: "post"; post: HomePost }
      | { kind: "reply"; reply: PostConversationReply },
    index: number,
    total: number,
  ) => {
    const isPost = item.kind === "post";
    const name = isPost ? item.post.author.name : item.reply.author.name;
    const username = isPost ? item.post.author.username : item.reply.author.username;
    const avatarUrl = isPost ? item.post.author.avatarUrl : item.reply.author.avatarUrl;
    const profileId = isPost ? item.post.author.id : item.reply.author.id;
    const body = isPost ? item.post.body : item.reply.body;
    const createdAt = isPost ? item.post.createdAt : item.reply.createdAt;
    const media = isPost
      ? (item.post.mediaUrls ?? item.post.media ?? [])
      : item.reply.media ?? [];
    const href = isPost
      ? postPath(postId)
      : `${postPath(postId)}?reply=${item.reply.id}`;
    const when = now !== null ? relativeTime(createdAt, now) : "";
    const profileHref = profilePath(username) ?? `/@${profileId}`;
    const kicker = isPost
      ? "Original post"
      : index === total - 1
        ? "Earlier reply"
        : "In this thread";
    const openAncestor = () => router.push(href);
    return (
      <article key={isPost ? "root" : item.reply.id} className="sp-ancestor">
        <div className="sp-ancestor-rail">
          <ProfilePreviewTrigger
            profileId={profileId}
            username={username}
            name={name}
            href={profileHref}
            ariaLabel={`View ${name}'s profile`}
            className="sp-thread-avatar-link"
          >
            <Avatar src={avatarUrl} name={name} size={36} />
          </ProfilePreviewTrigger>
          <span className="sp-ancestor-line" aria-hidden="true" />
        </div>
        <div className="sp-ancestor-main">
          <p className="sp-ancestor-kicker">{kicker}</p>
          <div className="sp-ancestor-byline">
            <ProfilePreviewTrigger
              profileId={profileId}
              username={username}
              name={name}
              href={profileHref}
              className="sp-post-author-link"
            >
              {name}
            </ProfilePreviewTrigger>
            {isPost && item.post.author.verified ? <VerifiedBadge size={13} /> : null}
            {!isPost && item.reply.author.verified ? <VerifiedBadge size={13} /> : null}
            {isPost && item.post.author.premiumBadge ? <PremiumBadge compact /> : null}
            {!isPost && item.reply.author.premiumBadge ? <PremiumBadge compact /> : null}
            {username ? (
              <ProfilePreviewTrigger
                profileId={profileId}
                username={username}
                name={name}
                href={profileHref}
                className="sp-ancestor-handle sp-post-author-link"
              >
                @{username}
              </ProfilePreviewTrigger>
            ) : null}
            <Link
              href={href}
              className="sp-ancestor-time sp-post-author-link"
              onClick={(event) => event.stopPropagation()}
            >
              {when}
            </Link>
          </div>
          <div
            role="link"
            tabIndex={0}
            aria-label={`Open ${isPost ? "original post" : "earlier reply"} by ${name}`}
            className="sp-ancestor-link"
            onClick={openAncestor}
            onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openAncestor();
              }
            }}
          >
            {body.trim() ? <p className="sp-ancestor-text">{body}</p> : null}
            {media.length > 0 ? (
              <div className="sp-ancestor-media">
                {media.slice(0, 2).map((url, mediaIndex) => (
                  <OptimizedImage
                    key={`${url}-${mediaIndex}`}
                    src={url}
                    alt={`${name} attachment ${mediaIndex + 1}`}
                    kind="feed"
                    width={320}
                    priority={mediaIndex === 0}
                    placeholder="none"
                    className="h-32 w-48 object-cover rounded-lg"
                  />
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </article>
    );
  };

  const hasAncestors = Boolean(focalReply);
  const count = replyText.trim().length;

  return (
    <div className="sp-conv-page" data-post-id={postId}>
      <header className="sp-conv-header">
        <button
          type="button"
          className="sp-conv-back"
          aria-label="Back"
          onClick={handleBack}
        >
          <ArrowLeft size={19} aria-hidden="true" />
        </button>
        <div className="sp-conv-title-wrap">
          <h1 className="sp-conv-title">
            {focalReply ? "Reply" : rootPost.author.name}
          </h1>
          <p className="sp-conv-subtitle">
            {focalReply
              ? `In reply to @${rootPost.author.username ?? rootPost.author.name}`
              : "Post"}
          </p>
        </div>
      </header>

      <div className="sp-conv-body">
        {hasAncestors ? (
          <section className="sp-conv-parents" aria-label="Parent conversation">
            <p className="sp-conv-parents-label">Conversation</p>
            {renderAncestor({ kind: "post", post: rootPost }, 0, ancestors.length)}
            {ancestors.map((reply, index) =>
              renderAncestor(
                { kind: "reply", reply: replyMap[reply.id] ?? reply },
                index,
                ancestors.length,
              ),
            )}
          </section>
        ) : null}

        {focalReply ? (
          <section className="sp-focal-reply" aria-label="Selected reply">
            <article className="sp-detail-card" data-reply-id={focalReply.id}>
              <div className="sp-detail-rail">
                <ProfilePreviewTrigger
                  profileId={focalReply.author.id}
                  username={focalReply.author.username}
                  name={focalReply.author.name}
                  href={
                    profilePath(focalReply.author.username) ??
                    `/@${focalReply.author.id}`
                  }
                  ariaLabel={`View ${focalReply.author.name}'s profile`}
                  className="sp-thread-avatar-link"
                >
                  <Avatar
                    src={focalReply.author.avatarUrl}
                    name={focalReply.author.name}
                    size={48}
                  />
                </ProfilePreviewTrigger>
              </div>
              <div className="sp-detail-main">
                <div className="sp-detail-byline">
                  <ProfilePreviewTrigger
                    profileId={focalReply.author.id}
                    username={focalReply.author.username}
                    name={focalReply.author.name}
                    href={
                      profilePath(focalReply.author.username) ??
                      `/@${focalReply.author.id}`
                    }
                    className="sp-detail-name sp-post-author-link"
                  >
                    {focalReply.author.name}
                  </ProfilePreviewTrigger>
                  {focalReply.author.verified ? <VerifiedBadge size={15} /> : null}
                  {focalReply.author.premiumBadge ? <PremiumBadge compact /> : null}
                  {focalReply.author.username ? (
                    <ProfilePreviewTrigger
                      profileId={focalReply.author.id}
                      username={focalReply.author.username}
                      name={focalReply.author.name}
                      href={
                        profilePath(focalReply.author.username) ??
                        `/@${focalReply.author.id}`
                      }
                      className="sp-detail-meta sp-post-author-link"
                    >
                      @{focalReply.author.username}
                    </ProfilePreviewTrigger>
                  ) : null}
                </div>
                {focalReply.body.trim() ? (
                  <p className="sp-detail-text">
                    <LinkifiedText text={focalReply.body} />
                  </p>
                ) : null}
                {focalReply.media && focalReply.media.length > 0 ? (
                  <div className="sp-detail-media" data-no-post-open>
                    <PostMediaGrid
                      media={focalReply.media}
                      alt={`${focalReply.author.name} reply image`}
                      title={`Reply by ${focalReply.author.name}`}
                    />
                  </div>
                ) : null}
                <p className="sp-detail-time" suppressHydrationWarning>
                  <time dateTime={focalReply.createdAt}>
                    {formatPostDate(focalReply.createdAt)}
                  </time>
                  <span aria-hidden="true">·</span>
                  <Link href={`${postPath(postId)}?reply=${focalReply.id}`}>
                    Reply
                  </Link>
                </p>
                <div className="sp-detail-actions">
                  <button
                    type="button"
                    className="sp-detail-action"
                    aria-label={`Reply to ${focalReply.author.name}`}
                    onClick={() => focusComposer()}
                  >
                    <MessageCircle size={18} strokeWidth={1.75} aria-hidden="true" />
                    <span>{focalReply.childCount}</span>
                  </button>
                  <button
                    type="button"
                    className="sp-detail-action"
                    aria-label={
                      focalReply.likedByMe
                        ? `Unlike reply by ${focalReply.author.name}`
                        : `Like reply by ${focalReply.author.name}`
                    }
                    aria-pressed={focalReply.likedByMe}
                    data-active={focalReply.likedByMe ? "true" : "false"}
                    onClick={() => void toggleReplyLike(focalReply.id)}
                  >
                    <Heart
                      size={18}
                      strokeWidth={1.75}
                      fill={focalReply.likedByMe ? "currentColor" : "none"}
                      aria-hidden="true"
                    />
                    <span>{focalReply.likeCount}</span>
                  </button>
                  <button
                    type="button"
                    className="sp-detail-action"
                    aria-label={`Share reply by ${focalReply.author.name}`}
                    onClick={() => void shareReply(focalReply)}
                  >
                    <Send size={17} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          </section>
        ) : (
          <SocialPostCard
            post={rootPost}
            variant="detail"
            showToast={showToast}
            onReply={() => focusComposer()}
            onExpandMedia={handleExpandMedia}
          />
        )}

        <section className="sp-composer" aria-label="Reply composer" ref={composerRef}>
          <Avatar src={viewer.avatarUrl} name={viewer.name} size={40} />
          <div className="sp-composer-main">
            <p className="sp-composer-destination">
              {replyingTo ? (
                <>
                  Replying to{" "}
                  <strong>
                    @{replyingTo.username ?? replyingTo.name}
                  </strong>
                  <span className="sp-composer-reply-to">
                    {replyingTo.name}
                    <button
                      type="button"
                      aria-label="Cancel reply target"
                      onClick={() => setReplyingTo(null)}
                    >
                      <X size={12} aria-hidden="true" />
                    </button>
                  </span>
                </>
              ) : focalReply ? (
                <>
                  Replying to{" "}
                  <strong>
                    @{focalReply.author.username ?? focalReply.author.name}
                  </strong>
                </>
              ) : (
                "Post your reply"
              )}
            </p>
            <textarea
              ref={textareaRef}
              value={replyText}
              onChange={(event) => {
                setReplyText(event.target.value);
                setComposerError(null);
                const element = event.currentTarget;
                element.style.height = "auto";
                element.style.height = `${Math.min(element.scrollHeight, 220)}px`;
              }}
              onKeyDown={(event) => {
                if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                  event.preventDefault();
                  void submitReply();
                }
              }}
              rows={2}
              maxLength={HOME_REPLY_MAX_LENGTH + 50}
              placeholder="Post your reply"
              aria-label="Post your reply"
              className="sp-composer-input"
            />
            {composerError ? (
              <p className="sp-composer-error" role="alert">
                {composerError}
              </p>
            ) : null}
            {replyMediaOpen ? (
              <div className="mt-2 rounded-2xl border border-white/10 bg-white/[0.03] p-2.5">
                <MediaUploader
                  userId={viewer.id}
                  onChange={setReplyMediaPaths}
                  onBusyChange={setReplyMediaBusy}
                  variant="strip"
                  max={4}
                  label="Add image"
                  disabled={sending}
                />
              </div>
            ) : null}
            <div className="sp-composer-footer">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Attach images to reply"
                  aria-expanded={replyMediaOpen}
                  title="Add images (up to 4)"
                  onClick={() => setReplyMediaOpen((open) => !open)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-zinc-300 transition hover:bg-white/[0.08] hover:text-white"
                >
                  <ImagePlus size={18} aria-hidden="true" />
                </button>
                <span
                  className={`sp-composer-count${count > HOME_REPLY_MAX_LENGTH ? " is-over" : ""}`}
                >
                  {count}/{HOME_REPLY_MAX_LENGTH}
                </span>
              </div>
              <button
                type="button"
                className="sp-composer-submit"
                disabled={
                  sending ||
                  replyMediaBusy ||
                  (count === 0 && replyMediaPaths.length === 0) ||
                  count > HOME_REPLY_MAX_LENGTH
                }
                onClick={() => void submitReply()}
              >
                {sending ? (
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                ) : null}
                Reply
              </button>
            </div>
          </div>
        </section>

        <div className="sp-replies-head">
          <h2 className="sp-replies-title">Replies</h2>
          <span className="sp-replies-sort">Oldest first</span>
        </div>

        {emptyReplies ? (
          <div className="sp-thread-empty">
            <span className="sp-thread-empty-icon">
              <MessageCircle size={19} aria-hidden="true" />
            </span>
            <h3>No replies yet</h3>
            <p>
              {focalReply
                ? "Be the first to reply to this reply."
                : "Start the conversation with a reply."}
            </p>
          </div>
        ) : (
          <div className="sp-thread" aria-live="polite">
            {activeReplyIds.map((replyId) => renderReply(replyId, 0))}
            {loadingTop ? <ReplySkeleton count={2} /> : null}
            {topError ? (
              <div className="sp-thread-error" role="alert">
                {topError}
                <button
                  type="button"
                  className="sp-thread-more-btn"
                  onClick={() =>
                    void loadChildren("focal", nextTopOffset ?? activeReplyIds.length, "append")
                  }
                >
                  Try again
                </button>
              </div>
            ) : null}
            {hasTopMore && !loadingTop && !topError ? (
              <div className="sp-thread-more">
                <button
                  type="button"
                  className="sp-thread-more-btn"
                  onClick={() =>
                    void loadChildren("focal", nextTopOffset ?? 0, "append")
                  }
                >
                  Load more replies
                </button>
              </div>
            ) : null}
          </div>
        )}
      </div>

      {mediaViewer ? (
        <PostMediaViewer
          src={mediaViewer.src}
          kind={mediaViewer.kind}
          alt={mediaViewer.alt}
          width={mediaViewer.width}
          height={mediaViewer.height}
          onClose={handleCloseMediaViewer}
          title="Media"
        />
      ) : null}

      {toast ? (
        <div className="sp-conv-toast" role="status" aria-live="polite">
          {toast}
        </div>
      ) : null}
    </div>
  );
}

export default PostConversation;
