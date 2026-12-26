import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { listHomePosts } from "@/lib/data/home-posts";
import { unreadMessageCount } from "@/lib/data/messages";
import { unreadCount } from "@/lib/data/notifications";
import { listApps } from "@/lib/data/apps";
import { listEbooks } from "@/lib/data/ebooks";
import { publishedFeed } from "@/lib/data/suggy";
import { networkPeople } from "@/lib/data/network";
import { myGroups } from "@/lib/data/groups";
import { supabaseServer } from "@/lib/supabase-server";
import { profileHref } from "@/lib/urls";
import { viewerIdentity } from "@/lib/data/viewer";
import { HomeRoute } from "@/sections/home/HomeRoute";
import type { HomeGroupCard } from "@/sections/home/HomePage";

export const instant = false;

export const metadata: Metadata = {
  title: "Home",
};

export default async function HomeRoutePage() {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/home");

  const viewer = await viewerIdentity();
  if (!viewer) redirect("/auth/sign-in?next=/home");

  const sb = await supabaseServer();
  const [
    feed,
    groupsResult,
    memberships,
    apps,
    books,
    signals,
    network,
    messagesUnread,
    notificationsUnread,
  ] = await Promise.all([
    listHomePosts(null, 12),
    sb
      .from("groups")
      .select("id,slug,name,group_members(count)")
      .order("active", { ascending: false })
      .order("name", { ascending: true })
      .limit(8),
    myGroups(),
    listApps(6),
    listEbooks("all", 6),
    publishedFeed(6),
    networkPeople(),
    unreadMessageCount(),
    unreadCount(),
  ]);

  const joinedGroupIds = new Set(
    memberships
      .map((entry) => entry.group?.id)
      .filter((id): id is string => !!id),
  );

  const groups: HomeGroupCard[] = (
    ((groupsResult.data ?? []) as {
      id: string;
      slug: string;
      name: string;
      group_members?: { count?: number | string }[];
    }[]) ?? []
  ).map((group) => ({
    id: group.id,
    slug: group.slug,
    name: group.name,
    members: Number(group.group_members?.[0]?.count ?? 0),
    joined: joinedGroupIds.has(group.id),
  }));

  return (
    <HomeRoute
      myProfileHref={profileHref(viewer.username, user.id) ?? "/profile"}
      viewer={{
        id: viewer.id,
        name: viewer.name,
        handle: viewer.handle,
        avatarUrl: viewer.avatarUrl,
        bio: viewer.bio,
      }}
      initialFeed={feed.items}
      initialCursor={feed.nextCursor}
      initialBadges={{
        messages: messagesUnread,
        notifications: notificationsUnread,
      }}
      groups={groups}
      apps={apps}
      books={books}
      signals={signals}
      connections={network.connections}
      suggestions={network.suggestions}
    />
  );
}
