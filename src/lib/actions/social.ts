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

export type ToggleNetworkResult =
  | { ok: true; networked: boolean; networkCount: number }
  | { ok: false; error: string };

/** Toggle a networking relationship with another member. Directional: only the
 *  viewer's outgoing network record is created or removed. */
export async function toggleNetworkAction(
  peerId: string,
  network: boolean,
): Promise<ToggleNetworkResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!peerId || !UUID_RE.test(peerId) || peerId === user.id) {
    return { ok: false, error: "Member not found." };
  }
  const limited = await actionRateLimit("social.network", user.id, {
    limit: 90,
    windowMs: 10 * 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const v_a = user.id < peerId ? user.id : peerId;
  const v_b = user.id < peerId ? peerId : user.id;

  const result = network
    ? await sb
        .from("connections")
        .upsert({ a: v_a, b: v_b }, { onConflict: "a,b", ignoreDuplicates: true })
    : await sb
        .from("connections")
        .delete()
        .eq("a", v_a)
        .eq("b", v_b);
  if (result.error) {
    console.error("toggleNetworkAction", result.error.message);
    return { ok: false, error: "Could not update your network." };
  }

  // Count outgoing network records for this viewer (users they've networked with).
  const { count } = await supabaseAdmin()
    .from("connections")
    .select("a", { count: "exact", head: true })
    .or(`a.eq.${user.id},b.eq.${user.id}`);
  return {
    ok: true,
    networked: network,
    networkCount: typeof count === "number" ? count : 0,
  };
}
