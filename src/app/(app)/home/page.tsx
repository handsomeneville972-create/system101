import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getProfile } from "@/lib/auth";
import { myGroups } from "@/lib/data/groups";
import { networkPeople } from "@/lib/data/network";
import { trendingSignals } from "@/lib/data/suggy";
import { recentEbooks } from "@/lib/data/ebooks";
import { homeInbox } from "@/lib/data/notifications";
import { homeFeedViewer, listHomePosts } from "@/lib/data/home-posts";
import { HomeFeedSection } from "@/components/home/feed/HomeFeedSection";
import { HomeFeedSkeleton } from "@/components/home/feed/HomeFeed";
import { HomeNetworkPanel } from "@/components/home/HomeNetworkPanel";
import { RightRailShell } from "@/components/home/RightRailShell";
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
import type { MyGroup } from "@/lib/data/groups";
import type { NetworkPeople } from "@/lib/data/network";
import type { HomeInbox } from "@/lib/data/notifications";
import type { TrendingSignal } from "@/lib/data/suggy";

export const instant = false;

/** The feed shows relative times, so the clock belongs to the request. */
async function requestClock() {
  await connection();
  return Date.now();
}

function HomeAside({
  network,
  inbox,
  groups,
  trending,
}: {
  network: Promise<NetworkPeople>;
  inbox: Promise<HomeInbox>;
  groups: Promise<MyGroup[]>;
  trending: Promise<TrendingSignal[]>;
}) {
  return (
    <div className="grid gap-3 md:grid-cols-2 lg:flex lg:flex-col">
      <Suspense
        fallback={
          <div className="card h-[190px] p-5" aria-hidden>
            <div className="ds-skeleton h-4 w-24" />
            <div className="ds-skeleton mt-3 h-3 w-36" />
            <div className="ds-skeleton mt-4 h-8 w-28 rounded-full" />
          </div>
        }
      >
        <HomeNetworkPanel networkPromise={network} />
      </Suspense>
      <Suspense fallback={<NeedsYouSkeleton />}>
        <NeedsYouSection inbox={inbox} />
      </Suspense>
      <Suspense fallback={<MyGroupsSkeleton />}>
        <MyGroupsCard groups={groups} />
      </Suspense>
      <Suspense fallback={<TrendingSkeleton />}>
        <TrendingCard signals={trending} />
      </Suspense>
    </div>
  );
}

export default async function HomePage() {
  // The profile gate must resolve before the page renders so onboarding
  // redirects are never streamed as a half page. Everything else can stream.
  const profile = await getProfile();
  if (!profile?.interest) redirect("/onboarding");

  const groups = myGroups();
  const inbox = groups.then((memberships) => homeInbox(memberships));
  const network = networkPeople();
  const trending = trendingSignals();
  const ebooks = recentEbooks(3);
  const posts = listHomePosts();
  const viewer = homeFeedViewer();
  const now = await requestClock();

  return (
    <div className="mx-auto w-full max-w-[1440px] px-3 py-4 sm:px-5 lg:py-5">
      <h1 className="sr-only">Home</h1>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_336px]">
        <main className="mx-auto w-full min-w-0 max-w-[760px]">
          <Suspense fallback={<HomeFeedSkeleton />}>
            <HomeFeedSection page={posts} viewer={viewer} now={now} />
          </Suspense>
          <div className="mt-5">
            <Suspense fallback={<NewEbooksSkeleton />}>
              <NewEbooksCard ebooks={ebooks} />
            </Suspense>
          </div>
        </main>

        <aside className="hidden min-w-0 lg:block" aria-label="Your web">
          <RightRailShell>
            <HomeAside
              network={network}
              inbox={inbox}
              groups={groups}
              trending={trending}
            />
          </RightRailShell>
        </aside>
      </div>

      <div className="mx-auto mt-5 max-w-[760px] lg:hidden">
        <HomeAside
          network={network}
          inbox={inbox}
          groups={groups}
          trending={trending}
        />
      </div>
    </div>
  );
}
