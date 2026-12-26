import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getProfile, getUser } from "@/lib/auth";
import { homeFeedViewer, homePostsByAuthor } from "@/lib/data/home-posts";
import { profileHref } from "@/lib/urls";
import { HomeRoute } from "@/sections/home/HomeRoute";
import type { Post } from "@/sections/home/homeData";

export const instant = false;

export const metadata: Metadata = {
  title: "Home",
};

function relativePostTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "now";
  const minutes = Math.floor(Math.max(0, Date.now() - then) / 60_000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

export default async function HomeRoutePage() {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/home");

  const profile = await getProfile();
  if (!profile?.interest) redirect("/onboarding");

  const [viewer, myPosts] = await Promise.all([
    homeFeedViewer(),
    homePostsByAuthor(user.id, 12),
  ]);
  const myName =
    viewer?.name?.trim() || profile.display_name?.trim() || "Captain Levi";
  const myHandle = viewer?.username
    ? `@${viewer.username}`
    : profile.username
      ? `@${profile.username}`
      : "@captainlevi";
  const myAvatar = viewer?.avatarUrl || "/messages/own-avatar.webp";
  const initialMyPosts: Post[] = myPosts.map((post) => ({
    id: post.id,
    name: myName,
    handle: myHandle,
    time: relativePostTime(post.createdAt),
    avatar: myAvatar,
    text: post.body,
    tags: Array.from(new Set(post.body.match(/#[\p{L}\p{N}_-]+/gu) ?? []))
      .slice(0, 8)
      .join(" "),
    media: post.media.slice(0, 4),
    likes: 0,
    comments: 0,
    reposts: 0,
    position: "top",
  }));

  return (
    <HomeRoute
      myProfileHref={profileHref(profile.username, user.id) ?? "/settings"}
      userId={user.id}
      myName={myName}
      myHandle={myHandle}
      myAvatar={myAvatar}
      initialMyPosts={initialMyPosts}
    />
  );
}
