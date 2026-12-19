import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/auth";
import { myGroups } from "@/lib/data/groups";
import { trendingSignals } from "@/lib/data/suggy";
import { recentEbooks } from "@/lib/data/ebooks";
import { homeInbox } from "@/lib/data/notifications";
import { HomeHeader } from "@/components/home/HomeChrome";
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

function today() {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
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

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
      <HomeHeader name={profile.display_name} date={today()} />

      <Suspense fallback={<NeedsYouSkeleton label="Loading what needs you…" />}>
        <NeedsYouSection inbox={inbox} />
      </Suspense>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Suspense fallback={<MyGroupsSkeleton />}>
          <MyGroupsCard groups={groups} />
        </Suspense>
        <Suspense fallback={<TrendingSkeleton />}>
          <TrendingCard signals={trending} />
        </Suspense>
        <Suspense fallback={<NewEbooksSkeleton />}>
          <NewEbooksCard ebooks={ebooks} />
        </Suspense>
      </div>
    </div>
  );
}
