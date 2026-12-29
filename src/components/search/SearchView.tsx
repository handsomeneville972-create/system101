"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Search, Users, AppWindow, FileText } from "lucide-react";
import { cn } from "@/lib/cn";
import { Avatar } from "@/components/ui/avatar";
import { SocialPostCard } from "@/components/social/SocialPostCard";
import { ProfilePreviewTrigger } from "@/components/social/ProfilePreviewTrigger";
import { PremiumBadge, VerifiedBadge } from "@/components/social/UserBadges";
import type { HomePost } from "@/lib/home-feed";
import type { AppListItem } from "@/lib/data/apps";
import type { SocialPersonResult } from "@/lib/data/search";
import { appPath, profilePath } from "@/lib/urls";

type SearchTab = "posts" | "people" | "apps";

const TABS: { id: SearchTab; label: string; icon: typeof Search }[] = [
  { id: "posts", label: "Posts", icon: FileText },
  { id: "people", label: "People", icon: Users },
  { id: "apps", label: "Apps", icon: AppWindow },
];

export function SearchView({
  query,
  tab,
  posts,
  people,
  apps,
  counts,
}: {
  query: string;
  tab: SearchTab;
  posts: HomePost[];
  people: SocialPersonResult[];
  apps: AppListItem[];
  counts: Record<SearchTab, number>;
}) {
  const router = useRouter();
  const [value, setValue] = useState(query);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast((current) => (current === message ? null : current)), 2600);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const q = value.trim();
    router.push(q ? `/search?q=${encodeURIComponent(q)}&tab=${tab}` : `/search?tab=${tab}`);
  };

  const currentCount = counts[tab] ?? 0;

  return (
    <div className="min-h-screen w-full bg-black pb-24 md:pb-10">
      <header className="sticky top-0 z-30 border-b border-neutral-800 bg-black/90 px-4 pb-3 pt-3 backdrop-blur-xl">
        <h1 className="text-[20px] font-extrabold tracking-tight text-white">Search</h1>
        <form onSubmit={submit} className="relative mt-2.5" role="search">
          <Search
            size={17}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
            aria-hidden
          />
          <input
            type="search"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="Search posts, people and apps"
            aria-label="Search posts, people and apps"
            className="h-11 w-full rounded-full border border-white/12 bg-[#0b0b0d] pl-10 pr-24 text-[14px] text-white outline-none placeholder:text-zinc-500 focus:border-white/30"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 inline-flex h-8 -translate-y-1/2 items-center rounded-full bg-white px-4 text-[12.5px] font-extrabold text-zinc-950 hover:bg-zinc-200"
          >
            Search
          </button>
        </form>
        <div
          role="tablist"
          aria-label="Search categories"
          className="mt-3 grid grid-cols-3 gap-1 rounded-full border border-white/10 bg-[#0a0a0c] p-1"
        >
          {TABS.map((item) => {
            const Icon = item.icon;
            const selected = tab === item.id;
            const href = query
              ? `/search?q=${encodeURIComponent(query)}&tab=${item.id}`
              : `/search?tab=${item.id}`;
            return (
              <Link
                key={item.id}
                href={href}
                role="tab"
                aria-selected={selected}
                className={cn(
                  "inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full px-3 text-[12.5px] font-bold transition",
                  selected
                    ? "bg-white text-zinc-950"
                    : "text-zinc-400 hover:text-white",
                )}
              >
                <Icon size={14} aria-hidden />
                {item.label}
                {query ? (
                  <span className={cn("text-[11px]", selected ? "text-zinc-600" : "text-zinc-500")}>
                    {counts[item.id] ?? 0}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </header>

      <div className="p-3 sm:p-4">
        {!query ? (
          <div className="rounded-2xl border border-neutral-800 bg-neutral-950 p-8 text-center">
            <Search size={22} className="mx-auto text-zinc-600" aria-hidden />
            <h2 className="mt-2 text-[17px] font-bold text-white">Search De&apos;System</h2>
            <p className="mt-1 text-[13px] text-zinc-500">
              Find posts, people and apps. Try a name, a #tag or a phrase.
            </p>
          </div>
        ) : tab === "posts" ? (
          posts.length === 0 ? (
            <p className="rounded-2xl border border-neutral-800 bg-neutral-950 p-8 text-center text-[13.5px] text-zinc-500">
              No posts match “{query}”.
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {posts.map((post) => (
                <SocialPostCard key={post.id} post={post} showToast={showToast} />
              ))}
            </div>
          )
        ) : tab === "people" ? (
          people.length === 0 ? (
            <p className="rounded-2xl border border-neutral-800 bg-neutral-950 p-8 text-center text-[13.5px] text-zinc-500">
              No people match “{query}”.
            </p>
          ) : (
            <ul className="divide-y divide-white/[0.07] rounded-2xl border border-neutral-800 bg-neutral-950">
              {people.map((person) => {
                const href = profilePath(person.username) ?? `/@${person.id}`;
                return (
                  <li key={person.id} className="flex items-start gap-3 p-3.5">
                    <ProfilePreviewTrigger
                      profileId={person.id}
                      username={person.username}
                      name={person.name}
                      href={href}
                      ariaLabel={`View ${person.name}'s profile`}
                      className="shrink-0 rounded-[14px]"
                    >
                      <Avatar src={person.avatarUrl} name={person.name} size={44} />
                    </ProfilePreviewTrigger>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <ProfilePreviewTrigger
                          profileId={person.id}
                          username={person.username}
                          name={person.name}
                          href={href}
                          className="text-[14.5px] font-bold text-white hover:underline"
                        >
                          {person.name}
                        </ProfilePreviewTrigger>
                        {person.verified ? <VerifiedBadge size={14} /> : null}
                        {person.premiumBadge ? <PremiumBadge compact /> : null}
                        {person.interestLabel ? (
                          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10.5px] text-zinc-400">
                            {person.interestLabel}
                          </span>
                        ) : null}
                      </div>
                      {person.username ? (
                        <p className="text-[12.5px] text-zinc-500">@{person.username}</p>
                      ) : null}
                      {person.bio ? (
                        <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-zinc-300">
                          {person.bio}
                        </p>
                      ) : null}
                    </div>
                    <Link
                      href={href}
                      aria-label={`Open ${person.name}'s profile`}
                      className="mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-400 transition hover:bg-white/[0.06] hover:text-white"
                    >
                      <ArrowUpRight size={16} aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )
        ) : apps.length === 0 ? (
          <p className="rounded-2xl border border-neutral-800 bg-neutral-950 p-8 text-center text-[13.5px] text-zinc-500">
            No apps match “{query}”.
          </p>
        ) : (
          <ul className="divide-y divide-white/[0.07] rounded-2xl border border-neutral-800 bg-neutral-950">
            {apps.map((app) => (
              <li key={app.id}>
                <Link
                  href={appPath(app)}
                  className="flex items-center gap-3 p-3.5 transition hover:bg-white/[0.04]"
                >
                  {app.icon_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={app.icon_url}
                      alt=""
                      className="h-11 w-11 shrink-0 rounded-[12px] object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-white/10 bg-white/[0.04] text-zinc-400">
                      <AppWindow size={18} aria-hidden />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] font-bold text-white">
                      {app.title}
                    </span>
                    <span className="mt-0.5 block truncate text-[12.5px] text-zinc-500">
                      {app.tagline || app.category || "App"}
                    </span>
                  </span>
                  <ArrowUpRight size={16} className="shrink-0 text-zinc-500" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="sr-only" role="status" aria-live="polite">
          {currentCount} results in {tab}
        </p>
      </div>

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 z-[90] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full border border-neutral-800 bg-neutral-900 px-5 py-2.5 text-center text-[13.5px] font-semibold text-white shadow-2xl md:bottom-6"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
