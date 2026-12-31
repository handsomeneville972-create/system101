import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { ProfileSkeleton } from "@/components/ui/route-skeletons";

const ProfileView = dynamic(
  () => import("@/components/profile/ProfileView").then((mod) => mod.ProfileView),
  { loading: () => <ProfileSkeleton /> },
);
import { profileName } from "@/lib/profile-name";
import { getUser } from "@/lib/auth";
import { homePostsByAuthor, homeRepostsByUser } from "@/lib/data/home-posts";
import { networkedWith, profileNetwork } from "@/lib/data/network";
import { profileFromHandle } from "@/lib/data/profiles";
import { clampDescription, pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { profileGraph } from "@/lib/structured-data";
import { handleOf, profilePath, safeDecode } from "@/lib/urls";

export const instant = false;

/**
 * Canonical public profile route: /@username.
 * Old /u/<id> links arrive here through a redirect in the proxy.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle: rawHandle } = await params;
  const handle = safeDecode(rawHandle);
  const name = handleOf(handle);
  if (!name || !handle.startsWith("@")) {
    return { title: "Page not found", robots: { index: false, follow: false } };
  }

  const profile = await profileFromHandle(name);
  if (!profile) {
    return { title: "Profile not found", robots: { index: false, follow: false } };
  }

  const path = profilePath(profile.username);
  if (!path) return { robots: { index: false, follow: false } };

  return pageMetadata({
    title: profileName(profile),
    description: clampDescription(
      profile.bio ?? profile.goals,
      `See their groups, ebooks and apps on ${SITE.name}.`,
    ),
    path,
  });
}

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle: rawHandle } = await params;
  const handle = safeDecode(rawHandle);
  if (!handle.startsWith("@")) notFound();

  const wanted = handleOf(handle);
  if (!wanted) notFound();

  const [profile, user] = await Promise.all([profileFromHandle(wanted), getUser()]);
  if (!profile) notFound();

  // A username change keeps old links working: send them to the current name.
  const canonical = profilePath(profile.username);
  if (!canonical) notFound();
  if (canonical !== `/@${wanted}`) permanentRedirect(canonical);

  const isOwn = user?.id === profile.id;
  if (isOwn) redirect("/profile");
  const [networked, posts, reposts, network] = await Promise.all([
    !isOwn && user ? networkedWith(profile.id) : Promise.resolve(false),
    user ? homePostsByAuthor(profile.id) : Promise.resolve([]),
    user ? homeRepostsByUser(profile.id) : Promise.resolve([]),
    profileNetwork(profile.id),
  ]);

  return (
    <>
      <JsonLd data={profileGraph(profile)} />
      <ProfileView
        profile={profile}
        isOwn={isOwn}
        networked={networked}
        posts={posts}
        reposts={reposts}
        networkConnections={network.connections}
        networkingPeople={network.networking}
        networkCount={network.connectionCount}
        networkingCount={network.networkingCount}
      />
    </>
  );
}
