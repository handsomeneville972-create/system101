"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { getUser } from "@/lib/auth";
import { isAdmin } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { TAGS } from "@/lib/cache";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function setProfileVerificationAdmin(
  profileId: string,
  verified: boolean,
): Promise<{ ok: boolean; error?: string }> {
  const user = await getUser();
  if (!user || !isAdmin(user.email)) return { ok: false, error: "Not allowed." };
  if (!UUID_RE.test(profileId)) return { ok: false, error: "Member not found." };
  const admin = supabaseAdmin();
  const { data: profile } = await admin
    .from("profiles")
    .select("id, username")
    .eq("id", profileId)
    .maybeSingle();
  if (!profile) return { ok: false, error: "Member not found." };
  const now = new Date().toISOString();
  const { error } = await admin
    .from("profiles")
    .update({
      verified: Boolean(verified),
      verified_at: verified ? now : null,
    })
    .eq("id", profileId);
  if (error) return { ok: false, error: "Could not update verification." };
  await admin.from("audit_log").insert({
    actor_id: user.id,
    action: verified ? "profile.verified" : "profile.unverified",
    metadata: { profile_id: profileId, username: profile.username },
  });
  try {
    revalidateTag(TAGS.profiles, "max");
    revalidateTag("entitlements", "max");
  } catch {}
  revalidatePath("/admin/verifications");
  revalidatePath("/home");
  revalidatePath("/messages");
  revalidatePath("/search");
  revalidatePath("/subscription");
  if (profile.username) revalidatePath(`/@${profile.username}`);
  return { ok: true };
}
