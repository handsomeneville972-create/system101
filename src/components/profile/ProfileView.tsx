"use client";

import { useIsMobile } from "@/components/calls/use-is-mobile";
import { MobileVisitorProfile } from "@/components/profile/mobile/MobileVisitorProfile";
import { DesktopVisitorProfile } from "@/components/profile/desktop/DesktopVisitorProfile";
import type { PublicProfile } from "@/lib/data/profiles";
import type { NetworkPerson } from "@/lib/data/network";
import type { ProfilePost, ProfileRepost } from "@/lib/home-feed";

export function ProfileView({
  profile,
  isOwn,
  networked = false,
  posts = [],
  reposts = [],
  networkConnections = [],
  networkingPeople = [],
  networkCount = 0,
  networkingCount = 0,
}: {
  profile: PublicProfile;
  isOwn: boolean;
  /** True when the signed-in member is networked with this profile. */
  networked?: boolean;
  /** Recent Home posts by this member (empty for signed-out visitors). */
  posts?: ProfilePost[];
  reposts?: ProfileRepost[];
  networkConnections?: NetworkPerson[];
  networkingPeople?: NetworkPerson[];
  networkCount?: number;
  networkingCount?: number;
}) {
  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <MobileVisitorProfile
        profile={profile}
        posts={posts}
        reposts={reposts}
        networkConnections={networkConnections}
        networkingPeople={networkingPeople}
        networkCount={networkCount}
        networkingCount={networkingCount}
        networked={networked}
      />
    );
  }

  return (
    <DesktopVisitorProfile
      profile={profile}
      posts={posts}
      reposts={reposts}
      networkConnections={networkConnections}
      networkingPeople={networkingPeople}
      networkCount={networkCount}
      networkingCount={networkingCount}
      networked={isOwn ? false : networked}
    />
  );
}

export default ProfileView;