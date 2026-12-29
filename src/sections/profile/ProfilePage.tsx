"use client";

import { useIsMobile } from "@/components/calls/use-is-mobile";
import { MobileOwnProfile } from "@/components/profile/mobile/MobileOwnProfile";
import { DesktopOwnProfile } from "@/components/profile/desktop/DesktopOwnProfile";
import type { AppListItem } from "@/lib/data/apps";
import type { EbookListItem } from "@/lib/data/ebooks";
import type { ProfileGroup } from "@/lib/data/profiles";
import type { NetworkPerson } from "@/lib/data/network";
import type { ProfilePost, ProfileRepost } from "@/lib/home-feed";
import { parseGenderDisplay, type GenderDisplay } from "@/lib/gender";

export type ProfileViewer = {
  id: string;
  email: string | null;
  name: string;
  username: string;
  handle: string;
  avatarUrl: string | null;
  bannerUrl: string | null;
  bio: string;
  goals: string;
  category: string;
  genderDisplay?: GenderDisplay;
  verified?: boolean;
  premiumBadge?: boolean;
  profileTheme?: string;
};

export type ProfilePageProps = {
  viewer: ProfileViewer;
  posts: ProfilePost[];
  reposts?: ProfileRepost[];
  apps: AppListItem[];
  books: EbookListItem[];
  groups: ProfileGroup[];
  networkingCount?: number;
  myNetworkCount?: number;
  networkConnections?: NetworkPerson[];
  networkingPeople?: NetworkPerson[];
};

export function ProfilePage({
  viewer,
  posts,
  reposts = [],
  apps,
  books,
  groups,
  networkingCount = 0,
  myNetworkCount = 0,
  networkConnections = [],
  networkingPeople = [],
}: ProfilePageProps) {
  const isMobile = useIsMobile();
  const genderDisplay = parseGenderDisplay(viewer.genderDisplay);

  if (isMobile) {
    return (
      <MobileOwnProfile
        viewer={{
          id: viewer.id,
          name: viewer.name,
          username: viewer.username,
          avatarUrl: viewer.avatarUrl,
          bannerUrl: viewer.bannerUrl,
          bio: viewer.bio,
          category: viewer.category,
          genderDisplay,
          verified: Boolean(viewer.verified),
          premiumBadge: Boolean(viewer.premiumBadge),
          profileTheme: viewer.profileTheme ?? "default",
        }}
        posts={posts}
        reposts={reposts}
        apps={apps}
        books={books}
        groups={groups}
        networkingCount={networkingCount}
        myNetworkCount={myNetworkCount}
        networkConnections={networkConnections}
        networkingPeople={networkingPeople}
      />
    );
  }

  return (
    <DesktopOwnProfile
      viewer={{
        id: viewer.id,
        name: viewer.name,
        username: viewer.username,
        avatarUrl: viewer.avatarUrl,
        bannerUrl: viewer.bannerUrl,
        bio: viewer.bio,
        category: viewer.category,
        genderDisplay,
        verified: Boolean(viewer.verified),
        premiumBadge: Boolean(viewer.premiumBadge),
        profileTheme: viewer.profileTheme ?? "default",
      }}
      posts={posts}
      reposts={reposts}
      apps={apps}
      books={books}
      groups={groups}
      networkingCount={networkingCount}
      myNetworkCount={myNetworkCount}
      networkConnections={networkConnections}
      networkingPeople={networkingPeople}
    />
  );
}

export default ProfilePage;