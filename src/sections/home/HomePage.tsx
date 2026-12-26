"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createHomePost } from "@/lib/actions/home-posts";
import {
  omitSeenSections,
  useSeenSidebarSections,
} from "@/components/shell/sidebar-seen";
import { Composer } from "./Composer";
import { HoneycombBackdrop } from "./HoneycombBackdrop";
import { HomeDesktopSidebar, HomeMobileDrawer } from "./HomeSidebar";
import { HomeRightRail } from "./HomeRightRail";
import { PostCard } from "./PostCard";
import {
  HOME_DEFAULTS,
  HOME_LOGO,
  HOME_OWN_AVATAR,
  HOME_SIDEBAR_BADGES,
  INITIAL_JOINED_GROUP_IDS,
  seedPosts,
  type Book,
  type CommunityApp,
  type Group,
  type HomeProfileDetail,
  type HomeSection,
  type HomeSheetKind,
  type Person,
  type Post,
  type Suggy,
} from "./homeData";

export type {
  Book,
  CommunityApp,
  Group,
  HomeProfileDetail,
  HomeSection,
  HomeSheetKind,
  Person,
  Post,
  Suggy,
};

export type HomePageProps = {
  onNavigate?: (section: HomeSection) => void;
  onOpenSheet?: (kind: HomeSheetKind) => void;
  onOpenApp?: (app: CommunityApp) => void;
  onOpenBook?: (book: Book) => void;
  onOpenGroup?: (group: Group) => void;
  onGroupAction?: (group: Group, action: string) => void;
  onOpenProfile?: (person: HomeProfileDetail) => void;
  onMessagePerson?: (personId: string) => void;
  /** Signed-in member id + viewer identity for photo post uploads. */
  userId?: string;
  myName?: string;
  myHandle?: string;
  myAvatar?: string;
  /** The signed-in member's persisted posts from home_posts (with fresh media URLs). */
  initialMyPosts?: Post[];
};

export function HomePage({
  onNavigate,
  onOpenSheet,
  onOpenApp,
  onOpenBook,
  onOpenGroup,
  onGroupAction,
  onOpenProfile,
  onMessagePerson,
  userId,
  myName,
  myHandle,
  myAvatar,
  initialMyPosts,
}: HomePageProps) {
  // Slim icon rail by default; the logo expands/collapses it.
  const [expanded, setExpanded] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const [posts, setPosts] = useState<Post[]>(() => [
    ...(initialMyPosts ?? []),
    ...seedPosts,
  ]);
  const [votes, setVotes] = useState<Record<string, number>>({});
  const [joinedGroups, setJoinedGroups] = useState<Set<string>>(
    () => new Set(INITIAL_JOINED_GROUP_IDS)
  );
  const [networked, setNetworked] = useState<Set<string>>(() => new Set());
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [clipRight, setClipRight] = useState(0);
  const seenSections = useSeenSidebarSections(userId);
  const sidebarBadges = omitSeenSections(HOME_SIDEBAR_BADGES, seenSections);

  const rootRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenu(null);
        setDrawer(false);
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === "[") setExpanded((value) => !value);
      if (event.key === "]") setRightCollapsed((value) => !value);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Clip the left honeycomb cluster at the sidebar right edge when expanded,
  // or before the middle column begins when the rail is slim. Track the
  // sidebar/panel width transitions frame by frame so the clip settles exactly.
  useEffect(() => {
    let raf = 0;
    let followRaf = 0;
    const update = () => {
      const sidebar = sidebarRef.current;
      const main = mainRef.current;
      const next =
        expanded && sidebar
          ? Math.max(0, Math.round(sidebar.getBoundingClientRect().right))
          : !expanded && main
            ? Math.max(0, Math.round(main.getBoundingClientRect().left))
            : 0;
      setClipRight((previous) => (previous === next ? previous : next));
    };
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    const started = performance.now();
    const follow = () => {
      update();
      if (performance.now() - started < 600) {
        followRaf = requestAnimationFrame(follow);
      }
    };
    followRaf = requestAnimationFrame(follow);
    window.addEventListener("resize", schedule);
    const inner = innerRef.current;
    const onTransitionEnd = () => update();
    inner?.addEventListener("transitionend", onTransitionEnd);
    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(schedule)
        : null;
    if (sidebarRef.current) observer?.observe(sidebarRef.current);
    if (mainRef.current) observer?.observe(mainRef.current);
    const timers = [700, 1000].map((delay) =>
      window.setTimeout(schedule, delay)
    );
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(followRaf);
      window.removeEventListener("resize", schedule);
      inner?.removeEventListener("transitionend", onTransitionEnd);
      observer?.disconnect();
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [expanded, rightCollapsed]);

  const handleNavigate = useCallback(
    (section: HomeSection) => {
      setOpenMenu(null);
      setDrawer(false);
      onNavigate?.(section);
    },
    [onNavigate]
  );

  const handleOpenSheet = useCallback(
    (kind: HomeSheetKind) => {
      setOpenMenu(null);
      setDrawer(false);
      onOpenSheet?.(kind);
    },
    [onOpenSheet]
  );

  const publishPost = useCallback(
    async (text: string, tags: string, mediaPaths: string[] = []) => {
      if (userId) {
        try {
          const result = await createHomePost(text, mediaPaths);
          if (!result.ok) {
            showToast(result.error);
            return false;
          }
          const created = result.post;
          const handle = created.author.username
            ? `@${created.author.username}`
            : myHandle ?? HOME_DEFAULTS.handle;
          const local: Post = {
            id: created.id,
            name: created.author.name || myName || HOME_DEFAULTS.displayName,
            handle,
            time: "now",
            avatar:
              created.author.avatarUrl || myAvatar || HOME_OWN_AVATAR,
            text: created.body || text,
            tags:
              tags ||
              (created.hashtags ?? []).map((tag) => `#${tag}`).join(" "),
            media: created.media ?? [],
            likes: created.likeCount ?? 0,
            comments: created.replyCount ?? 0,
            reposts: 0,
            position: "top",
          };
          setPosts((previous) => [local, ...previous]);
          showToast("Post published to Home feed");
          return true;
        } catch {
          showToast("Could not publish that post. Try again.");
          return false;
        }
      }
      const local: Post = {
        id: `local-${Date.now()}`,
        name: HOME_DEFAULTS.displayName,
        handle: HOME_DEFAULTS.handle,
        time: "now",
        avatar: HOME_OWN_AVATAR,
        text,
        tags,
        media: mediaPaths,
        likes: 0,
        comments: 0,
        reposts: 0,
        position: "top",
      };
      setPosts((previous) => [local, ...previous]);
      showToast("Post published to Home feed");
      return true;
    },
    [userId, myName, myHandle, myAvatar, showToast]
  );

  const vote = (signal: Suggy, dir: number) =>
    setVotes((previous) => ({
      ...previous,
      [signal.id]: previous[signal.id] === dir ? 0 : dir,
    }));
  const rateFor = (signal: Suggy) =>
    Math.min(99, Math.max(80, signal.rate + (votes[signal.id] ?? 0)));

  const toggleNetwork = (person: Person) => {
    const added = !networked.has(person.id);
    setNetworked((previous) => {
      const next = new Set(previous);
      if (added) next.add(person.id);
      else next.delete(person.id);
      return next;
    });
    showToast(
      added
        ? `${person.name} added to your network`
        : `${person.name} removed from your network`
    );
  };

  const toggleJoin = (group: Group) => {
    const joined = !joinedGroups.has(group.id);
    setJoinedGroups((previous) => {
      const next = new Set(previous);
      if (joined) next.add(group.id);
      else next.delete(group.id);
      return next;
    });
    showToast(
      joined
        ? `Joined ${group.name} — it is now in your Group Chat list`
        : `Left ${group.name}`
    );
  };

  const orderedPosts = useMemo(() => {
    const top = posts.filter((post) => post.position === "top");
    const bottom = posts.filter((post) => post.position === "bottom");
    return [...top, ...bottom];
  }, [posts]);

  const activeSection: HomeSection = "home";

  return (
    <div
      ref={rootRef}
      data-safe-area-inset-root
      onDragStart={(event) => event.preventDefault()}
      className={`home-shell relative h-[100dvh] overflow-hidden bg-[var(--bg)] text-[var(--text)] ${
        HOME_DEFAULTS.reduceMotion ? "reduce-motion" : ""
      } ${HOME_DEFAULTS.hoverSpin ? "" : "no-spin"} ${
        HOME_DEFAULTS.highContrast ? "high-contrast" : ""
      }`}
      style={{
        boxSizing: "border-box",
        fontSize: `${HOME_DEFAULTS.textSize || 100}%`,
      }}
    >
      <div
        className="pointer-events-none fixed inset-0 z-0"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(720px 420px at 55% -10%, rgba(255,255,255,.07), transparent 65%), radial-gradient(560px 380px at 0% 110%, rgba(255,255,255,.04), transparent 60%)",
        }}
      />

      {/* Background honeycomb clusters: clipped to their own zones, behind content. */}
      <HoneycombBackdrop
        zone={expanded ? "sidebar-expanded" : "rail-slim"}
        clipRight={clipRight}
      />
      {!expanded && !rightCollapsed ? (
        <HoneycombBackdrop zone="rail-corners" />
      ) : null}

      {openMenu ? (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-30 cursor-default bg-transparent"
          onClick={() => setOpenMenu(null)}
        />
      ) : null}

      <div
        className={`relative z-10 mx-auto flex h-full min-h-0 w-full flex-col px-3 transition-[max-width] duration-300 sm:px-5 md:flex-row md:gap-4 lg:gap-6 ${
          expanded ? "max-w-[1460px]" : "max-w-[1580px]"
        }`}
      >
        <HomeDesktopSidebar
          asideRef={sidebarRef}
          expanded={expanded}
          onToggleExpanded={() => setExpanded((value) => !value)}
          active={activeSection}
          badges={sidebarBadges}
          onNavigate={handleNavigate}
          onOpenSheet={handleOpenSheet}
          onRequestCloseMenus={() => setOpenMenu(null)}
        />

        <div
          ref={innerRef}
          className="flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain lg:flex-row lg:gap-6 lg:overflow-hidden"
        >
          <main
            ref={mainRef}
            className={`mx-auto w-full min-w-0 shrink-0 pb-4 pt-4 transition-[max-width] duration-300 lg:h-full lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:py-5 lg:pr-1 ${
              expanded ? "max-w-[680px]" : "max-w-[940px]"
            }`}
          >
            <h1 className="sr-only">Home</h1>
            <div className="sticky top-0 z-40 mb-3 rounded-b-[20px] bg-black/80 pb-2 pt-1 backdrop-blur-xl md:hidden">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setDrawer(true)}
                  aria-label="Open menu"
                  className="shrink-0 md:hidden"
                >
                  {/* Local reference logo asset; not a fit for next/image. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={HOME_LOGO}
                    alt="De'System"
                    draggable={false}
                    className="h-10 w-10 rounded-lg object-cover mix-blend-screen"
                  />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-5">
              <Composer
                openMenu={openMenu}
                setOpenMenu={setOpenMenu}
                onPost={publishPost}
                onCreateSuggy={() => handleOpenSheet("createSuggy")}
                showToast={showToast}
                onOpenProfile={onOpenProfile}
                userId={userId}
              />

              {orderedPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  openMenu={openMenu}
                  setOpenMenu={setOpenMenu}
                  showToast={showToast}
                  onOpenProfile={onOpenProfile}
                />
              ))}
            </div>
          </main>

          <HomeRightRail
            expanded={expanded}
            rightCollapsed={rightCollapsed}
            onToggleRightCollapsed={() =>
              setRightCollapsed((value) => !value)
            }
            networked={networked}
            onToggleNetwork={toggleNetwork}
            onOpenProfile={onOpenProfile}
            onMessagePerson={onMessagePerson}
            onNavigate={handleNavigate}
            onOpenSheet={handleOpenSheet}
            onOpenApp={onOpenApp}
            onOpenBook={onOpenBook}
            onOpenGroup={onOpenGroup}
            onGroupAction={(group, action) => {
              setOpenMenu(null);
              onGroupAction?.(group, action);
            }}
            showToast={showToast}
            votes={votes}
            onVote={vote}
            rateFor={rateFor}
            joinedGroups={joinedGroups}
            onToggleJoin={toggleJoin}
            openMenu={openMenu}
            setOpenMenu={setOpenMenu}
          />
        </div>
      </div>

      <HomeMobileDrawer
        open={drawer}
        onClose={() => setDrawer(false)}
        active={activeSection}
        badges={sidebarBadges}
        onNavigate={handleNavigate}
        onOpenSheet={handleOpenSheet}
      />

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="toast-in fixed bottom-6 left-1/2 z-[90] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full border border-[var(--line-strong)] bg-[#1d1d21] px-5 py-2.5 text-center text-[14px] font-semibold text-white shadow-2xl"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
