import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { viewerIdentity } from "@/lib/data/viewer";
import { homePostsByAuthor, homeRepostsByUser } from "@/lib/data/home-posts";
import { appsByUploader } from "@/lib/data/apps";
import { listEbooks } from "@/lib/data/ebooks";
import { myGroups } from "@/lib/data/groups";
import { profileNetwork } from "@/lib/data/network";
import { profileById } from "@/lib/data/profiles";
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

  const [posts, reposts, apps, books, memberships, network, ownProfile] = await Promise.all([
    homePostsByAuthor(user.id, 20),
    homeRepostsByUser(user.id, 20),
    appsByUploader(user.id, 12),
    listEbooks("all", 12, user.id),
    myGroups(),
    profileNetwork(user.id),
    profileById(user.id),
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
        genderDisplay: viewer.genderDisplay,
        verified: Boolean(ownProfile?.verified),
        premiumBadge: Boolean(ownProfile?.premium_badge),
        profileTheme: ownProfile?.profile_theme ?? "default",
      }}
      posts={posts}
      reposts={reposts}
      apps={apps}
      books={books}
      groups={groups}
      networkingCount={network.networkingCount}
      myNetworkCount={network.connectionCount}
      networkConnections={network.connections}
      networkingPeople={network.networking}
    />
  );
}
