"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BarChart3,
  Camera,
  LogOut,
  Menu,
  MoreHorizontal,
  Plus,
  Settings as GearIcon,
  Star,
  UserRound,
} from "lucide-react";
import { AnchoredMenu } from "@/components/ui/anchored-menu";
import { LinkifiedText } from "@/components/ui/linkified-text";
import {
  omitSeenSections,
  useSeenSidebarSections,
} from "@/components/shell/sidebar-seen";
import EditProfileSheet from "./EditProfileSheet";
import HoneycombBackdrop from "./HoneycombBackdrop";
import MemberProfileView from "./MemberProfileView";
import NetworkSheet from "./NetworkSheet";
import PostCard from "./PostCard";
import ProfileBanner from "./ProfileBanner";
import ProfileRightRail from "./ProfileRightRail";
import {
  ProfileDesktopSidebar,
  ProfileMobileDrawer,
} from "./ProfileSidebar";
import SuggestedNetworkCard from "./SuggestedNetworkCard";
import {
  Avatar,
  OctIcon,
  ProfileMenuItem,
  ProfileTabs,
  WebGraphic,
  type ProfileTab,
} from "./profileShared";
import {
  PROFILE_DEFAULTS,
  PROFILE_LOGO,
  PROFILE_OWN_AVATAR,
  PROFILE_SETTINGS,
  PROFILE_SIDEBAR_BADGES,
  OWN_POST_SEEDS,
  memberProfiles,
  myApps,
  myBooks,
  suggested,
  type Book,
  type CommunityApp,
  type OwnPost,
  type OwnProfile,
  type Person,
  type ProfilePersonDetail,
  type ProfileSection,
  type ProfileSheetKind,
} from "./profileData";

export type {
  Book,
  CommunityApp,
  OwnProfile,
  Person,
  ProfilePersonDetail,
  ProfileSection,
  ProfileSheetKind,
};

export type ProfilePageProps = {
  onNavigate?: (section: ProfileSection) => void;
  onOpenSheet?: (kind: ProfileSheetKind) => void;
  onOpenApp?: (app: CommunityApp) => void;
  onOpenBook?: (book: Book) => void;
  onOpenProfile?: (person: ProfilePersonDetail) => void;
  onMessagePerson?: (personId: string) => void;
  onBack?: () => void;
  /** Optional label for the own-profile back button (defaults to "Back"). */
  backLabel?: string;
  /** Signed-in member id for per-user sidebar badge state. */
  userId?: string;
};

export function ProfilePage(props: ProfilePageProps) {
  const {
    onNavigate,
    onOpenSheet,
    onOpenApp,
    onOpenBook,
    onOpenProfile,
    onMessagePerson,
    onBack,
    backLabel,
    userId,
  } = props;

  // Slim rail by default; the logo expands/collapses it.
  const [expanded, setExpanded] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [tab, setTab] = useState<ProfileTab>("posts");
  const [member, setMember] = useState<Person | null>(null);
  const [sheet, setSheet] = useState<null | "editProfile" | "network">(null);
  const [menu, setMenu] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [networked, setNetworked] = useState<Set<string>>(
    () => new Set(["maya", "kian"])
  );
  const [profile, setProfile] = useState<OwnProfile>(() => ({
    ...PROFILE_DEFAULTS,
  }));
  const [clipRight, setClipRight] = useState(0);
  const seenSections = useSeenSidebarSections(userId);
  const sidebarBadges = omitSeenSections(PROFILE_SIDEBAR_BADGES, seenSections);

  const toastTimer = useRef<number | undefined>(undefined);
  const sidebarRef = useRef<HTMLElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);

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
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenu(false);
        setSheet(null);
        setDrawer(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Sidebar-only honeycomb clipping: expanded clips at the sidebar right edge,
  // slim clips before the middle column begins. Follows the width transition
  // frame by frame so it settles cleanly with no layout shift.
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
  }, [expanded]);

  const toggleNetwork = (person: Person) => {
    const removing = networked.has(person.id);
    setNetworked((previous) => {
      const next = new Set(previous);
      if (removing) next.delete(person.id);
      else next.add(person.id);
      return next;
    });
    showToast(
      removing
        ? `${person.name} removed from your network`
        : `${person.name} added to your network`
    );
  };

  const openMember = (person: Person) => {
    setMember(person);
    setTab("posts");
    setMenu(false);
    setDrawer(false);
    onOpenProfile?.({
      name: person.name,
      handle: person.handle,
      avatar: person.avatar,
      note: person.note,
    });
  };

  const handleNavigate = (section: ProfileSection) => {
    setMenu(false);
    setDrawer(false);
    if (section === "profile") setMember(null);
    onNavigate?.(section);
  };

  const openSheet = (kind: ProfileSheetKind) => {
    setMenu(false);
    setDrawer(false);
    if (kind === "signout") {
      onOpenSheet?.(kind);
      return;
    }
    if (kind === "editProfile" || kind === "network") {
      // EditProfileSheet and NetworkSheet are kept local to this section.
      setSheet(kind);
      return;
    }
    onOpenSheet?.(kind);
  };

  const ownPosts: OwnPost[] = OWN_POST_SEEDS.map((post) => ({
    ...post,
    name: profile.displayName,
    handle: profile.handle,
    avatar: PROFILE_OWN_AVATAR,
  }));

  const openOwnProfile = () => {
    onOpenProfile?.({
      name: profile.displayName,
      handle: profile.handle,
      avatar: PROFILE_OWN_AVATAR,
      note: profile.category,
    });
  };

  const mp = member ? memberProfiles[member.id] : null;
  const rightRail = (includeSuggested: boolean) => (
    <ProfileRightRail
      includeSuggested={includeSuggested}
      networked={networked}
      onToggleNetwork={toggleNetwork}
      onOpenMember={openMember}
      onMessagePerson={onMessagePerson}
      onOpenNetwork={() => setSheet("network")}
      showToast={showToast}
    />
  );

  return (
    <div
      data-safe-area-inset-root
      onDragStart={(event) => event.preventDefault()}
      className="profile-shell relative h-[100dvh] overflow-hidden bg-[var(--bg)] text-[var(--text)]"
      style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
    >
      {/* Sidebar-only honeycomb: no right-side clusters or gutter pattern. */}
      {expanded ? (
        <HoneycombBackdrop variant="expanded" clipRight={clipRight} />
      ) : (
        <HoneycombBackdrop variant="slim" clipRight={clipRight} />
      )}

      <div
        className={`relative z-10 mx-auto flex h-full min-h-0 w-full flex-col px-3 transition-[max-width] duration-300 sm:px-5 lg:flex-row lg:gap-6 ${
          expanded ? "max-w-[1460px]" : "max-w-[1580px]"
        }`}
      >
        <ProfileDesktopSidebar
          asideRef={sidebarRef}
          expanded={expanded}
          onToggleExpanded={() => setExpanded((value) => !value)}
          active="profile"
          badges={sidebarBadges}
          onNavigate={handleNavigate}
          onOpenSheet={openSheet}
          onRequestCloseMenus={() => setMenu(false)}
        />

        <div
          ref={innerRef}
          className="flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain lg:overflow-hidden xl:flex-row xl:gap-6"
        >
          <main
            ref={mainRef}
            className={`mx-auto w-full min-w-0 shrink-0 pb-10 pt-4 transition-[max-width] duration-300 lg:h-full lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:py-5 lg:pr-1 ${
              expanded ? "max-w-[980px]" : "max-w-[940px]"
            }`}
          >
            <div className="sticky top-0 z-40 mb-4 rounded-b-[20px] bg-black/80 px-1 pb-2 pt-1 backdrop-blur-xl lg:hidden">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Open menu"
                  onClick={() => setDrawer(true)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-3)] text-zinc-100 transition hover:bg-zinc-700"
                >
                  <Menu size={19} aria-hidden="true" />
                </button>
                {/* Local reference logo asset; not a fit for next/image. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={PROFILE_LOGO}
                  alt="De'System"
                  draggable={false}
                  className="h-9 w-9 rounded-lg object-cover mix-blend-screen"
                />
                <span className="text-[15px] font-bold tracking-tight">
                  Profile
                </span>
              </div>
            </div>

            {!member ? (
              <>
                <div className="mb-3 flex flex-wrap items-center gap-2 px-1">
                  {onBack ? (
                    <button
                      type="button"
                      onClick={onBack}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--surface-3)] px-4 text-[13px] font-bold transition hover:bg-zinc-700"
                    >
                      <ArrowLeft size={15} aria-hidden="true" />{" "}
                      {backLabel ?? "Back"}
                    </button>
                  ) : null}
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-3)] px-3 py-1 text-[12px] font-bold">
                    <UserRound size={13} aria-hidden="true" /> Your profile
                  </span>
                </div>

                <section className="relative" aria-label="Your profile">
                  <ProfileBanner>
                    <button
                      type="button"
                      aria-label="Change banner"
                      title="Change banner"
                      onClick={() =>
                        showToast("Photo uploads are not available yet")
                      }
                      className="absolute bottom-4 right-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/40 bg-black/70 text-white shadow-lg transition hover:bg-black"
                    >
                      <Camera size={18} aria-hidden="true" />
                    </button>
                  </ProfileBanner>

                  <div className="relative z-10 px-2 pb-2 sm:px-4">
                    <div className="-mt-12 flex items-end gap-3 sm:-mt-14">
                      <span className="relative inline-block shrink-0">
                        <Avatar
                          name={profile.displayName}
                          src={PROFILE_OWN_AVATAR}
                          size={104}
                        />
                        <button
                          type="button"
                          aria-label="Change profile picture"
                          title="Change profile picture"
                          onClick={() =>
                            showToast("Photo uploads are not available yet")
                          }
                          className="absolute -bottom-1 -right-1 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/50 bg-black text-white shadow-lg transition hover:bg-zinc-900"
                        >
                          <Camera size={16} aria-hidden="true" />
                        </button>
                      </span>

                      <div className="relative ml-auto pb-1">
                        <button
                          type="button"
                          aria-label="More profile actions"
                          aria-expanded={menu}
                          aria-haspopup="menu"
                          onClick={() => setMenu((value) => !value)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-3)] text-zinc-200 transition hover:bg-zinc-700"
                        >
                          <MoreHorizontal size={19} aria-hidden="true" />
                        </button>
                        {menu ? (
                          <AnchoredMenu
                            label="Profile actions"
                            className="right-0 top-[calc(100%+6px)] w-52"
                            innerClassName="rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] p-1.5 shadow-2xl"
                            onClose={() => setMenu(false)}
                          >
                            <ProfileMenuItem
                              label="Edit profile"
                              icon={<UserRound size={16} />}
                              onClick={() => {
                                setMenu(false);
                                setSheet("editProfile");
                              }}
                            />
                            <ProfileMenuItem
                              label="Settings"
                              icon={<GearIcon size={16} />}
                              onClick={() => {
                                setMenu(false);
                                handleNavigate("settings");
                              }}
                            />
                            <div className="mx-2 my-1.5 border-t border-[var(--line)]" />
                            <ProfileMenuItem
                              label="Sign out"
                              icon={<LogOut size={16} />}
                              danger
                              onClick={() => {
                                setMenu(false);
                                openSheet("signout");
                              }}
                            />
                          </AnchoredMenu>
                        ) : null}
                      </div>
                    </div>

                    <h1 className="mt-3 text-[32px] font-bold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-[38px]">
                      {profile.displayName}
                    </h1>
                    <p className="mt-1 text-[15px] text-[var(--muted)]">
                      {profile.handle}
                    </p>
                    <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-[var(--surface-3)] px-3 py-1 text-[13px] font-semibold">
                      {profile.category}
                    </p>
                    <p className="mt-4 max-w-[520px] text-[15px] leading-relaxed text-zinc-200 [overflow-wrap:anywhere]">
                      <LinkifiedText text={profile.bio} />
                    </p>

                    <div className="mt-5 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setSheet("editProfile")}
                        className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-[15px] font-bold text-zinc-950 transition hover:bg-zinc-200"
                      >
                        Edit profile
                      </button>
                      <button
                        type="button"
                        onClick={() => handleNavigate("dashboard")}
                        aria-label="Dashboard"
                        className="spin-hover inline-flex h-11 items-center gap-2 rounded-full bg-[var(--surface-3)] px-3 transition hover:bg-zinc-700 sm:px-4"
                      >
                        <OctIcon size={28}>
                          <BarChart3 size={15} aria-hidden="true" />
                        </OctIcon>
                        <span className="hidden text-[14px] font-bold sm:inline">
                          Dashboard
                        </span>
                      </button>
                      {PROFILE_SETTINGS.showNetworkingCount ? (
                        <button
                          type="button"
                          onClick={() => setSheet("network")}
                          aria-label="Networking"
                          className="inline-flex items-center gap-2 rounded-full bg-[var(--surface-3)] py-2.5 pl-3 pr-4 text-[14px] font-bold transition hover:bg-zinc-700"
                        >
                          <WebGraphic size={26} />
                          <span className="font-semibold text-[var(--silver)]">
                            Networking
                          </span>
                        </button>
                      ) : null}
                    </div>

                    <div
                      className="mt-6 flex flex-wrap items-baseline gap-x-8 gap-y-3 border-y border-[var(--line)] py-4"
                      aria-label="Profile stats"
                    >
                      <button
                        type="button"
                        onClick={() => setSheet("network")}
                        className="text-left text-[15px] font-bold tracking-tight transition hover:text-white"
                      >
                        Networking
                      </button>
                      <button
                        type="button"
                        onClick={() => showToast("986 networked with you")}
                        className="text-left text-[15px] font-bold tracking-tight transition hover:text-white"
                      >
                        Networked{" "}
                        <span className="ml-1 text-[13px] font-semibold text-[var(--muted)]">
                          986
                        </span>
                      </button>
                    </div>
                  </div>
                </section>

                <ProfileTabs
                  tab={tab}
                  onTabChange={setTab}
                  postsCount="124"
                />

                {tab === "posts" ? (
                  <div
                    id="profile-panel-posts"
                    role="tabpanel"
                    aria-labelledby="profile-tab-posts"
                    className="mt-5 flex flex-col gap-5"
                  >
                    {ownPosts.map((post) => (
                      <PostCard
                        key={post.id}
                        post={post}
                        showToast={showToast}
                        onOpenProfile={() => openOwnProfile()}
                      />
                    ))}
                  </div>
                ) : null}

                {tab === "apps" ? (
                  <div
                    id="profile-panel-apps"
                    role="tabpanel"
                    aria-labelledby="profile-tab-apps"
                    className="mt-5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onOpenSheet?.("uploadApp");
                        onNavigate?.("apps");
                      }}
                      className="spin-hover flex w-full items-center justify-center gap-3 rounded-[20px] border border-dashed border-[var(--line-strong)] bg-black/30 px-5 py-5 text-[15px] font-bold transition hover:border-zinc-300"
                    >
                      <OctIcon size={40}>
                        <Plus size={19} aria-hidden="true" />
                      </OctIcon>{" "}
                      Upload an app
                    </button>
                    {myApps.length === 0 ? (
                      <p className="py-8 text-center text-[14px] text-[var(--silver)]">
                        No apps uploaded yet. Upload your first app to the
                        community shelf.
                      </p>
                    ) : (
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        {myApps.map((app) => (
                          <button
                            key={app.id}
                            type="button"
                            onClick={() => onOpenApp?.(app)}
                            className="card p-4 text-left"
                          >
                            <p className="font-bold">{app.name}</p>
                            <p className="mt-1 text-[13px] text-[var(--muted)]">
                              <LinkifiedText text={app.desc} />
                            </p>
                          </button>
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
                    className="mt-5"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        showToast("Book uploads are not available yet")
                      }
                      className="spin-hover flex w-full items-center justify-center gap-3 rounded-[20px] border border-dashed border-[var(--line-strong)] bg-black/30 px-5 py-5 text-[15px] font-bold transition hover:border-zinc-300"
                    >
                      <OctIcon size={40}>
                        <Plus size={19} aria-hidden="true" />
                      </OctIcon>{" "}
                      Upload a book to Ebooku
                    </button>
                    <div className="mt-4 grid gap-3 sm:grid-cols-3">
                      {myBooks.map((book) => (
                        <article key={book.id} className="card p-3">
                          <div
                            className="flex h-36 flex-col justify-between rounded-2xl p-3"
                            style={{ background: book.cover }}
                          >
                            <span className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
                              Ebooku
                            </span>
                            <span className="text-[16px] font-bold leading-tight">
                              {book.title}
                            </span>
                          </div>
                          <div className="mt-3 flex items-center gap-1 text-[13px] font-semibold">
                            <Star
                              size={14}
                              className="fill-white text-white"
                              aria-hidden="true"
                            />{" "}
                            {book.rating.toFixed(1)}
                            <span className="ml-auto font-bold">
                              {book.price}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenBook?.(book)}
                            className="mt-2.5 w-full rounded-full bg-[var(--surface-3)] py-2 text-[13px] font-bold transition hover:bg-zinc-700"
                          >
                            Summary
                          </button>
                        </article>
                      ))}
                    </div>
                  </div>
                ) : null}

                <SuggestedNetworkCard
                  className="mt-5"
                  people={suggested}
                  networked={networked}
                  onToggleNetwork={toggleNetwork}
                  onOpenMember={openMember}
                  onMessagePerson={onMessagePerson}
                />
              </>
            ) : mp && member ? (
              <MemberProfileView
                member={member}
                profile={mp}
                networked={networked.has(member.id)}
                tab={tab}
                onTabChange={setTab}
                onToggleNetwork={toggleNetwork}
                onMessagePerson={onMessagePerson}
                onBack={() => {
                  setMember(null);
                  setTab("posts");
                }}
                showToast={showToast}
                onOpenProfile={onOpenProfile}
              />
            ) : null}

            {/* Right-rail sections stack below the profile below xl. */}
            <div className="mt-5 flex flex-col gap-5 xl:hidden">
              {rightRail(member !== null)}
            </div>
          </main>

          <aside
            aria-label="Your web"
            className={`hidden shrink-0 xl:block xl:h-full xl:min-h-0 xl:overflow-y-auto xl:overscroll-contain xl:py-5 xl:pr-1 ${
              expanded ? "xl:w-[308px]" : "xl:w-[336px]"
            }`}
          >
            <div className="flex flex-col gap-5">{rightRail(true)}</div>
          </aside>
        </div>
      </div>

      <ProfileMobileDrawer
        open={drawer}
        onClose={() => setDrawer(false)}
        active="profile"
        badges={sidebarBadges}
        onNavigate={handleNavigate}
        onOpenSheet={openSheet}
      />

      {sheet === "editProfile" ? (
        <EditProfileSheet
          initial={profile}
          onClose={() => setSheet(null)}
          onSave={(next) => {
            setProfile(next);
            setSheet(null);
            showToast("Profile updated");
          }}
        />
      ) : null}

      {sheet === "network" ? (
        <NetworkSheet
          networked={networked}
          onToggleNetwork={toggleNetwork}
          onClose={() => setSheet(null)}
        />
      ) : null}

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="toast-in fixed bottom-6 left-1/2 z-[90] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full bg-white px-5 py-3 text-center text-[14px] font-bold text-zinc-950 shadow-2xl"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}

export default ProfilePage;
