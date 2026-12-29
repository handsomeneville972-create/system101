"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabaseServer } from "@/lib/supabase-server";
import { actionRateLimit } from "@/lib/action-limit";
import {
  clearSavedAccountRecords,
} from "@/lib/account-switcher";
import {
  DEFAULT_PREFERENCES,
  getUserPreferences,
  listPaymentHistory,
  listPaymentMethods,
  type UserPreferences,
} from "@/lib/data/settings";
import { authEmailRedirectUrl } from "@/lib/auth-urls";
import { SITE } from "@/lib/site";

export type SettingsActionResult = { ok: boolean; error?: string };

function clampTextSize(value: unknown) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 100;
  return Math.min(115, Math.max(90, Math.round(numeric / 5) * 5));
}

export async function updateUserPreferences(
  input: Partial<UserPreferences>
): Promise<SettingsActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  const limited = await actionRateLimit("settings.preferences", user.id, {
    limit: 120,
    windowMs: 60 * 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const current = await getUserPreferences(user.id);
  const next: UserPreferences = {
    textSize:
      input.textSize === undefined
        ? current.textSize
        : clampTextSize(input.textSize),
    reduceMotion:
      input.reduceMotion === undefined
        ? current.reduceMotion
        : Boolean(input.reduceMotion),
    hoverSpin:
      input.hoverSpin === undefined
        ? current.hoverSpin
        : Boolean(input.hoverSpin),
    highContrast:
      input.highContrast === undefined
        ? current.highContrast
        : Boolean(input.highContrast),
  };

  const { error } = await supabaseAdmin()
    .from("user_preferences")
    .upsert(
      {
        user_id: user.id,
        text_size: next.textSize,
        reduce_motion: next.reduceMotion,
        hover_spin: next.hoverSpin,
        high_contrast: next.highContrast,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
  if (error) return { ok: false, error: "Could not save preferences." };
  revalidatePath("/settings");
  return { ok: true };
}

export async function sendPasswordResetEmail(): Promise<SettingsActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  if (!user.email) return { ok: false, error: "Account has no email." };
  const limited = await actionRateLimit("settings.password_reset", user.id, {
    limit: 5,
    windowMs: 60 * 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const sb = await supabaseServer();
  const origin = process.env.NEXT_PUBLIC_SITE_URL || SITE.url;
  const { error } = await sb.auth.resetPasswordForEmail(user.email, {
    redirectTo: authEmailRedirectUrl(origin, "/auth/reset-password"),
  });
  if (error) return { ok: false, error: "Could not send the reset email." };
  return { ok: true };
}

export async function signOutEverywhere(): Promise<SettingsActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  const sb = await supabaseServer();
  const { error } = await sb.auth.signOut({ scope: "global" });
  if (error) return { ok: false, error: "Could not sign out everywhere." };
  await clearSavedAccountRecords();
  redirect("/");
}

export async function setDefaultPaymentMethod(
  id: string
): Promise<SettingsActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  const methodId = String(id ?? "");
  if (!methodId) return { ok: false, error: "Missing card." };
  const admin = supabaseAdmin();
  const { data: owned } = await admin
    .from("payment_methods")
    .select("id")
    .eq("id", methodId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!owned) return { ok: false, error: "Card not found." };

  await admin
    .from("payment_methods")
    .update({ is_default: false })
    .eq("user_id", user.id)
    .eq("is_default", true);
  const { error } = await admin
    .from("payment_methods")
    .update({ is_default: true, updated_at: new Date().toISOString() })
    .eq("id", methodId)
    .eq("user_id", user.id);
  if (error) return { ok: false, error: "Could not update the default card." };
  await admin.from("audit_log").insert({
    actor_id: user.id,
    action: "payment_method.default",
    metadata: { id: methodId },
  });
  revalidatePath("/settings");
  return { ok: true };
}

export async function removePaymentMethod(
  id: string
): Promise<SettingsActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  const methodId = String(id ?? "");
  if (!methodId) return { ok: false, error: "Missing card." };
  const admin = supabaseAdmin();
  const { data: owned } = await admin
    .from("payment_methods")
    .select("id, is_default")
    .eq("id", methodId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!owned) return { ok: false, error: "Card not found." };
  const { error } = await admin
    .from("payment_methods")
    .delete()
    .eq("id", methodId)
    .eq("user_id", user.id);
  if (error) return { ok: false, error: "Could not remove the card." };

  if (owned.is_default) {
    const { data: next } = await admin
      .from("payment_methods")
      .select("id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (next?.id) {
      await admin
        .from("payment_methods")
        .update({ is_default: true })
        .eq("id", next.id)
        .eq("user_id", user.id);
    }
  }
  await admin.from("audit_log").insert({
    actor_id: user.id,
    action: "payment_method.removed",
    metadata: { id: methodId },
  });
  revalidatePath("/settings");
  return { ok: true };
}

export async function setAdCampaignPaused(
  campaignId: string,
  paused: boolean
): Promise<SettingsActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  const id = String(campaignId ?? "");
  if (!id) return { ok: false, error: "Missing campaign." };
  const admin = supabaseAdmin();
  const { data: campaign } = await admin
    .from("app_ad_campaigns")
    .select("id, owner_id, status, ends_at")
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!campaign) return { ok: false, error: "Campaign not found." };
  const ended = campaign.ends_at && Date.parse(String(campaign.ends_at)) <= Date.now();
  if (paused) {
    if (campaign.status !== "active" || ended) {
      return { ok: false, error: "Only an active campaign can be paused." };
    }
    const { error } = await admin
      .from("app_ad_campaigns")
      .update({ status: "paused" })
      .eq("id", id)
      .eq("owner_id", user.id);
    if (error) return { ok: false, error: "Could not pause the campaign." };
  } else {
    if (campaign.status !== "paused") {
      return { ok: false, error: "Campaign is not paused." };
    }
    if (ended) {
      await admin
        .from("app_ad_campaigns")
        .update({ status: "expired" })
        .eq("id", id)
        .eq("owner_id", user.id);
      return {
        ok: false,
        error: "This campaign period ended. Extend it to run again.",
      };
    }
    const { error } = await admin
      .from("app_ad_campaigns")
      .update({ status: "active" })
      .eq("id", id)
      .eq("owner_id", user.id);
    if (error) return { ok: false, error: "Could not resume the campaign." };
  }
  revalidatePath("/settings");
  revalidatePath("/apps");
  revalidatePath("/home");
  return { ok: true };
}

export async function exportMyData(): Promise<{
  ok: boolean;
  error?: string;
  json?: string;
}> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  const limited = await actionRateLimit("settings.export", user.id, {
    limit: 5,
    windowMs: 60 * 60_000,
  });
  if (limited) return { ok: false, error: limited };

  const admin = supabaseAdmin();
  const [
    profile,
    preferences,
    methods,
    payments,
    campaigns,
    payout,
    payoutRequests,
  ] = await Promise.all([
    admin
      .from("profiles")
      .select("display_name, username, bio, goals, interest, avatar_url, created_at")
      .eq("id", user.id)
      .maybeSingle(),
    getUserPreferences(user.id),
    listPaymentMethods(user.id),
    listPaymentHistory(user.id),
    admin
      .from("app_ad_campaigns")
      .select(
        "tier, billing, price_kes_cents, brand_name, pitch, cta, destination_url, status, starts_at, ends_at, created_at"
      )
      .eq("owner_id", user.id),
    admin
      .from("payout_accounts")
      .select("bank_name, account_name, account_last4, country, currency, updated_at")
      .eq("user_id", user.id)
      .maybeSingle(),
    admin
      .from("payout_requests")
      .select("amount_cents, status, note, requested_at, decided_at, transfer_reference")
      .eq("seller_id", user.id),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    account: { id: user.id, email: user.email },
    profile: profile.data ?? null,
    preferences: preferences ?? DEFAULT_PREFERENCES,
    paymentMethods: (methods ?? []).map((method) => ({
      brand: method.brand,
      last4: method.last4,
      expMonth: method.expMonth,
      expYear: method.expYear,
      isDefault: method.isDefault,
      createdAt: method.createdAt,
    })),
    payments: payments ?? [],
    adCampaigns: campaigns.data ?? [],
    payoutAccount: payout.data ?? null,
    payoutRequests: payoutRequests.data ?? [],
  };
  return { ok: true, json: JSON.stringify(payload, null, 2) };
}
