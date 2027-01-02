import "server-only";

import { interestLabel } from "@/lib/domain";
import { getUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { signedAvatar, signedBannerForUser } from "@/lib/data/profiles";
import { userProfileMeta } from "@/lib/data/profiles";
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

type ConnectionRow = { a: string; b: string };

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

  const [meta, avatarUrl, bannerUrl, premiumBadges] = await Promise.all([
    viewer ? userProfileMeta(profile.id) : Promise.resolve(null),
    signedAvatar(profile.avatar_url ?? null),
    signedBannerForUser(profile.id),
    premiumBadgeUserIds([profile.id]),
  ]);

  const genderDisplay = meta?.genderDisplay ?? "prefer_not_to_say";

  // Network connections for this profile (mutual/two-way via connections table).
  // Network count = users this profile has networked with (outgoing).
  // Networking count = users who have networked with this profile (incoming).
  // Since connections are mutual, both counts are identical but tracked separately
  // for UI clarity and future-proofing.
  const [
    connectionRows,
    isNetworkedResult,
    blockResult,
  ] = await Promise.all([
    viewer && !isSelf
      ? admin
          .from("connections")
          .select("a, b")
          .or(`a.eq.${profileId},b.eq.${profileId}`)
      : Promise.resolve({ data: [] as ConnectionRow[] }),
    viewer && !isSelf
      ? admin
          .from("connections")
          .select("a")
          .or(
            `and(a.eq.${viewer.id},b.eq.${profileId}),and(b.eq.${viewer.id},a.eq.${profileId})`,
          )
          .maybeSingle()
      : Promise.resolve({ data: null }),
    viewer && !isSelf
      ? admin
          .from("user_blocks")
          .select("blocker_id")
          .or(
            `and(blocker_id.eq.${viewer.id},blocked_id.eq.${profile.id}),and(blocker_id.eq.${profile.id},blocked_id.eq.${viewer.id})`,
          )
          .limit(1)
      : Promise.resolve({ data: [] }),
  ]);

  const connectionRowsData = (connectionRows as { data?: unknown }).data;
  const connectionList = Array.isArray(connectionRowsData)
    ? (connectionRowsData as ConnectionRow[])
    : [];
  const connectedIds = new Set(
    connectionList.map((row) =>
      row.a === profileId ? row.b : row.a,
    ),
  );
  const networkCount = connectedIds.size;

  // Incoming networking count: rows where this profile is the `b` side (someone networked with them).
  // Since connections are mutual and stored canonically (a < b), we count all connections
  // involving this profile. In a mutual system networkCount === networkingCount.
  const networkingCount = connectionList.length;

  const isNetworked = Boolean(
    (isNetworkedResult as { data?: { a?: string } | null }).data,
  );
  const blockRows = (blockResult as { data?: { blocker_id?: string }[] }).data ?? [];
  const messageBlocked = blockRows.length > 0;

  // Mutual names: viewers who are networked with both the profile owner and the current viewer.
  let mutualCount = 0;
  let mutualNames: string[] = [];
  if (viewer && !isSelf && networkCount > 0) {
    const viewerConnections = await admin
      .from("connections")
      .select("a, b")
      .or(`a.eq.${viewer.id},b.eq.${viewer.id}`);
    const viewerConnectedIds = new Set(
      ((viewerConnections.data ?? []) as ConnectionRow[]).map((row) =>
        row.a === viewer.id ? row.b : row.a,
      ),
    );
    const mutualIds = [...connectedIds].filter((id) => viewerConnectedIds.has(id));
    mutualCount = mutualIds.length;
    if (mutualIds.length > 0) {
      const { data: mutualProfiles } = await admin
        .from("profiles")
        .select("display_name,username")
        .in("id", mutualIds.slice(0, 3));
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
    networkCount,
    networkingCount,
    mutualCount,
    mutualNames,
    isNetworked,
    genderDisplay,
    isSelf,
    canMessage: Boolean(viewer && !isSelf && profile.username && !messageBlocked),
    messageBlocked,
    verified: Boolean(profile.verified),
    premiumBadge: premiumBadges.has(profile.id),
  };
}
