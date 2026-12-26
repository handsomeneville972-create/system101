import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BarChart3, BookOpen, LayoutGrid, Users } from "lucide-react";
import { EbookCard } from "@/components/ebooku/EbookCard";
import { NetworkButton } from "@/components/findem/network-button";
import { PostMediaGrid } from "@/components/media/PostMediaGrid";
import { LinkifiedText } from "@/components/ui/linkified-text";
import { MessageButton } from "@/components/network/message-button";
import { Avatar } from "@/components/ui/avatar";
import { ShareButton } from "@/components/ui/share-button";
import type { PublicProfile } from "@/lib/data/profiles";
import type { ProfilePost } from "@/lib/home-feed";
import { profilePath } from "@/lib/urls";
import { cn } from "@/lib/cn";

export function profileName(profile: { display_name: string | null; username: string }) {
  return profile.display_name ?? (profile.username ? `@${profile.username}` : "Member");
}

/** Honeycomb motif from the export's profile banner. */
function Honeycomb({ className = "" }: { className?: string }) {
  return (
    <div className={cn("honeycomb pointer-events-none absolute", className)} aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <span
          key={i}
          className="oct absolute border border-white/10 bg-white/[0.025]"
          style={{
            width: 54,
            height: 54,
            left: ((i % 4) * 46) + (((Math.floor(i / 4) % 2) * 23) as number),
            top: Math.floor(i / 4) * 42,
            opacity: 1 - i * 0.07,
          }}
        />
      ))}
    </div>
  );
}

/** Two silver spider webs drawn over the banner. */
function BannerWeb({ overImage = false }: { overImage?: boolean }) {
  const web = (cx: number, cy: number, maxR: number, key: string) => {
    const spokes = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);
    const pt = (r: number, a: number) => `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
    return (
      <g key={key}>
        {[1, 0.78, 0.56, 0.36, 0.18].map((f) => (
          <polygon
            key={f}
            points={spokes.map((a) => pt(maxR * f, a)).join(" ")}
            fill="none"
            stroke="rgba(232,232,238,.6)"
            strokeWidth="1.3"
          />
        ))}
        {spokes.map((a, i) => (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={cx + maxR * Math.cos(a)}
            y2={cy + maxR * Math.sin(a)}
            stroke="rgba(232,232,238,.55)"
            strokeWidth="1.2"
          />
        ))}
        <circle cx={cx} cy={cy} r="3" fill="rgba(244,244,246,.8)" />
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 800 280"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ opacity: overImage ? 0.3 : 0.5 }}
    >
      {web(712, -24, 300, "main")}
      {web(52, 306, 170, "corner")}
    </svg>
  );
}

/** Banner: charcoal gradient, honeycomb plates, silver webs, faded bottom. */
function ProfileBanner({
  imageUrl,
  children,
  className = "h-[200px] sm:h-[260px]",
}: {
  imageUrl?: string | null;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#26262e] via-[#141416] to-black",
        className,
      )}
    >
      {imageUrl ? (
        // Signed Supabase URLs are short-lived, so next/image is not a fit.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <>
          <Honeycomb className="-right-6 -top-4 opacity-80" />
          <Honeycomb className="left-[38%] top-8 opacity-40" />
          <Honeycomb className="bottom-2 left-6 opacity-30" />
        </>
      )}
      <BannerWeb overImage={!!imageUrl} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent"
      />
      {children}
    </div>
  );
}

const LINK_PILL =
  "inline-flex items-center gap-2 rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] px-4 py-2.5 text-[14px] font-bold text-[var(--text)] transition hover:bg-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40";

export function ProfileView({
  profile,
  isOwn,
  networked = false,
  posts = [],
}: {
  profile: PublicProfile;
  isOwn: boolean;
  /** True when the signed-in member is networked with this profile. */
  networked?: boolean;
  /** Recent Home posts by this member (empty for signed-out visitors). */
  posts?: ProfilePost[];
}) {
  const name = profileName(profile);
  const path = profilePath(profile.username);

  return (
    <div className="mx-auto w-full max-w-3xl px-2 py-4 sm:px-4 sm:py-6">
      <section className="relative">
        <ProfileBanner imageUrl={profile.banner_url} />

        <div className="relative z-10 px-2 pb-2 sm:px-4">
          <div className="-mt-12 flex items-end gap-3 sm:-mt-14">
            <Avatar
              name={profile.display_name}
              src={profile.avatar_url}
              alt={name}
              loading="eager"
              size={104}
              className="shrink-0"
            />
            <div className="relative ml-auto flex flex-wrap items-center justify-end gap-2 pb-1">
              {!isOwn && (
                <>
                  <NetworkButton personId={profile.id} name={name} initial={networked} />
                  <MessageButton personId={profile.id} username={profile.username} name={name} />
                </>
              )}
              {isOwn && (
                <Link
                  href="/settings"
                  className="inline-flex items-center rounded-full bg-white px-5 py-2.5 text-[14px] font-bold text-black transition hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                >
                  Edit profile
                </Link>
              )}
              <Link href="/dashboard" className={LINK_PILL} aria-label="Dashboard">
                <span className="relative inline-flex h-7 w-7 items-center justify-center">
                  <span className="oct oct-frame absolute inset-0 bg-gradient-to-br from-zinc-300 via-zinc-600 to-zinc-800" />
                  <span className="oct absolute bg-[#17171a]" style={{ inset: 1.5 }} />
                  <BarChart3 size={15} className="relative z-10" aria-hidden />
                </span>
                <span>Dashboard</span>
              </Link>
            </div>
          </div>

          <h1 className="mt-5 text-[34px] font-extrabold leading-none tracking-tight [overflow-wrap:anywhere] sm:text-[42px]">
            {name}
          </h1>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {profile.username && (
              <p className="text-[15px] font-semibold text-[var(--silver)]">@{profile.username}</p>
            )}
            <span className="inline-flex items-center rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] px-3 py-1 text-[12px] font-bold text-zinc-100">
              {profile.interest_label ?? "No interest set"}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {path ? <ShareButton path={path} title={name} label="Share profile" /> : null}
          </div>
        </div>
      </section>

      {(profile.bio || profile.goals) && (
        <div className="card mt-6 space-y-4 p-6">
          {profile.bio && (
            <div>
              <h2 className="text-sm font-medium">Bio</h2>
              <p className="mt-1 whitespace-pre-line text-sm text-[var(--silver)]">
                <LinkifiedText text={profile.bio} />
              </p>
            </div>
          )}
          {profile.goals && (
            <div>
              <h2 className="text-sm font-medium">Goals</h2>
              <p className="mt-1 whitespace-pre-line text-sm text-[var(--silver)]">{profile.goals}</p>
            </div>
          )}
        </div>
      )}

      <section className="mt-4" aria-labelledby="profile-posts">
        <div className="card static-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 id="profile-posts" className="flex items-center gap-2 text-sm font-semibold text-white">
              Posts
              {posts.length > 0 ? (
                <span className="rounded-full border border-[var(--line)] px-1.5 py-0.5 text-[10px] leading-none text-[var(--muted)]">
                  {posts.length}
                </span>
              ) : null}
            </h2>
            {isOwn ? (
              <Link href="/home" className="text-xs font-medium text-[var(--muted)] hover:text-white">
                Share a post
              </Link>
            ) : null}
          </div>
          {posts.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--muted)]">
              {isOwn
                ? "No posts yet. Share something from the Home feed."
                : "No posts yet."}
            </p>
          ) : (
            <ul className="mt-4 flex flex-col gap-5">
              {posts.map((post) => (
                <li
                  key={post.id}
                  className="border-b border-[var(--line)] pb-5 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
                      {new Date(post.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </p>
                    {post.hashtags.length > 0 ? (
                      <p className="truncate text-xs font-medium text-[var(--silver)]">
                        {post.hashtags.slice(0, 3).map((tag) => `#${tag}`).join(" ")}
                      </p>
                    ) : null}
                  </div>
                  {post.body ? (
                    <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-zinc-100 [overflow-wrap:anywhere]">
                      <LinkifiedText text={post.body} />
                    </p>
                  ) : null}
                  {post.media.length > 0 ? (
                    <div className="mt-3">
                      <PostMediaGrid
                        media={post.media}
                        alt={`Photo from ${name}`}
                        title={`${name}'s post`}
                      />
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <div className="card mt-4 p-6">
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <Users size={15} /> Groups
        </h2>
        {profile.groups.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--muted)]">No groups yet.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {profile.groups.map((g) => (
              <li key={g.slug}>
                <Link
                  href={`/groups/${g.slug}`}
                  className="flex items-center justify-between text-sm hover:text-white"
                >
                  <span>{g.name}</span>
                  <span className="text-xs text-[var(--muted)]">{g.active ? "active" : "forming"}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card mt-4 p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-sm font-medium">
            <LayoutGrid size={15} /> Apps
          </h2>
          <Link
            href={isOwn ? "/dashboard" : "/apps"}
            className="text-xs text-[var(--muted)] hover:text-zinc-200"
          >
            {isOwn ? "Dashboard" : "All apps"}
          </Link>
        </div>

        {profile.apps.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--muted)]">
            {isOwn ? "No published apps yet." : "No published apps."}
          </p>
        ) : (
          <ul className="mt-3 space-y-1">
            {profile.apps.map((app) => (
              <li key={app.id}>
                <Link
                  href={`/apps/${app.slug ?? app.id}`}
                  className="hover-row -mx-2 flex items-center gap-3 p-2"
                >
                  <span className="oct relative h-9 w-9 shrink-0 overflow-hidden bg-white/5">
                    {app.icon_url ? (
                      <Image
                        src={app.icon_url}
                        alt=""
                        fill
                        unoptimized
                        sizes="36px"
                        className="object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-xs text-[var(--muted)]">
                        {app.title.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-zinc-200">{app.title}</span>
                    {app.tagline && (
                      <span className="block truncate text-xs text-[var(--muted)]">{app.tagline}</span>
                    )}
                  </span>
                  <ArrowRight size={14} className="text-zinc-600" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}

        {isOwn && (
          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
            {profile.apps.length === 0 && (
              <Link href="/apps/publish" className="text-[var(--silver)] hover:text-white">
                Share your app
              </Link>
            )}
            <Link href="/dashboard/apps" className="text-[var(--silver)] hover:text-white">
              Manage listings
            </Link>
          </div>
        )}
      </div>

      <div className="card mt-4 p-6">
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <BookOpen size={15} /> Books
        </h2>
        {profile.ebooks.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--muted)]">No published books.</p>
        ) : (
          <div className="mt-4 grid gap-3">
            {profile.ebooks.map((b) => (
              <EbookCard key={b.id} ebook={b} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
