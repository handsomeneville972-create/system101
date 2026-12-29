"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { actionRateLimit } from "@/lib/action-limit";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isAdmin } from "@/lib/admin";
import {
  createSubscriptionCheckout,
  decryptProviderToken,
  expireAndPublishDue,
  recurringConfigured,
  subscriptionGraceDays,
  type StartCheckoutResult,
} from "@/lib/subscription-billing";
import { disableSubscription, enableSubscription } from "@/lib/paystack";
import {
  getViewerEntitlements,
  invalidateEntitlementCache,
  planRank,
} from "@/lib/entitlements";
import type { BillingInterval, EntitlementValue } from "@/lib/subscription-types";

export type SubscriptionActionResult =
  | { ok: true; message?: string; scheduledFor?: string }
  | { ok: false; error: string; mode?: string };

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function startSubscriptionCheckout(
  planCode: string,
  interval: BillingInterval,
): Promise<StartCheckoutResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  const limited = await actionRateLimit("subscription.checkout", user.id, {
    limit: 20,
    windowMs: 10 * 60_000,
  });
  if (limited) return { ok: false, error: limited };
  if (!planCode) return { ok: false, error: "Choose a plan." };
  return createSubscriptionCheckout({
    userId: user.id,
    email: user.email,
    planCode,
    interval,
  });
}

async function providerRefsForUser(userId: string) {
  const admin = supabaseAdmin();
  const { data } = await admin
    .from("user_subscriptions")
    .select(
      "id, provider_subscription_code, provider_email_token_encrypted, status, current_period_end, plan_id, billing_interval, cancel_at_period_end",
    )
    .eq("user_id", userId)
    .maybeSingle();
  return data as {
    id: string;
    provider_subscription_code: string | null;
    provider_email_token_encrypted: string | null;
    status: string;
    current_period_end: string;
    plan_id: string;
    billing_interval: BillingInterval;
    cancel_at_period_end: boolean;
  } | null;
}

async function disableProviderSubscription(sub: {
  provider_subscription_code: string | null;
  provider_email_token_encrypted: string | null;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!sub.provider_subscription_code) return { ok: true };
  if (!recurringConfigured()) {
    return {
      ok: false,
      error: "Recurring billing is not configured yet, so this subscription cannot be cancelled automatically.",
    };
  }
  const token = await decryptProviderToken(sub.provider_email_token_encrypted);
  if (!token) {
    return { ok: false, error: "Could not verify the billing subscription token." };
  }
  try {
    await disableSubscription({
      subscriptionCode: sub.provider_subscription_code,
      token,
    });
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not cancel billing with Paystack. Try again." };
  }
}

async function enableProviderSubscription(sub: {
  provider_subscription_code: string | null;
  provider_email_token_encrypted: string | null;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!sub.provider_subscription_code) return { ok: true };
  if (!recurringConfigured()) {
    return { ok: false, error: "Recurring billing is not configured yet." };
  }
  const token = await decryptProviderToken(sub.provider_email_token_encrypted);
  if (!token) return { ok: false, error: "Could not verify the billing subscription token." };
  try {
    await enableSubscription({
      subscriptionCode: sub.provider_subscription_code,
      token,
    });
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not resume billing with Paystack. Try again." };
  }
}

export async function cancelSubscription(): Promise<SubscriptionActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  const limited = await actionRateLimit("subscription.cancel", user.id, {
    limit: 10,
    windowMs: 10 * 60_000,
  });
  if (limited) return { ok: false, error: limited };
  const admin = supabaseAdmin();
  const sub = await providerRefsForUser(user.id);
  if (!sub) return { ok: false, error: "No subscription to cancel." };
  const { data: basicPlan } = await admin
    .from("plans")
    .select("id")
    .eq("code", "basic")
    .maybeSingle();
  if (!basicPlan?.id) return { ok: false, error: "Basic plan is not configured." };
  if (Date.parse(sub.current_period_end) <= Date.now()) {
    return { ok: false, error: "This subscription has already ended." };
  }
  if (sub.cancel_at_period_end) {
    return { ok: true, message: "Cancellation is already scheduled." };
  }
  const disabled = await disableProviderSubscription(sub);
  if (!disabled.ok) return { ok: false, error: disabled.error };

  const now = new Date().toISOString();
  const { error } = await admin
    .from("user_subscriptions")
    .update({
      cancel_at_period_end: true,
      canceled_at: now,
      pending_plan_id: basicPlan.id,
      pending_interval: "monthly",
      updated_at: now,
    })
    .eq("id", sub.id);
  if (error) return { ok: false, error: "Could not cancel the subscription." };
  await admin.from("audit_log").insert({
    actor_id: user.id,
    action: "subscription.canceled",
    metadata: { subscription_id: sub.id },
  });
  invalidateEntitlementCache(user.id);
  revalidatePath("/subscription");
  return {
    ok: true,
    message: "Your plan stays active until the end of the current period.",
    scheduledFor: sub.current_period_end,
  };
}

export async function resumeSubscription(): Promise<SubscriptionActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  const limited = await actionRateLimit("subscription.resume", user.id, {
    limit: 10,
    windowMs: 10 * 60_000,
  });
  if (limited) return { ok: false, error: limited };
  const admin = supabaseAdmin();
  const sub = await providerRefsForUser(user.id);
  if (!sub) return { ok: false, error: "No subscription to resume." };
  if (!sub.cancel_at_period_end) return { ok: true, message: "Subscription is already active." };
  if (Date.parse(sub.current_period_end) <= Date.now()) {
    return { ok: false, error: "This subscription has ended. Choose a plan to subscribe again." };
  }
  const enabled = await enableProviderSubscription(sub);
  if (!enabled.ok) return { ok: false, error: enabled.error };
  const { error } = await admin
    .from("user_subscriptions")
    .update({
      cancel_at_period_end: false,
      canceled_at: null,
      pending_plan_id: null,
      pending_interval: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", sub.id);
  if (error) return { ok: false, error: "Could not resume the subscription." };
  await admin.from("audit_log").insert({
    actor_id: user.id,
    action: "subscription.resumed",
    metadata: { subscription_id: sub.id },
  });
  invalidateEntitlementCache(user.id);
  revalidatePath("/subscription");
  return { ok: true, message: "Subscription resumed." };
}

export async function scheduleDowngrade(
  planCode: string,
  interval: BillingInterval,
): Promise<SubscriptionActionResult> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Please sign in first." };
  const limited = await actionRateLimit("subscription.downgrade", user.id, {
    limit: 10,
    windowMs: 10 * 60_000,
  });
  if (limited) return { ok: false, error: limited };
  const admin = supabaseAdmin();
  const { data: targetData } = await admin
    .from("plans")
    .select("id, code, name, active")
    .eq("code", planCode)
    .eq("active", true)
    .maybeSingle();
  const target = targetData as { id: string; code: string; name: string; active: boolean } | null;
  if (!target) return { ok: false, error: "Plan not found." };
  const effective = await getViewerEntitlements(user.id);
  if (!effective.isPaid || !effective.subscription) {
    return { ok: false, error: "No active paid plan to downgrade." };
  }
  if (planRank(target.code) >= planRank(effective.plan.code)) {
    return { ok: false, error: "Choose a lower plan to downgrade, or use checkout to upgrade." };
  }
  const sub = await providerRefsForUser(user.id);
  if (!sub) return { ok: false, error: "Subscription not found." };
  if (Date.parse(sub.current_period_end) <= Date.now()) {
    return { ok: false, error: "This subscription has already ended." };
  }
  const disabled = await disableProviderSubscription(sub);
  if (!disabled.ok) return { ok: false, error: disabled.error };

  const now = new Date().toISOString();
  const { error } = await admin
    .from("user_subscriptions")
    .update({
      cancel_at_period_end: true,
      canceled_at: now,
      pending_plan_id: target.id,
      pending_interval: target.code === "basic" ? "monthly" : interval,
      updated_at: now,
    })
    .eq("id", sub.id);
  if (error) return { ok: false, error: "Could not schedule the downgrade." };
  await admin.from("audit_log").insert({
    actor_id: user.id,
    action: "subscription.downgrade_scheduled",
    metadata: { subscription_id: sub.id, plan_code: target.code, interval },
  });
  invalidateEntitlementCache(user.id);
  revalidatePath("/subscription");
  return {
    ok: true,
    message:
      target.code === "basic"
        ? `Your plan switches to Basic on ${new Date(sub.current_period_end).toLocaleDateString()}.`
        : `Your plan switches to ${target.name} at the end of the current period.`,
    scheduledFor: sub.current_period_end,
  };
}

/* ----------------------------- Admin actions ----------------------------- */

async function requireAdminUser() {
  const user = await getUser();
  if (!user || !isAdmin(user.email)) return null;
  return user;
}

const NUMERIC_KEYS = new Set([
  "video_max_seconds",
  "video_max_mb",
  "attachment_max_mb",
  "signal_bundle_mb",
  "rooms_limit",
  "guilds_limit",
  "app_listings_limit",
]);

const STRING_KEYS = new Set(["media_quality", "analytics_level"]);

export async function updatePlanPricingAdmin(
  planId: string,
  monthlyPriceCents: number,
  annualPriceCents: number,
): Promise<{ ok: boolean; error?: string }> {
  const user = await requireAdminUser();
  if (!user) return { ok: false, error: "Not allowed." };
  if (!UUID_RE.test(planId)) return { ok: false, error: "Plan not found." };
  if (!Number.isInteger(monthlyPriceCents) || monthlyPriceCents < 0 || monthlyPriceCents > 10_000_000) {
    return { ok: false, error: "Enter a valid monthly price in cents." };
  }
  if (!Number.isInteger(annualPriceCents) || annualPriceCents < 0 || annualPriceCents > 10_000_000) {
    return { ok: false, error: "Enter a valid annual price in cents." };
  }
  const admin = supabaseAdmin();
  const { data: plan } = await admin.from("plans").select("id, code").eq("id", planId).maybeSingle();
  if (!plan) return { ok: false, error: "Plan not found." };
  if (plan.code === "basic" && (monthlyPriceCents !== 0 || annualPriceCents !== 0)) {
    return { ok: false, error: "Basic is always free." };
  }
  const { error } = await admin
    .from("plans")
    .update({
      monthly_price_cents: monthlyPriceCents,
      annual_price_cents: annualPriceCents,
      paystack_plan_monthly_code: null,
      paystack_plan_annual_code: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", planId);
  if (error) return { ok: false, error: "Could not update plan pricing." };
  await admin.from("audit_log").insert({
    actor_id: user.id,
    action: "plan.pricing_updated",
    metadata: {
      plan_id: planId,
      monthly_price_cents: monthlyPriceCents,
      annual_price_cents: annualPriceCents,
    },
  });
  invalidateEntitlementCache();
  revalidatePath("/admin/subscriptions");
  revalidatePath("/subscription");
  return { ok: true };
}

export async function updatePlanEntitlementsAdmin(
  planId: string,
  updates: Record<string, EntitlementValue>,
): Promise<{ ok: boolean; error?: string }> {
  const user = await requireAdminUser();
  if (!user) return { ok: false, error: "Not allowed." };
  if (!UUID_RE.test(planId)) return { ok: false, error: "Plan not found." };
  const admin = supabaseAdmin();
  const rows: { plan_id: string; key: string; value: EntitlementValue; updated_at: string }[] = [];
  const now = new Date().toISOString();
  for (const [key, raw] of Object.entries(updates)) {
    let value: EntitlementValue;
    if (NUMERIC_KEYS.has(key)) {
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 0) return { ok: false, error: `${key} must be a non-negative number.` };
      value = key.endsWith("_seconds") || key.endsWith("_mb") || key.endsWith("_limit")
        ? Math.round(n)
        : n;
    } else if (STRING_KEYS.has(key)) {
      const s = String(raw ?? "").trim();
      if (key === "analytics_level" && !["none", "standard", "advanced"].includes(s)) {
        return { ok: false, error: "Analytics level must be none, standard or advanced." };
      }
      if (key === "media_quality" && !["standard", "high", "ultra"].includes(s)) {
        return { ok: false, error: "Media quality must be standard, high or ultra." };
      }
      value = s;
    } else {
      value = Boolean(raw);
    }
    rows.push({ plan_id: planId, key, value, updated_at: now });
  }
  if (rows.length === 0) return { ok: true };
  const { error } = await admin
    .from("plan_entitlements")
    .upsert(rows, { onConflict: "plan_id,key" });
  if (error) return { ok: false, error: "Could not update plan entitlements." };
  await admin.from("audit_log").insert({
    actor_id: user.id,
    action: "plan.entitlements_updated",
    metadata: { plan_id: planId, keys: rows.map((row) => row.key) },
  });
  invalidateEntitlementCache();
  revalidatePath("/admin/subscriptions");
  revalidatePath("/subscription");
  return { ok: true };
}

export async function updateFeatureFlagAdmin(
  key: string,
  enabled: boolean,
): Promise<{ ok: boolean; error?: string }> {
  const user = await requireAdminUser();
  if (!user) return { ok: false, error: "Not allowed." };
  if (!key) return { ok: false, error: "Missing flag." };
  const admin = supabaseAdmin();
  const { error } = await admin
    .from("feature_flags")
    .update({ enabled: Boolean(enabled), updated_at: new Date().toISOString() })
    .eq("key", key);
  if (error) return { ok: false, error: "Could not update feature flag." };
  await admin.from("audit_log").insert({
    actor_id: user.id,
    action: "feature_flag.updated",
    metadata: { key, enabled: Boolean(enabled) },
  });
  revalidatePath("/admin/subscriptions");
  return { ok: true };
}

export async function reconcileSubscriptionsAdmin(): Promise<{
  ok: boolean;
  error?: string;
  result?: Awaited<ReturnType<typeof expireAndPublishDue>>;
}> {
  const user = await requireAdminUser();
  if (!user) return { ok: false, error: "Not allowed." };
  try {
    const result = await expireAndPublishDue();
    revalidatePath("/admin/subscriptions");
    revalidatePath("/subscription");
    return { ok: true, result };
  } catch {
    return { ok: false, error: "Reconciliation failed." };
  }
}

export async function subscriptionConfigForAdmin(): Promise<{
  recurringConfigured: boolean;
  graceDays: number;
}> {
  return {
    recurringConfigured: recurringConfigured(),
    graceDays: subscriptionGraceDays(),
  };
}
