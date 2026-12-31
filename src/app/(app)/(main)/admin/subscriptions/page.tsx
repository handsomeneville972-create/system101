import dynamic from "next/dynamic";
import { notFound, redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { getUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { recurringConfigured, subscriptionGraceDays } from "@/lib/subscription-billing";
import { TablePageSkeleton } from "@/components/ui/page-skeletons";
import type { EntitlementMap, PlanCode, PlanInfo } from "@/lib/subscription-types";

const SubscriptionAdmin = dynamic(
  () => import("@/components/admin/SubscriptionAdmin").then((mod) => mod.SubscriptionAdmin),
  { loading: () => <TablePageSkeleton label="Loading subscriptions…" rows={6} /> },
);

export const instant = false;

export default async function AdminSubscriptionsPage() {
  const user = await getUser();
  if (!user) redirect("/auth/sign-in?next=/admin/subscriptions");
  if (!isAdmin(user.email)) notFound();

  const admin = supabaseAdmin();
  const [plansRes, entsRes, flagsRes, subsRes, invoicesRes] = await Promise.all([
    admin
      .from("plans")
      .select("id, code, name, description, currency, monthly_price_cents, annual_price_cents, active, sort_order, paystack_plan_monthly_code, paystack_plan_annual_code")
      .order("sort_order", { ascending: true }),
    admin.from("plan_entitlements").select("plan_id, key, value"),
    admin.from("feature_flags").select("key, description, enabled").order("key"),
    admin
      .from("user_subscriptions")
      .select("id, user_id, plan_id, billing_interval, status, current_period_end, cancel_at_period_end, grace_until, pending_plan_id, updated_at")
      .order("updated_at", { ascending: false })
      .limit(100),
    admin
      .from("invoices")
      .select("id, number, user_id, plan_id, amount_cents, currency, status, paid_at, created_at, provider_reference")
      .order("created_at", { ascending: false })
      .limit(60),
  ]);

  const entByPlan = new Map<string, EntitlementMap>();
  for (const row of (entsRes.data ?? []) as { plan_id: string; key: string; value: unknown }[]) {
    const map = entByPlan.get(row.plan_id) ?? {};
    map[row.key] =
      typeof row.value === "boolean" || typeof row.value === "number" || typeof row.value === "string"
        ? row.value
        : row.value == null
          ? null
          : String(row.value);
    entByPlan.set(row.plan_id, map);
  }
  const plans: PlanInfo[] = ((plansRes.data ?? []) as Record<string, unknown>[]).map((row) => ({
    id: String(row.id),
    code: String(row.code) as PlanCode,
    name: String(row.name),
    description: row.description ? String(row.description) : null,
    currency: String(row.currency ?? "USD"),
    monthlyPriceCents: Number(row.monthly_price_cents ?? 0),
    annualPriceCents: Number(row.annual_price_cents ?? 0),
    active: Boolean(row.active),
    sortOrder: Number(row.sort_order ?? 0),
    paystackPlanMonthlyCode: row.paystack_plan_monthly_code ? String(row.paystack_plan_monthly_code) : null,
    paystackPlanAnnualCode: row.paystack_plan_annual_code ? String(row.paystack_plan_annual_code) : null,
    entitlements: entByPlan.get(String(row.id)) ?? {},
  }));

  const subs = (subsRes.data ?? []) as Record<string, unknown>[];
  const invoiceRows = (invoicesRes.data ?? []) as Record<string, unknown>[];
  const userIds = Array.from(
    new Set([
      ...subs.map((row) => String(row.user_id ?? "")),
      ...invoiceRows.map((row) => String(row.user_id ?? "")),
    ].filter(Boolean)),
  );
  const { data: profiles } = userIds.length
    ? await admin.from("profiles").select("id, display_name, username").in("id", userIds)
    : { data: [] };
  const nameByUser = new Map(
    ((profiles ?? []) as { id: string; display_name: string | null; username: string | null }[]).map(
      (profile) => [profile.id, profile.display_name?.trim() || profile.username || "Member"],
    ),
  );
  const planName = new Map(plans.map((plan) => [plan.id, plan.name]));

  return (
    <SubscriptionAdmin
      plans={plans}
      flags={((flagsRes.data ?? []) as { key: string; description: string | null; enabled: boolean }[])}
      subscriptions={subs.map((row) => ({
        id: String(row.id),
        userName: nameByUser.get(String(row.user_id)) ?? "Member",
        planName: planName.get(String(row.plan_id)) ?? "Plan",
        status: String(row.status),
        interval: String(row.billing_interval),
        periodEnd: String(row.current_period_end),
        cancelAtPeriodEnd: Boolean(row.cancel_at_period_end),
        graceUntil: row.grace_until ? String(row.grace_until) : null,
        pendingPlan: row.pending_plan_id ? planName.get(String(row.pending_plan_id)) ?? "Plan" : null,
      }))}
      invoices={invoiceRows.map((row) => ({
        id: String(row.id),
        number: String(row.number),
        userName: nameByUser.get(String(row.user_id)) ?? "Member",
        planName: planName.get(String(row.plan_id)) ?? "Subscription",
        amountCents: Number(row.amount_cents ?? 0),
        currency: String(row.currency ?? "USD"),
        status: String(row.status),
        createdAt: String(row.created_at),
        paidAt: row.paid_at ? String(row.paid_at) : null,
      }))}
      recurringConfigured={recurringConfigured()}
      graceDays={subscriptionGraceDays()}
    />
  );
}
