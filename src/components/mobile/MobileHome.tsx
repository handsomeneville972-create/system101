"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  Bookmark,
  BookOpen,
  ChevronRight,
  ChevronsUpDown,
  EyeOff,
  Flag,
  Heart,
  LayoutGrid,
  MessageCircle,
  MoreHorizontal,
  Network,
  Repeat2,
  Search,
  Settings,
  SquarePen,
  TrendingUp,
  User,
  UserMinus,
  UserPlus,
  Users,
  VolumeX,
  X,
} from "lucide-react";
import {
  AccountActionsInline,
  type AccountMenuAccount,
} from "@/components/account/AccountMenu";
import { toggleNetwork } from "@/lib/actions/connections";
import { createHomePost } from "@/lib/actions/home-posts";
import type { HomePost } from "@/lib/home-feed";
import type { ActiveAdCampaign } from "@/lib/data/app-ads";
import { HomeVideoAdCard } from "@/components/ads/HomeVideoAdCard";
import { relativeTime } from "@/lib/home-feed";
import {
  toggleHomePostLike,
  toggleHomePostRepost,
  toggleHomePostSave,
} from "@/lib/actions/home-posts";
import { ProfilePreviewTrigger } from "@/components/social/ProfilePreviewTrigger";
import { PremiumBadge, VerifiedBadge } from "@/components/social/UserBadges";
import {
  getPostEngagement,
  updatePostEngagement,
} from "@/lib/post-engagement-cache";
import { saveMobileHomeScroll, readMobileHomeScroll } from "@/lib/feed-state";
import { postPath, profilePath } from "@/lib/urls";
import { MobileDock } from "./MobileDock";
import {
  compactNumber,
  type CommentItem,
  type FeedPost,
  type MobilePillar,
  type MobileScreen,
  type QuoteRef,
  type VideoSurface,
} from "./mobile-data";
import {
  MobileShareSheet,
  type MobileShareGroup,
  type MobileSharePerson,
} from "./MobileShareSheet";
import { MobilePostMedia } from "./MobilePostMedia";
import { MobilePostPreview, TikTokShareIcon } from "./MobilePostPreview";
import { FeedText, PostText } from "./MobilePostText";
import { MobileVideoPlayer, type SharedVideo } from "./MobileVideoPlayer";
import { BottomSheet, MenuRow, MobileEmptyState } from "./mobile-ui";
import {
  hueForName,
  initialsOfName,
  OctAvatar,
  OctFrame,
} from "./octagon";

export type MobileHomeViewer = {
  id: string;
  email: string | null;
  name: string;
  handle: string;
  avatarUrl: string | null;
};

export type MobileHomeSignal = {
  id: string;
  title: string;
  group: string;
  groupSlug?: string | null;
  passRate?: number;
};

export type MobileHomeBook = {
  id: string;
  title: string;
  author: string | null;
  priceLabel: string;
  coverUrl: string | null;
  format: string | null;
};

export type MobileHomeApp = {
  id: string;
  slug: string | null;
  title: string;
  tagline: string | null;
  category: string | null;
  pricing: string | null;
  iconUrl: string | null;
};

export type MobileHomeGuild = {
  id: string;
  slug: string;
  name: string;
  interest: string;
  memberCount: number;
  active: boolean;
};

export type MobileHomeProps = {
  initialFeed: HomePost[];
  viewer: MobileHomeViewer;
  accounts: AccountMenuAccount[];
  connections: MobileSharePerson[];
  suggestions: MobileSharePerson[];
  groups: MobileShareGroup[];
  guilds: MobileHomeGuild[];
  signals: MobileHomeSignal[];
  books: MobileHomeBook[];
  apps: MobileHomeApp[];
  unreadMessages: number;
  unreadNotifications: number;
  homeAd?: ActiveAdCampaign | null;
};

type ToastState = {
  message: string;
  undo?: () => void;
  actionLabel?: string;
  action?: () => void;
};

type SearchResult =
  | { kind: "post"; post: FeedPost }
  | { kind: "signal"; signal: MobileHomeSignal };

const PILLARS: MobilePillar[] = ["Posts", "Signals", "Shelf", "Apps"];
const PILLAR_ICONS = {
  Posts: SquarePen,
  Signals: TrendingUp,
  Shelf: BookOpen,
  Apps: LayoutGrid,
} as const;
const REPORT_REASONS = ["Spam", "Harassment", "Misinformation", "Something else"];
const DRAWER_ITEMS = [
  { label: "Profile", icon: User },
  { label: "Bookmarks", icon: Bookmark },
  { label: "Networking", icon: Network },
  { label: "Guilds", icon: Users },
  { label: "My Signals", icon: TrendingUp },
  { label: "My Shelf", icon: BookOpen },
  { label: "Settings", icon: Settings },
] as const;

function toggleIn<T>(set: Set<T>, value: T): Set<T> {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

function removeFrom<T>(set: Set<T>, value: T): Set<T> {
  const next = new Set(set);
  next.delete(value);
  return next;
}

function newId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function homePostToFeedPost(
  post: HomePost,
  viewer: MobileHomeViewer,
  quote?: QuoteRef,
): FeedPost {
  const authorName = post.author.name || viewer.name;
  const isMine = post.author.id === viewer.id;
  const handle = post.author.username
    ? `@${post.author.username}`
    : isMine
      ? viewer.handle || `@${(viewer.email ?? "member").split("@")[0]}`
      : "@member";
  const firstMedia = post.media[0];
  const cached = typeof window !== "undefined" ? getPostEngagement(post.id) : null;
  const likedByMe = cached?.liked ?? post.likedByMe;
  const totalLikes = cached?.likeCount ?? post.likeCount;
  const savedByMe = cached?.saved ?? post.savedByMe;
  const repostedByMe = cached?.reposted ?? post.repostedByMe;
  const repostCount = cached?.repostCount ?? post.repostCount;
  const replyCount = cached?.replyCount ?? post.replyCount;
  return {
    id: post.id,
    name: authorName,
    handle,
    time: relativeTime(post.createdAt, Date.now()),
    hue: hueForName(post.author.username ?? authorName),
    initials: initialsOfName(authorName),
    verified: Boolean(post.author.verified),
    premiumBadge: Boolean(post.author.premiumBadge),
    text: post.body,
    media: firstMedia || post.video
      ? {
          src: post.video ? post.video.url : firstMedia,
          alt: post.video ? `Video from ${authorName}` : `Photo from ${authorName}`,
          kind: post.video ? "video" : "image",
          poster: post.video ? firstMedia ?? undefined : undefined,
        }
      : undefined,
    likes: Math.max(0, totalLikes - (likedByMe ? 1 : 0)),
    comments: replyCount,
    quote,
    mine: isMine,
    stamp: "",
    real: true,
    profileId: post.author.id,
    avatarUrl: post.author.avatarUrl ?? (isMine ? viewer.avatarUrl : null),
    likedByMe,
    savedByMe,
    repostedByMe,
    repostCount,
    replyCount,
  };
}

export function MobileHome(props: MobileHomeProps) {
  const {
    initialFeed,
    homeAd = null,
    viewer,
    accounts,
    connections,
    suggestions,
    groups,
    guilds,
    signals,
    books,
    apps,
    unreadMessages,
    unreadNotifications,
  } = props;
  const router = useRouter();
  const viewerInitials = initialsOfName(viewer.name);
  const viewerHue = hueForName(viewer.handle || viewer.name);
  const currentAccount: AccountMenuAccount =
    accounts.find((account) => account.isCurrent) ?? {
      userId: viewer.id,
      name: viewer.name,
      handle: viewer.handle || "@member",
      email: viewer.email,
      avatarUrl: viewer.avatarUrl,
      isCurrent: true,
    };

  const [pillar, setPillar] = useState<MobilePillar>("Posts");
  const [screen, setScreen] = useState<MobileScreen>("home");
  const [headerHidden, setHeaderHidden] = useState(false);
  const [dockMinimized, setDockMinimized] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [guildQuery, setGuildQuery] = useState("");
  const [networkTab, setNetworkTab] = useState<"Networking" | "My Network">(
    "Networking",
  );
  const [myConnections, setMyConnections] =
    useState<MobileSharePerson[]>(connections);
  const [networkSuggestions, setNetworkSuggestions] =
    useState<MobileSharePerson[]>(suggestions);
  const [networkBusyId, setNetworkBusyId] = useState<string | null>(null);

  const [liked, setLiked] = useState<Set<string>>(
    () => new Set(initialFeed.filter((post) => post.likedByMe).map((post) => post.id)),
  );
  const [reposted, setReposted] = useState<Set<string>>(
    () => new Set(initialFeed.filter((post) => post.repostedByMe).map((post) => post.id)),
  );
  const [saved, setSaved] = useState<Set<string>>(
    () => new Set(initialFeed.filter((post) => post.savedByMe).map((post) => post.id)),
  );
  const [repostCounts, setRepostCounts] = useState<Record<string, number>>(() =>
    Object.fromEntries(initialFeed.map((post) => [post.id, post.repostCount])),
  );
  const actionBusyRef = useRef<Set<string>>(new Set());
  const mobileScrollRestoredRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [headerQuery, setHeaderQuery] = useState("");
  const [highlight, setHighlight] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [userComments, setUserComments] = useState<Record<string, CommentItem[]>>({});
  const [userPosts, setUserPosts] = useState<FeedPost[]>(() =>
    initialFeed.map((post) => homePostToFeedPost(post, viewer)),
  );
  const [commentDraft, setCommentDraft] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [visibleComments, setVisibleComments] = useState(15);
  const [likedComments, setLikedComments] = useState<Set<string>>(() => new Set());
  const [composeQuote, setComposeQuote] = useState<QuoteRef | null>(null);
  const [composeText, setComposeText] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [mediaViewerId, setMediaViewerId] = useState<string | null>(null);

  const [videoPlaying, setVideoPlaying] = useState(false);
  const [videoMuted, setVideoMuted] = useState(true);
  const [videoRate, setVideoRate] = useState(1);
  const [videoSurface, setVideoSurface] = useState<VideoSurface>("feed");
  const videoTimeRef = useRef(0);
  const videoDurationRef = useRef(0);
  const sharedVideo: SharedVideo = {
    surface: videoSurface,
    playing: videoPlaying,
    muted: videoMuted,
    rate: videoRate,
    timeRef: videoTimeRef,
    durationRef: videoDurationRef,
    setSurface: setVideoSurface,
    setPlaying: setVideoPlaying,
    setMuted: setVideoMuted,
    setRate: setVideoRate,
  };

  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => new Set());
  const [mutedHandles, setMutedHandles] = useState<Set<string>>(() => new Set());
  const [blockedHandles, setBlockedHandles] = useState<Set<string>>(() => new Set());
  const [networkingHandles, setNetworkingHandles] = useState<Set<string>>(
    () =>
      new Set(
        connections
          .map((person) => (person.username ? `@${person.username}` : ""))
          .filter(Boolean),
      ),
  );
  const [menuPostId, setMenuPostId] = useState<string | null>(null);
  const [sharePostId, setSharePostId] = useState<string | null>(null);
  const [reportPostId, setReportPostId] = useState<string | null>(null);
  const [blockConfirm, setBlockConfirm] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const lastTop = useRef(0);
  const downAcc = useRef(0);
  const upAcc = useRef(0);
  const headerTimer = useRef<number | undefined>(undefined);
  const toastTimer = useRef<number | undefined>(undefined);
  const loadingTimer = useRef<number | undefined>(undefined);
  const highlightTimer = useRef<number | undefined>(undefined);
  const suppressMinimizeUntil = useRef(0);
  const savedFeedScroll = useRef(0);
  const commentsScrollRef = useRef<HTMLDivElement>(null);
  const commentInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchOpenRef = useRef(false);
  const screenRef = useRef<MobileScreen>("home");
  const viewerRef = useRef(viewer);

  useEffect(() => {
    viewerRef.current = viewer;
    searchOpenRef.current = searchOpen;
    screenRef.current = screen;
  }, [viewer, searchOpen, screen]);

  const showToast = useCallback((message: string) => {
    setToast({ message });
    if (toastTimer.current !== undefined) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  const showUndoToast = useCallback((message: string, undo: () => void) => {
    setToast({ message, undo });
    if (toastTimer.current !== undefined) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 4500);
  }, []);

  const showActionToast = useCallback(
    (message: string, actionLabel: string, action: () => void) => {
      setToast({ message, actionLabel, action });
      if (toastTimer.current !== undefined) window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => setToast(null), 6000);
    },
    [],
  );

  useEffect(() => {
    loadingTimer.current = window.setTimeout(() => setLoading(false), 900);
    return () => {
      window.clearTimeout(headerTimer.current);
      window.clearTimeout(toastTimer.current);
      window.clearTimeout(loadingTimer.current);
      window.clearTimeout(highlightTimer.current);
    };
  }, []);

  useEffect(() => {
    if (loading || mobileScrollRestoredRef.current) return;
    mobileScrollRestoredRef.current = true;
    const saved = readMobileHomeScroll(viewer.id);
    if (saved === null) return;
    requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = saved;
        lastTop.current = saved;
      }
    });
  }, [loading, viewer.id]);

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  const expandAll = useCallback(() => {
    window.clearTimeout(headerTimer.current);
    downAcc.current = 0;
    upAcc.current = 0;
    setDockMinimized(false);
    setHeaderHidden(false);
  }, []);

  const startLoading = useCallback((ms: number) => {
    window.clearTimeout(loadingTimer.current);
    setLoading(true);
    loadingTimer.current = window.setTimeout(() => setLoading(false), ms);
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setHeaderQuery("");
  }, []);

  const openSearch = useCallback(() => {
    expandAll();
    setSearchOpen(true);
  }, [expandAll]);

  const goScreen = useCallback(
    (next: MobileScreen) => {
      closeSearch();
      setScreen(next);
      expandAll();
      requestAnimationFrame(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = 0;
        lastTop.current = 0;
      });
    },
    [closeSearch, expandAll],
  );

  const goPillar = useCallback(
    (next: MobilePillar) => {
      closeSearch();
      if (next !== pillar || screen !== "home") startLoading(650);
      setPillar(next);
      setScreen("home");
      expandAll();
      requestAnimationFrame(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = 0;
        lastTop.current = 0;
      });
    },
    [closeSearch, expandAll, pillar, screen, startLoading],
  );

  const onScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const top = el.scrollTop;
    const delta = top - lastTop.current;
    lastTop.current = top;
    if (
      searchOpenRef.current ||
      Date.now() < suppressMinimizeUntil.current ||
      screenRef.current !== "home"
    ) {
      return;
    }
    const atBottom = el.scrollHeight - top - el.clientHeight < 4;
    if (top <= 80 || atBottom) {
      expandAll();
      return;
    }
    if (delta > 0) {
      downAcc.current += delta;
      upAcc.current = 0;
      if (downAcc.current >= 24) {
        window.clearTimeout(headerTimer.current);
        setHeaderHidden(true);
        setDockMinimized(true);
      }
    } else if (delta < 0) {
      upAcc.current += -delta;
      downAcc.current = 0;
      if (upAcc.current >= 8) {
        setDockMinimized(false);
        window.clearTimeout(headerTimer.current);
        headerTimer.current = window.setTimeout(() => setHeaderHidden(false), 90);
      }
    }
  }, [expandAll]);

  const allPosts = userPosts;
  const isVisible = (post: FeedPost) =>
    !hiddenIds.has(post.id) &&
    !mutedHandles.has(post.handle) &&
    !blockedHandles.has(post.handle);

  const jumpToPost = useCallback(
    (postId: string) => {
      closeSearch();
      setPreviewId(null);
      setEmojiOpen(false);
      setComposeQuote(null);
      setMediaViewerId(null);
      setCommentDraft("");
      setVideoSurface("feed");
      setScreen("home");
      setPillar("Posts");
      expandAll();
      suppressMinimizeUntil.current = Date.now() + 1400;
      setHighlight(postId);
      if (highlightTimer.current !== undefined) {
        window.clearTimeout(highlightTimer.current);
      }
      highlightTimer.current = window.setTimeout(() => setHighlight(null), 2200);
      window.setTimeout(() => {
        document
          .getElementById(`post-${postId}`)
          ?.scrollIntoView({ block: "center", behavior: "smooth" });
      }, 70);
    },
    [closeSearch, expandAll],
  );

  /* A real post created through the existing Create Post dialog lands at the
     top of the mobile Posts feed too. */
  useEffect(() => {
    const onCreated = (event: Event) => {
      const detail = (event as CustomEvent<HomePost>).detail;
      if (!detail?.id) return;
      const mapped = homePostToFeedPost(detail, viewerRef.current);
      setUserPosts((previous) => [
        mapped,
        ...previous.filter((post) => post.id !== mapped.id),
      ]);
      showActionToast("Post published", "View", () => jumpToPost(mapped.id));
    };
    window.addEventListener("ds:home-post-created", onCreated);
    return () => window.removeEventListener("ds:home-post-created", onCreated);
  }, [jumpToPost, showActionToast]);

  const previewPost = previewId
    ? allPosts.find((post) => post.id === previewId) ?? null
    : null;
  const menuPost = menuPostId
    ? allPosts.find((post) => post.id === menuPostId) ?? null
    : null;
  const sharePost = sharePostId
    ? allPosts.find((post) => post.id === sharePostId) ?? null
    : null;
  const viewerPost = mediaViewerId
    ? allPosts.find((post) => post.id === mediaViewerId) ?? null
    : null;

  const commentCountFor = (post: FeedPost) => {
    const cached = getPostEngagement(post.id);
    return cached?.replyCount ?? post.replyCount ?? 0;
  };
  const previewComments = previewPost
    ? (userComments[previewPost.id] ?? [])
    : [];
  const shownComments = previewComments.slice(0, visibleComments);

  const hq = headerQuery.trim().toLowerCase();
  const suggestedPosts = allPosts.filter(isVisible).slice(0, 5);
  const searchResults: SearchResult[] = hq
    ? [
        ...allPosts
          .filter(
            (post) =>
              isVisible(post) &&
              (post.name.toLowerCase().includes(hq) ||
                post.handle.toLowerCase().includes(hq) ||
                post.text.toLowerCase().includes(hq)),
          )
          .map((post): SearchResult => ({ kind: "post", post })),
        ...signals
          .filter(
            (signal) =>
              signal.title.toLowerCase().includes(hq) ||
              signal.group.toLowerCase().includes(hq) ||
              signal.id.toLowerCase().includes(hq),
          )
          .map((signal): SearchResult => ({ kind: "signal", signal })),
      ]
    : suggestedPosts.map((post): SearchResult => ({ kind: "post", post }));

  const openResult = (result: SearchResult) => {
    if (result.kind === "signal") {
      saveMobileHomeScroll(viewer.id, scrollRef.current?.scrollTop ?? 0);
      closeSearch();
      setDrawer(false);
      router.push(`/suggy/${result.signal.id}`);
      return;
    }
    setDrawer(false);
    if (result.post.real) {
      saveMobileHomeScroll(viewer.id, scrollRef.current?.scrollTop ?? 0);
      closeSearch();
      router.push(postPath(result.post.id));
      return;
    }
    jumpToPost(result.post.id);
  };

  const openTagSearch = (term: string) => {
    setPreviewId(null);
    setCommentDraft("");
    setEmojiOpen(false);
    setComposeQuote(null);
    setMediaViewerId(null);
    setVideoSurface("feed");
    setVideoPlaying(false);
    setScreen("home");
    setPillar("Posts");
    expandAll();
    setHeaderQuery(term);
    setSearchOpen(true);
  };

  const openPreview = (id: string) => {
    savedFeedScroll.current = scrollRef.current?.scrollTop ?? 0;
    if (allPosts.find((post) => post.id === id)?.media?.kind === "video") {
      setVideoSurface("preview");
    }
    setCommentDraft("");
    setEmojiOpen(false);
    setVisibleComments(15);
    setSearchOpen(false);
    setPreviewId(id);
    requestAnimationFrame(() => {
      if (commentsScrollRef.current) commentsScrollRef.current.scrollTop = 0;
    });
  };

  const closePreview = () => {
    if (previewPost?.media?.kind === "video") setVideoSurface("feed");
    setPreviewId(null);
    setCommentDraft("");
    setEmojiOpen(false);
    // eslint-disable-next-line react-hooks/purity
    suppressMinimizeUntil.current = Date.now() + 600;
    requestAnimationFrame(() => {
      if (scrollRef.current) scrollRef.current.scrollTop = savedFeedScroll.current;
      lastTop.current = savedFeedScroll.current;
    });
  };

  const openMediaViewer = (id: string) => {
    if (allPosts.find((post) => post.id === id)?.media?.kind === "video") {
      setVideoSurface("viewer");
    }
    setMediaViewerId(id);
  };

  const closeMediaViewer = () => {
    if (viewerPost?.media?.kind === "video") {
      setVideoSurface(previewId !== null ? "preview" : "feed");
    }
    setMediaViewerId(null);
  };

  const openShare = (id: string) => {
    setSharePostId(id);
  };

  const closeShare = () => setSharePostId(null);
  const closeMenu = () => {
    setMenuPostId(null);
    setBlockConfirm(false);
  };

  const hidePost = (post: FeedPost) => {
    setHiddenIds((previous) => new Set(previous).add(post.id));
    if (previewId === post.id) closePreview();
    showUndoToast("Post hidden — you'll see fewer like this", () =>
      setHiddenIds((previous) => removeFrom(previous, post.id)),
    );
  };

  const muteAuthor = (post: FeedPost) => {
    setMutedHandles((previous) => new Set(previous).add(post.handle));
    if (previewId === post.id) closePreview();
    showUndoToast(`Muted ${post.handle}`, () =>
      setMutedHandles((previous) => removeFrom(previous, post.handle)),
    );
  };

  const blockAuthor = (post: FeedPost) => {
    setBlockedHandles((previous) => new Set(previous).add(post.handle));
    if (previewId === post.id) closePreview();
    showUndoToast(`Blocked ${post.handle}`, () =>
      setBlockedHandles((previous) => removeFrom(previous, post.handle)),
    );
  };

  const openPostDetail = (post: FeedPost) => {
    saveMobileHomeScroll(viewer.id, scrollRef.current?.scrollTop ?? 0);
    router.push(postPath(post.id));
  };

  const openPostReplies = (post: FeedPost) => {
    saveMobileHomeScroll(viewer.id, scrollRef.current?.scrollTop ?? 0);
    router.push(`${postPath(post.id)}?compose=1`);
  };

  const toggleNetworkWithAuthor = (post: FeedPost) => {
    if (!post.profileId) {
      showToast("Profile unavailable");
      return;
    }
    if (actionBusyRef.current.has(`network:${post.profileId}`)) return;
    actionBusyRef.current.add(`network:${post.profileId}`);
    const wasNetworked = networkingHandles.has(post.handle);
    const next = !wasNetworked;
    const username = post.handle.replace(/^@/, "");
    const person: MobileSharePerson = {
      id: post.profileId,
      name: post.name,
      username: username === "member" ? "" : username,
      avatarUrl: post.avatarUrl ?? null,
    };
    setNetworkingHandles((previous) => toggleIn(previous, post.handle));
    if (next) {
      setMyConnections((previous) =>
        previous.some((entry) => entry.id === person.id) ? previous : [...previous, person],
      );
      setNetworkSuggestions((previous) => previous.filter((entry) => entry.id !== person.id));
    } else {
      setMyConnections((previous) => previous.filter((entry) => entry.id !== person.id));
      setNetworkSuggestions((previous) =>
        previous.some((entry) => entry.id === person.id) ? previous : [person, ...previous],
      );
    }
    void toggleNetwork(post.profileId)
      .then((result) => {
        if (result.error) {
          setNetworkingHandles((previous) => toggleIn(previous, post.handle));
          if (next) {
            setMyConnections((previous) => previous.filter((entry) => entry.id !== person.id));
            setNetworkSuggestions((previous) =>
              previous.some((entry) => entry.id === person.id) ? previous : [person, ...previous],
            );
          } else {
            setMyConnections((previous) =>
              previous.some((entry) => entry.id === person.id) ? previous : [...previous, person],
            );
            setNetworkSuggestions((previous) => previous.filter((entry) => entry.id !== person.id));
          }
          showToast(result.error);
          return;
        }
        showToast(
          next ? `Networked with ${post.name}` : `Removed ${post.name} from network`,
        );
      })
      .catch(() => {
        setNetworkingHandles((previous) => toggleIn(previous, post.handle));
        showToast("Could not update your network.");
      })
      .finally(() => actionBusyRef.current.delete(`network:${post.profileId}`));
  };

  const toggleBookmark = (post: FeedPost) => {
    const wasSaved = saved.has(post.id);
    const next = !wasSaved;
    if (actionBusyRef.current.has(`save:${post.id}`)) return;
    actionBusyRef.current.add(`save:${post.id}`);
    setSaved((previous) => toggleIn(previous, post.id));
    updatePostEngagement(post.id, { saved: next });
    showToast(next ? "Saved to bookmarks" : "Removed from bookmarks");
    void toggleHomePostSave(post.id, next)
      .then((result) => {
        if (!result.ok) {
          setSaved((previous) => toggleIn(previous, post.id));
          updatePostEngagement(post.id, { saved: wasSaved });
          showToast(result.error ?? "Could not update that bookmark.");
        }
      })
      .catch(() => {
        setSaved((previous) => toggleIn(previous, post.id));
        updatePostEngagement(post.id, { saved: wasSaved });
        showToast("Could not update that bookmark.");
      })
      .finally(() => actionBusyRef.current.delete(`save:${post.id}`));
  };

  const toggleRepost = (post: FeedPost) => {
    const wasReposted = reposted.has(post.id);
    const next = !wasReposted;
    const previousCount = repostCounts[post.id] ?? post.repostCount ?? 0;
    const nextCount = Math.max(0, previousCount + (next ? 1 : -1));
    if (actionBusyRef.current.has(`repost:${post.id}`)) return;
    actionBusyRef.current.add(`repost:${post.id}`);
    setReposted((previous) => toggleIn(previous, post.id));
    setRepostCounts((previous) => ({ ...previous, [post.id]: nextCount }));
    updatePostEngagement(post.id, { reposted: next, repostCount: nextCount });
    showToast(next ? "Reposted" : "Repost removed");
    void toggleHomePostRepost(post.id, next)
      .then((result) => {
        if (!result.ok) {
          setReposted((previous) => toggleIn(previous, post.id));
          setRepostCounts((previous) => ({ ...previous, [post.id]: previousCount }));
          updatePostEngagement(post.id, { reposted: wasReposted, repostCount: previousCount });
          showToast(result.error ?? "Could not update that repost.");
        }
      })
      .catch(() => {
        setReposted((previous) => toggleIn(previous, post.id));
        setRepostCounts((previous) => ({ ...previous, [post.id]: previousCount }));
        updatePostEngagement(post.id, { reposted: wasReposted, repostCount: previousCount });
        showToast("Could not update that repost.");
      })
      .finally(() => actionBusyRef.current.delete(`repost:${post.id}`));
  };

  const toggleLike = (post: FeedPost) => {
    const wasLiked = liked.has(post.id);
    const next = !wasLiked;
    if (actionBusyRef.current.has(`like:${post.id}`)) return;
    actionBusyRef.current.add(`like:${post.id}`);
    setLiked((previous) => toggleIn(previous, post.id));
    const totalLikes = post.likes + (next ? 1 : 0);
    updatePostEngagement(post.id, { liked: next, likeCount: totalLikes });
    showToast(wasLiked ? "Like removed" : "Liked");
    void toggleHomePostLike(post.id, next)
      .then((result) => {
        if (!result.ok) {
          setLiked((previous) => toggleIn(previous, post.id));
          updatePostEngagement(post.id, {
            liked: wasLiked,
            likeCount: post.likes + (wasLiked ? 1 : 0),
          });
          showToast(result.error ?? "Could not update that like.");
        }
      })
      .catch(() => {
        setLiked((previous) => toggleIn(previous, post.id));
        updatePostEngagement(post.id, {
          liked: wasLiked,
          likeCount: post.likes + (wasLiked ? 1 : 0),
        });
        showToast("Could not update that like.");
      })
      .finally(() => actionBusyRef.current.delete(`like:${post.id}`));
  };

  const submitComment = () => {
    if (!previewPost) return;
    const text = commentDraft.trim();
    if (!text) return;
    const postId = previewPost.id;
    const comment: CommentItem = {
      id: newId("comment"),
      name: viewer.name,
      handle: viewer.handle || "@member",
      initials: viewerInitials,
      hue: viewerHue,
      text,
      time: "now",
      likes: 0,
      mine: true,
    };
    setUserComments((previous) => ({
      ...previous,
      [postId]: [comment, ...(previous[postId] ?? [])],
    }));
    setVisibleComments((value) => value + 1);
    setCommentDraft("");
    setEmojiOpen(false);
    requestAnimationFrame(() => {
      if (commentsScrollRef.current) commentsScrollRef.current.scrollTop = 0;
    });
  };

  const replyToComment = (comment: CommentItem) => {
    setCommentDraft(`${comment.handle} `);
    setEmojiOpen(false);
    commentInputRef.current?.focus();
  };

  const makePostOnComment = (comment: CommentItem) => {
    setComposeQuote({
      name: comment.name,
      handle: comment.handle,
      initials: comment.initials,
      hue: comment.hue,
      text: comment.text,
    });
    setComposeText(`${comment.handle} `);
    setEmojiOpen(false);
  };

  const publishQuotePost = async () => {
    const quote = composeQuote;
    const text = composeText.trim();
    if (!quote || !text || publishing) return;
    setPublishing(true);
    try {
      const result = await createHomePost(text);
      if (!result.ok) {
        showToast(result.error || "Couldn't publish your post — try again");
        return;
      }
      const post = homePostToFeedPost(result.post, viewer, quote);
      setUserPosts((previous) => [
        post,
        ...previous.filter((item) => item.id !== post.id),
      ]);
      setComposeQuote(null);
      setComposeText("");
      showActionToast("Post published", "View", () => jumpToPost(post.id));
    } catch {
      showToast("Couldn't publish your post — try again");
    } finally {
      setPublishing(false);
    }
  };

  const handleAuthorClick = (post: FeedPost) => {
    if (post.mine) {
      router.push("/profile");
      return;
    }
    showToast(`${post.name} ${post.handle}`);
  };

  const handleNetworkToggle = async (person: MobileSharePerson) => {
    if (networkBusyId) return;
    const alreadyConnected = myConnections.some((entry) => entry.id === person.id);
    setNetworkBusyId(person.id);
    try {
      const result = await toggleNetwork(person.id);
      if (result.error) {
        showToast(result.error);
        return;
      }
      const networked =
        typeof result.networked === "boolean" ? result.networked : !alreadyConnected;
      if (networked) {
        setNetworkSuggestions((previous) =>
          previous.filter((entry) => entry.id !== person.id),
        );
        setMyConnections((previous) =>
          previous.some((entry) => entry.id === person.id)
            ? previous
            : [...previous, person],
        );
        showToast(`Networked with ${person.name}`);
      } else {
        setMyConnections((previous) =>
          previous.filter((entry) => entry.id !== person.id),
        );
        setNetworkSuggestions((previous) =>
          previous.some((entry) => entry.id === person.id)
            ? previous
            : [person, ...previous],
        );
        showToast(`Removed ${person.name} from network`);
      }
    } catch {
      showToast("Could not update your network.");
    } finally {
      setNetworkBusyId(null);
    }
  };

  const handleDockSlotPress = (slot: "home" | "inbox" | "messages") => {
    if (slot !== "home") return false;
    if (screen === "home") {
      scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      expandAll();
      startLoading(650);
    } else {
      setScreen("home");
      expandAll();
      requestAnimationFrame(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = 0;
        lastTop.current = 0;
      });
    }
    return true;
  };

  const openNetworking = (tab: "Networking" | "My Network") => {
    setDrawer(false);
    setNetworkTab(tab);
    goScreen("networking");
  };

  const handleDrawerItem = (label: (typeof DRAWER_ITEMS)[number]["label"]) => {
    setDrawer(false);
    if (label === "Profile") {
      router.push("/profile");
    } else if (label === "Bookmarks") {
      router.push("/bookmarks");
    } else if (label === "Networking") {
      openNetworking("Networking");
    } else if (label === "Guilds") {
      goScreen("guilds");
    } else if (label === "My Signals") {
      goPillar("Signals");
    } else if (label === "My Shelf") {
      goPillar("Shelf");
    } else {
      router.push("/settings");
    }
  };

  const screenLabel = screen === "home" ? pillar : screen === "guilds" ? "Guilds" : "Networking";
  const pillarIndex = PILLARS.indexOf(pillar);
  const drawerSuggestionCount = networkSuggestions.length.toLocaleString("en-US");
  const drawerConnectionCount = myConnections.length.toLocaleString("en-US");
  const visibleFeed = allPosts.filter(isVisible);
  const guildNeedle = guildQuery.trim().toLowerCase();
  const filteredGuilds = guilds.filter(
    (guild) =>
      !guildNeedle ||
      guild.name.toLowerCase().includes(guildNeedle) ||
      guild.interest.toLowerCase().includes(guildNeedle),
  );

  return (
    <div data-safe-area-inset-root="true" className="dsm-root md:hidden">
      <div className="relative mx-auto flex min-h-0 w-full max-w-[430px] flex-1 flex-col overflow-hidden bg-black">
        <h1 className="sr-only">{screenLabel}</h1>

        {/* Flat OLED feed background. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black" />

        <div
          ref={scrollRef}
          onScroll={onScroll}
          className="no-scrollbar absolute inset-0 overflow-y-auto overscroll-contain"
        >
          <div className={screen === "home" ? "pb-24 pt-[88px]" : "pb-24 pt-12"}>
            {screen === "home" && loading ? <PostSkeletonRows /> : null}

            {screen === "home" && !loading && pillar === "Posts" ? (
              <div>
                {visibleFeed.map((post, feedIndex) => {
                  const repostCount =
                    repostCounts[post.id] ?? post.repostCount ?? 0;
                  const isLiked = liked.has(post.id);
                  const isReposted = reposted.has(post.id);
                  const isSaved = saved.has(post.id);
                  const isNetworked = networkingHandles.has(post.handle);
                  const adIndex = visibleFeed.length > 0 ? Math.min(1, visibleFeed.length - 1) : -1;
                  const article = (
                    <article
                      key={post.id}
                      id={`post-${post.id}`}
                      data-post-id={post.id}
                      onClick={() => {
                        if (post.real) openPostDetail(post);
                        else openPreview(post.id);
                      }}
                      className={`flex cursor-pointer gap-3 border-b border-[#2f3336] px-4 py-3 transition-colors duration-500 ${
                        highlight === post.id ? "bg-white/10" : ""
                      }`}
                    >
                      {post.profileId ? (
                        <ProfilePreviewTrigger
                          profileId={post.profileId}
                          username={post.handle.replace(/^@/, "")}
                          name={post.name}
                          href={
                            post.mine
                              ? "/profile"
                              : profilePath(post.handle.replace(/^@/, "")) ??
                                `/@${post.profileId}`
                          }
                          ariaLabel={`View profile of ${post.name}`}
                          className="shrink-0 self-start"
                        >
                          <OctAvatar
                            src={post.avatarUrl ?? null}
                            name={post.name}
                            initials={post.initials}
                            hue={post.hue}
                            size={40}
                          />
                        </ProfilePreviewTrigger>
                      ) : (
                        <button
                          type="button"
                          aria-label={`View profile of ${post.name}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            handleAuthorClick(post);
                          }}
                          className="shrink-0 self-start"
                        >
                          <OctAvatar
                            src={post.mine ? viewer.avatarUrl : null}
                            name={post.name}
                            initials={post.initials}
                            hue={post.hue}
                            size={30}
                          />
                        </button>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          {post.profileId ? (
                            <ProfilePreviewTrigger
                              profileId={post.profileId}
                              username={post.handle.replace(/^@/, "")}
                              name={post.name}
                              href={
                                post.mine
                                  ? "/profile"
                                  : profilePath(post.handle.replace(/^@/, "")) ??
                                    `/@${post.profileId}`
                              }
                              className="truncate text-[15px] font-bold leading-tight text-white"
                            >
                              {post.name}
                            </ProfilePreviewTrigger>
                          ) : (
                            <span className="truncate text-[15px] font-bold leading-tight text-white">
                              {post.name}
                            </span>
                          )}
                          {post.verified ? <VerifiedBadge size={15} /> : null}
                          {post.premiumBadge ? <PremiumBadge compact /> : null}
                          <span className="min-w-0 truncate text-[15px] leading-tight text-[#71767b]">
                            {post.profileId ? (
                              <ProfilePreviewTrigger
                                profileId={post.profileId}
                                username={post.handle.replace(/^@/, "")}
                                name={post.name}
                                href={
                                  post.mine
                                    ? "/profile"
                                    : profilePath(post.handle.replace(/^@/, "")) ??
                                      `/@${post.profileId}`
                                }
                                className="sp-post-author-link"
                              >
                                {post.handle}
                              </ProfilePreviewTrigger>
                            ) : (
                              post.handle
                            )}{" "}
                            · {post.time}
                          </span>
                          <button
                            type="button"
                            aria-label={`More options for post by ${post.name}`}
                            aria-haspopup="menu"
                            onClick={(event) => {
                              event.stopPropagation();
                              setBlockConfirm(false);
                              setMenuPostId(post.id);
                            }}
                            className="-mr-1 ml-auto flex h-10 w-10 shrink-0 items-center justify-center text-[#71767b]"
                          >
                            <OctFrame size={30}>
                              <MoreHorizontal size={17} aria-hidden="true" />
                            </OctFrame>
                          </button>
                        </div>
                        <p className="mt-0.5 text-[15px] leading-[1.25] text-white [overflow-wrap:anywhere]">
                          <FeedText
                            text={post.text}
                            expanded={expanded.has(post.id)}
                            onToggle={() =>
                              setExpanded((previous) => toggleIn(previous, post.id))
                            }
                            onTag={openTagSearch}
                          />
                        </p>
                        {post.quote ? (
                          <div className="mt-3 rounded-2xl border border-[#2f3336] px-3.5 py-3">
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
                              <PostText text={post.quote.text} onTag={openTagSearch} />
                            </p>
                          </div>
                        ) : null}
                        {post.media ? (
                          <div
                            className="-ml-[52px] mt-3"
                            data-no-post-open
                            onClick={(event) => event.stopPropagation()}
                          >
                            <MobilePostMedia
                              media={post.media}
                              className="w-full"
                              surface="feed"
                              shared={sharedVideo}
                              autoplay={
                                previewId === null &&
                                mediaViewerId === null &&
                                screen === "home" &&
                                pillar === "Posts"
                              }
                              onExpand={() => openMediaViewer(post.id)}
                            />
                          </div>
                        ) : null}
                        <div className="-ml-[52px] mt-1 flex items-center justify-between text-[#71767b]">
                          <button
                            type="button"
                            aria-label={`Comments on post by ${post.name}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              if (post.real) openPostReplies(post);
                              else openPreview(post.id);
                            }}
                            className="flex min-h-[40px] items-center gap-1.5 py-0.5 pr-1 text-[13px]"
                          >
                            <OctFrame size={30}>
                              <MessageCircle size={16} aria-hidden="true" />
                            </OctFrame>
                            {compactNumber(commentCountFor(post))}
                          </button>
                          <button
                            type="button"
                            aria-label={`Repost post by ${post.name}`}
                            aria-pressed={isReposted}
                            onClick={(event) => {
                              event.stopPropagation();
                              toggleRepost(post);
                            }}
                            className={`flex min-h-[40px] items-center gap-1.5 py-0.5 pr-1 text-[13px] ${
                              isReposted ? "font-bold text-[#00ba7c]" : ""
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
                            aria-pressed={isLiked}
                            onClick={(event) => {
                              event.stopPropagation();
                              toggleLike(post);
                            }}
                            className={`flex min-h-[40px] items-center gap-1.5 py-0.5 pr-1 text-[13px] ${
                              isLiked ? "font-bold text-[#f91880]" : ""
                            }`}
                          >
                            <OctFrame size={30}>
                              <Heart
                                size={16}
                                fill={isLiked ? "currentColor" : "none"}
                                aria-hidden="true"
                              />
                            </OctFrame>
                            {compactNumber(post.likes + (isLiked ? 1 : 0))}
                          </button>
                          <button
                            type="button"
                            aria-label={`Bookmark post by ${post.name}`}
                            aria-pressed={isSaved}
                            onClick={(event) => {
                              event.stopPropagation();
                              toggleBookmark(post);
                            }}
                            className={`flex h-10 w-10 items-center justify-center ${
                              isSaved ? "text-[#e8b33d]" : ""
                            }`}
                          >
                            <OctFrame size={30}>
                              <Bookmark
                                size={16}
                                fill={isSaved ? "currentColor" : "none"}
                                aria-hidden="true"
                              />
                            </OctFrame>
                          </button>
                          <button
                            type="button"
                            aria-label={`Share post by ${post.name}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              openShare(post.id);
                            }}
                            className="flex h-10 w-10 items-center justify-center"
                          >
                            <OctFrame size={30}>
                              <TikTokShareIcon size={17} />
                            </OctFrame>
                          </button>
                        </div>
                        {isNetworked ? (
                          <span className="sr-only">Networking with {post.handle}</span>
                        ) : null}
                      </div>
                    </article>
                  );
                  if (homeAd && feedIndex === adIndex) {
                    return (
                      <Fragment key={`${post.id}-wrap`}>
                        {article}
                        <HomeVideoAdCard campaign={homeAd} variant="mobile" />
                      </Fragment>
                    );
                  }
                  return article;
                })}
                {visibleFeed.length === 0 ? (
                  <MobileEmptyState icon={SquarePen} label="No posts to show" />
                ) : null}
              </div>
            ) : null}

            {screen === "home" && !loading && pillar === "Signals" ? (
              signals.length === 0 ? (
                <MobileEmptyState
                  icon={TrendingUp}
                  label="No passed Signals yet"
                  actionLabel="Open Signals"
                  onAction={() => router.push("/suggy")}
                />
              ) : (
                <div>
                  <ul>
                    {signals.map((signal) => (
                      <li key={signal.id}>
                        <button
                          type="button"
                          onClick={() => {
                            saveMobileHomeScroll(viewer.id, scrollRef.current?.scrollTop ?? 0);
                            router.push(`/suggy/${signal.id}`);
                          }}
                          className="flex w-full items-center gap-3 border-b border-[#2f3336] px-4 py-3 text-left"
                        >
                          <OctFrame size={38} className="text-white">
                            <TrendingUp size={17} aria-hidden="true" />
                          </OctFrame>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[15px] font-bold leading-snug text-white [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2] [overflow-wrap:anywhere]">
                              {signal.title}
                            </span>
                            <span className="mt-0.5 block truncate text-[13px] text-[#71767b]">
                              {signal.group || "Signals"}
                              {typeof signal.passRate === "number"
                                ? ` · ${signal.passRate}% passed`
                                : ""}
                            </span>
                          </span>
                          <ChevronRight
                            size={18}
                            className="shrink-0 text-[#71767b]"
                            aria-hidden="true"
                          />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => router.push("/suggy")}
                      className="min-h-[40px] text-[13px] font-bold text-[#1d9bf0]"
                    >
                      Open Signals
                    </button>
                  </div>
                </div>
              )
            ) : null}

            {screen === "home" && !loading && pillar === "Shelf" ? (
              books.length === 0 ? (
                <MobileEmptyState
                  icon={BookOpen}
                  label="Nothing on your Shelf yet"
                  actionLabel="Add to Shelf"
                  onAction={() => router.push("/ebooku/upload")}
                />
              ) : (
                <div>
                  <ul>
                    {books.map((book) => (
                      <li key={book.id}>
                        <button
                          type="button"
                          onClick={() => router.push(`/ebooku/${book.id}`)}
                          className="flex w-full items-center gap-3 border-b border-[#2f3336] px-4 py-3 text-left"
                        >
                          <span className="flex h-14 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[6px] bg-[#141414] text-[#cfd2d5]">
                            {book.coverUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={book.coverUrl}
                                alt=""
                                draggable={false}
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <BookOpen size={19} aria-hidden="true" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[15px] font-bold text-white">
                              {book.title}
                            </span>
                            <span className="mt-0.5 block truncate text-[13px] text-[#71767b]">
                              {book.author || "Shelf author"} · {book.priceLabel}
                              {book.format ? ` · ${book.format}` : ""}
                            </span>
                          </span>
                          <ChevronRight
                            size={18}
                            className="shrink-0 text-[#71767b]"
                            aria-hidden="true"
                          />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => router.push("/ebooku")}
                      className="min-h-[40px] text-[13px] font-bold text-[#1d9bf0]"
                    >
                      Open Shelf
                    </button>
                  </div>
                </div>
              )
            ) : null}

            {screen === "home" && !loading && pillar === "Apps" ? (
              apps.length === 0 ? (
                <MobileEmptyState icon={LayoutGrid} label="No apps yet" />
              ) : (
                <div>
                  <ul>
                    {apps.map((app) => (
                      <li key={app.id}>
                        <button
                          type="button"
                          onClick={() => router.push(`/apps/${app.slug ?? app.id}`)}
                          className="flex w-full items-center gap-3 border-b border-[#2f3336] px-4 py-3 text-left"
                        >
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#141414] text-[#dfe2e5]">
                            {app.iconUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={app.iconUrl}
                                alt=""
                                draggable={false}
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <LayoutGrid size={19} aria-hidden="true" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[15px] font-bold text-white">
                              {app.title}
                            </span>
                            <span className="mt-0.5 block truncate text-[13px] text-[#71767b]">
                              {app.tagline || app.category || "App"}
                            </span>
                          </span>
                          <ChevronRight
                            size={18}
                            className="shrink-0 text-[#71767b]"
                            aria-hidden="true"
                          />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => router.push("/apps")}
                      className="min-h-[40px] text-[13px] font-bold text-[#1d9bf0]"
                    >
                      Open Apps
                    </button>
                  </div>
                </div>
              )
            ) : null}

            {screen === "guilds" ? (
              <div>
                <h2 className="px-4 pt-3 text-[20px] font-extrabold text-white">
                  Guilds
                </h2>
                <label className="mx-4 mt-3 flex min-h-[44px] items-center gap-2.5 rounded-full border border-[#2f3336] bg-black py-1.5 pl-2 pr-4">
                  <OctFrame size={30} className="text-[#71767b]">
                    <Search size={16} aria-hidden="true" />
                  </OctFrame>
                  <input
                    value={guildQuery}
                    onChange={(event) => setGuildQuery(event.target.value)}
                    placeholder="Search Guilds"
                    aria-label="Search Guilds"
                    className="w-full min-w-0 bg-transparent text-[15px] text-white outline-none placeholder:text-[#71767b]"
                  />
                </label>
                {filteredGuilds.length === 0 ? (
                  <MobileEmptyState
                    icon={Users}
                    label={
                      guildQuery.trim()
                        ? `No results for “${guildQuery.trim()}”`
                        : "No Guilds yet"
                    }
                    actionLabel={guildQuery.trim() ? undefined : "Create Guild"}
                    onAction={
                      guildQuery.trim() ? undefined : () => router.push("/groups/new")
                    }
                  />
                ) : (
                  <ul className="mt-2">
                    {filteredGuilds.map((guild) => (
                      <li key={guild.id}>
                        <button
                          type="button"
                          onClick={() => router.push(`/groups/${guild.slug}`)}
                          className="flex w-full items-center gap-3 border-b border-[#2f3336] px-4 py-3 text-left"
                        >
                          <OctFrame size={40} className="text-white">
                            <Users size={18} aria-hidden="true" />
                          </OctFrame>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[15px] font-bold text-white">
                              {guild.name}
                            </span>
                            <span className="mt-0.5 block truncate text-[13px] text-[#71767b]">
                              {guild.interest} · {guild.memberCount}{" "}
                              {guild.memberCount === 1 ? "member" : "members"} ·{" "}
                              {guild.active ? "Active" : "Forming"}
                            </span>
                          </span>
                          <ChevronRight
                            size={18}
                            className="shrink-0 text-[#71767b]"
                            aria-hidden="true"
                          />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => router.push("/findem")}
                    className="min-h-[40px] text-[13px] font-bold text-[#1d9bf0]"
                  >
                    Browse all Guilds
                  </button>
                </div>
              </div>
            ) : null}

            {screen === "networking" ? (
              <div>
                <h2 className="px-4 pt-3 text-[20px] font-extrabold text-white">
                  Networking
                </h2>
                <div className="relative mt-2 grid grid-cols-2 border-b border-[#2f3336]">
                  {(["Networking", "My Network"] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setNetworkTab(tab)}
                      aria-pressed={networkTab === tab}
                      className={`relative min-h-[44px] py-3 text-[15px] ${
                        networkTab === tab
                          ? "font-extrabold text-white"
                          : "font-semibold text-[#71767b]"
                      }`}
                    >
                      {tab}
                      {networkTab === tab ? (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-0 left-1/2 h-1 w-14 -translate-x-1/2 rounded-full bg-white"
                        />
                      ) : null}
                    </button>
                  ))}
                </div>
                {networkTab === "Networking" ? (
                  networkSuggestions.length === 0 ? (
                    <MobileEmptyState icon={Network} label="No suggestions right now" />
                  ) : (
                    <ul>
                      {networkSuggestions.map((person) => (
                        <li
                          key={person.id}
                          className="flex items-center gap-3 border-b border-[#2f3336] px-4 py-3"
                        >
                          <OctAvatar
                            src={person.avatarUrl}
                            name={person.name}
                            size={40}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[15px] font-bold text-white">
                              {person.name}
                            </p>
                            <p className="truncate text-[13px] text-[#71767b]">
                              {person.username ? `@${person.username}` : ""}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={networkBusyId === person.id}
                            onClick={() => void handleNetworkToggle(person)}
                            className="min-h-[40px] shrink-0 rounded-full bg-white px-4 py-2 text-[13px] font-bold text-black disabled:opacity-50"
                          >
                            Network
                          </button>
                        </li>
                      ))}
                    </ul>
                  )
                ) : myConnections.length === 0 ? (
                  <MobileEmptyState icon={Network} label="My Network is empty" />
                ) : (
                  <ul>
                    {myConnections.map((person) => (
                      <li
                        key={person.id}
                        className="flex items-center gap-3 border-b border-[#2f3336] px-4 py-3"
                      >
                        <OctAvatar
                          src={person.avatarUrl}
                          name={person.name}
                          size={40}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[15px] font-bold text-white">
                            {person.name}
                          </p>
                          <p className="truncate text-[13px] text-[#71767b]">
                            {person.username ? `@${person.username}` : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={networkBusyId === person.id}
                          onClick={() => void handleNetworkToggle(person)}
                          className="min-h-[40px] shrink-0 rounded-full border border-[#2f3336] px-4 py-2 text-[13px] font-bold text-white disabled:opacity-50"
                        >
                          Remove from network
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}
          </div>
        </div>

        {/* Small top bar + System Rail */}
        <div
          className="absolute inset-x-0 top-0 z-20 bg-black"
          style={{
            transform: headerHidden ? "translateY(-112%)" : "translateY(0)",
            opacity: headerHidden ? 0 : 1,
            transition:
              "transform 260ms cubic-bezier(0.32,0.9,0.35,1), opacity 220ms ease",
            pointerEvents: headerHidden ? "none" : "auto",
          }}
        >
          <div
            className={`relative flex h-12 items-center justify-between px-4 ${
              screen === "home" ? "" : "border-b border-[#2f3336]"
            }`}
          >
            <button
              type="button"
              aria-label="Open profile drawer"
              aria-expanded={drawer}
              onClick={() => setDrawer(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center"
              style={{
                opacity: searchOpen ? 0 : 1,
                transform: searchOpen ? "scale(0.6)" : "scale(1)",
                transition:
                  "opacity 220ms ease, transform 260ms cubic-bezier(0.32,0.9,0.35,1)",
                pointerEvents: searchOpen ? "none" : "auto",
              }}
            >
              <OctAvatar
                src={viewer.avatarUrl}
                name={viewer.name}
                initials={viewerInitials}
                hue={viewerHue}
                size={32}
              />
            </button>
            <span
              aria-hidden={searchOpen}
              className="absolute left-1/2 flex h-[34px] w-[54px] -translate-x-1/2 items-center justify-center overflow-hidden bg-black"
              style={{
                opacity: searchOpen ? 0 : 1,
                transform: `translateX(-50%) scale(${searchOpen ? 0.6 : 1})`,
                transition:
                  "opacity 220ms ease, transform 260ms cubic-bezier(0.32,0.9,0.35,1)",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/mobile/logo.jpg"
                alt="De'System"
                className="h-full w-full scale-[1.5] object-contain mix-blend-screen"
              />
            </span>
            <div
              onClick={() => {
                if (!searchOpen) openSearch();
              }}
              className="absolute right-0 top-1/2 h-10 -translate-y-1/2"
              style={{
                width: searchOpen ? "calc(100% - 16px)" : "calc(50% - 28px)",
                transition: "width 300ms cubic-bezier(0.32,0.9,0.35,1)",
              }}
            >
              <div className="flex h-full items-center gap-2 rounded-l-full rounded-r-none border border-r-0 border-[#2f3336] bg-[#16181c] pl-1.5 pr-3">
                <OctFrame size={28} className="text-[#71767b]">
                  <Search size={15} aria-hidden="true" />
                </OctFrame>
                {searchOpen ? (
                  <>
                    <input
                      ref={searchInputRef}
                      value={headerQuery}
                      onChange={(event) => setHeaderQuery(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") closeSearch();
                      }}
                      placeholder="Search posts and signals"
                      aria-label="Search posts and signals"
                      className="min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-[#71767b]"
                    />
                    <button
                      type="button"
                      aria-label="Close search"
                      onClick={(event) => {
                        event.stopPropagation();
                        closeSearch();
                      }}
                      className="-mr-1 flex h-10 w-10 shrink-0 items-center justify-center text-[#71767b]"
                    >
                      <OctFrame size={28}>
                        <X size={15} aria-hidden="true" />
                      </OctFrame>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    aria-label="Search posts and signals"
                    onClick={(event) => {
                      event.stopPropagation();
                      openSearch();
                    }}
                    className="min-w-0 flex-1 text-left text-[15px] text-[#71767b]"
                  >
                    Search
                  </button>
                )}
              </div>
            </div>
          </div>

          {screen === "home" ? (
            <nav
              aria-label="System Rail"
              className="relative h-10 border-b border-[#2f3336] bg-black"
            >
              <div className="grid h-full grid-cols-4">
                {PILLARS.map((item) => {
                  const Icon = PILLAR_ICONS[item];
                  const active = pillar === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => goPillar(item)}
                      aria-pressed={active}
                      className={`flex items-center justify-center gap-1.5 text-[14px] ${
                        active
                          ? "font-extrabold text-white"
                          : "font-semibold text-[#71767b]"
                      }`}
                    >
                      <OctFrame size={24} className={active ? "text-white" : "text-[#71767b]"}>
                        <Icon size={13} strokeWidth={2} aria-hidden="true" />
                      </OctFrame>
                      <span>{item}</span>
                    </button>
                  );
                })}
              </div>
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 h-1 w-1/4 transition-transform duration-300 ease-out"
                style={{ transform: `translateX(${pillarIndex * 100}%)` }}
              >
                <span className="mx-auto block h-full w-12 rounded-full bg-white" />
              </span>
            </nav>
          ) : null}

          {searchOpen ? (
            <div className="no-scrollbar max-h-[62dvh] overflow-y-auto border-b border-[#2f3336] bg-black">
              {searchResults.map((result) =>
                result.kind === "post" ? (
                  <button
                    key={`post-${result.post.id}`}
                    type="button"
                    onClick={() => openResult(result)}
                    className="flex w-full items-center gap-3 border-b border-[#2f3336] px-4 py-3 text-left last:border-b-0"
                  >
                    <OctAvatar
                      src={result.post.avatarUrl ?? null}
                      name={result.post.name}
                      initials={result.post.initials}
                      hue={result.post.hue}
                      size={40}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-bold text-white">
                        {result.post.name}
                      </span>
                      <span className="block truncate text-[13px] text-[#71767b]">
                        {result.post.handle} · {result.post.text}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full border border-[#2f3336] px-2.5 py-0.5 text-[11px] font-bold text-[#71767b]">
                      Post
                    </span>
                  </button>
                ) : (
                  <button
                    key={`signal-${result.signal.id}`}
                    type="button"
                    onClick={() => openResult(result)}
                    className="flex w-full items-center gap-3 border-b border-[#2f3336] px-4 py-3 text-left last:border-b-0"
                  >
                    <OctFrame size={40} className="text-white">
                      <TrendingUp size={18} aria-hidden="true" />
                    </OctFrame>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-bold text-white">
                        {result.signal.title}
                      </span>
                      <span className="block truncate text-[13px] text-[#71767b]">
                        {result.signal.group || "Signals"}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full border border-[#2f3336] px-2.5 py-0.5 text-[11px] font-bold text-[#71767b]">
                      Signal
                    </span>
                  </button>
                ),
              )}
              {searchResults.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-[#71767b] [overflow-wrap:anywhere]">
                  No results for “{headerQuery.trim()}”
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Drawer */}
        <div
          className="absolute inset-0 z-40"
          style={{ pointerEvents: drawer ? "auto" : "none" }}
        >
          <button
            type="button"
            aria-label="Close drawer"
            tabIndex={drawer ? 0 : -1}
            onClick={() => setDrawer(false)}
            className="dsm-drawer-scrim"
            style={{
              opacity: drawer ? 1 : 0,
              transition: "opacity 240ms ease",
            }}
          />
          <aside
            aria-label="Profile drawer"
            aria-hidden={!drawer}
            className="absolute inset-y-0 left-0 flex w-[78%] max-w-[300px] flex-col overflow-hidden border-r border-[#2f3336] bg-black"
            style={{
              transform: drawer ? "translateX(0)" : "translateX(-105%)",
              visibility: drawer ? "visible" : "hidden",
              transition: `transform 280ms cubic-bezier(0.32,0.9,0.35,1), visibility 0s linear ${
                drawer ? "0s" : "280ms"
              }`,
            }}
          >
            <div className="border-b border-[#2f3336] px-5 pb-4 pt-5">
              <OctAvatar
                src={viewer.avatarUrl}
                name={viewer.name}
                initials={viewerInitials}
                hue={viewerHue}
                size={46}
              />
              <p className="mt-3 text-[17px] font-extrabold leading-tight text-white">
                {viewer.name}
              </p>
              <p className="text-[14px] text-[#71767b]">
                {viewer.handle || "@member"}
              </p>
              <p className="mt-2.5 flex flex-wrap items-center gap-x-1.5 text-[13px] text-[#71767b]">
                <button
                  type="button"
                  aria-label={`${drawerSuggestionCount} Networking`}
                  tabIndex={drawer ? 0 : -1}
                  onClick={() => openNetworking("Networking")}
                  className="min-h-[40px] py-0.5 text-left"
                >
                  <span className="font-bold text-white">{drawerSuggestionCount}</span>{" "}
                  Networking
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  aria-label={`${drawerConnectionCount} My Network`}
                  tabIndex={drawer ? 0 : -1}
                  onClick={() => openNetworking("My Network")}
                  className="min-h-[40px] py-0.5 text-left"
                >
                  <span className="font-bold text-white">{drawerConnectionCount}</span>{" "}
                  My Network
                </button>
              </p>
            </div>
            <nav
              aria-label="Drawer"
              className="no-scrollbar flex min-h-0 flex-col overflow-y-auto px-2 py-1"
            >
              {DRAWER_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    tabIndex={drawer ? 0 : -1}
                    onClick={() => handleDrawerItem(item.label)}
                    className="flex min-h-[48px] items-center gap-4 rounded-full px-3 py-2 text-left text-[15.5px] font-normal text-zinc-200 transition hover:bg-white/[0.05] hover:text-white"
                  >
                    <Icon
                      size={26}
                      strokeWidth={1.75}
                      className="shrink-0"
                      aria-hidden="true"
                    />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <div className="relative mt-auto">
              <button
                type="button"
                tabIndex={drawer ? 0 : -1}
                onClick={() => {
                  setDrawer(false);
                  setAccountOpen(true);
                }}
                className="relative flex min-h-[56px] w-full items-center gap-3 border-t border-[#2f3336] px-5 py-4 text-left"
              >
                <OctAvatar
                  src={viewer.avatarUrl}
                  name={viewer.name}
                  initials={viewerInitials}
                  hue={viewerHue}
                  size={36}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-bold text-white">
                    {viewer.name}
                  </span>
                  <span className="block truncate text-[12px] text-[#71767b]">
                    Switch account
                  </span>
                </span>
                <ChevronsUpDown size={22} strokeWidth={1.75} className="shrink-0 text-[#71767b]" aria-hidden="true" />
              </button>
            </div>
          </aside>
        </div>

        <MobileDock
          activeSlot={screen === "home" ? "home" : null}
          badges={{ inbox: unreadNotifications, messages: unreadMessages }}
          minimized={dockMinimized}
          onExpand={expandAll}
          onSlotPress={handleDockSlotPress}
        />

        {previewPost ? (
          <MobilePostPreview
            post={previewPost}
            viewer={{
              name: viewer.name,
              handle: viewer.handle || "@member",
              initials: viewerInitials,
              hue: viewerHue,
              avatarUrl: viewer.avatarUrl,
            }}
            shownComments={shownComments}
            totalComments={previewComments.length}
            liked={liked.has(previewPost.id)}
            reposted={reposted.has(previewPost.id)}
            saved={saved.has(previewPost.id)}
            likedComments={likedComments}
            commentDraft={commentDraft}
            emojiOpen={emojiOpen}
            sharedVideo={sharedVideo}
            commentInputRef={commentInputRef}
            commentsScrollRef={commentsScrollRef}
            onClose={closePreview}
            onMore={() => {
              setBlockConfirm(false);
              setMenuPostId(previewPost.id);
            }}
            onTag={openTagSearch}
            onAuthorClick={() => handleAuthorClick(previewPost)}
            onToggleLike={() => toggleLike(previewPost)}
            onToggleRepost={() => toggleRepost(previewPost)}
            onToggleSave={() => toggleBookmark(previewPost)}
            onShare={() => openShare(previewPost.id)}
            onExpandMedia={() => openMediaViewer(previewPost.id)}
            onLoadMoreComments={() => setVisibleComments((value) => value + 15)}
            onToggleCommentLike={(id) =>
              setLikedComments((previous) => toggleIn(previous, id))
            }
            onReply={replyToComment}
            onMakePost={makePostOnComment}
            onDraftChange={setCommentDraft}
            onToggleEmoji={() => {
              setEmojiOpen((open) => !open);
              commentInputRef.current?.focus();
            }}
            onInsertEmoji={(emoji) => {
              setCommentDraft((draft) => draft + emoji);
              commentInputRef.current?.focus();
            }}
            onSubmitComment={submitComment}
          />
        ) : null}

        {menuPost ? (
          <BottomSheet
            label={`Post options for ${menuPost.name}`}
            onClose={closeMenu}
          >
            {blockConfirm ? (
              <div className="px-5 pb-2 pt-4">
                <p className="text-[18px] font-extrabold text-white [overflow-wrap:anywhere]">
                  Block {menuPost.handle}?
                </p>
                <p className="mt-1.5 text-[14px] leading-snug text-[#71767b]">
                  They won&apos;t be able to network with you or see your posts,
                  and you won&apos;t see theirs.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const post = menuPost;
                    closeMenu();
                    blockAuthor(post);
                  }}
                  className="mt-4 min-h-[44px] w-full rounded-full bg-[#f4212e] py-3 text-[15px] font-extrabold text-white"
                >
                  Block
                </button>
                <button
                  type="button"
                  onClick={() => setBlockConfirm(false)}
                  className="mt-2.5 min-h-[44px] w-full rounded-full border border-[#2f3336] py-3 text-[15px] font-extrabold text-white"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div className="pb-1 pt-2">
                <MenuRow
                  icon={EyeOff}
                  label="Not interested in this post"
                  onClick={() => {
                    const post = menuPost;
                    closeMenu();
                    hidePost(post);
                  }}
                />
                <MenuRow
                  icon={networkingHandles.has(menuPost.handle) ? UserMinus : UserPlus}
                  label={
                    networkingHandles.has(menuPost.handle)
                      ? "Remove from network"
                      : `Network with ${menuPost.handle}`
                  }
                  onClick={() => {
                    const post = menuPost;
                    closeMenu();
                    toggleNetworkWithAuthor(post);
                  }}
                />
                <MenuRow
                  icon={Bookmark}
                  label={
                    saved.has(menuPost.id)
                      ? "Remove from bookmarks"
                      : "Save to bookmarks"
                  }
                  onClick={() => {
                    const post = menuPost;
                    closeMenu();
                    toggleBookmark(post);
                  }}
                />
                <MenuRow
                  icon={VolumeX}
                  label={`Mute ${menuPost.handle}`}
                  onClick={() => {
                    const post = menuPost;
                    closeMenu();
                    muteAuthor(post);
                  }}
                />
                <MenuRow
                  icon={Ban}
                  label={`Block ${menuPost.handle}`}
                  danger
                  onClick={() => setBlockConfirm(true)}
                />
                <MenuRow
                  icon={Flag}
                  label="Report post"
                  onClick={() => {
                    const post = menuPost;
                    closeMenu();
                    setReportPostId(post.id);
                  }}
                />
              </div>
            )}
          </BottomSheet>
        ) : null}

        {reportPostId ? (
          <BottomSheet label="Report post" onClose={() => setReportPostId(null)}>
            <p className="px-5 pb-1 pt-3 text-[17px] font-extrabold text-white">
              Report post
            </p>
            <p className="px-5 pb-2 text-[14px] text-[#71767b]">
              Why are you reporting this post?
            </p>
            <div className="pb-1">
              {REPORT_REASONS.map((reason) => (
                <MenuRow
                  key={reason}
                  icon={Flag}
                  label={reason}
                  onClick={() => {
                    setReportPostId(null);
                    showToast(
                      `Thanks for reporting — we'll review this post for ${reason.toLowerCase()}`,
                    );
                  }}
                />
              ))}
            </div>
          </BottomSheet>
        ) : null}

        {sharePost ? (
          <MobileShareSheet
            people={myConnections}
            groups={groups}
            saved={saved.has(sharePost.id)}
            onClose={closeShare}
            onToggleSave={() => {
              const post = sharePost;
              closeShare();
              toggleBookmark(post);
            }}
            onReport={() => {
              const post = sharePost;
              closeShare();
              setReportPostId(post.id);
            }}
            onNotInterested={() => {
              const post = sharePost;
              closeShare();
              hidePost(post);
            }}
            onToast={showToast}
          />
        ) : null}

        {composeQuote ? (
          <BottomSheet
            label="New post"
            onClose={() => {
              if (publishing) return;
              setComposeQuote(null);
              setComposeText("");
            }}
          >
            <div className="px-5 pb-2 pt-3">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    if (publishing) return;
                    setComposeQuote(null);
                    setComposeText("");
                  }}
                  className="min-h-[40px] text-[15px] font-semibold text-white disabled:opacity-40"
                  disabled={publishing}
                >
                  Cancel
                </button>
                <span className="text-[16px] font-extrabold text-white">
                  New post
                </span>
                <button
                  type="button"
                  onClick={() => void publishQuotePost()}
                  disabled={!composeText.trim() || publishing}
                  className="min-h-[40px] rounded-full bg-white px-4 py-1.5 text-[14px] font-extrabold text-black disabled:opacity-40"
                >
                  {publishing ? "Posting…" : "Post"}
                </button>
              </div>
              <div className="mt-4 flex gap-3">
                <OctAvatar
                  src={viewer.avatarUrl}
                  name={viewer.name}
                  initials={viewerInitials}
                  hue={viewerHue}
                  size={40}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-bold leading-tight text-white">
                    {viewer.name}
                  </p>
                  <p className="text-[14px] leading-tight text-[#71767b]">
                    {viewer.handle || "@member"}
                  </p>
                </div>
              </div>
              <textarea
                autoFocus
                value={composeText}
                onChange={(event) => setComposeText(event.target.value)}
                aria-label="New post text"
                rows={4}
                className="mt-3 w-full resize-none bg-transparent text-[17px] leading-[1.35] text-white outline-none placeholder:text-[#71767b]"
                placeholder="Say something…"
              />
              <div className="rounded-2xl border border-[#2f3336] px-3.5 py-3">
                <div className="flex items-center gap-2">
                  <OctAvatar
                    name={composeQuote.name}
                    initials={composeQuote.initials}
                    hue={composeQuote.hue}
                    size={24}
                  />
                  <span className="truncate text-[14px] font-bold text-white">
                    {composeQuote.name}
                  </span>
                  <span className="min-w-0 truncate text-[14px] text-[#71767b]">
                    {composeQuote.handle}
                  </span>
                </div>
                <p className="mt-1.5 text-[14px] leading-[1.3] text-white [overflow-wrap:anywhere]">
                  <PostText text={composeQuote.text} onTag={openTagSearch} />
                </p>
              </div>
            </div>
          </BottomSheet>
        ) : null}

        {viewerPost?.media ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${viewerPost.media.kind} by ${viewerPost.name}`}
            className="absolute inset-0 z-[65] flex flex-col bg-black"
          >
            <div className="flex h-12 shrink-0 items-center gap-3 px-4">
              <button
                type="button"
                aria-label="Close media viewer"
                onClick={closeMediaViewer}
                className="-ml-1 flex h-10 w-10 items-center justify-center text-white"
              >
                <OctFrame size={32}>
                  <X size={18} aria-hidden="true" />
                </OctFrame>
              </button>
              <span className="truncate text-[15px] font-bold text-white">
                {viewerPost.handle}
              </span>
            </div>
            <div className="relative min-h-0 flex-1 bg-black">
              {viewerPost.media.kind === "video" ? (
                <MobileVideoPlayer
                  src={viewerPost.media.src}
                  poster={viewerPost.media.poster}
                  alt={viewerPost.media.alt}
                  surface="viewer"
                  shared={sharedVideo}
                  variant="viewer"
                  className="h-full w-full"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={viewerPost.media.src}
                  alt={viewerPost.media.alt}
                  className="h-full w-full object-contain"
                />
              )}
            </div>
            <p className="no-scrollbar max-h-[120px] shrink-0 overflow-y-auto px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-[15px] leading-[1.35] text-white [overflow-wrap:anywhere]">
              <PostText text={viewerPost.text} onTag={openTagSearch} />
            </p>
          </div>
        ) : null}

        {accountOpen ? (
          <BottomSheet label="Account" onClose={() => setAccountOpen(false)}>
            <div className="px-4 pb-2 pt-2">
              <div className="rounded-2xl border border-[#2f3336] bg-black/40 p-1.5">
                <AccountActionsInline
                  current={currentAccount}
                  accounts={accounts}
                  onDone={() => setAccountOpen(false)}
                />
              </div>
            </div>
          </BottomSheet>
        ) : null}

        {toast ? (
          <div className="dsm-toast-in pointer-events-none absolute inset-x-0 bottom-[76px] z-[70] flex justify-center px-8">
            <p className="flex items-center gap-3 rounded-full bg-white py-2.5 pl-4 pr-4 text-center text-[13px] font-bold text-black">
              <span className="[overflow-wrap:anywhere]">{toast.message}</span>
              {toast.undo ? (
                <button
                  type="button"
                  onClick={() => {
                    toast.undo?.();
                    setToast(null);
                  }}
                  className="pointer-events-auto -my-2.5 inline-flex min-h-[40px] shrink-0 items-center px-1 font-extrabold text-[#1d9bf0]"
                >
                  Undo
                </button>
              ) : null}
              {toast.action ? (
                <button
                  type="button"
                  onClick={() => {
                    toast.action?.();
                    setToast(null);
                  }}
                  className="pointer-events-auto -my-2.5 inline-flex min-h-[40px] shrink-0 items-center px-1 font-extrabold text-[#1d9bf0]"
                >
                  {toast.actionLabel ?? "View"}
                </button>
              ) : null}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function PostSkeletonRows() {
  const rows = [
    { name: 96, handle: 64, lines: [92, 78, 54], media: true },
    { name: 78, handle: 52, lines: [88, 64], media: false },
    { name: 110, handle: 70, lines: [95, 82, 47], media: true },
    { name: 84, handle: 58, lines: [76, 90, 38], media: false },
    { name: 100, handle: 62, lines: [90, 71], media: true },
  ];
  return (
    <div aria-label="Loading" aria-busy="true">
      {rows.map((row, index) => (
        <div
          key={index}
          className="flex gap-3 border-b border-[#2f3336] px-4 py-3"
        >
          <div
            className={`dsm-skel dsm-octagon dsm-skel-d${index % 3} h-10 w-10 shrink-0`}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 pt-0.5">
              <div
                className={`dsm-skel dsm-skel-bar dsm-skel-d${index % 3} h-[13px]`}
                style={{ width: row.name }}
              />
              <div
                className={`dsm-skel dsm-skel-bar dsm-skel-d${(index + 1) % 3} h-[13px]`}
                style={{ width: row.handle }}
              />
            </div>
            {row.lines.map((width, lineIndex) => (
              <div
                key={lineIndex}
                className={`dsm-skel dsm-skel-bar dsm-skel-d${(index + lineIndex) % 3} mt-2.5 h-[13px]`}
                style={{ width: `${width}%` }}
              />
            ))}
            {row.media ? (
              <div
                className={`dsm-skel dsm-skel-media dsm-skel-d${index % 3} -ml-[52px] mt-3 rounded-2xl border border-[#2f3336] bg-black h-[260px] w-[calc(100%+52px)]`}
              >
                <div className="absolute inset-0 flex items-center justify-center">
                  <div
                    className="dsm-skel rounded-full h-12 w-12 border border-white/20 bg-black/40"
                    style={{ width: 48, height: 48 }}
                  />
                </div>
              </div>
            ) : null}
            <div className="-ml-[52px] mt-3 flex items-center justify-between">
              {[0, 1, 2, 3, 4].map((dot) => (
                <div
                  key={dot}
                  className={`dsm-skel rounded-full dsm-skel-d${(index + dot) % 3} h-[30px] w-[30px]`}
                />
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default MobileHome;
