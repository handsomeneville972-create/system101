import { cache } from "react";
import { getProfile, getUser } from "@/lib/auth";
import { interestLabel } from "@/lib/domain";
import {
  signedAvatar,
  signedBannerUrl,
  userProfileMeta,
} from "@/lib/data/profiles";
import type { GenderDisplay } from "@/lib/gender";

export type ViewerIdentity = {
  id: string;
  email: string | null;
  name: string;
  username: string;
  handle: string;
  avatarPath: string | null;
  avatarUrl: string | null;
  bannerUrl: string | null;
  bio: string;
  goals: string;
  interest: string | null;
  category: string;
  genderDisplay: GenderDisplay;
};

/**
 * The signed-in member's real identity with fresh signed avatar and banner
 * URLs. Reference pages use this instead of the old Captain Levi fixtures.
 */
export const viewerIdentity = cache(async (): Promise<ViewerIdentity | null> => {
  const user = await getUser();
  if (!user) return null;
  const profile = await getProfile();
  const [avatarUrl, meta] = await Promise.all([
    signedAvatar(profile?.avatar_url ?? null),
    userProfileMeta(user.id),
  ]);
  const bannerUrl = await signedBannerUrl(meta.bannerPath);
  const username = profile?.username ?? "";
  const name =
    profile?.display_name?.trim() ||
    username ||
    user.email?.split("@")[0] ||
    "Member";
  return {
    id: user.id,
    email: user.email,
    name,
    username,
    handle: username ? `@${username}` : "",
    avatarPath: profile?.avatar_url ?? null,
    avatarUrl,
    bannerUrl,
    bio: profile?.bio ?? "",
    goals: profile?.goals ?? "",
    interest: profile?.interest ?? null,
    category: interestLabel(profile?.interest) ?? "Builder",
    genderDisplay: meta.genderDisplay,
  };
});
