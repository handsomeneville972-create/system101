import "server-only";

import { unstable_cache } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase-admin";
import type {
  BillingInterval,
  EntitlementMap,
  InvoiceItem,
  PaymentMethodSummary,
  PlanCode,
  PlanInfo,
  SubscriptionStatus,
  SubscriptionSummary,
} from "@/lib/subscription-types";

type PlanRow = {
  id: string;
  code: PlanCode;
  name: string;
  description: string | null;
  currency: string;
  monthly_price_cents: number;
  annual_price_cents: number;
  active: boolean;
  sort_order: number;
  paystack_plan_monthly_code: string | null;
  paystack_plan_annual_code: string | null;
};

type EntitlementRow = {
  plan_id: string;
  key: string;
  value: unknown;
};

type SubscriptionRow = {
  id: string;
  user_id: string;
  plan_id: string;
  billing_interval: BillingInterval;
  status: SubscriptionStatus;
  current_period_start: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  canceled_at: string | null;
  grace_until: string | null;
  pending_plan_id: string | null;
  pending_interval: BillingInterval | null;
  provider: string;
  provider_subscription_code: string | null;
  provider_plan_code: string | null;
};

function normalizeValue(value: unknown): EntitlementMap[string] {
  if (typeof value === "boolean" || typeof value === "number" || typeof value === "string") {
    return value;
  }
  if (value === null || value === undefined) return null;
  return String(value);
}

export async function loadPlanCatalogRaw(): Promise<PlanInfo[]> {
  const admin = supabaseAdmin();
  const [{ data: plans, error: plansError }, { data: entitlements, error: entitlementError }] =
    await Promise.all([
      admin
        .from("plans")
        .select(
          "id, code, name, description, currency, monthly_price_cents, annual_price_cents, active, sort_order, paystack_plan_monthly_code, paystack_plan_annual_code",
        )
        .order("sort_order", { ascending: true }),
      admin.from("plan_entitlements").select("plan_id, key, value"),
    ]);

  if (plansError || entitlementError) {
    console.error(
      "[subscriptions] plan catalog read failed",
      plansError?.message ?? entitlementError?.message,
    );
    return [];
  }

  const byPlan = new Map<string, EntitlementMap>();
  for (const row of (entitlements ?? []) as EntitlementRow[]) {
    const map = byPlan.get(row.plan_id) ?? {};
    map[row.key] = normalizeValue(row.value);
    byPlan.set(row.plan_id, map);
  }

  return ((plans ?? []) as PlanRow[])
    .map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      description: row.description,
      currency: row.currency,
      monthlyPriceCents: Number(row.monthly_price_cents ?? 0),
      annualPriceCents: Number(row.annual_price_cents ?? 0),
      active: Boolean(row.active),
      sortOrder: Number(row.sort_order ?? 0),
      paystackPlanMonthlyCode: row.paystack_plan_monthly_code,
      paystackPlanAnnualCode: row.paystack_plan_annual_code,
      entitlements: byPlan.get(row.id) ?? {},
    }))
    .filter((plan) => plan.id && plan.code);
}

export const getCachedPlanCatalog = unstable_cache(
  loadPlanCatalogRaw,
  ["subscription-plan-catalog-v1"],
  { revalidate: 120, tags: ["subscriptions", "entitlements"] },
);

export type SubscriptionSnapshot = {
  subscription: SubscriptionRow | null;
  pendingPlan: { id: string; code: PlanCode; name: string } | null;
  paymentMethod: PaymentMethodSummary | null;
  invoices: InvoiceItem[];
  planNames: Record<string, string>;
};

export async function loadSubscriptionSnapshotRaw(
  userId: string,
): Promise<SubscriptionSnapshot> {
  const admin = supabaseAdmin();
  const [subResult, methodResult, invoiceResult, planResult] = await Promise.all([
    admin
      .from("user_subscriptions")
      .select(
        "id, user_id, plan_id, billing_interval, status, current_period_start, current_period_end, cancel_at_period_end, canceled_at, grace_until, pending_plan_id, pending_interval, provider, provider_subscription_code, provider_plan_code",
      )
      .eq("user_id", userId)
      .maybeSingle(),
    admin
      .from("payment_methods")
      .select("id, brand, last4, exp_month, exp_year, is_default")
      .eq("user_id", userId)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    admin
      .from("invoices")
      .select(
        "id, number, plan_id, billing_interval, amount_cents, currency, status, period_start, period_end, paid_at, created_at, provider_reference, receipt_number",
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(24),
    admin.from("plans").select("id, code, name"),
  ]);

  const plans = (planResult.data ?? []) as { id: string; code: PlanCode; name: string }[];
  const planByCode = new Map(plans.map((plan) => [plan.id, plan]));
  const planNames = Object.fromEntries(plans.map((plan) => [plan.id, plan.name]));

  const rawSub = (subResult.data ?? null) as SubscriptionRow | null;
  const pendingPlan = rawSub?.pending_plan_id
    ? planByCode.get(rawSub.pending_plan_id) ?? null
    : null;

  const rawMethod = (methodResult.data ?? null) as {
    id: string;
    brand: string;
    last4: string | null;
    exp_month: number | null;
    exp_year: number | null;
    is_default: boolean;
  } | null;

  const invoices: InvoiceItem[] = (
    (invoiceResult.data ?? []) as {
      id: string;
      number: string;
      plan_id: string | null;
      billing_interval: BillingInterval | null;
      amount_cents: number;
      currency: string;
      status: InvoiceItem["status"];
      period_start: string | null;
      period_end: string | null;
      paid_at: string | null;
      created_at: string;
      provider_reference: string | null;
      receipt_number: string | null;
    }[]
  ).map((row) => ({
    id: row.id,
    number: row.number,
    planName: (row.plan_id && planNames[row.plan_id]) || "Subscription",
    billingInterval: row.billing_interval,
    amountCents: Number(row.amount_cents ?? 0),
    currency: row.currency ?? "USD",
    status: row.status,
    periodStart: row.period_start,
    periodEnd: row.period_end,
    paidAt: row.paid_at,
    createdAt: row.created_at,
    paymentReference: row.provider_reference,
    receiptNumber: row.receipt_number,
  }));

  return {
    subscription: rawSub,
    pendingPlan,
    paymentMethod: rawMethod
      ? {
          id: rawMethod.id,
          brand: rawMethod.brand,
          last4: rawMethod.last4,
          expMonth: rawMethod.exp_month,
          expYear: rawMethod.exp_year,
          isDefault: rawMethod.is_default,
        }
      : null,
    invoices,
    planNames,
  };
}

export const getCachedSubscriptionSnapshot = unstable_cache(
  loadSubscriptionSnapshotRaw,
  ["user-subscription-snapshot-v1"],
  {
    revalidate: 20,
    tags: ["subscriptions", "entitlements"],
  },
);

export function toSubscriptionSummary(
  row: SubscriptionRow | null,
  planLookup: Map<string, PlanInfo>,
  pendingPlanCode: PlanCode | null,
): SubscriptionSummary | null {
  if (!row) return null;
  const plan = planLookup.get(row.plan_id);
  return {
    id: row.id,
    planId: row.plan_id,
    planCode: (plan?.code ?? "basic") as PlanCode,
    planName: plan?.name ?? "Basic",
    status: row.status,
    billingInterval: row.billing_interval,
    currentPeriodStart: row.current_period_start,
    currentPeriodEnd: row.current_period_end,
    cancelAtPeriodEnd: Boolean(row.cancel_at_period_end),
    canceledAt: row.canceled_at,
    graceUntil: row.grace_until,
    pendingPlanCode,
    pendingInterval: row.pending_interval,
    provider: row.provider,
    providerSubscriptionCode: row.provider_subscription_code,
    providerPlanCode: row.provider_plan_code,
  };
}

export type RawSubscriptionRow = SubscriptionRow;
