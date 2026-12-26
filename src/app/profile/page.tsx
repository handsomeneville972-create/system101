import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { viewerIdentity } from "@/lib/data/viewer";
import { listAccountMenuOptions } from "@/lib/account-switcher";
import { homePostsByAuthor } from "@/lib/data/home-posts";
import { appsByUploader } from "@/lib/data/apps";
import { listEbooks } from "@/lib/data/ebooks";
import { myGroups } from "@/lib/data/groups";
import { networkPeople } from "@/lib/data/network";
import { unreadMessageCount } from "@/lib/data/messages";
import { unreadCount } from "@/lib/data/notifications";
import { ProfileRoute } from "@/sections/profile/ProfileRoute";

export const instant = false;

export const metadata: Metadata = {
  title: "Profile",
};

export default async function ProfileRoutePage() {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/profile");

  const viewer = await viewerIdentity();
  if (!viewer) redirect("/auth/sign-in?next=/profile");

  const [posts, apps, books, memberships, network, unreadMessages, unreadNotifications, accounts] =
    await Promise.all([
      homePostsByAuthor(user.id, 20),
      appsByUploader(user.id, 12),
      listEbooks("all", 12, user.id),
      myGroups(),
      networkPeople(),
      unreadMessageCount(),
      unreadCount(),
      listAccountMenuOptions(user.id),
    ]);

  const groups = memberships
    .map((entry) => entry.group)
    .filter((group): group is NonNullable<typeof group> => !!group)
    .map((group) => ({
      slug: group.slug,
      name: group.name,
      interest: group.interest,
      active: group.active,
    }));

  return (
    <ProfileRoute
      viewer={{
        id: viewer.id,
        email: viewer.email,
        name: viewer.name,
        username: viewer.username,
        handle: viewer.handle,
        avatarUrl: viewer.avatarUrl,
        bannerUrl: viewer.bannerUrl,
        bio: viewer.bio,
        goals: viewer.goals,
        category: viewer.category,
      }}
      posts={posts}
      apps={apps}
      books={books}
      groups={groups}
      connections={network.connections}
      suggestions={network.suggestions}
      accounts={accounts}
      initialBadges={{
        messages: unreadMessages,
        notifications: unreadNotifications,
      }}
    />
  );
}
