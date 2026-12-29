"use server";

import { getUser } from "@/lib/auth";
import { actionRateLimit } from "@/lib/action-limit";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabaseServer } from "@/lib/supabase-server";
import { profilePreviewData } from "@/lib/data/social-profile";
import type { ProfilePreviewData } from "@/lib/social";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ProfilePreviewResult =
  | { ok: true; preview: ProfilePreviewData }
  | { ok: false; error: string };

export async function getProfilePreviewAction(
  profileId: string,
): Promise<ProfilePreviewResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!profileId || !UUID_RE.test(profileId)) {
    return { ok: false, error: "Member not found." };
  }
  const limited = await actionRateLimit("social.profile.preview", user.id, {
    limit: 300,
    windowMs: 10 * 60_000,
  });
  if (limited) return { ok: false, error: limited };
  try {
    const preview = await profilePreviewData(profileId);
    if (!preview) return { ok: false, error: "Member not found." };
    return { ok: true, preview };
  } catch {
    return { ok: false, error: "Could not load that profile." };
  }
}

export type ToggleFollowResult =
  | { ok: true; following: boolean; followers: number }
  | { ok: false; error: string };

export async function toggleFollowAction(
  peerId: string,
  follow: boolean,
): Promise<ToggleFollowResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!peerId || !UUID_RE.test(peerId) || peerId === user.id) {
    return { ok: false, error: "Member not found." };
  }
  const limited = await actionRateLimit("social.follow", user.id, {
    limit: 90,
    windowMs: 10 * 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const result = follow
    ? await sb
        .from("follows")
        .upsert(
          { follower_id: user.id, following_id: peerId },
          { onConflict: "follower_id,following_id", ignoreDuplicates: true },
        )
    : await sb
        .from("follows")
        .delete()
        .eq("follower_id", user.id)
        .eq("following_id", peerId);
  if (result.error) {
    console.error("toggleFollowAction", result.error.message);
    return { ok: false, error: "Could not update follow status." };
  }

  const { count } = await supabaseAdmin()
    .from("follows")
    .select("follower_id", { count: "exact", head: true })
    .eq("following_id", peerId);
  return {
    ok: true,
    following: follow,
    followers: typeof count === "number" ? count : 0,
  };
}
