import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { redirect } from "next/navigation";
import { FeedSkeleton } from "@/components/ui/route-skeletons";
import { getUser } from "@/lib/auth";
import { listHomePosts } from "@/lib/data/home-posts";
import { activeHomeVideoAd } from "@/lib/data/app-ads";
import { getViewerEntitlements } from "@/lib/entitlements";
import { viewerIdentity } from "@/lib/data/viewer";
import { myGroups } from "@/lib/data/groups";
import { unreadMessageCount } from "@/lib/data/messages";
import { networkPeople } from "@/lib/data/network";
import { unreadCount } from "@/lib/data/notifications";
import { publishedFeed } from "@/lib/data/suggy";
import { listAccountMenuOptions } from "@/lib/account-switcher";

const HomeRoute = dynamic(
  () => import("@/sections/home/HomeRoute").then((mod) => mod.HomeRoute),
  { loading: () => <FeedSkeleton label="Loading home feed…" /> },
);

export const instant = false;

export const metadata: Metadata = {
  title: "Home",
};

export default async function HomeRoutePage() {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/home");

  const viewer = await viewerIdentity();
  if (!viewer) redirect("/auth/sign-in?next=/home");

  const [
    feed,
    network,
    memberships,
    feedSignals,
    accounts,
    messages,
    notifications,
    entitlements,
    homeVideoCampaigns,
  ] = await Promise.all([
      listHomePosts(null, 12),
      networkPeople(),
      myGroups(),
      publishedFeed(16),
      listAccountMenuOptions(user.id),
      unreadMessageCount(),
      unreadCount(),
      getViewerEntitlements(user.id),
      activeHomeVideoAd(),
    ]);
  const homeAd = entitlements.values.ad_free ? null : homeVideoCampaigns;

  const groups = memberships.flatMap((entry) =>
    entry.group
      ? [{ id: entry.group.id, name: entry.group.name, slug: entry.group.slug }]
      : [],
  );

  return (
    <HomeRoute
      myProfileHref="/profile"
      viewer={{
        id: viewer.id,
        name: viewer.name,
        handle: viewer.handle,
        avatarUrl: viewer.avatarUrl,
        bio: viewer.bio,
      }}
      initialFeed={feed.items}
      initialCursor={feed.nextCursor}
      homeAd={homeAd}
      mobile={{
        viewer: {
          id: viewer.id,
          email: viewer.email,
          name: viewer.name,
          handle: viewer.handle,
          avatarUrl: viewer.avatarUrl,
        },
        accounts,
        connections: network.connections.map((person) => ({
          id: person.id,
          name: person.name,
          username: person.username,
          avatarUrl: person.avatarUrl,
        })),
        suggestions: network.suggestions.map((person) => ({
          id: person.id,
          name: person.name,
          username: person.username,
          avatarUrl: person.avatarUrl,
        })),
        groups,
        signals: feedSignals.map((signal) => ({
          id: signal.id,
          title: signal.title,
          group: signal.group_name ?? "",
        })),
        unreadMessages: messages,
        unreadNotifications: notifications,
      }}
    />
  );
}
