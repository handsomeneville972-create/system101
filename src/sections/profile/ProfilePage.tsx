"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  LayoutGrid,
  Settings as GearIcon,
  Star,
  Users,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { LinkifiedText } from "@/components/ui/linkified-text";
import { updateOwnProfile } from "@/lib/actions/profile";
import {
  replyToHomePost,
  toggleHomePostLike,
  toggleHomePostSave,
} from "@/lib/actions/home-posts";
import { useIsMobile } from "@/components/calls/use-is-mobile";
import { MobileOwnProfile } from "@/components/profile/mobile/MobileOwnProfile";
import type { AppListItem } from "@/lib/data/apps";
import type { EbookListItem } from "@/lib/data/ebooks";
import type { ProfileGroup } from "@/lib/data/profiles";
import type { NetworkPerson } from "@/lib/data/network";
import type { HomePost, ProfilePost } from "@/lib/home-feed";
import { parseGenderDisplay, type GenderDisplay } from "@/lib/gender";
import EditProfileSheet from "./EditProfileSheet";
import ProfileBanner from "./ProfileBanner";
import { PostCard } from "@/sections/home/PostCard";
import {
  BANNER_UPLOAD_HINT,
  ProfileMediaInput,
  useProfileMedia,
} from "@/components/profile/profile-media";
import type { OwnProfile } from "./profileData";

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
  genderDisplay?: GenderDisplay;
};

export type ProfilePageProps = {
  viewer: ProfileViewer;
  posts: ProfilePost[];
  apps: AppListItem[];
  books: EbookListItem[];
  groups: ProfileGroup[];
  networkingCount?: number;
  myNetworkCount?: number;
  networkConnections?: NetworkPerson[];
  networkingPeople?: NetworkPerson[];
};

export function ProfilePage({
  viewer,
  posts: initialPosts,
  apps,
  books,
  groups,
  networkingCount = 0,
  myNetworkCount = 0,
  networkConnections = [],
  networkingPeople = [],
}: ProfilePageProps) {
  const router = useRouter();
  const isMobile = useIsMobile();
  const [tab, setTab] = useState<"posts" | "apps" | "books">("posts");
  const [sheet, setSheet] = useState<"editProfile" | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [posts, setPosts] = useState<ProfilePost[]>(initialPosts);
  const toastTimer = useRef<number | undefined>(undefined);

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
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSheet(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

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

  if (isMobile) {
    return (
      <MobileOwnProfile
        viewer={{
          id: viewer.id,
          name: viewer.name,
          username: viewer.username,
          avatarUrl: viewer.avatarUrl,
          bannerUrl: viewer.bannerUrl,
          bio: viewer.bio,
          category: viewer.category,
          genderDisplay: parseGenderDisplay(viewer.genderDisplay),
        }}
        posts={posts}
        apps={apps}
        books={books}
        groups={groups}
        networkingCount={networkingCount}
        myNetworkCount={myNetworkCount}
        networkConnections={networkConnections}
        networkingPeople={networkingPeople}
      />
    );
  }

  return (
    <div className="min-h-screen w-full">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-neutral-800 bg-black/85 px-4 py-3 backdrop-blur-xl">
        <h1 className="text-xl font-bold tracking-tight">Profile</h1>
        <button
          type="button"
          onClick={() => setSheet("editProfile")}
          className="rounded-full bg-white px-4 py-2 text-[12px] font-bold text-zinc-950 transition hover:bg-zinc-200"
        >
          Edit profile
        </button>
      </header>

      <div className="flex flex-col gap-4 p-3 sm:p-4">
        <section className="card overflow-hidden" aria-label="Your profile">
          <ProfileBanner imageUrl={viewer.bannerUrl}>
            <button
              type="button"
              aria-label="Change banner"
              title={`Change banner \u2014 ${BANNER_UPLOAD_HINT}`}
              disabled={bannerMedia.busy}
              onClick={bannerMedia.openPicker}
              className="absolute bottom-3 right-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/40 bg-black/70 text-white shadow-lg transition hover:bg-black disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <Camera size={18} aria-hidden="true" />
            </button>
          </ProfileBanner>
          <ProfileMediaInput
            kind="banner"
            inputRef={bannerMedia.inputRef}
            onChange={bannerMedia.handleInput}
          />
          <ProfileMediaInput
            kind="avatar"
            inputRef={avatarMedia.inputRef}
            onChange={avatarMedia.handleInput}
          />
          <p className="px-4 pt-2.5 text-[11px] leading-snug text-zinc-500">
            Banner: {BANNER_UPLOAD_HINT}
          </p>

          <div className="relative z-10 px-4 pb-4">
            <div className="-mt-10 flex flex-wrap items-end gap-3 sm:-mt-12">
              <span className="relative inline-block shrink-0">
                <Avatar
                  src={viewer.avatarUrl}
                  name={viewer.name}
                  alt={viewer.name}
                  size={96}
                />
                <button
                  type="button"
                  aria-label="Change profile picture"
                  title="Change profile picture (JPG, PNG or WebP, max 2MB)"
                  disabled={avatarMedia.busy}
                  onClick={avatarMedia.openPicker}
                  className="absolute -bottom-1 -right-1 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/50 bg-black text-white shadow-lg transition hover:bg-zinc-900 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                >
                  <Camera size={15} aria-hidden="true" />
                </button>
              </span>
              <div className="relative ml-auto flex flex-wrap items-center justify-end gap-2 pb-1">
                {viewer.avatarUrl ? (
                  <button
                    type="button"
                    onClick={() => void avatarMedia.remove()}
                    disabled={avatarMedia.busy}
                    className="rounded-full bg-[var(--surface-3)] px-3 py-2 text-[12px] font-bold text-[var(--silver)] hover:bg-zinc-700 disabled:opacity-50"
                  >
                    Remove picture
                  </button>
                ) : null}
                {viewer.bannerUrl ? (
                  <button
                    type="button"
                    onClick={() => void bannerMedia.remove()}
                    disabled={bannerMedia.busy}
                    className="rounded-full bg-[var(--surface-3)] px-3 py-2 text-[12px] font-bold text-[var(--silver)] hover:bg-zinc-700 disabled:opacity-50"
                  >
                    Remove banner
                  </button>
                ) : null}
                <Link
                  href="/settings"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-3)] px-3.5 py-2 text-[12px] font-bold text-zinc-100 transition hover:bg-zinc-700"
                >
                  <GearIcon size={14} aria-hidden /> Settings
                </Link>
              </div>
            </div>

            <h1 className="mt-3 text-[28px] font-bold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-[34px]">
              {viewer.name}
            </h1>
            <p className="mt-1 text-[14px] text-[var(--muted)]">{viewer.handle}</p>
            <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-[var(--surface-3)] px-3 py-1 text-[12px] font-semibold">
              {viewer.category}
            </p>
            {viewer.bio ? (
              <p className="mt-3 max-w-[560px] text-[14px] leading-relaxed text-zinc-200 [overflow-wrap:anywhere]">
                <LinkifiedText text={viewer.bio} />
              </p>
            ) : null}

            <div
              className="mt-5 hidden flex-wrap items-baseline gap-x-8 gap-y-3 border-t border-[var(--line)] pt-4 md:flex"
              aria-label="Profile stats"
            >
              <span className="text-[14px] font-bold">
                Posts{" "}
                <span className="ml-1 text-[13px] font-semibold text-[var(--muted)]">
                  {posts.length}
                </span>
              </span>
              <span className="text-[14px] font-bold">
                Groups{" "}
                <span className="ml-1 text-[13px] font-semibold text-[var(--muted)]">
                  {groups.length}
                </span>
              </span>
            </div>
            <div
              className="mt-5 flex flex-wrap items-baseline gap-x-8 gap-y-3 border-t border-[var(--line)] pt-4 md:hidden"
              aria-label="Profile stats"
            >
              <span className="text-[14px] font-bold">
                Networking{" "}
                <span className="ml-1 text-[13px] font-semibold text-[var(--muted)]">
                  {networkingCount}
                </span>
              </span>
              <span className="text-[14px] font-bold">
                My Network{" "}
                <span className="ml-1 text-[13px] font-semibold text-[var(--muted)]">
                  {myNetworkCount}
                </span>
              </span>
            </div>
          </div>
        </section>

        <div
          className="flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Profile sections"
        >
          {(
            [
              ["posts", "Posts", posts.length],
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
                tab === value
                  ? "bg-white text-zinc-950"
                  : "bg-[var(--surface-3)] text-zinc-200 hover:bg-zinc-700"
              }`}
            >
              {label} <span className="ml-1 opacity-70">{count}</span>
            </button>
          ))}
        </div>

        {tab === "posts" ? (
          <div
            id="profile-panel-posts"
            role="tabpanel"
            aria-labelledby="profile-tab-posts"
            className="flex flex-col gap-4"
          >
            {mappedPosts.length === 0 ? (
              <section className="card p-8 text-center">
                <h2 className="text-lg font-bold">No posts yet</h2>
                <p className="mt-1 text-sm text-[var(--silver)]">
                  Share something from the Home feed.
                </p>
                <Link
                  href="/home"
                  className="mt-4 inline-flex rounded-full bg-white px-5 py-2.5 text-[13px] font-bold text-zinc-950"
                >
                  Go to Home
                </Link>
              </section>
            ) : (
              mappedPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  showToast={showToast}
                  onOpenProfile={() => router.push("/profile")}
                  onLike={async (item, liked) => {
                    const result = await toggleHomePostLike(item.id, liked);
                    if (!result.ok)
                      showToast(result.error ?? "Could not update that like.");
                  }}
                  onSave={async (item, saved) => {
                    const result = await toggleHomePostSave(item.id, saved);
                    if (!result.ok)
                      showToast(result.error ?? "Could not update that bookmark.");
                    else
                      showToast(
                        saved ? "Saved to bookmarks" : "Removed from bookmarks",
                      );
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
                    const { deleteHomePost } = await import(
                      "@/lib/actions/home-posts"
                    );
                    const result = await deleteHomePost(item.id);
                    if (!result.ok) {
                      showToast(result.error ?? "Could not delete that post.");
                      return;
                    }
                    setPosts((previous) =>
                      previous.filter((entry) => entry.id !== item.id),
                    );
                    showToast("Post deleted");
                  }}
                  onRefresh={() => router.refresh()}
                />
              ))
            )}
          </div>
        ) : null}

        {tab === "apps" ? (
          <div
            id="profile-panel-apps"
            role="tabpanel"
            aria-labelledby="profile-tab-apps"
          >
            {apps.length === 0 ? (
              <section className="card p-8 text-center">
                <h2 className="text-lg font-bold">No apps yet</h2>
                <p className="mt-1 text-sm text-[var(--silver)]">
                  Upload your first app from the Apps page.
                </p>
                <Link
                  href="/apps/publish"
                  className="mt-4 inline-flex rounded-full bg-white px-5 py-2.5 text-[13px] font-bold text-zinc-950"
                >
                  Upload an app
                </Link>
              </section>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {apps.map((app) => (
                  <Link
                    key={app.id}
                    href="/apps"
                    className="card p-4 text-left transition hover:border-[var(--line-strong)]"
                  >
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
          <div
            id="profile-panel-books"
            role="tabpanel"
            aria-labelledby="profile-tab-books"
          >
            {books.length === 0 ? (
              <section className="card p-8 text-center">
                <h2 className="text-lg font-bold">No books yet</h2>
                <p className="mt-1 text-sm text-[var(--silver)]">
                  Published books will appear here.
                </p>
                <Link
                  href="/ebooku"
                  className="mt-4 inline-flex rounded-full bg-white px-5 py-2.5 text-[13px] font-bold text-zinc-950"
                >
                  Open Shelf
                </Link>
              </section>
            ) : (
              <div className="grid gap-3 sm:grid-cols-3">
                {books.map((book) => (
                  <Link
                    key={book.id}
                    href="/ebooku"
                    className="card overflow-hidden p-3"
                  >
                    {book.cover_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={book.cover_url}
                        alt={book.title}
                        className="h-36 w-full rounded-2xl object-cover"
                      />
                    ) : (
                      <div className="flex h-36 flex-col justify-between rounded-2xl bg-gradient-to-br from-[#2a2a30] to-[#0c0c0e] p-3">
                        <span className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
                          Shelf
                        </span>
                        <span className="text-[16px] font-bold leading-tight">
                          {book.title}
                        </span>
                      </div>
                    )}
                    <p className="mt-2 truncate text-[14px] font-bold">
                      {book.title}
                    </p>
                    <div className="mt-1 flex items-center gap-1 text-[12px] font-semibold text-[var(--silver)]">
                      <Star
                        size={13}
                        className="fill-white text-white"
                        aria-hidden
                      />
                      {book.rating_avg != null
                        ? book.rating_avg.toFixed(1)
                        : "New"}
                      <span className="ml-auto font-bold">
                        {book.price_cents === 0
                          ? "Free"
                          : `$${(book.price_cents / 100).toFixed(2)}`}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        ) : null}

        <section className="card p-4 sm:p-5" aria-label="Your groups">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-bold tracking-tight">Groups</h2>
            <Link
              href="/groups"
              className="text-[12px] font-semibold text-[var(--muted)] hover:text-white"
            >
              Open Group Chat
            </Link>
          </div>
          {groups.length === 0 ? (
            <p className="mt-2 text-[13px] text-[var(--silver)]">
              You are not in any groups yet.
            </p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {groups.map((group) => (
                <li key={group.slug}>
                  <Link
                    href={`/groups/${group.slug}`}
                    className="flex items-center gap-2 text-[13px] font-semibold text-zinc-100 hover:underline"
                  >
                    <Users size={14} aria-hidden /> {group.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {sheet === "editProfile" ? (
        <EditProfileSheet
          initial={ownProfile}
          onClose={() => setSheet(null)}
          onSave={saveProfile}
        />
      ) : null}

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="toast-in fixed bottom-24 left-1/2 z-[90] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full bg-white px-5 py-3 text-center text-[14px] font-bold text-zinc-950 shadow-2xl md:bottom-6"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}

export default ProfilePage;
