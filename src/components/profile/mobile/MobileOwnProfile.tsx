"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { updateGenderDisplay, updateOwnProfile } from "@/lib/actions/profile";
import type { AppListItem } from "@/lib/data/apps";
import type { EbookListItem } from "@/lib/data/ebooks";
import type { ProfileGroup } from "@/lib/data/profiles";
import type { NetworkPerson } from "@/lib/data/network";
import type { ProfilePost, ProfileRepost } from "@/lib/home-feed";
import type { GenderDisplay } from "@/lib/gender";
import { profilePath } from "@/lib/urls";
import {
  MobileNetworkSheet,
  MobileProfileHeader,
  MobileProfileTabs,
  MobileProfileToast,
  shareProfileLink,
  type MobileProfileTabItem,
} from "./MobileProfileShared";
import { MobileProfileContent } from "./MobileProfileContent";
import {
  MobileEditProfile,
  type MobileEditFields,
} from "./MobileEditProfile";

export type MobileOwnProfileViewer = {
  id: string;
  name: string;
  username: string;
  avatarUrl: string | null;
  bannerUrl: string | null;
  bio: string;
  category: string;
  genderDisplay: GenderDisplay;
  verified?: boolean;
  premiumBadge?: boolean;
  profileTheme?: string;
};

export function MobileOwnProfile({
  viewer,
  posts,
  reposts = [],
  apps,
  books,
  groups,
  networkingCount,
  myNetworkCount,
  networkConnections,
  networkingPeople,
}: {
  viewer: MobileOwnProfileViewer;
  posts: ProfilePost[];
  reposts?: ProfileRepost[];
  apps: AppListItem[];
  books: EbookListItem[];
  groups: ProfileGroup[];
  networkingCount: number;
  myNetworkCount: number;
  networkConnections: NetworkPerson[];
  networkingPeople: NetworkPerson[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState("posts");
  const [editing, setEditing] = useState(false);
  const [sheet, setSheet] = useState<"network" | "networking" | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const [patch, setPatch] = useState<
    Partial<{
      displayName: string;
      username: string;
      category: string;
      bio: string;
      genderDisplay: GenderDisplay;
    }>
  >({});
  const profile = {
    displayName: patch.displayName ?? viewer.name,
    username: patch.username ?? viewer.username,
    avatarUrl: viewer.avatarUrl,
    bannerUrl: viewer.bannerUrl,
    bio: patch.bio ?? viewer.bio,
    category: patch.category ?? (viewer.category || "Builder"),
    genderDisplay: patch.genderDisplay ?? viewer.genderDisplay,
  };

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/home");
    }
  };

  const share = async () => {
    const result = await shareProfileLink(
      profilePath(profile.username) ?? "/profile",
      profile.displayName,
    );
    if (result === "copied") showToast("Link copied");
    else if (result === "error") showToast("Share is unavailable here");
  };

  const saveProfile = async (fields: MobileEditFields) => {
    const result = await updateOwnProfile({
      displayName: fields.displayName,
      username: fields.username,
      category: fields.category,
      bio: fields.bio,
    });
    if (result.error) return result.error;
    setPatch((current) => ({
      ...current,
      displayName: fields.displayName,
      username: fields.username,
      category: fields.category,
      bio: fields.bio,
    }));
    showToast("Profile updated");
    router.refresh();
    return null;
  };

  const saveGender = async (value: GenderDisplay) => {
    const result = await updateGenderDisplay(value);
    if (result.error) return result.error;
    setPatch((current) => ({ ...current, genderDisplay: value }));
    router.refresh();
    return null;
  };

  const tabs: MobileProfileTabItem[] = [
    { id: "posts", label: "Posts", count: posts.length },
    { id: "reposts", label: "Reposts", count: reposts.length },
    { id: "apps", label: "Apps", count: apps.length },
    { id: "books", label: "Books", count: books.length },
    { id: "groups", label: "Groups", count: groups.length },
  ];

  return (
    <div className="mp-root" data-mp-profile="own" data-profile-theme={viewer.profileTheme ?? "default"}>
      <MobileProfileHeader
        isOwn
        name={profile.displayName}
        username={profile.username}
        verified={Boolean(viewer.verified)}
        premiumBadge={Boolean(viewer.premiumBadge)}
        avatarUrl={profile.avatarUrl}
        bannerUrl={profile.bannerUrl}
        interestLabel={profile.category || "Builder"}
        networkCount={myNetworkCount}
        networkingCount={networkingCount}
        genderDisplay={profile.genderDisplay}
        bio={profile.bio}
        onBack={goBack}
        onShare={() => void share()}
        onSettings={() => setEditing(true)}
        onOpenNetwork={() => setSheet("network")}
        onOpenNetworking={() => setSheet("networking")}
        actions={
          <button
            type="button"
            className="mp-action-pill"
            onClick={() => setEditing(true)}
          >
            Edit profile
          </button>
        }
      />

      <MobileProfileTabs tabs={tabs} active={tab} onChange={setTab} />
      <MobileProfileContent
        activeTab={tab}
        author={{
          id: viewer.id,
          name: profile.displayName,
          username: profile.username,
          avatarUrl: profile.avatarUrl,
          verified: Boolean(viewer.verified),
          premiumBadge: Boolean(viewer.premiumBadge),
        }}
        posts={posts}
        reposts={reposts}
        reposterName={profile.displayName}
        apps={apps}
        books={books}
        groups={groups}
        isOwn
        showToast={showToast}
      />

      {sheet ? (
        <MobileNetworkSheet
          title={sheet === "network" ? "My Network" : "Networking"}
          people={sheet === "network" ? networkConnections : networkingPeople}
          totalCount={sheet === "network" ? myNetworkCount : networkingCount}
          onClose={() => setSheet(null)}
        />
      ) : null}

      {editing ? (
        <MobileEditProfile
          initial={{
            displayName: profile.displayName,
            username: profile.username,
            category: profile.category,
            bio: profile.bio,
            avatarUrl: profile.avatarUrl,
            bannerUrl: profile.bannerUrl,
            genderDisplay: profile.genderDisplay,
          }}
          onClose={() => setEditing(false)}
          onSave={saveProfile}
          onGenderChange={saveGender}
          onToast={showToast}
        />
      ) : null}

      <MobileProfileToast message={toast} />
    </div>
  );
}

export default MobileOwnProfile;
