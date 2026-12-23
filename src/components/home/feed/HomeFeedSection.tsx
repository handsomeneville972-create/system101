import { HomeFeed } from "@/components/home/feed/HomeFeed";
import type { HomeFeedPage, HomeFeedPerson } from "@/lib/home-feed";

/**
 * Resolves the feed and viewer promises inside their own Suspense boundary, so
 * a slow query never holds back the header or the rail.
 */
export async function HomeFeedSection({
  page,
  viewer,
  now,
}: {
  page: Promise<HomeFeedPage>;
  viewer: Promise<HomeFeedPerson | null>;
  now: number;
}) {
  let value: HomeFeedPage = { items: [], nextCursor: null };
  let person: HomeFeedPerson | null = null;

  try {
    [value, person] = await Promise.all([page, viewer]);
  } catch (error) {
    console.error("home feed failed", error);
  }

  return <HomeFeed initialPage={value} viewer={person} now={now} />;
}
