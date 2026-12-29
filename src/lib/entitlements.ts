import "server-only";

import { revalidatePath, revalidateTag } from "next/cache";
import { connection } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import {
  getCachedPlanCatalog,
  getCachedSubscriptionSnapshot,
  toSubscriptionSummary,
  type SubscriptionSnapshot,
} from "@/lib/data/subscriptions";
import type {
  EntitlementMap,
  PlanCode,
  PlanInfo,
  SubscriptionSummary,
  ViewerEntitlements,
} from "@/lib/subscription-types";

export const LONG_FORM_POST_MAX_LENGTH = 20000;
export const STANDARD_POST_MAX_LENGTH = 1200;

const BASIC_FALLBACK_ENTITLEMENTS: EntitlementMap = {
  video_max_seconds: 120,
  video_max_mb: 100,
  attachment_max_mb: 10,
  signal_bundle_mb: 25,
  media_quality: "standard",
  rooms_limit: 10,
  guilds_limit: 3,
  app_listings_limit: 1,
  analytics_level: "none",
  ad_free: false,
  local_ai: true,
  edit_history: false,
  scheduled_posts: false,
  advanced_search: false,
  chat_organization: false,
  signal_bundle_types: false,
  post_analytics: false,
  shelf_collections: false,
  bookmark_folders: false,
  profile_themes: false,
  banner_customization: false,
  guild_customization: false,
  private_paid_guilds: false,
  subscriber_posts: false,
  multiple_app_listings: false,
  long_form_posts: false,
  premium_badge: false,
  early_access: false,
  priority_support: false,
  pinned_archived_rooms: false,
  app_listing_analytics: false,
  audience_analytics_export: false,
};

const FALLBACK_BASIC_PLAN: PlanInfo = {
  id: "fallback-basic",
  code: "basic",
  name: "Basic",
  description: "Start here.",
  currency: "USD",
  monthlyPriceCents: 0,
  annualPriceCents: 0,
  active: true,
  sortOrder: 0,
  paystackPlanMonthlyCode: null,
  paystackPlanAnnualCode: null,
  entitlements: BASIC_FALLBACK_ENTITLEMENTS,
};

export function planRank(code: PlanCode | string | null | undefined): number {
  if (code === "plus") return 2;
  if (code === "pro") return 1;
  return 0;
}

export function entitlementBool(ent: ViewerEntitlements, key: string): boolean {
  const value = ent.values[key];
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value > 0;
  if (typeof value === "string") {
    return ["true", "1", "yes", "standard", "advanced", "high", "ultra"].includes(
      value.toLowerCase(),
    );
  }
  return false;
}

export function entitlementNumber(
  ent: ViewerEntitlements,
  key: string,
  fallback: number,
): number {
  const value = ent.values[key];
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function entitlementString(
  ent: ViewerEntitlements,
  key: string,
  fallback: string,
): string {
  const value = ent.values[key];
  return typeof value === "string" && value.trim() ? value : fallback;
}

export function maxPostLength(ent: ViewerEntitlements): number {
  return entitlementBool(ent, "long_form_posts")
    ? LONG_FORM_POST_MAX_LENGTH
    : STANDARD_POST_MAX_LENGTH;
}

export function attachmentMaxMb(ent: ViewerEntitlements): number {
  return Math.max(1, Math.round(entitlementNumber(ent, "attachment_max_mb", 10)));
}

export function signalBundleMaxMb(ent: ViewerEntitlements): number {
  return Math.max(1, Math.round(entitlementNumber(ent, "signal_bundle_mb", 25)));
}

export function roomsLimit(ent: ViewerEntitlements): number {
  return Math.max(1, Math.round(entitlementNumber(ent, "rooms_limit", 10)));
}

export function guildsLimit(ent: ViewerEntitlements): number {
  return Math.max(1, Math.round(entitlementNumber(ent, "guilds_limit", 3)));
}

export function appListingsLimit(ent: ViewerEntitlements): number {
  return Math.max(1, Math.round(entitlementNumber(ent, "app_listings_limit", 1)));
}

export function videoMaxSeconds(ent: ViewerEntitlements): number {
  return Math.max(1, Math.round(entitlementNumber(ent, "video_max_seconds", 120)));
}

export function videoMaxMb(ent: ViewerEntitlements): number {
  return Math.max(1, Math.round(entitlementNumber(ent, "video_max_mb", 100)));
}

export function analyticsLevel(ent: ViewerEntitlements): "none" | "standard" | "advanced" {
  const raw = entitlementString(ent, "analytics_level", "none").toLowerCase();
  if (raw === "advanced") return "advanced";
  if (raw === "standard") return "standard";
  return "none";
}

const FEATURE_PLAN: Record<string, "Pro" | "Plus"> = {
  edit_history: "Pro",
  scheduled_posts: "Pro",
  advanced_search: "Pro",
  chat_organization: "Pro",
  signal_bundle_types: "Pro",
  post_analytics: "Pro",
  shelf_collections: "Pro",
  bookmark_folders: "Pro",
  profile_themes: "Pro",
  banner_customization: "Pro",
  guild_customization: "Pro",
  app_listing_analytics: "Pro",
  private_paid_guilds: "Plus",
  subscriber_posts: "Plus",
  multiple_app_listings: "Plus",
  long_form_posts: "Plus",
  premium_badge: "Plus",
  early_access: "Plus",
  priority_support: "Plus",
  pinned_archived_rooms: "Plus",
  audience_analytics_export: "Plus",
};

export function featureRequiredPlan(key: string): "Pro" | "Plus" {
  return FEATURE_PLAN[key] ?? "Pro";
}

export function featureDenied(
  ent: ViewerEntitlements,
  key: string,
  label: string,
): { ok: true } | { ok: false; error: string } {
  if (entitlementBool(ent, key)) return { ok: true };
  return {
    ok: false,
    error: `${label} requires ${featureRequiredPlan(key)}.`,
  };
}

function buildPlan(
  catalog: PlanInfo[],
  code: PlanCode,
  fallbackPlan?: PlanInfo,
): PlanInfo {
  const found = catalog.find((plan) => plan.code === code);
  if (found) return found;
  const basic = catalog.find((plan) => plan.code === "basic");
  if (code === "basic") {
    return basic ?? FALLBACK_BASIC_PLAN;
  }
  if (fallbackPlan) return fallbackPlan;
  return basic ?? FALLBACK_BASIC_PLAN;
}

function evaluateEntitlements(
  catalog: PlanInfo[],
  snapshot: SubscriptionSnapshot,
): ViewerEntitlements {
  const basicPlan = buildPlan(catalog, "basic");
  const basicLookup = catalog.find((plan) => plan.code === "basic");
  const planById = new Map(catalog.map((plan) => [plan.id, plan]));
  const now = Date.now();
  const raw = snapshot.subscription;

  let effectivePlan = basicPlan;
  let accessStatus: ViewerEntitlements["accessStatus"] = "free";
  let subscription: SubscriptionSummary | null = null;

  if (raw) {
    const pendingCode = snapshot.pendingPlan?.code ?? null;
    subscription = toSubscriptionSummary(raw, planById, pendingCode);
    const periodEnd = Date.parse(raw.current_period_end);
    const graceEnd = Date.parse(raw.grace_until ?? raw.current_period_end);
    const rawPlan = planById.get(raw.plan_id) ?? basicPlan;

    if (raw.status === "active" && Number.isFinite(periodEnd) && periodEnd > now) {
      effectivePlan = rawPlan;
      accessStatus = raw.cancel_at_period_end ? "canceled_period_end" : "active";
    } else if (raw.status === "past_due" && Number.isFinite(graceEnd) && graceEnd > now) {
      effectivePlan = rawPlan;
      accessStatus = "past_due";
    } else if (raw.status === "active" && rawPlan.code === "basic") {
      effectivePlan = basicPlan;
      accessStatus = "active";
    } else {
      effectivePlan = basicPlan;
      accessStatus =
        raw.cancel_at_period_end || raw.status === "canceled"
          ? "canceled_period_end"
          : "expired";
    }
  }

  if (effectivePlan.code === "basic") {
    // A free plan never grants paid features even if legacy rows exist.
    effectivePlan = basicPlan;
  }

  const baseValues: EntitlementMap = {
    ...BASIC_FALLBACK_ENTITLEMENTS,
    ...(basicLookup?.entitlements ?? basicPlan.entitlements ?? {}),
  };
  const values: EntitlementMap =
    effectivePlan.code === "basic"
      ? baseValues
      : { ...baseValues, ...effectivePlan.entitlements };

  const isPaid = effectivePlan.code !== "basic" && (accessStatus === "active" || accessStatus === "past_due" || accessStatus === "canceled_period_end");

  return {
    plan: effectivePlan,
    planCode: effectivePlan.code,
    accessStatus,
    isPaid,
    subscription,
    values,
  };
}

export async function getUserEntitlements(
  userId: string | null | undefined,
): Promise<ViewerEntitlements> {
  const [catalog, snapshot] = await Promise.all([
    getCachedPlanCatalog().catch(() => [] as PlanInfo[]),
    userId
      ? getCachedSubscriptionSnapshot(userId).catch((): SubscriptionSnapshot => ({
          subscription: null,
          pendingPlan: null,
          paymentMethod: null,
          invoices: [],
          planNames: {},
        }))
      : Promise.resolve<SubscriptionSnapshot>({
          subscription: null,
          pendingPlan: null,
          paymentMethod: null,
          invoices: [],
          planNames: {},
        }),
  ]);
  return evaluateEntitlements(catalog, snapshot);
}

export async function getViewerEntitlements(
  userId: string | null | undefined,
): Promise<ViewerEntitlements> {
  await connection();
  return getUserEntitlements(userId);
}

export async function premiumBadgeUserIds(userIds: string[]): Promise<Set<string>> {
  const ids = Array.from(new Set(userIds.filter(Boolean)));
  if (ids.length === 0) return new Set();
  await connection();
  const admin = supabaseAdmin();
  const { data: plans } = await admin
    .from("plan_entitlements")
    .select("plan_id")
    .eq("key", "premium_badge")
    .eq("value", true);
  const premiumPlanIds = new Set(
    ((plans ?? []) as { plan_id: string }[]).map((row) => row.plan_id),
  );
  if (premiumPlanIds.size === 0) return new Set();
  const { data: subs } = await admin
    .from("user_subscriptions")
    .select("user_id, plan_id, status, current_period_end, grace_until")
    .in("user_id", ids);
  const now = Date.now();
  const result = new Set<string>();
  for (const row of (subs ?? []) as {
    user_id: string;
    plan_id: string;
    status: string;
    current_period_end: string;
    grace_until: string | null;
  }[]) {
    if (!premiumPlanIds.has(row.plan_id)) continue;
    const activeOk = row.status === "active" && Date.parse(row.current_period_end) > now;
    const pastDueOk =
      row.status === "past_due" &&
      Date.parse(row.grace_until ?? row.current_period_end) > now;
    if (activeOk || pastDueOk) result.add(row.user_id);
  }
  return result;
}

export async function hasPremiumBadge(userId: string | null | undefined): Promise<boolean> {
  if (!userId) return false;
  const ids = await premiumBadgeUserIds([userId]);
  return ids.has(userId);
}

export function invalidateEntitlementCache(userId?: string | null) {
  try {
    revalidateTag("entitlements", "max");
    revalidateTag("subscriptions", "max");
    if (userId) revalidateTag(`entitlements:${userId}`, "max");
    revalidatePath("/subscription");
    revalidatePath("/settings");
    revalidatePath("/home");
    revalidatePath("/profile");
  } catch {
    // Cache invalidation is best-effort outside a request context.
  }
}
