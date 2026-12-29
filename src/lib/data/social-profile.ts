import "server-only";

import { interestLabel } from "@/lib/domain";
import { getUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { signedAvatar, signedBannerForUser } from "@/lib/data/profiles";
import { premiumBadgeUserIds } from "@/lib/entitlements";
import type { ProfilePreviewData } from "@/lib/social";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type ProfileRow = {
  id: string;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
  bio: string | null;
  interest: string | null;
  verified: boolean | null;
};

export async function profilePreviewData(
  profileId: string,
): Promise<ProfilePreviewData | null> {
  if (!profileId || !UUID_RE.test(profileId)) return null;
  const viewer = await getUser();
  const admin = supabaseAdmin();

  const { data: profileData, error: profileError } = await admin
    .from("profiles")
    .select("id,display_name,username,avatar_url,bio,interest,verified")
    .eq("id", profileId)
    .maybeSingle();
  if (profileError || !profileData) return null;
  const profile = profileData as ProfileRow;
  const isSelf = Boolean(viewer && viewer.id === profile.id);

  const [
    followerCountResult,
    followingCountResult,
    followingResult,
    followerIdsResult,
    viewerFollowingResult,
    blockResult,
    avatarUrl,
    bannerUrl,
    premiumBadges,
  ] = await Promise.all([
    admin
      .from("follows")
      .select("follower_id", { count: "exact", head: true })
      .eq("following_id", profile.id),
    admin
      .from("follows")
      .select("following_id", { count: "exact", head: true })
      .eq("follower_id", profile.id),
    viewer && !isSelf
      ? admin
          .from("follows")
          .select("follower_id")
          .eq("follower_id", viewer.id)
          .eq("following_id", profile.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    viewer && !isSelf
      ? admin.from("follows").select("follower_id").eq("following_id", profile.id)
      : Promise.resolve({ data: [] }),
    viewer && !isSelf
      ? admin.from("follows").select("following_id").eq("follower_id", viewer.id)
      : Promise.resolve({ data: [] }),
    viewer && !isSelf
      ? admin
          .from("user_blocks")
          .select("blocker_id")
          .or(
            `and(blocker_id.eq.${viewer.id},blocked_id.eq.${profile.id}),and(blocker_id.eq.${profile.id},blocked_id.eq.${viewer.id})`,
          )
          .limit(1)
      : Promise.resolve({ data: [] }),
    signedAvatar(profile.avatar_url ?? null),
    signedBannerForUser(profile.id),
    premiumBadgeUserIds([profile.id]),
  ]);

  const followers =
    typeof followerCountResult.count === "number" ? followerCountResult.count : 0;
  const following =
    typeof followingCountResult.count === "number" ? followingCountResult.count : 0;
  const isFollowing = Boolean(
    (followingResult as { data?: { follower_id?: string } | null }).data,
  );
  const blockRows = (blockResult as { data?: { blocker_id?: string }[] }).data ?? [];
  const messageBlocked = blockRows.length > 0;

  let mutualCount = 0;
  let mutualNames: string[] = [];
  if (viewer && !isSelf) {
    const peerFollowers = new Set(
      (
        (followerIdsResult as { data?: { follower_id?: string }[] }).data ?? []
      ).map((row) => String(row.follower_id ?? "")),
    );
    const viewerFollowing = (
      (viewerFollowingResult as { data?: { following_id?: string }[] }).data ?? []
    )
      .map((row) => String(row.following_id ?? ""))
      .filter((id) => id && id !== profile.id && peerFollowers.has(id));
    mutualCount = viewerFollowing.length;
    if (viewerFollowing.length > 0) {
      const { data: mutualProfiles } = await admin
        .from("profiles")
        .select("display_name,username")
        .in("id", viewerFollowing.slice(0, 3));
      mutualNames = ((mutualProfiles ?? []) as { display_name: string | null; username: string | null }[])
        .map((row) => row.display_name?.trim() || row.username || "Member")
        .slice(0, 2);
    }
  }

  return {
    id: profile.id,
    name: profile.display_name?.trim() || profile.username || "Member",
    username: profile.username,
    avatarUrl,
    bannerUrl,
    bio: profile.bio?.trim() || null,
    interestLabel: profile.interest ? interestLabel(profile.interest) : null,
    followers,
    following,
    mutualCount,
    mutualNames,
    isFollowing,
    isSelf,
    canMessage: Boolean(viewer && !isSelf && profile.username && !messageBlocked),
    messageBlocked,
    verified: Boolean(profile.verified),
    premiumBadge: premiumBadges.has(profile.id),
  };
}
