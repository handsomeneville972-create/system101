"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, LayoutGrid, Lightbulb, Users } from "lucide-react";
import {
  createHomePost,
  deleteHomePost,
  loadMoreHomePosts,
  replyToHomePost,
  toggleHomePostLike,
} from "@/lib/actions/home-posts";
import type { HomePost } from "@/lib/home-feed";
import type { AppListItem } from "@/lib/data/apps";
import type { EbookListItem } from "@/lib/data/ebooks";
import type { FeedSignal } from "@/lib/data/suggy";
import type { NetworkPerson } from "@/lib/data/network";
import {
  omitSeenSections,
  useSeenSidebarSections,
} from "@/components/shell/sidebar-seen";
import { Avatar } from "@/components/ui/avatar";
import { LinkifiedText } from "@/components/ui/linkified-text";
import { Composer } from "./Composer";
import { HoneycombBackdrop } from "./HoneycombBackdrop";
import { HomeDesktopSidebar, HomeMobileDrawer } from "./HomeSidebar";
import { PostCard } from "./PostCard";
import type { HomeSection, HomeSheetKind } from "./homeData";

export type HomeViewer = {
  id: string;
  name: string;
  handle: string;
  avatarUrl: string | null;
  bio: string;
};

export type HomeGroupCard = {
  id: string;
  name: string;
  slug: string;
  members: number;
  joined: boolean;
};

type Badges = Partial<Record<HomeSection, number>>;

export type HomePageProps = {
  viewer: HomeViewer;
  initialFeed: HomePost[];
  initialCursor: string | null;
  initialBadges: Badges;
  groups: HomeGroupCard[];
  apps: AppListItem[];
  books: EbookListItem[];
  signals: FeedSignal[];
  connections: NetworkPerson[];
  suggestions: NetworkPerson[];
  onNavigate: (section: HomeSection) => void;
  onOpenSheet: (kind: HomeSheetKind) => void;
};

function initialsOf(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]!.toUpperCase())
      .join("") || "U"
  );
}

export function HomePage({
  viewer,
  initialFeed,
  initialCursor,
  initialBadges,
  groups,
  apps,
  books,
  signals,
  connections,
  suggestions,
  onNavigate,
  onOpenSheet,
}: HomePageProps) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [posts, setPosts] = useState<HomePost[]>(initialFeed);
  const [cursor, setCursor] = useState<string | null>(initialCursor);
  const [loadingMore, setLoadingMore] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [clipRight, setClipRight] = useState(0);
  const toastTimer = useRef<number | undefined>(undefined);
  const sidebarRef = useRef<HTMLElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const seenSections = useSeenSidebarSections(viewer.id);
  const badges = omitSeenSections(initialBadges, seenSections);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2800);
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

  // Keep the honeycomb clip aligned with the sidebar during expand/collapse.
  useEffect(() => {
    let raf = 0;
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
    schedule();
    window.addEventListener("resize", schedule);
    const inner = innerRef.current;
    inner?.addEventListener("transitionend", schedule);
    const timers = [200, 500, 800].map((delay) => window.setTimeout(schedule, delay));
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", schedule);
      inner?.removeEventListener("transitionend", schedule);
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [expanded]);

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

  const publishPost = useCallback(
    async (text: string, _tags: string, mediaPaths: string[] = []) => {
      try {
        const result = await createHomePost(text, mediaPaths);
        if (!result.ok) {
          showToast(result.error);
          return false;
        }
        const created = result.post;
        const local: HomePost = {
          id: created.id,
          body: created.body || text,
          hashtags: created.hashtags ?? [],
          media: created.media ?? [],
          createdAt: created.createdAt,
          author: {
            id: created.author.id,
            name: created.author.name || viewer.name,
            username: created.author.username,
            avatarUrl: created.author.avatarUrl ?? viewer.avatarUrl,
          },
          likeCount: 0,
          likedByMe: false,
          replyCount: 0,
          replies: [],
          isMine: true,
        };
        setPosts((previous) => [local, ...previous]);
        showToast("Post published to Home feed");
        return true;
      } catch {
        showToast("Could not publish that post. Try again.");
        return false;
      }
    },
    [showToast, viewer.avatarUrl, viewer.name],
  );

  const handleLike = useCallback(
    async (post: HomePost, liked: boolean) => {
      const result = await toggleHomePostLike(post.id, liked);
      if (!result.ok) {
        showToast(result.error ?? "Could not update that like.");
        router.refresh();
        return;
      }
      setPosts((previous) =>
        previous.map((item) =>
          item.id === post.id
            ? {
                ...item,
                likedByMe: liked,
                likeCount: Math.max(0, item.likeCount + (liked ? 1 : -1)),
              }
            : item,
        ),
      );
    },
    [router, showToast],
  );

  const handleReply = useCallback(
    async (post: HomePost, body: string) => {
      const result = await replyToHomePost(post.id, body);
      if (!result.ok) {
        showToast(result.error ?? "Could not post that reply.");
        return false;
      }
      setPosts((previous) =>
        previous.map((item) =>
          item.id === post.id
            ? {
                ...item,
                replyCount: item.replyCount + 1,
                replies: [
                  ...item.replies,
                  {
                    id: result.reply.id,
                    body: result.reply.body,
                    createdAt: result.reply.createdAt,
                    author: {
                      id: result.reply.author.id,
                      name: result.reply.author.name || viewer.name,
                      username: result.reply.author.username,
                      avatarUrl: result.reply.author.avatarUrl ?? viewer.avatarUrl,
                    },
                  },
                ].slice(-3),
              }
            : item,
        ),
      );
      showToast("Reply posted");
      return true;
    },
    [showToast, viewer.avatarUrl, viewer.name],
  );

  const handleDelete = useCallback(
    async (post: HomePost) => {
      const result = await deleteHomePost(post.id);
      if (!result.ok) {
        showToast(result.error ?? "Could not delete that post.");
        return;
      }
      setPosts((previous) => previous.filter((item) => item.id !== post.id));
      showToast("Post deleted");
    },
    [showToast],
  );

  const handleLoadMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await loadMoreHomePosts(cursor);
      setPosts((previous) => [...previous, ...page.items]);
      setCursor(page.nextCursor);
    } catch {
      showToast("Could not load older posts.");
    } finally {
      setLoadingMore(false);
    }
  };

  const openProfile = (person: { name: string; handle?: string; avatar?: string | null }) => {
    if (
      (person.handle && person.handle.toLowerCase() === viewer.handle.toLowerCase()) ||
      person.name === viewer.name
    ) {
      onNavigate("profile");
      return;
    }
    const handle = person.handle?.replace(/^@+/, "");
    if (handle) router.push(`/@${handle}`);
    else showToast("Profile unavailable");
  };

  const refresh = () => router.refresh();

  return (
    <div
      data-safe-area-inset-root
      onDragStart={(event) => event.preventDefault()}
      className="home-shell relative h-[100dvh] overflow-hidden bg-[var(--bg)] text-[var(--text)]"
      style={{ boxSizing: "border-box" }}
    >
      <div
        className="pointer-events-none fixed inset-0 z-0"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(720px 420px at 55% -10%, rgba(255,255,255,.07), transparent 65%), radial-gradient(560px 380px at 0% 110%, rgba(255,255,255,.04), transparent 60%)",
        }}
      />
      <HoneycombBackdrop zone={expanded ? "sidebar-expanded" : "rail-slim"} clipRight={clipRight} />
      {!expanded && !rightCollapsed ? <HoneycombBackdrop zone="rail-corners" /> : null}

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
          active="home"
          badges={badges}
          ownAvatar={viewer.avatarUrl}
          ownName={viewer.name}
          onNavigate={(section) => {
            setDrawer(false);
            setOpenMenu(null);
            onNavigate(section);
          }}
          onOpenSheet={(kind) => {
            setOpenMenu(null);
            onOpenSheet(kind);
          }}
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
                  {/* Brand logo asset. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/messages/logo.jpg" alt="De'System" draggable={false} className="h-10 w-10 rounded-lg object-cover mix-blend-screen" />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-5">
              <Composer
                openMenu={openMenu}
                setOpenMenu={setOpenMenu}
                onPost={publishPost}
                onCreateSuggy={() => onNavigate("suggy")}
                showToast={showToast}
                onOpenProfile={openProfile}
                userId={viewer.id}
                viewerAvatar={viewer.avatarUrl}
                viewerName={viewer.name}
                viewerHandle={viewer.handle}
              />

              {posts.length === 0 ? (
                <section className="card p-8 text-center">
                  <h2 className="text-lg font-bold">No posts yet</h2>
                  <p className="mt-1 text-sm text-[var(--silver)]">Share the first update with the network above.</p>
                </section>
              ) : (
                posts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    onOpenProfile={openProfile}
                    showToast={showToast}
                    onLike={handleLike}
                    onReply={handleReply}
                    onDelete={handleDelete}
                    onRefresh={refresh}
                  />
                ))
              )}

              {cursor ? (
                <button
                  type="button"
                  onClick={() => void handleLoadMore()}
                  disabled={loadingMore}
                  className="mx-auto rounded-full bg-[var(--surface-3)] px-5 py-2.5 text-[13px] font-bold text-zinc-100 transition hover:bg-zinc-700 disabled:opacity-50"
                >
                  {loadingMore ? "Loading…" : "Load older posts"}
                </button>
              ) : null}
            </div>
          </main>

          <aside
            aria-label="Your web"
            className={`hidden shrink-0 xl:block xl:h-full xl:min-h-0 xl:overflow-y-auto xl:overscroll-contain xl:py-5 xl:pr-1 ${
              rightCollapsed ? "xl:w-0 xl:overflow-hidden xl:pr-0" : expanded ? "xl:w-[308px]" : "xl:w-[336px]"
            }`}
          >
            <div className="flex flex-col gap-4">
              <button type="button" onClick={() => setRightCollapsed((v) => !v)} className="sr-only">Toggle right rail</button>

              <section className="card p-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-[14px] font-bold tracking-tight">Network</h2>
                  <span className="text-[12px] font-semibold text-[var(--muted)]">{connections.length} connected</span>
                </div>
                {connections.length === 0 && suggestions.length === 0 ? (
                  <p className="mt-3 text-[13px] text-[var(--silver)]">No other members yet. Invite people to grow your web.</p>
                ) : (
                  <div className="mt-3 flex flex-col gap-2.5">
                    {suggestions.slice(0, 5).map((person) => (
                      <div key={person.id} className="flex items-center gap-2.5">
                        <Avatar src={person.avatarUrl} name={person.name} size={32} />
                        <Link href={`/@${person.username}`} className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-semibold text-zinc-100">{person.name}</span>
                          <span className="block truncate text-[11px] text-[var(--muted)]">@{person.username}</span>
                        </Link>
                        <Link href={`/messages?dm=${encodeURIComponent(person.username)}`} className="rounded-full bg-[var(--surface-3)] px-3 py-1.5 text-[11px] font-bold text-zinc-100 hover:bg-zinc-700">
                          Message
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="card p-4">
                <div className="flex items-center gap-2">
                  <Users size={16} aria-hidden />
                  <h2 className="text-[14px] font-bold tracking-tight">Groups</h2>
                </div>
                {groups.length === 0 ? (
                  <p className="mt-2 text-[13px] text-[var(--silver)]">No groups yet.</p>
                ) : (
                  <ul className="mt-3 flex flex-col gap-2.5">
                    {groups.slice(0, 5).map((group) => (
                      <li key={group.id} className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-3)] text-[12px] font-bold">{initialsOf(group.name)}</span>
                        <Link href={`/groups/${group.slug}`} className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-semibold text-zinc-100">{group.name}</span>
                          <span className="block truncate text-[11px] text-[var(--muted)]">{group.members} members{group.joined ? " · Joined" : ""}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <button type="button" onClick={() => onNavigate("group")} className="mt-3 text-[12px] font-bold text-[var(--accent)]">Open Group Chat</button>
              </section>

              <section className="card p-4">
                <div className="flex items-center gap-2">
                  <Lightbulb size={16} aria-hidden />
                  <h2 className="text-[14px] font-bold tracking-tight">Suggy</h2>
                </div>
                {signals.length === 0 ? (
                  <p className="mt-2 text-[13px] text-[var(--silver)]">No passed signals yet.</p>
                ) : (
                  <ul className="mt-3 flex flex-col gap-3">
                    {signals.slice(0, 4).map((signal) => (
                      <li key={signal.id}>
                        <Link href="/suggy" className="block text-[13px] font-semibold text-zinc-100 hover:underline">{signal.title}</Link>
                        <p className="text-[11px] text-[var(--muted)]">{signal.group_name ?? "Suggy"} · {signal.ups + signal.downs} votes</p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="card p-4">
                <div className="flex items-center gap-2">
                  <LayoutGrid size={16} aria-hidden />
                  <h2 className="text-[14px] font-bold tracking-tight">Apps</h2>
                </div>
                {apps.length === 0 ? (
                  <p className="mt-2 text-[13px] text-[var(--silver)]">No apps yet.</p>
                ) : (
                  <ul className="mt-3 flex flex-col gap-2.5">
                    {apps.slice(0, 4).map((app) => (
                      <li key={app.id} className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-3)] text-[12px] font-bold">{initialsOf(app.title)}</span>
                        <Link href="/apps" className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-semibold text-zinc-100">{app.title}</span>
                          <span className="block truncate text-[11px] text-[var(--muted)]">{app.tagline || app.category || "App"}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="card p-4">
                <div className="flex items-center gap-2">
                  <BookOpen size={16} aria-hidden />
                  <h2 className="text-[14px] font-bold tracking-tight">Books</h2>
                </div>
                {books.length === 0 ? (
                  <p className="mt-2 text-[13px] text-[var(--silver)]">No books yet.</p>
                ) : (
                  <ul className="mt-3 flex flex-col gap-2.5">
                    {books.slice(0, 4).map((book) => (
                      <li key={book.id}>
                        <Link href="/ebooku" className="block truncate text-[13px] font-semibold text-zinc-100 hover:underline">{book.title}</Link>
                        <p className="truncate text-[11px] text-[var(--muted)]">{book.author ?? "Member"}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="card p-4" aria-label="About this feed">
                <p className="text-[13px] leading-relaxed text-[var(--silver)]">
                  <LinkifiedText text={viewer.bio || "Share updates, photos and links with the network."} />
                </p>
              </section>
            </div>
          </aside>
        </div>
      </div>

      <HomeMobileDrawer
        open={drawer}
        onClose={() => setDrawer(false)}
        active="home"
        badges={badges}
        ownAvatar={viewer.avatarUrl}
        ownName={viewer.name}
        onNavigate={(section) => {
          setDrawer(false);
          onNavigate(section);
        }}
        onOpenSheet={(kind) => {
          setDrawer(false);
          onOpenSheet(kind);
        }}
      />

      {toast ? (
        <div role="status" aria-live="polite" className="toast-in fixed bottom-6 left-1/2 z-[90] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full border border-[var(--line-strong)] bg-[#1d1d21] px-5 py-2.5 text-center text-[14px] font-semibold text-white shadow-2xl">
          {toast}
        </div>
      ) : null}
    </div>
  );
}

export default HomePage;
