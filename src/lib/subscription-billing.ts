import "server-only";

import { randomUUID } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase-admin";
import {
  chargeAuthorization,
  createPlan,
  initTransaction,
  recurringBillingEnabled,
  verifyTransaction,
  type PaystackAuthorization,
} from "@/lib/paystack";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { storeCardAuthorization } from "@/lib/payments";
import { invalidateEntitlementCache } from "@/lib/entitlements";
import { getViewerEntitlements, planRank } from "@/lib/entitlements";
import type { BillingInterval, PlanCode } from "@/lib/subscription-types";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function subscriptionGraceDays(): number {
  const raw = Number(process.env.SUBSCRIPTION_GRACE_DAYS ?? 3);
  if (!Number.isFinite(raw)) return 3;
  return Math.min(30, Math.max(0, Math.round(raw)));
}

export function addBillingInterval(base: Date, interval: BillingInterval): Date {
  const next = new Date(base.getTime());
  const day = next.getUTCDate();
  if (interval === "annual") {
    next.setUTCFullYear(next.getUTCFullYear() + 1);
  } else {
    next.setUTCMonth(next.getUTCMonth() + 1);
  }
  // Clamp e.g. Jan 31 + 1 month -> Feb 28/29 instead of rolling into March.
  if (next.getUTCDate() !== day) {
    next.setUTCDate(0);
  }
  return next;
}

type PlanRow = {
  id: string;
  code: PlanCode;
  name: string;
  currency: string;
  monthly_price_cents: number;
  annual_price_cents: number;
  active: boolean;
  paystack_plan_monthly_code: string | null;
  paystack_plan_annual_code: string | null;
};

export async function ensurePaystackPlan(
  planId: string,
  interval: BillingInterval,
): Promise<{ ok: true; code: string } | { ok: false; error: string }> {
  const admin = supabaseAdmin();
  const { data } = await admin
    .from("plans")
    .select(
      "id, code, name, currency, monthly_price_cents, annual_price_cents, active, paystack_plan_monthly_code, paystack_plan_annual_code",
    )
    .eq("id", planId)
    .maybeSingle();
  const plan = data as PlanRow | null;
  if (!plan || !plan.active) return { ok: false, error: "Plan not found." };
  if (plan.code === "basic") {
    return { ok: false, error: "Basic is free and does not need a checkout." };
  }
  const existing =
    interval === "annual"
      ? plan.paystack_plan_annual_code
      : plan.paystack_plan_monthly_code;
  if (existing) return { ok: true, code: existing };
  const amountCents =
    interval === "annual"
      ? Number(plan.annual_price_cents)
      : Number(plan.monthly_price_cents);
  try {
    const created = await createPlan({
      name: `De'System ${plan.name} (${interval})`,
      amountCents,
      interval: interval === "annual" ? "annually" : "monthly",
      currency: plan.currency || "USD",
    });
    if (!created?.plan_code) return { ok: false, error: "Paystack did not return a plan code." };
    await admin
      .from("plans")
      .update(
        interval === "annual"
          ? { paystack_plan_annual_code: created.plan_code }
          : { paystack_plan_monthly_code: created.plan_code },
      )
      .eq("id", plan.id);
    return { ok: true, code: created.plan_code };
  } catch (cause) {
    return {
      ok: false,
      error:
        cause instanceof Error && cause.message
          ? cause.message
          : "Could not prepare the subscription plan.",
    };
  }
}

export type StartCheckoutResult =
  | { ok: true; authorizationUrl: string; reference: string }
  | { ok: false; error: string; mode?: "downgrade" | "not_configured" };

export async function createSubscriptionCheckout(input: {
  userId: string;
  email: string | null | undefined;
  planCode: string;
  interval: BillingInterval;
}): Promise<StartCheckoutResult> {
  const { userId, email, planCode, interval } = input;
  if (!email) return { ok: false, error: "Add an email to your account before subscribing." };
  if (!["monthly", "annual"].includes(interval)) {
    return { ok: false, error: "Choose monthly or annual billing." };
  }
  if (!recurringBillingEnabled()) {
    return {
      ok: false,
      mode: "not_configured",
      error:
        "Subscription billing is not configured yet. Recurring Paystack billing must be enabled before checkout.",
    };
  }

  const admin = supabaseAdmin();
  const { data: planData } = await admin
    .from("plans")
    .select(
      "id, code, name, currency, monthly_price_cents, annual_price_cents, active, paystack_plan_monthly_code, paystack_plan_annual_code",
    )
    .eq("code", planCode)
    .eq("active", true)
    .maybeSingle();
  const plan = planData as PlanRow | null;
  if (!plan) return { ok: false, error: "That plan is not available." };
  if (plan.code === "basic") {
    return { ok: false, error: "Basic is free. Use the downgrade option instead." };
  }

  const effective = await getViewerEntitlements(userId);
  const currentRank = planRank(effective.plan.code);
  const targetRank = planRank(plan.code);
  if (
    effective.isPaid &&
    targetRank < currentRank
  ) {
    return {
      ok: false,
      mode: "downgrade",
      error:
        "Use the downgrade option to switch to a lower plan at the end of your current period.",
    };
  }
  if (
    effective.isPaid &&
    effective.planCode === plan.code &&
    effective.subscription?.billingInterval === interval &&
    effective.subscription?.status === "active" &&
    !effective.subscription?.cancelAtPeriodEnd
  ) {
    return { ok: false, error: "You are already on this plan." };
  }

  const remotePlan = await ensurePaystackPlan(plan.id, interval);
  if (!remotePlan.ok) return { ok: false, error: remotePlan.error };
  const amountCents =
    interval === "annual" ? Number(plan.annual_price_cents) : Number(plan.monthly_price_cents);
  if (!Number.isInteger(amountCents) || amountCents <= 0) {
    return { ok: false, error: "That plan price is not valid." };
  }

  const reference = `SUB-${randomUUID()}`;
  const now = new Date();
  const periodEnd = addBillingInterval(now, interval);
  const { data: subRow } = await admin
    .from("user_subscriptions")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();
  const subscriptionId = (subRow?.id as string | undefined) ?? null;

  const { data: invoice, error: invoiceError } = await admin
    .from("invoices")
    .insert({
      user_id: userId,
      subscription_id: subscriptionId,
      plan_id: plan.id,
      billing_interval: interval,
      amount_cents: amountCents,
      currency: plan.currency || "USD",
      status: "open",
      period_start: now.toISOString(),
      period_end: periodEnd.toISOString(),
      due_at: now.toISOString(),
      provider_reference: reference,
    })
    .select("id")
    .single();
  if (invoiceError || !invoice?.id) {
    return { ok: false, error: "Could not start the checkout. Try again." };
  }

  const { data: payment, error: paymentError } = await admin
    .from("payments")
    .insert({
      reference,
      buyer_id: userId,
      kind: "subscription",
      amount_cents: amountCents,
      currency: plan.currency || "USD",
      status: "pending",
      subscription_id: subscriptionId,
      invoice_id: invoice.id,
      metadata: {
        kind: "subscription",
        user_id: userId,
        plan_code: plan.code,
        plan_id: plan.id,
        billing_interval: interval,
        invoice_id: invoice.id,
        customer_email: email,
      },
    })
    .select("id")
    .single();
  if (paymentError || !payment?.id) {
    await admin.from("invoices").update({ status: "void" }).eq("id", invoice.id);
    return { ok: false, error: "Could not start the checkout. Try again." };
  }
  await admin.from("invoices").update({ payment_id: payment.id }).eq("id", invoice.id);

  const origin =
    process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "") ||
    "https://system101.network";
  try {
    const initialized = await initTransaction({
      email,
      amountCents,
      currency: plan.currency || "USD",
      reference,
      callbackUrl: `${origin}/api/subscriptions/callback`,
      plan: remotePlan.code,
      metadata: {
        kind: "subscription",
        user_id: userId,
        plan_code: plan.code,
        billing_interval: interval,
        invoice_id: invoice.id,
      },
    });
    return {
      ok: true,
      authorizationUrl: initialized.authorization_url,
      reference,
    };
  } catch (cause) {
    await admin
      .from("payments")
      .update({ status: "failed", failure_reason: "Could not initialize checkout." })
      .eq("id", payment.id);
    await admin.from("invoices").update({ status: "void" }).eq("id", invoice.id);
    return {
      ok: false,
      error:
        cause instanceof Error && cause.message
          ? cause.message
          : "Could not reach Paystack. Try again.",
    };
  }
}

function metaObject(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  return {};
}

export type SubscriptionActivationInput = {
  reference: string;
  amountCents: number;
  currency: string;
  status: string;
  paidAt?: string | null;
  receiptNumber?: string | null;
  channel?: string | null;
  authorization?: PaystackAuthorization | null;
  gatewayResponse?: string | null;
};

export type SubscriptionActivationResult =
  | { ok: true; userId: string; subscriptionId: string }
  | { ok: false; error: string };

/**
 * Pure DB activation from a verified Paystack result (callback verification or
 * signature-verified webhook). Idempotent: duplicate deliveries repair state
 * without double-extending the period.
 */
export async function applySubscriptionPayment(
  input: SubscriptionActivationInput,
): Promise<SubscriptionActivationResult> {
  const admin = supabaseAdmin();
  const { data: paymentData } = await admin
    .from("payments")
    .select(
      "id, reference, buyer_id, kind, amount_cents, currency, status, subscription_id, invoice_id, metadata",
    )
    .eq("reference", input.reference)
    .maybeSingle();
  const payment = paymentData as {
    id: string;
    reference: string;
    buyer_id: string | null;
    kind: string | null;
    amount_cents: number;
    currency: string;
    status: string;
    subscription_id: string | null;
    invoice_id: string | null;
    metadata: unknown;
  } | null;
  if (!payment || !payment.buyer_id || !payment.kind?.startsWith("subscription")) {
    return { ok: false, error: "Subscription payment not found." };
  }
  if (
    Number(input.amountCents) !== Number(payment.amount_cents) ||
    String(input.currency).toUpperCase() !== String(payment.currency).toUpperCase()
  ) {
    return { ok: false, error: "Payment amount or currency did not match." };
  }
  if (input.status !== "success") {
    if (payment.status === "pending") {
      await admin
        .from("payments")
        .update({
          status: input.status === "abandoned" ? "abandoned" : "failed",
          failure_reason: input.gatewayResponse ?? "Payment was not completed.",
        })
        .eq("id", payment.id)
        .eq("status", "pending");
    }
    return { ok: false, error: input.gatewayResponse || "Payment was not completed." };
  }

  const paidAt = input.paidAt ?? new Date().toISOString();
  if (payment.status === "pending") {
    await admin
      .from("payments")
      .update({
        status: "success",
        channel: input.channel ?? "card",
        receipt_number: input.receiptNumber ?? null,
        paid_at: paidAt,
        failure_reason: null,
      })
      .eq("id", payment.id)
      .eq("status", "pending");
  } else if (payment.status !== "success") {
    return { ok: false, error: "This payment is no longer active." };
  }

  const meta = metaObject(payment.metadata);
  type InvoiceRow = {
    id: string;
    plan_id: string | null;
    billing_interval: BillingInterval | null;
    amount_cents: number;
    currency: string;
    status: string;
    subscription_id: string | null;
  };
  let invoice: InvoiceRow | null = null;
  if (payment.invoice_id) {
    const { data } = await admin
      .from("invoices")
      .select("id, plan_id, billing_interval, amount_cents, currency, status, subscription_id")
      .eq("id", payment.invoice_id)
      .maybeSingle();
    invoice = (data as InvoiceRow | null) ?? null;
  }
  const planId =
    (invoice?.plan_id as string | null) ??
    (typeof meta.plan_id === "string" ? meta.plan_id : null);
  const interval = (invoice?.billing_interval ??
    (meta.billing_interval === "annual" ? "annual" : "monthly")) as BillingInterval;
  if (!planId || !UUID_RE.test(planId)) {
    return { ok: false, error: "Subscription plan not found." };
  }
  const { data: planData } = await admin
    .from("plans")
    .select("id, code, name, currency, monthly_price_cents, annual_price_cents, active")
    .eq("id", planId)
    .maybeSingle();
  const plan = planData as PlanRow | null;
  if (!plan || plan.code === "basic") {
    return { ok: false, error: "Subscription plan not found." };
  }

  const periodStart = new Date(paidAt);
  const periodEnd = addBillingInterval(periodStart, interval);
  const existingSubResult = await admin
    .from("user_subscriptions")
    .select("id, provider_subscription_code, provider_email_token_encrypted, provider_email")
    .eq("user_id", payment.buyer_id)
    .maybeSingle();
  const existingSub = existingSubResult.data as {
    id: string;
    provider_subscription_code: string | null;
    provider_email_token_encrypted: string | null;
    provider_email: string | null;
  } | null;
  const customerEmail =
    typeof meta.customer_email === "string" ? meta.customer_email : existingSub?.provider_email ?? null;
  let subscriptionId = existingSub?.id ?? payment.subscription_id ?? null;

  if (existingSub) {
    const { error } = await admin
      .from("user_subscriptions")
      .update({
        plan_id: plan.id,
        billing_interval: interval,
        status: "active",
        current_period_start: periodStart.toISOString(),
        current_period_end: periodEnd.toISOString(),
        cancel_at_period_end: false,
        canceled_at: null,
        grace_until: null,
        pending_plan_id: null,
        pending_interval: null,
        provider_email: customerEmail,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existingSub.id);
    if (error) return { ok: false, error: "Could not activate the subscription." };
    subscriptionId = existingSub.id;
  } else {
    const { data: inserted, error } = await admin
      .from("user_subscriptions")
      .insert({
        user_id: payment.buyer_id,
        plan_id: plan.id,
        billing_interval: interval,
        status: "active",
        current_period_start: periodStart.toISOString(),
        current_period_end: periodEnd.toISOString(),
        provider: "paystack",
        provider_email: customerEmail,
      })
      .select("id")
      .single();
    if (error || !inserted?.id) return { ok: false, error: "Could not activate the subscription." };
    subscriptionId = inserted.id as string;
  }

  const paidInvoiceId = invoice ? invoice.id : null;
  if (paidInvoiceId) {
    await admin
      .from("invoices")
      .update({
        subscription_id: subscriptionId,
        status: "paid",
        paid_at: paidAt,
        payment_id: payment.id,
        provider_reference: payment.reference,
        receipt_number: input.receiptNumber ?? null,
        period_start: periodStart.toISOString(),
        period_end: periodEnd.toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", paidInvoiceId);
  }
  await admin
    .from("payments")
    .update({ subscription_id: subscriptionId })
    .eq("id", payment.id);

  if (input.authorization?.reusable && input.authorization.authorization_code) {
    await storeCardAuthorization(payment.buyer_id, input.authorization).catch(() => {});
  }

  await admin.from("audit_log").insert({
    actor_id: payment.buyer_id,
    action: "subscription.activated",
    metadata: {
      reference: payment.reference,
      plan_code: plan.code,
      billing_interval: interval,
      subscription_id: subscriptionId,
    },
  });

  invalidateEntitlementCache(payment.buyer_id);
  return { ok: true, userId: payment.buyer_id, subscriptionId };
}

export async function completeSubscriptionPayment(
  reference: string,
): Promise<SubscriptionActivationResult> {
  try {
    const verification = await verifyTransaction(reference);
    return applySubscriptionPayment({
      reference,
      amountCents: Number(verification.amount),
      currency: String(verification.currency ?? ""),
      status: String(verification.status ?? ""),
      paidAt: verification.paid_at ?? null,
      receiptNumber: verification.receipt_number ?? null,
      channel: verification.channel ?? null,
      authorization: verification.authorization ?? null,
      gatewayResponse: verification.gateway_response ?? verification.message ?? null,
    });
  } catch {
    return { ok: false, error: "Could not verify the payment with Paystack." };
  }
}

export function recurringConfigured(): boolean {
  try {
    return recurringBillingEnabled();
  } catch {
    return false;
  }
}

export async function decryptProviderToken(
  encrypted: string | null | undefined,
): Promise<string | null> {
  if (!encrypted) return null;
  try {
    return decryptSecret(encrypted);
  } catch {
    return null;
  }
}

export async function encryptProviderToken(token: string): Promise<string> {
  return encryptSecret(token);
}

type ChargeWebhookData = {
  reference?: string;
  amount?: number;
  currency?: string;
  status?: string;
  receipt_number?: string | null;
  paid_at?: string | null;
  channel?: string | null;
  gateway_response?: string | null;
  message?: string | null;
  metadata?: Record<string, unknown> | string | null;
  customer?: { email?: string };
  authorization?: PaystackAuthorization | null;
  plan?: { plan_code?: string; name?: string } | string | null;
  subscription_code?: string | null;
  invoice?: { subscription_code?: string | null } | null;
};

async function resolveSubscriptionForCharge(data: ChargeWebhookData): Promise<{
  id: string;
  user_id: string;
  plan_id: string;
  billing_interval: BillingInterval;
  status: string;
  current_period_start: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  provider_subscription_code: string | null;
  provider_plan_code: string | null;
  grace_until: string | null;
} | null> {
  const admin = supabaseAdmin();
  const meta = metaObject(data.metadata);
  const subCode =
    data.subscription_code ??
    data.invoice?.subscription_code ??
    (typeof meta.subscription_code === "string" ? meta.subscription_code : null);
  if (subCode) {
    const { data: row } = await admin
      .from("user_subscriptions")
      .select("*")
      .eq("provider_subscription_code", subCode)
      .maybeSingle();
    if (row) return row as never;
  }
  const metaUserId =
    typeof meta.user_id === "string" && UUID_RE.test(meta.user_id) ? meta.user_id : null;
  if (metaUserId) {
    const { data: row } = await admin
      .from("user_subscriptions")
      .select("*")
      .eq("user_id", metaUserId)
      .maybeSingle();
    if (row) return row as never;
  }
  const planCode =
    typeof data.plan === "object" && data.plan
      ? data.plan.plan_code ?? null
      : typeof data.plan === "string"
        ? data.plan
        : null;
  const email = data.customer?.email?.trim().toLowerCase() ?? null;
  if (email) {
    let query = admin
      .from("user_subscriptions")
      .select("*")
      .eq("provider_email", email);
    if (planCode) query = query.eq("provider_plan_code", planCode);
    const { data: row } = await query.maybeSingle();
    if (row) return row as never;
  }
  if (planCode) {
    const { data: plan } = await admin
      .from("plans")
      .select("id")
      .or(`paystack_plan_monthly_code.eq.${planCode},paystack_plan_annual_code.eq.${planCode}`)
      .maybeSingle();
    if (plan?.id) {
      const { data: row } = await admin
        .from("user_subscriptions")
        .select("*")
        .eq("plan_id", plan.id)
        .in("status", ["active", "past_due"])
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (row && email) return row as never;
    }
  }
  return null;
}

/** Handles subscription renewal charge.success events whose reference is not in our ledger. */
export async function handleSubscriptionRenewalCharge(
  data: ChargeWebhookData,
): Promise<boolean> {
  const admin = supabaseAdmin();
  const reference = String(data.reference ?? "").trim();
  if (!reference) return false;
  const { data: existingPayment } = await admin
    .from("payments")
    .select("id")
    .eq("reference", reference)
    .maybeSingle();
  if (existingPayment) return false;

  const sub = await resolveSubscriptionForCharge(data);
  if (!sub) return false;
  if (String(data.status ?? "success") !== "success") return false;
  const amount = Number(data.amount ?? 0);
  const currency = String(data.currency ?? "").toUpperCase();
  const { data: planData } = await admin
    .from("plans")
    .select("id, code, name, currency, monthly_price_cents, annual_price_cents")
    .eq("id", sub.plan_id)
    .maybeSingle();
  const plan = planData as PlanRow | null;
  if (!plan) return true;
  const expected =
    sub.billing_interval === "annual"
      ? Number(plan.annual_price_cents)
      : Number(plan.monthly_price_cents);
  if (
    amount !== expected ||
    currency !== String(plan.currency || "USD").toUpperCase()
  ) {
    console.warn("[subscriptions] renewal amount mismatch", { reference, amount, expected });
    return true;
  }

  const now = new Date();
  const paidAt = data.paid_at ?? now.toISOString();
  const oldEnd = new Date(sub.current_period_end);
  const base = oldEnd.getTime() > now.getTime() ? oldEnd : now;
  const newEnd = addBillingInterval(base, sub.billing_interval);
  const invoiceNumber = `INV-${now.toISOString().slice(0, 7).replace("-", "")}-${randomUUID()
    .slice(0, 6)
    .toUpperCase()}`;

  const { data: payment, error: paymentError } = await admin
    .from("payments")
    .upsert(
      {
        reference,
        buyer_id: sub.user_id,
        kind: "subscription_renewal",
        amount_cents: amount,
        currency: plan.currency || "USD",
        status: "success",
        channel: data.channel ?? "card",
        receipt_number: data.receipt_number ?? null,
        paid_at: paidAt,
        subscription_id: sub.id,
        metadata: {
          kind: "subscription_renewal",
          user_id: sub.user_id,
          plan_code: plan.code,
          billing_interval: sub.billing_interval,
        },
      },
      { onConflict: "reference", ignoreDuplicates: true },
    )
    .select("id")
    .maybeSingle();
  if (paymentError) {
    console.error("[subscriptions] renewal payment insert failed", paymentError.message);
    throw new Error("Renewal payment record failed");
  }

  await admin.from("invoices").insert({
    number: invoiceNumber,
    user_id: sub.user_id,
    subscription_id: sub.id,
    plan_id: plan.id,
    billing_interval: sub.billing_interval,
    amount_cents: amount,
    currency: plan.currency || "USD",
    status: "paid",
    period_start: base.toISOString(),
    period_end: newEnd.toISOString(),
    paid_at: paidAt,
    payment_id: payment?.id ?? null,
    provider_reference: reference,
    receipt_number: data.receipt_number ?? null,
  });

  await admin
    .from("user_subscriptions")
    .update({
      status: "active",
      current_period_start: base.toISOString(),
      current_period_end: newEnd.toISOString(),
      grace_until: null,
      updated_at: now.toISOString(),
    })
    .eq("id", sub.id);

  await admin.from("audit_log").insert({
    actor_id: sub.user_id,
    action: "subscription.renewed",
    metadata: { reference, plan_code: plan.code, subscription_id: sub.id },
  });
  invalidateEntitlementCache(sub.user_id);
  return true;
}

export async function handleSubscriptionWebhookEvent(
  event: string,
  data: ChargeWebhookData,
): Promise<boolean> {
  const admin = supabaseAdmin();
  if (event === "subscription.create") {
    const subCode =
      data.subscription_code ??
      (typeof data.invoice === "object" ? data.invoice?.subscription_code : null) ??
      null;
    const email = data.customer?.email?.trim().toLowerCase() ?? null;
    const planCode =
      typeof data.plan === "object" && data.plan
        ? data.plan.plan_code ?? null
        : typeof data.plan === "string"
          ? data.plan
          : null;
    const token =
      (data as Record<string, unknown>).email_token &&
      typeof (data as Record<string, unknown>).email_token === "string"
        ? ((data as Record<string, unknown>).email_token as string)
        : null;
    if (subCode && email) {
      let query = admin.from("user_subscriptions").select("id").eq("provider_email", email);
      if (planCode) query = query.eq("provider_plan_code", planCode);
      const { data: sub } = await query.maybeSingle();
      if (sub?.id) {
        await admin
          .from("user_subscriptions")
          .update({
            provider_subscription_code: subCode,
            provider_email_token_encrypted: token ? encryptSecret(token) : null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", sub.id);
      }
    }
    return true;
  }

  if (event === "invoice.payment_failed" || event === "invoice.update") {
    if (event === "invoice.update" && String(data.status ?? "").toLowerCase() === "success") {
      return handleSubscriptionRenewalCharge(data);
    }
    const sub = await resolveSubscriptionForCharge(data);
    if (!sub) return false;
    const graceEnd = new Date(Date.now() + subscriptionGraceDays() * 86_400_000);
    await admin
      .from("user_subscriptions")
      .update({
        status: "past_due",
        grace_until: graceEnd.toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", sub.id);
    invalidateEntitlementCache(sub.user_id);
    return true;
  }

  if (event === "subscription.disable" || event === "subscription.not_renew") {
    const sub = await resolveSubscriptionForCharge(data);
    if (!sub) return false;
    // Access stays until the period end; the cron job expires it then.
    await admin
      .from("user_subscriptions")
      .update({
        cancel_at_period_end: true,
        canceled_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", sub.id);
    invalidateEntitlementCache(sub.user_id);
    return true;
  }

  return false;
}

/** Cron reconciliation: expiry, grace, scheduled downgrades and scheduled posts. */
export async function expireAndPublishDue(): Promise<{
  expired: number;
  pastDue: number;
  downgraded: number;
  published: number;
}> {
  const admin = supabaseAdmin();
  const now = new Date();
  const graceDays = subscriptionGraceDays();
  let expired = 0;
  let pastDue = 0;
  let downgraded = 0;
  let published = 0;

  const { data: subs } = await admin
    .from("user_subscriptions")
    .select("*")
    .in("status", ["active", "past_due", "canceled"]);

  for (const raw of (subs ?? []) as Array<Record<string, unknown>>) {
    const id = String(raw.id);
    const userId = String(raw.user_id);
    const status = String(raw.status);
    const periodEnd = new Date(String(raw.current_period_end));
    const graceUntil = raw.grace_until ? new Date(String(raw.grace_until)) : null;
    const cancelAtEnd = Boolean(raw.cancel_at_period_end);
    const pendingPlanId = typeof raw.pending_plan_id === "string" ? raw.pending_plan_id : null;
    const pendingInterval =
      raw.pending_interval === "annual" ? "annual" : raw.billing_interval === "annual" ? "annual" : "monthly";

    if (status === "past_due") {
      const end = graceUntil ?? periodEnd;
      if (end.getTime() <= now.getTime()) {
        await admin
          .from("user_subscriptions")
          .update({ status: "expired", updated_at: now.toISOString() })
          .eq("id", id);
        invalidateEntitlementCache(userId);
        expired += 1;
      }
      continue;
    }

    if (periodEnd.getTime() > now.getTime()) continue;

    if (cancelAtEnd && !pendingPlanId) {
      await admin
        .from("user_subscriptions")
        .update({
          status: "expired",
          updated_at: now.toISOString(),
        })
        .eq("id", id);
      invalidateEntitlementCache(userId);
      expired += 1;
      continue;
    }

    if (cancelAtEnd && pendingPlanId) {
      const { data: pendingPlan } = await admin
        .from("plans")
        .select("id, code, name, currency, monthly_price_cents, annual_price_cents")
        .eq("id", pendingPlanId)
        .maybeSingle();
      const plan = pendingPlan as PlanRow | null;
      if (!plan || plan.code === "basic") {
        await admin
          .from("user_subscriptions")
          .update({
            status: "expired",
            pending_plan_id: null,
            pending_interval: null,
            updated_at: now.toISOString(),
          })
          .eq("id", id);
        invalidateEntitlementCache(userId);
        expired += 1;
        continue;
      }
      // Paid downgrade: charge the lower plan with the saved card.
      const { data: subDetail } = await admin
        .from("user_subscriptions")
        .select("provider_email")
        .eq("id", id)
        .maybeSingle();
      const { data: method } = await admin
        .from("payment_methods")
        .select("provider_ref_encrypted")
        .eq("user_id", userId)
        .order("is_default", { ascending: false })
        .limit(1)
        .maybeSingle();
      const authCode = await decryptProviderToken(
        method?.provider_ref_encrypted as string | undefined,
      );
      const amount =
        pendingInterval === "annual"
          ? Number(plan.annual_price_cents)
          : Number(plan.monthly_price_cents);
      const reference = `DOWNG-${randomUUID()}`;
      let charged = false;
      if (authCode && subDetail?.provider_email) {
        try {
          const charge = await chargeAuthorization({
            email: String(subDetail.provider_email),
            amountCents: amount,
            authorizationCode: authCode,
            currency: plan.currency || "USD",
            reference,
            metadata: {
              kind: "subscription_downgrade",
              user_id: userId,
              plan_code: plan.code,
              billing_interval: pendingInterval,
            },
          });
          charged = charge.status === "success";
        } catch {
          charged = false;
        }
      }
      if (charged) {
        const start = now;
        const end = addBillingInterval(start, pendingInterval as BillingInterval);
        await admin
          .from("user_subscriptions")
          .update({
            plan_id: plan.id,
            billing_interval: pendingInterval,
            status: "active",
            current_period_start: start.toISOString(),
            current_period_end: end.toISOString(),
            cancel_at_period_end: false,
            canceled_at: null,
            grace_until: null,
            pending_plan_id: null,
            pending_interval: null,
            updated_at: now.toISOString(),
          })
          .eq("id", id);
        await admin
          .from("payments")
          .upsert(
            {
              reference,
              buyer_id: userId,
              kind: "subscription_downgrade",
              amount_cents: amount,
              currency: plan.currency || "USD",
              status: "success",
              paid_at: now.toISOString(),
              channel: "card",
              subscription_id: id,
              metadata: {
                kind: "subscription_downgrade",
                plan_code: plan.code,
                billing_interval: pendingInterval,
              },
            },
            { onConflict: "reference", ignoreDuplicates: true },
          );
        await admin.from("invoices").insert({
          user_id: userId,
          subscription_id: id,
          plan_id: plan.id,
          billing_interval: pendingInterval,
          amount_cents: amount,
          currency: plan.currency || "USD",
          status: "paid",
          period_start: start.toISOString(),
          period_end: end.toISOString(),
          paid_at: now.toISOString(),
          provider_reference: reference,
        });
        downgraded += 1;
      } else {
        const grace = new Date(now.getTime() + graceDays * 86_400_000);
        await admin
          .from("user_subscriptions")
          .update({
            status: "past_due",
            grace_until: grace.toISOString(),
            updated_at: now.toISOString(),
          })
          .eq("id", id);
        pastDue += 1;
      }
      invalidateEntitlementCache(userId);
      continue;
    }

    // Active subscription past period end without a recorded renewal yet:
    // move into grace so a late webhook can still recover access.
    const grace = new Date(periodEnd.getTime() + graceDays * 86_400_000);
    if (grace.getTime() > now.getTime()) {
      await admin
        .from("user_subscriptions")
        .update({
          status: "past_due",
          grace_until: grace.toISOString(),
          updated_at: now.toISOString(),
        })
        .eq("id", id);
      pastDue += 1;
    } else {
      await admin
        .from("user_subscriptions")
        .update({ status: "expired", updated_at: now.toISOString() })
        .eq("id", id);
      expired += 1;
    }
    invalidateEntitlementCache(userId);
  }

  // Publish scheduled posts that are due.
  const { data: duePosts } = await admin
    .from("scheduled_posts")
    .select("id, author_id, body, hashtags, media, video_asset_id, scheduled_for")
    .eq("status", "scheduled")
    .lte("scheduled_for", now.toISOString())
    .order("scheduled_for", { ascending: true })
    .limit(50);
  for (const row of (duePosts ?? []) as Array<Record<string, unknown>>) {
    const { error } = await admin.from("home_posts").insert({
      author_id: row.author_id,
      body: row.body,
      hashtags: row.hashtags ?? [],
      media: row.media ?? [],
      video_asset_id: row.video_asset_id ?? null,
    });
    if (error) {
      console.error("[subscriptions] scheduled post publish failed", error.message);
      continue;
    }
    await admin
      .from("scheduled_posts")
      .update({ status: "published", updated_at: now.toISOString() })
      .eq("id", row.id);
    published += 1;
  }
  if (published > 0) {
    try {
      const { revalidatePath, revalidateTag } = await import("next/cache");
      revalidateTag("home-posts", "max");
      revalidatePath("/home");
    } catch {
      // ignore outside request
    }
  }
  return { expired, pastDue, downgraded, published };
}

export function subscriptionPeriodFor(interval: BillingInterval, base = new Date()) {
  return {
    start: base,
    end: addBillingInterval(base, interval),
  };
}
