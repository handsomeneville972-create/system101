"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  LayoutGrid,
  MessageCircle,
  Settings as GearIcon,
  Star,
  Users,
} from "lucide-react";
import {
  AccountActionsInline,
  type AccountMenuAccount,
} from "@/components/account/AccountMenu";
import { Avatar } from "@/components/ui/avatar";
import { LinkifiedText } from "@/components/ui/linkified-text";
import {
  omitSeenSections,
  useSeenSidebarSections,
} from "@/components/shell/sidebar-seen";
import { updateOwnProfile } from "@/lib/actions/profile";
import { toggleNetwork } from "@/lib/actions/connections";
import { WebGraphic } from "./profileShared";
import {
  replyToHomePost,
  toggleHomePostLike,
  toggleHomePostSave,
} from "@/lib/actions/home-posts";
import type { AppListItem } from "@/lib/data/apps";
import type { EbookListItem } from "@/lib/data/ebooks";
import type { ProfileGroup } from "@/lib/data/profiles";
import type { NetworkPerson } from "@/lib/data/network";
import type { ProfilePost } from "@/lib/home-feed";
import type { HomePost } from "@/lib/home-feed";
import { ProfileDesktopSidebar, ProfileMobileDrawer } from "./ProfileSidebar";
import EditProfileSheet from "./EditProfileSheet";
import HoneycombBackdrop from "./HoneycombBackdrop";
import ProfileBanner from "./ProfileBanner";
import { PostCard } from "@/sections/home/PostCard";
import {
  ProfileMediaInput,
  useProfileMedia,
} from "@/components/profile/profile-media";
import type { OwnProfile, ProfileSection, ProfileSheetKind } from "./profileData";

export type ProfileViewer = {
  id: string;
  email: string | null;
  name: string;
  username: string;
  handle: string;
  avatarUrl: string | null;
  bannerUrl: string | null;
  bio: string;
  goals: string;
  category: string;
};

type Badges = Partial<Record<ProfileSection, number>>;

export type ProfilePageProps = {
  viewer: ProfileViewer;
  posts: ProfilePost[];
  apps: AppListItem[];
  books: EbookListItem[];
  groups: ProfileGroup[];
  connections: NetworkPerson[];
  suggestions: NetworkPerson[];
  initialBadges: Badges;
  accounts?: AccountMenuAccount[];
  onNavigate: (section: ProfileSection) => void;
};

export function ProfilePage({
  viewer,
  posts: initialPosts,
  apps,
  books,
  groups,
  connections,
  suggestions,
  initialBadges,
  accounts,
  onNavigate,
}: ProfilePageProps) {
  const router = useRouter();
  const [expanded] = useState(true);
  const [drawer, setDrawer] = useState(false);
  const [tab, setTab] = useState<"posts" | "apps" | "books">("posts");
  const [sheet, setSheet] = useState<null | "editProfile" | "account">(null);
  const currentAccount: AccountMenuAccount = {
    userId: viewer.id,
    name: viewer.name,
    handle: viewer.handle,
    email: viewer.email,
    avatarUrl: viewer.avatarUrl,
    isCurrent: true,
  };
  const accountOptions = accounts?.length ? accounts : [currentAccount];
  const [toast, setToast] = useState<string | null>(null);
  const [posts, setPosts] = useState<ProfilePost[]>(initialPosts);
  const [networked, setNetworked] = useState<Set<string>>(
    () => new Set(connections.map((person) => person.id)),
  );
  const [clipRight, setClipRight] = useState(0);
  const toastTimer = useRef<number | undefined>(undefined);
  const sidebarRef = useRef<HTMLElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const seenSections = useSeenSidebarSections(viewer.id);
  const badges = omitSeenSections(initialBadges, seenSections);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSheet(null);
        setDrawer(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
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
    const timer = window.setTimeout(update, 0);
    const inner = mainRef.current?.parentElement;
    window.addEventListener("resize", update);
    inner?.addEventListener("transitionend", update);
    const timers = [300, 650].map((delay) => window.setTimeout(update, delay));
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", update);
      inner?.removeEventListener("transitionend", update);
      timers.forEach((timerId) => window.clearTimeout(timerId));
    };
  }, [expanded]);

  const bannerMedia = useProfileMedia("banner", showToast);
  const avatarMedia = useProfileMedia("avatar", showToast);

  const ownProfile: OwnProfile = {
    displayName: viewer.name,
    handle: viewer.handle || `@${viewer.username}`,
    category: viewer.category,
    bio: viewer.bio,
  };

  const saveProfile = async (next: OwnProfile) => {
    const result = await updateOwnProfile({
      displayName: next.displayName,
      username: next.handle.replace(/^@+/, ""),
      category: next.category,
      bio: next.bio,
    });
    if (result.error) return result.error;
    showToast("Profile updated");
    router.refresh();
    return null;
  };

  const mappedPosts: HomePost[] = posts.map((post) => ({
    id: post.id,
    body: post.body,
    hashtags: post.hashtags ?? [],
    media: post.media ?? [],
    createdAt: post.createdAt,
    author: {
      id: viewer.id,
      name: viewer.name,
      username: viewer.username || null,
      avatarUrl: viewer.avatarUrl,
    },
    likeCount: 0,
    likedByMe: false,
    savedByMe: false,
    replyCount: 0,
    replies: [],
    isMine: true,
  }));

  const togglePersonNetwork = async (personId: string, name: string) => {
    const result = await toggleNetwork(personId);
    if (result.error) {
      showToast(result.error);
      return;
    }
    const isNowNetworked = result.networked ?? !networked.has(personId);
    setNetworked((previous) => {
      const next = new Set(previous);
      if (isNowNetworked) next.add(personId);
      else next.delete(personId);
      return next;
    });
    showToast(isNowNetworked ? `${name} added to your network` : `${name} removed from your network`);
  };

  const rightRail = (
    <>
      <section className="card p-5" aria-label="Your web">
        <div className="flex items-center gap-4">
          <WebGraphic size={72} />
          <div>
            <h2 className="text-[17px] font-bold tracking-tight">Your web</h2>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
              {connections.length} networked with you. Signals you pass travel the whole web.
            </p>
          </div>
        </div>
        <Link
          href="/findem"
          className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-white py-2.5 text-[14px] font-bold text-zinc-950 transition hover:bg-zinc-200"
        >
          See your network
        </Link>
      </section>

      <section className="card p-4" aria-label="Suggested to network">
        <h2 className="text-[17px] font-bold tracking-tight">Suggested to network</h2>
        {suggestions.length === 0 ? (
          <p className="mt-2 text-[13px] text-[var(--silver)]">No other members yet.</p>
        ) : (
          <ul className="mt-3.5 flex flex-col gap-3.5">
            {suggestions.slice(0, 5).map((person) => (
              <li key={person.id} className="flex items-center gap-2.5">
                <Link href={`/@${person.username}`} aria-label={`View ${person.name} profile`} className="shrink-0 rounded-full">
                  <Avatar src={person.avatarUrl} name={person.name} size={42} />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/@${person.username}`} className="block max-w-full truncate text-left text-[14px] font-bold leading-tight hover:underline">
                    {person.name}
                  </Link>
                  <p className="truncate text-[12px] leading-snug text-[var(--muted)]">
                    @{person.username}
                  </p>
                </div>
                <Link
                  href={`/messages?dm=${encodeURIComponent(person.username)}`}
                  aria-label={`Message ${person.name}`}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-3)] text-zinc-100 transition hover:bg-zinc-700"
                >
                  <MessageCircle size={15} aria-hidden />
                </Link>
                <button
                  type="button"
                  aria-pressed={networked.has(person.id)}
                  onClick={() => void togglePersonNetwork(person.id, person.name)}
                  className={`shrink-0 rounded-full px-3.5 py-2 text-[13px] font-bold transition ${networked.has(person.id) ? "bg-[var(--surface-3)] text-[var(--silver)]" : "bg-white text-zinc-950 hover:bg-zinc-200"}`}
                >
                  {networked.has(person.id) ? "Networked" : "Network"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-5" aria-label="Your network">
        <h2 className="text-[17px] font-bold tracking-tight">People</h2>
        {connections.length === 0 && suggestions.length === 0 ? (
          <p className="mt-2 text-[13px] text-[var(--silver)]">No other members yet.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-4">
            {[...connections, ...suggestions.filter((person) => !networked.has(person.id) || !connections.some((c) => c.id === person.id))]
              .filter((person, index, list) => list.findIndex((entry) => entry.id === person.id) === index)
              .slice(0, 6)
              .map((person) => (
                <li key={person.id} className="flex items-center gap-3">
                  <Link href={`/@${person.username}`} aria-label={`View ${person.name} profile`} className="shrink-0 rounded-full">
                    <Avatar src={person.avatarUrl} name={person.name} size={42} />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link href={`/@${person.username}`} className="block truncate text-[14px] font-bold leading-tight hover:underline">
                      {person.name}
                    </Link>
                    <p className="truncate text-[12px] text-[var(--muted)]">@{person.username}</p>
                  </div>
                </li>
              ))}
          </ul>
        )}
      </section>

      <section className="card p-5" aria-label="Account">
        <h2 className="text-[15px] font-bold tracking-tight">Account</h2>
        <p className="mt-2 truncate text-[13px] text-[var(--silver)]">{viewer.email ?? "No email"}</p>
        <p className="truncate text-[13px] text-[var(--muted)]">{viewer.handle}</p>
        {viewer.goals ? (
          <>
            <h3 className="mt-4 text-[13px] font-bold text-[var(--silver)]">Goals</h3>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">{viewer.goals}</p>
          </>
        ) : null}
      </section>
    </>
  );

  return (
    <div
      data-safe-area-inset-root
      className="profile-shell relative h-[100dvh] overflow-hidden bg-[var(--bg)] text-[var(--text)] md:pl-[248px]"
      style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
    >
      <HoneycombBackdrop variant={expanded ? "expanded" : "slim"} clipRight={clipRight} />

      <div
        className={`relative z-10 mx-auto flex h-full min-h-0 w-full flex-col px-3 transition-[max-width] duration-300 sm:px-5 lg:flex-row lg:gap-6 ${
          expanded ? "max-w-[1460px]" : "max-w-[1580px]"
        }`}
      >
        <ProfileDesktopSidebar
          asideRef={sidebarRef}
          expanded={expanded}
          onToggleExpanded={() => {}}
          active="profile"
          badges={badges}
          ownAvatar={viewer.avatarUrl}
          ownName={viewer.name}
          onNavigate={(section) => {
            setDrawer(false);
            onNavigate(section);
          }}
          onOpenSheet={(kind: ProfileSheetKind) => {
            if (kind === "account") {
              setDrawer(false);
              setSheet("account");
            } else if (kind === "uploadApp") {
              onNavigate("apps");
            }
          }}
          onRequestCloseMenus={() => setDrawer(false)}
        />

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain lg:overflow-hidden xl:flex-row xl:gap-6">
          <main
            ref={mainRef}
            className={`mx-auto w-full min-w-0 shrink-0 pb-10 pt-4 transition-[max-width] duration-300 lg:h-full lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:py-5 lg:pr-1 ${
              expanded ? "max-w-[980px]" : "max-w-[940px]"
            }`}
          >
            <div className="sticky top-0 z-40 mb-4 rounded-b-[20px] bg-black/80 px-1 pb-2 pt-1 backdrop-blur-xl md:hidden">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Open menu"
                  onClick={() => setDrawer(true)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-3)] text-zinc-100 transition hover:bg-zinc-700"
                >
                  <Users size={19} aria-hidden="true" />
                </button>
                {/* Brand logo asset. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/messages/logo.jpg" alt="De'System" draggable={false} className="h-9 w-9 rounded-lg object-cover mix-blend-screen" />
                <span className="text-[15px] font-bold tracking-tight">Profile</span>
              </div>
            </div>

            <section className="relative" aria-label="Your profile">
              <ProfileBanner imageUrl={viewer.bannerUrl}>
                <button
                  type="button"
                  aria-label="Change banner"
                  title="Change banner"
                  disabled={bannerMedia.busy}
                  onClick={bannerMedia.openPicker}
                  className="absolute bottom-4 right-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/40 bg-black/70 text-white shadow-lg transition hover:bg-black disabled:opacity-50"
                >
                  <Camera size={18} aria-hidden="true" />
                </button>
              </ProfileBanner>
              <ProfileMediaInput kind="banner" inputRef={bannerMedia.inputRef} onChange={bannerMedia.handleInput} />
              <ProfileMediaInput kind="avatar" inputRef={avatarMedia.inputRef} onChange={avatarMedia.handleInput} />

              <div className="relative z-10 px-2 pb-2 sm:px-4">
                <div className="-mt-12 flex items-end gap-3 sm:-mt-14">
                  <span className="relative inline-block shrink-0">
                    <Avatar src={viewer.avatarUrl} name={viewer.name} alt={viewer.name} size={104} />
                    <button
                      type="button"
                      aria-label="Change profile picture"
                      title="Change profile picture"
                      disabled={avatarMedia.busy}
                      onClick={avatarMedia.openPicker}
                      className="absolute -bottom-1 -right-1 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/50 bg-black text-white shadow-lg transition hover:bg-zinc-900 disabled:opacity-50"
                    >
                      <Camera size={16} aria-hidden="true" />
                    </button>
                  </span>
                  <div className="relative ml-auto flex flex-wrap items-center justify-end gap-2 pb-1">
                    {viewer.avatarUrl ? (
                      <button type="button" onClick={() => void avatarMedia.remove()} disabled={avatarMedia.busy} className="rounded-full bg-[var(--surface-3)] px-3 py-2 text-[12px] font-bold text-[var(--silver)] hover:bg-zinc-700 disabled:opacity-50">
                        Remove picture
                      </button>
                    ) : null}
                    {viewer.bannerUrl ? (
                      <button type="button" onClick={() => void bannerMedia.remove()} disabled={bannerMedia.busy} className="rounded-full bg-[var(--surface-3)] px-3 py-2 text-[12px] font-bold text-[var(--silver)] hover:bg-zinc-700 disabled:opacity-50">
                        Remove banner
                      </button>
                    ) : null}
                  </div>
                </div>

                <h1 className="mt-3 text-[32px] font-bold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-[38px]">
                  {viewer.name}
                </h1>
                <p className="mt-1 text-[15px] text-[var(--muted)]">{viewer.handle}</p>
                <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-[var(--surface-3)] px-3 py-1 text-[13px] font-semibold">
                  {viewer.category}
                </p>
                {viewer.bio ? (
                  <p className="mt-4 max-w-[520px] text-[15px] leading-relaxed text-zinc-200 [overflow-wrap:anywhere]">
                    <LinkifiedText text={viewer.bio} />
                  </p>
                ) : null}

                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSheet("editProfile")}
                    className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-[15px] font-bold text-zinc-950 transition hover:bg-zinc-200"
                  >
                    Edit profile
                  </button>
                  <Link
                    href="/settings"
                    className="inline-flex items-center gap-2 rounded-full bg-[var(--surface-3)] px-4 py-3 text-[14px] font-bold transition hover:bg-zinc-700"
                  >
                    <GearIcon size={15} aria-hidden /> Settings
                  </Link>
                </div>

                <div className="mt-6 flex flex-wrap items-baseline gap-x-8 gap-y-3 border-y border-[var(--line)] py-4" aria-label="Profile stats">
                  <span className="text-[15px] font-bold">
                    Posts <span className="ml-1 text-[13px] font-semibold text-[var(--muted)]">{posts.length}</span>
                  </span>
                  <span className="text-[15px] font-bold">
                    Network{" "}
                    <span className="ml-1 text-[13px] font-semibold text-[var(--muted)]">{connections.length}</span>
                  </span>
                  <span className="text-[15px] font-bold">
                    Groups <span className="ml-1 text-[13px] font-semibold text-[var(--muted)]">{groups.length}</span>
                  </span>
                </div>
              </div>
            </section>

            <div className="mt-5 flex flex-wrap items-center gap-2" role="tablist" aria-label="Profile sections">
              {(
                [
                  ["posts", `Posts`, posts.length],
                  ["apps", "Apps", apps.length],
                  ["books", "Books", books.length],
                ] as const
              ).map(([value, label, count]) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={tab === value}
                  onClick={() => setTab(value)}
                  className={`rounded-full px-4 py-2 text-[13px] font-bold transition ${
                    tab === value ? "bg-white text-zinc-950" : "bg-[var(--surface-3)] text-zinc-200 hover:bg-zinc-700"
                  }`}
                >
                  {label} <span className="ml-1 opacity-70">{count}</span>
                </button>
              ))}
            </div>

            {tab === "posts" ? (
              <div id="profile-panel-posts" role="tabpanel" aria-labelledby="profile-tab-posts" className="mt-5 flex flex-col gap-5">
                {mappedPosts.length === 0 ? (
                  <section className="card p-8 text-center">
                    <h2 className="text-lg font-bold">No posts yet</h2>
                    <p className="mt-1 text-sm text-[var(--silver)]">Share something from the Home feed.</p>
                    <Link href="/home" className="mt-4 inline-flex rounded-full bg-white px-5 py-2.5 text-[13px] font-bold text-zinc-950">
                      Go to Home
                    </Link>
                  </section>
                ) : (
                  mappedPosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      showToast={showToast}
                      onOpenProfile={() => onNavigate("profile")}
                      onLike={async (item, liked) => {
                        const result = await toggleHomePostLike(item.id, liked);
                        if (!result.ok) showToast(result.error ?? "Could not update that like.");
                      }}
                      onSave={async (item, saved) => {
                        const result = await toggleHomePostSave(item.id, saved);
                        if (!result.ok) showToast(result.error ?? "Could not update that bookmark.");
                        else showToast(saved ? "Saved to bookmarks" : "Removed from bookmarks");
                      }}
                      onReply={async (item, body) => {
                        const result = await replyToHomePost(item.id, body);
                        if (!result.ok) {
                          showToast(result.error ?? "Could not post that reply.");
                          return false;
                        }
                        showToast("Reply posted");
                        return true;
                      }}
                      onDelete={async (item) => {
                        const { deleteHomePost } = await import("@/lib/actions/home-posts");
                        const result = await deleteHomePost(item.id);
                        if (!result.ok) {
                          showToast(result.error ?? "Could not delete that post.");
                          return;
                        }
                        setPosts((previous) => previous.filter((entry) => entry.id !== item.id));
                        showToast("Post deleted");
                      }}
                      onRefresh={() => router.refresh()}
                    />
                  ))
                )}
              </div>
            ) : null}

            {tab === "apps" ? (
              <div id="profile-panel-apps" role="tabpanel" aria-labelledby="profile-tab-apps" className="mt-5">
                {apps.length === 0 ? (
                  <section className="card p-8 text-center">
                    <h2 className="text-lg font-bold">No apps yet</h2>
                    <p className="mt-1 text-sm text-[var(--silver)]">Upload your first app from the Apps page.</p>
                    <Link href="/apps/publish" className="mt-4 inline-flex rounded-full bg-white px-5 py-2.5 text-[13px] font-bold text-zinc-950">
                      Upload an app
                    </Link>
                  </section>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {apps.map((app) => (
                      <Link key={app.id} href="/apps" className="card p-4 text-left transition hover:border-[var(--line-strong)]">
                        <div className="flex items-center gap-2">
                          <LayoutGrid size={15} aria-hidden />
                          <p className="font-bold">{app.title}</p>
                        </div>
                        <p className="mt-1 text-[13px] text-[var(--muted)]">
                          <LinkifiedText text={app.tagline || app.description || "App"} />
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            {tab === "books" ? (
              <div id="profile-panel-books" role="tabpanel" aria-labelledby="profile-tab-books" className="mt-5">
                {books.length === 0 ? (
                  <section className="card p-8 text-center">
                    <h2 className="text-lg font-bold">No books yet</h2>
                    <p className="mt-1 text-sm text-[var(--silver)]">Published books will appear here.</p>
                    <Link href="/ebooku" className="mt-4 inline-flex rounded-full bg-white px-5 py-2.5 text-[13px] font-bold text-zinc-950">
                      Open Ebooku
                    </Link>
                  </section>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-3">
                    {books.map((book) => (
                      <Link key={book.id} href="/ebooku" className="card overflow-hidden p-3">
                        {book.cover_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={book.cover_url} alt={book.title} className="h-36 w-full rounded-2xl object-cover" />
                        ) : (
                          <div className="flex h-36 flex-col justify-between rounded-2xl bg-gradient-to-br from-[#2a2a30] to-[#0c0c0e] p-3">
                            <span className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">Ebooku</span>
                            <span className="text-[16px] font-bold leading-tight">{book.title}</span>
                          </div>
                        )}
                        <p className="mt-2 truncate text-[14px] font-bold">{book.title}</p>
                        <div className="mt-1 flex items-center gap-1 text-[12px] font-semibold text-[var(--silver)]">
                          <Star size={13} className="fill-white text-white" aria-hidden />
                          {book.rating_avg != null ? book.rating_avg.toFixed(1) : "New"}
                          <span className="ml-auto font-bold">
                            {book.price_cents === 0 ? "Free" : `$${(book.price_cents / 100).toFixed(2)}`}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            <section className="card mt-5 p-5" aria-label="Your groups">
              <h2 className="text-[15px] font-bold tracking-tight">Groups</h2>
              {groups.length === 0 ? (
                <p className="mt-2 text-[13px] text-[var(--silver)]">You are not in any groups yet.</p>
              ) : (
                <ul className="mt-3 flex flex-col gap-2">
                  {groups.map((group) => (
                    <li key={group.slug}>
                      <Link href={`/groups/${group.slug}`} className="flex items-center gap-2 text-[13px] font-semibold text-zinc-100 hover:underline">
                        <Users size={14} aria-hidden /> {group.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <div className="mt-5 flex flex-col gap-4 xl:hidden">{rightRail}</div>
          </main>

          <aside
            aria-label="Your web"
            className={`hidden shrink-0 xl:block xl:h-full xl:min-h-0 xl:overflow-y-auto xl:overscroll-contain xl:py-5 xl:pr-1 ${expanded ? "xl:w-[308px]" : "xl:w-[336px]"}`}
          >
            <div className="flex flex-col gap-5">{rightRail}</div>
          </aside>
        </div>
      </div>

      <ProfileMobileDrawer
        open={drawer}
        onClose={() => setDrawer(false)}
        active="profile"
        badges={badges}
        ownAvatar={viewer.avatarUrl}
        ownName={viewer.name}
        onNavigate={(section) => {
          setDrawer(false);
          onNavigate(section);
        }}
        onOpenSheet={(kind: ProfileSheetKind) => {
          setDrawer(false);
          if (kind === "account") setSheet("account");
          else if (kind === "uploadApp") onNavigate("apps");
        }}
      />

      {sheet === "editProfile" ? (
        <EditProfileSheet
          initial={ownProfile}
          onClose={() => setSheet(null)}
          onSave={saveProfile}
        />
      ) : null}

      {sheet === "account" ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setSheet(null)} role="presentation">
          <div role="dialog" aria-modal="true" aria-label="Account" onClick={(event) => event.stopPropagation()} className="w-full max-w-sm rounded-3xl border border-[var(--line)] bg-[var(--surface-2)] p-4">
            <AccountActionsInline
              current={currentAccount}
              accounts={accountOptions}
              onDone={() => setSheet(null)}
            />
          </div>
        </div>
      ) : null}

      {toast ? (
        <div role="status" aria-live="polite" className="toast-in fixed bottom-6 left-1/2 z-[90] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full bg-white px-5 py-3 text-center text-[14px] font-bold text-zinc-950 shadow-2xl">
          {toast}
        </div>
      ) : null}
    </div>
  );
}

export default ProfilePage;
