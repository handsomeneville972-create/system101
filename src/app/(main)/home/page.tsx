import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { listHomePosts } from "@/lib/data/home-posts";
import { viewerIdentity } from "@/lib/data/viewer";
import { HomeRoute } from "@/sections/home/HomeRoute";

export const instant = false;

export const metadata: Metadata = {
  title: "Home",
};

export default async function HomeRoutePage() {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/home");

  const viewer = await viewerIdentity();
  if (!viewer) redirect("/auth/sign-in?next=/home");

  const feed = await listHomePosts(null, 12);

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
    />
  );
}
