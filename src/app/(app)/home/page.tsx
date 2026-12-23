import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getProfile } from "@/lib/auth";
import { myGroups } from "@/lib/data/groups";
import { trendingSignals } from "@/lib/data/suggy";
import { recentEbooks } from "@/lib/data/ebooks";
import { homeInbox } from "@/lib/data/notifications";
import { homeFeedViewer, listHomePosts } from "@/lib/data/home-posts";
import { HomeHeader } from "@/components/home/HomeChrome";
import { HomeFeedSection } from "@/components/home/feed/HomeFeedSection";
import { HomeFeedSkeleton } from "@/components/home/feed/HomeFeed";
import {
  MyGroupsCard,
  MyGroupsSkeleton,
  NeedsYouSection,
  NeedsYouSkeleton,
  NewEbooksCard,
  NewEbooksSkeleton,
  TrendingCard,
  TrendingSkeleton,
} from "@/components/home/HomeSections";

export const instant = false;

function dateLabel(now: number) {
  return new Date(now).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

/** The feed shows relative times, so the clock belongs to the request. */
async function requestClock() {
  await connection();
  return Date.now();
}

export default async function HomePage() {
  // The profile gate must resolve before the page renders so onboarding
  // redirects are never streamed as a half page. Everything else can stream.
  const profile = await getProfile();
  if (!profile?.interest) redirect("/onboarding");

  const groups = myGroups();
  const inbox = groups.then((memberships) => homeInbox(memberships));
  const trending = trendingSignals();
  const ebooks = recentEbooks(3);
  const posts = listHomePosts();
  const viewer = homeFeedViewer();
  const now = await requestClock();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
      <HomeHeader name={profile.display_name} date={dateLabel(now)} />

      <Suspense fallback={<NeedsYouSkeleton label="Loading what needs you…" />}>
        <NeedsYouSection inbox={inbox} />
      </Suspense>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-medium">
            Home feed
            <span className="rounded-full border border-white/[0.1] px-1.5 py-0.5 text-[10px] leading-none text-zinc-400">
              Network
            </span>
          </h2>
          <Suspense fallback={<HomeFeedSkeleton />}>
            <HomeFeedSection page={posts} viewer={viewer} now={now} />
          </Suspense>
        </div>

        <div className="min-w-0 space-y-4">
          <Suspense fallback={<MyGroupsSkeleton />}>
            <MyGroupsCard groups={groups} />
          </Suspense>
          <Suspense fallback={<TrendingSkeleton />}>
            <TrendingCard signals={trending} />
          </Suspense>
        </div>
      </div>

      <div className="mt-4 grid gap-4">
        <Suspense fallback={<NewEbooksSkeleton />}>
          <NewEbooksCard ebooks={ebooks} />
        </Suspense>
      </div>
    </div>
  );
}
