"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Check,
  CreditCard,
  Crown,
  Loader2,
  Minus,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import {
  cancelSubscription,
  resumeSubscription,
  scheduleDowngrade,
} from "@/lib/actions/subscriptions";
import {
  ENTITLEMENT_LABELS,
  type BillingInterval,
  type EntitlementValue,
  type InvoiceItem,
  type PlanInfo,
  type SubscriptionPageData,
} from "@/lib/subscription-types";

type ConfirmAction =
  | { kind: "checkout"; planCode: string; interval: BillingInterval }
  | { kind: "downgrade"; planCode: string; planName: string; interval: BillingInterval }
  | { kind: "cancel" }
  | { kind: "resume" };

function planRank(code: string | null | undefined): number {
  if (code === "plus") return 2;
  if (code === "pro") return 1;
  return 0;
}

const FEATURE_ORDER = [
  "edit_history",
  "scheduled_posts",
  "advanced_search",
  "chat_organization",
  "signal_bundle_types",
  "post_analytics",
  "shelf_collections",
  "bookmark_folders",
  "profile_themes",
  "banner_customization",
  "guild_customization",
  "private_paid_guilds",
  "subscriber_posts",
  "multiple_app_listings",
  "long_form_posts",
  "premium_badge",
  "early_access",
  "priority_support",
  "pinned_archived_rooms",
  "app_listing_analytics",
  "audience_analytics_export",
];

const LIMIT_ORDER = [
  "video_max_seconds",
  "video_max_mb",
  "attachment_max_mb",
  "rooms_limit",
  "guilds_limit",
  "signal_bundle_mb",
  "app_listings_limit",
  "analytics_level",
  "media_quality",
  "ad_free",
  "local_ai",
];

function money(cents: number, currency = "USD") {
  const amount = Number(cents || 0);
  const value = amount / 100;
  const fractionDigits = Number.isInteger(amount) && amount % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

function dateLabel(iso: string | null | undefined) {
  if (!iso) return "";
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function valueLabel(key: string, value: EntitlementValue): string {
  if (typeof value === "boolean") return value ? "Yes" : "—";
  if (value === null || value === undefined) return "—";
  if (key === "video_max_seconds") {
    const n = Number(value);
    if (!Number.isFinite(n)) return String(value);
    if (n >= 3600) return `${Math.round((n / 3600) * 10) / 10} hour${n === 3600 ? "" : "s"}`;
    return `${Math.round(n / 60)} min`;
  }
  if (key.endsWith("_mb")) return `${value} MB`;
  if (key === "analytics_level") {
    const s = String(value);
    return s === "none" ? "None" : s === "standard" ? "Standard" : "Advanced + export";
  }
  if (key === "media_quality") {
    const s = String(value);
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  if (key === "ad_free" || key === "local_ai") return value ? "Yes" : "No";
  return String(value);
}

export function PlansView({
  initial,
  checkoutNotice,
}: {
  initial: SubscriptionPageData;
  checkoutNotice: "success" | "failed" | null;
}) {
  const router = useRouter();
  const [interval, setInterval] = useState<BillingInterval>(
    initial.subscription?.billingInterval === "annual" ? "annual" : "monthly",
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(
    checkoutNotice === "success"
      ? "Payment confirmed. Your plan is active."
      : checkoutNotice === "failed"
        ? "Checkout was not completed. No plan was activated."
        : null,
  );
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null);
  const [receipt, setReceipt] = useState<InvoiceItem | null>(null);

  const ent = initial.entitlements;
  const sub = initial.subscription;
  const plans = useMemo(
    () => [...initial.plans].filter((plan) => plan.active).sort((a, b) => a.sortOrder - b.sortOrder),
    [initial.plans],
  );
  const planByCode = useMemo(
    () => new Map(plans.map((plan) => [plan.code, plan])),
    [plans],
  );

  const statusText = () => {
    if (!sub) return "Free plan";
    if (ent.accessStatus === "past_due") {
      return sub.graceUntil
        ? `Payment failed · access continues until ${dateLabel(sub.graceUntil)}`
        : "Payment failed · update your payment method";
    }
    if (ent.accessStatus === "canceled_period_end") {
      return sub.cancelAtPeriodEnd
        ? `Cancels on ${dateLabel(sub.currentPeriodEnd)}`
        : "Expired";
    }
    if (ent.accessStatus === "expired") return `Ended ${dateLabel(sub.currentPeriodEnd)}`;
    return "Active";
  };

  const priceFor = (plan: PlanInfo, billing: BillingInterval) =>
    billing === "annual" ? plan.annualPriceCents : plan.monthlyPriceCents;

  const planAction = (plan: PlanInfo) => {
    if (plan.code === ent.planCode) {
      if (sub && sub.cancelAtPeriodEnd) {
        return { label: "Resume plan", kind: "resume" as const };
      }
      if (plan.code === "basic" && !ent.isPaid) {
        return { label: "Current plan", kind: "current" as const };
      }
      if (plan.code === "basic" && ent.isPaid) {
        return { label: "Downgrade to Basic", kind: "downgrade" as const };
      }
      if (sub && sub.billingInterval !== interval) {
        return {
          label: interval === "annual" ? "Switch to annual" : "Switch to monthly",
          kind: "checkout" as const,
        };
      }
      return { label: "Current plan", kind: "current" as const };
    }
    if (plan.code === "basic") {
      return ent.isPaid
        ? { label: "Downgrade to Basic", kind: "downgrade" as const }
        : { label: "Current plan", kind: "current" as const };
    }
    if (ent.isPaid && planRank(plan.code) < planRank(ent.planCode)) {
      return { label: `Downgrade to ${plan.name}`, kind: "downgrade" as const };
    }
    return { label: `Upgrade to ${plan.name}`, kind: "checkout" as const };
  };

  const runCheckout = async (planCode: string, billing: BillingInterval) => {
    setBusy(`checkout:${planCode}`);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch("/api/checkout/subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planCode, interval: billing }),
      });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        authorizationUrl?: string;
        error?: string;
      } | null;
      if (!response.ok || !payload?.ok || !payload.authorizationUrl) {
        throw new Error(payload?.error ?? "Could not start checkout.");
      }
      window.location.assign(payload.authorizationUrl);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not start checkout.");
      setBusy(null);
      setConfirm(null);
    }
  };

  const runAction = async (action: ConfirmAction) => {
    setError(null);
    setNotice(null);
    if (action.kind === "checkout") {
      await runCheckout(action.planCode, action.interval);
      return;
    }
    setBusy(action.kind);
    try {
      let result: { ok: boolean; error?: string; message?: string };
      if (action.kind === "downgrade") {
        result = await scheduleDowngrade(action.planCode, action.interval);
      } else if (action.kind === "cancel") {
        result = await cancelSubscription();
      } else {
        result = await resumeSubscription();
      }
      if (!result.ok) {
        throw new Error(result.error ?? "Could not update your plan.");
      }
      setNotice(result.message ?? "Plan updated.");
      setConfirm(null);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update your plan.");
      setConfirm(null);
    } finally {
      setBusy(null);
    }
  };

  const showPlanButton = (plan: PlanInfo) => {
    const action = planAction(plan);
    if (action.kind === "current") {
      return (
        <span className="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] px-4 text-[13px] font-bold text-zinc-200">
          Current plan
        </span>
      );
    }
    if (action.kind === "resume") {
      return (
        <button
          type="button"
          disabled={Boolean(busy)}
          onClick={() => setConfirm({ kind: "resume" })}
          className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-4 text-[13px] font-bold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-50"
        >
          Resume plan
        </button>
      );
    }
    if (action.kind === "downgrade") {
      return (
        <button
          type="button"
          disabled={Boolean(busy)}
          onClick={() =>
            setConfirm({
              kind: "downgrade",
              planCode: plan.code,
              planName: plan.name,
              interval,
            })
          }
          className="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] px-4 text-[13px] font-bold text-white transition hover:bg-white/[0.11] disabled:opacity-50"
        >
          {action.label}
        </button>
      );
    }
    const isPopular = plan.code === "plus";
    return (
      <button
        type="button"
        disabled={Boolean(busy)}
        onClick={() => setConfirm({ kind: "checkout", planCode: plan.code, interval })}
        className={cn(
          "inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-bold transition disabled:opacity-50",
          isPopular
            ? "bg-white text-zinc-950 hover:bg-zinc-200 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]"
            : "border border-white/20 bg-white/[0.06] text-white hover:bg-white/[0.11]",
        )}
      >
        {action.label}
      </button>
    );
  };

  const currentPlan = planByCode.get(ent.planCode) ?? plans[0];
  const pendingPlan = sub?.pendingPlanCode ? planByCode.get(sub.pendingPlanCode) : null;

  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 pb-24 pt-5 sm:px-6 lg:pb-12">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-500">
            Plans & billing
          </p>
          <h1 className="mt-1 text-[28px] font-extrabold tracking-tight text-white">
            Plans
          </h1>
          <p className="mt-1 max-w-[620px] text-[13.5px] leading-relaxed text-zinc-400">
            Choose the plan that fits how you create and connect. Paid plans never guarantee
            App approval, and downgrading never deletes your content.
          </p>
        </div>
        <div
          role="group"
          aria-label="Billing interval"
          className="inline-flex items-center rounded-full border border-white/10 bg-[#0b0b0d] p-1"
        >
          {(["monthly", "annual"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={interval === option}
              onClick={() => setInterval(option)}
              className={cn(
                "min-h-[36px] rounded-full px-4 text-[12.5px] font-bold capitalize transition",
                interval === option
                  ? "bg-white text-zinc-950"
                  : "text-zinc-400 hover:text-white",
              )}
            >
              {option}
              {option === "annual" ? (
                <span className="ml-1 text-[10.5px] font-semibold opacity-70">billed yearly</span>
              ) : null}
            </button>
          ))}
        </div>
      </header>

      {notice ? (
        <div
          role="status"
          className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-400/20 bg-emerald-500/[0.07] px-4 py-3 text-[13px] font-semibold text-emerald-100"
        >
          <Check size={16} aria-hidden />
          {notice}
        </div>
      ) : null}
      {error ? (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-2xl border border-red-400/25 bg-red-500/[0.08] px-4 py-3 text-[13px] font-semibold text-red-200"
        >
          <X size={16} className="mt-0.5 shrink-0" aria-hidden />
          <span className="min-w-0 flex-1">{error}</span>
        </div>
      ) : null}
      {!initial.recurringConfigured ? (
        <div className="mt-4 rounded-2xl border border-amber-300/20 bg-amber-300/[0.05] px-4 py-3 text-[12.5px] leading-relaxed text-amber-100/85">
          Plans checkout is not configured yet. Paid plans cannot be purchased until recurring
          Paystack billing and keys are enabled. Nothing is charged from the browser.
        </div>
      ) : null}

      {/* Current plan summary */}
      <section className="mt-5 grid gap-3 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-[20px] border border-white/10 bg-gradient-to-b from-[#0e0e11] to-[#070708] p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-500">
                Current plan
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <h2 className="text-[24px] font-extrabold tracking-tight text-white">
                  {currentPlan?.name ?? ent.plan.name}
                </h2>
                {ent.planCode === "plus" ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/30 bg-amber-300/10 px-2.5 py-1 text-[11px] font-bold text-amber-200">
                    <Crown size={12} aria-hidden /> Premium badge active
                  </span>
                ) : null}
                <span className="rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-1 text-[11px] font-bold text-zinc-300">
                  {statusText()}
                </span>
              </div>
            </div>
            {sub && ent.accessStatus === "active" ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setConfirm({ kind: "cancel" })}
                  disabled={Boolean(busy) || sub.cancelAtPeriodEnd}
                  className="min-h-[38px] rounded-full border border-white/12 px-4 text-[12.5px] font-bold text-zinc-300 transition hover:bg-white/[0.06] disabled:opacity-45"
                >
                  Cancel plan
                </button>
              </div>
            ) : null}
            {sub && sub.cancelAtPeriodEnd && ent.accessStatus === "canceled_period_end" ? (
              <button
                type="button"
                onClick={() => setConfirm({ kind: "resume" })}
                disabled={Boolean(busy)}
                className="min-h-[38px] rounded-full bg-white px-4 text-[12.5px] font-bold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-50"
              >
                Resume plan
              </button>
            ) : null}
          </div>
          <div className="mt-4 grid gap-3 text-[13px] text-zinc-300 sm:grid-cols-2">
            <div className="flex items-start gap-2">
              <CalendarDays size={16} className="mt-0.5 shrink-0 text-zinc-500" aria-hidden />
              <div>
                <p className="font-semibold text-zinc-200">
                  {ent.isPaid && sub
                    ? sub.cancelAtPeriodEnd
                      ? `Access ends ${dateLabel(sub.currentPeriodEnd)}`
                      : `Renews ${dateLabel(sub.currentPeriodEnd)}`
                    : "Free forever"}
                </p>
                <p className="mt-0.5 text-[12px] text-zinc-500">
                  {ent.isPaid && sub
                    ? `${sub.billingInterval === "annual" ? "Annual" : "Monthly"} billing`
                    : "Upgrade any time for higher limits."}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <CreditCard size={16} className="mt-0.5 shrink-0 text-zinc-500" aria-hidden />
              <div className="min-w-0">
                <p className="truncate font-semibold text-zinc-200">
                  {initial.paymentMethod
                    ? `${initial.paymentMethod.brand}${
                        initial.paymentMethod.last4 ? ` •••• ${initial.paymentMethod.last4}` : ""
                      }`
                    : "No saved card"}
                </p>
                <Link
                  href="/settings"
                  className="mt-0.5 inline-block text-[12px] font-semibold text-zinc-400 underline decoration-white/20 underline-offset-2 hover:text-white"
                >
                  Manage payment methods
                </Link>
              </div>
            </div>
          </div>
          {sub && sub.cancelAtPeriodEnd && pendingPlan ? (
            <p className="mt-3 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2 text-[12.5px] text-zinc-300">
              Scheduled change: switches to <strong className="text-white">{pendingPlan.name}</strong>{" "}
              on {dateLabel(sub.currentPeriodEnd)}.
              {pendingPlan.code === "basic"
                ? " Your posts, videos, Guilds, Rooms, saved books and followers stay intact."
                : ""}
            </p>
          ) : null}
          {ent.accessStatus === "past_due" ? (
            <p className="mt-3 rounded-xl border border-amber-300/20 bg-amber-300/[0.05] px-3 py-2 text-[12.5px] text-amber-100/85">
              A renewal payment failed. Your paid access continues during the grace period
              {initial.graceDays > 0 ? ` (${initial.graceDays} days)` : ""} while payment is retried or
              updated.
            </p>
          ) : null}
          {ent.planCode === "plus" ? (
            <p className="mt-3 flex items-start gap-2 text-[12px] leading-relaxed text-zinc-500">
              <ShieldCheck size={14} className="mt-0.5 shrink-0" aria-hidden />
              The Plus profile badge is a membership badge only. It is separate from identity
              verification and is not proof of identity.
            </p>
          ) : null}
        </div>

        <div className="rounded-[20px] border border-white/10 bg-[#08080a] p-4 sm:p-5">
          <h3 className="flex items-center gap-2 text-[14px] font-bold text-white">
            <ReceiptText size={16} aria-hidden /> Billing history
          </h3>
          <p className="mt-1 text-[12px] text-zinc-500">
            Invoices and receipts for plan payments.
          </p>
          {initial.invoices.length === 0 ? (
            <div className="mt-6 flex flex-col items-center justify-center rounded-[20px] border border-white/8 bg-white/[0.02] px-6 py-10 text-center">
              <ReceiptText size={24} className="mb-2 shrink-0 text-zinc-600" aria-hidden />
              <p className="text-[12.5px] text-zinc-500">
                No plan invoices yet.
              </p>
            </div>
          ) : (
            <ul className="mt-3 flex max-h-[230px] flex-col gap-2 overflow-y-auto pr-1">
              {initial.invoices.map((invoice) => (
                <li
                  key={invoice.id}
                  className="flex items-center gap-3 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-bold text-zinc-100">
                      {invoice.planName} · {invoice.billingInterval ?? "monthly"}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-zinc-500">
                      {dateLabel(invoice.paidAt ?? invoice.createdAt)} · {invoice.number}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[12.5px] font-bold text-white">
                      {money(invoice.amountCents, invoice.currency)}
                    </p>
                    <button
                      type="button"
                      onClick={() => setReceipt(invoice)}
                      className="text-[11px] font-bold uppercase tracking-wide text-zinc-400 hover:text-white"
                    >
                      {invoice.status === "paid" ? "Receipt" : invoice.status}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Plans */}
      <section className="mt-6" aria-label="Plans">
        <div className="grid gap-4 lg:grid-cols-3">
          {plans.map((plan) => {
            const active = plan.code === ent.planCode;
            const isPlus = plan.code === "plus";
            const price = priceFor(plan, interval);
            return (
              <article
                key={plan.id}
                className={cn(
                  "relative flex min-w-0 flex-col rounded-[22px] border p-4 sm:p-5",
                  active
                    ? "border-white/35 bg-gradient-to-b from-white/[0.09] to-[#08080a]"
                    : isPlus
                      ? "border-amber-200/20 bg-gradient-to-b from-[#14120c] to-[#08080a]"
                      : "border-white/10 bg-[#08080a]",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-[18px] font-extrabold tracking-tight text-white">
                      {plan.name}
                    </h3>
                    {isPlus ? (
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-amber-300/25 bg-amber-300/10 px-2.5 py-1 text-[10.5px] font-bold text-amber-200">
                        <Star size={11} aria-hidden /> Most popular
                      </span>
                    ) : null}
                    <p className="mt-2 min-h-[36px] text-[12.5px] leading-snug text-zinc-400">
                      {plan.description}
                    </p>
                  </div>
                  {active ? (
                    <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[10.5px] font-extrabold uppercase tracking-wide text-zinc-950">
                      Current
                    </span>
                  ) : null}
                </div>
                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="text-[30px] font-extrabold tracking-tight text-white">
                    {money(price, plan.currency)}
                  </span>
                  <span className="text-[12px] text-zinc-500">
                    /{interval === "annual" ? "year" : "month"}
                  </span>
                </div>
                <p className="mt-1 text-[11.5px] text-zinc-500">
                  {interval === "annual"
                    ? `${money(plan.monthlyPriceCents, plan.currency)} monthly · billed yearly`
                    : `${money(plan.annualPriceCents, plan.currency)} yearly if billed annually`}
                </p>

                <ul className="mt-4 flex flex-1 flex-col gap-1.5 border-t border-white/8 pt-3 text-[12.5px] text-zinc-300">
                  {LIMIT_ORDER.slice(0, 7).map((key) => (
                    <li key={key} className="flex items-start gap-2">
                      <Check size={13} className="mt-0.5 shrink-0 text-zinc-500" aria-hidden />
                      <span>
                        <span className="text-zinc-500">{ENTITLEMENT_LABELS[key] ?? key}: </span>
                        <span className="font-semibold text-zinc-200">
                          {valueLabel(key, plan.entitlements[key] ?? null)}
                        </span>
                      </span>
                    </li>
                  ))}
                  <li className="flex items-start gap-2">
                    <Check size={13} className="mt-0.5 shrink-0 text-zinc-500" aria-hidden />
                    <span className="font-semibold text-zinc-200">
                      {plan.entitlements.local_ai ? "Local AI included" : "Local AI"}
                    </span>
                  </li>
                </ul>

                <div className="mt-5 flex">{showPlanButton(plan)}</div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Comparison table */}
      <section className="mt-7" aria-label="Plan comparison">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-extrabold tracking-tight text-white">
              Compare plans
            </h2>
            <p className="mt-1 text-[12.5px] text-zinc-500">
              Every limit is enforced by the server and can be configured by admins.
            </p>
          </div>
        </div>
        <div className="mt-3 overflow-x-auto rounded-[20px] border border-white/10 bg-[#08080a]">
          <table className="w-full border-collapse text-left sm:min-w-[620px]">
            <thead>
              <tr className="border-b border-white/8">
                <th className="px-2.5 py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-500 sm:px-4">
                  Feature / limit
                </th>
                {plans.map((plan) => (
                  <th
                    key={plan.id}
                    className={cn(
                      "px-2.5 py-3 text-[12.5px] font-extrabold text-white sm:px-4",
                      plan.code === ent.planCode ? "bg-white/[0.05]" : "",
                    )}
                  >
                    {plan.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...LIMIT_ORDER, ...FEATURE_ORDER].map((key, index) => (
                <tr
                  key={key}
                  className={cn(
                    "border-b border-white/[0.05] last:border-0",
                    index === LIMIT_ORDER.length ? "border-t border-white/10" : "",
                  )}
                >
                  <th className="px-2.5 py-2.5 text-[12px] font-medium text-zinc-400 sm:px-4 sm:text-[12.5px]">
                    {ENTITLEMENT_LABELS[key] ?? key}
                  </th>
                  {plans.map((plan) => {
                    const raw = plan.entitlements[key];
                    const bool = typeof raw === "boolean" ? raw : null;
                    return (
                      <td
                        key={plan.id}
                        className={cn(
                          "px-2.5 py-2.5 text-[12px] text-zinc-200 sm:px-4 sm:text-[12.5px]",
                          plan.code === ent.planCode ? "bg-white/[0.03]" : "",
                        )}
                      >
                        {bool === true ? (
                          <Check size={15} className="text-white" aria-label="Included" />
                        ) : bool === false ? (
                          <Minus size={15} className="text-zinc-600" aria-label="Not included" />
                        ) : (
                          valueLabel(key, raw ?? null)
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className="mt-5 text-[12px] leading-relaxed text-zinc-500">
        Pricing is charged in USD by card through Paystack. Annual billing is charged once per year at the displayed annual price. Cancelling or downgrading keeps your existing content intact; only new uploads and
        paid features use the lower plan limits.
      </p>

      {/* Confirm dialog */}
      {confirm ? (
        <div
          role="presentation"
          className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
          onClick={() => {
            if (!busy) setConfirm(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm plan change"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-[480px] rounded-t-[24px] border border-white/12 bg-[#0c0c0e] p-5 shadow-2xl sm:rounded-[24px]"
          >
            {confirm.kind === "checkout" ? (() => {
              const plan = planByCode.get(confirm.planCode as PlanInfo["code"]);
              if (!plan) return null;
              const amount = priceFor(plan, confirm.interval);
              return (
                <>
                  <h2 className="text-[19px] font-extrabold tracking-tight text-white">
                    Upgrade to {plan.name}
                  </h2>
                  <p className="mt-2 text-[13px] leading-relaxed text-zinc-400">
                    You will pay <strong className="text-white">{money(amount, plan.currency)}</strong>{" "}
                    today for {confirm.interval} billing through Paystack. Your new period starts
                    when payment is verified by the server.
                  </p>
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      disabled={Boolean(busy)}
                      onClick={() => setConfirm(null)}
                      className="min-h-[42px] flex-1 rounded-full border border-white/12 text-[13px] font-bold text-zinc-300 hover:bg-white/[0.05] disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(busy)}
                      onClick={() => void runAction(confirm)}
                      className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-full bg-white text-[13px] font-extrabold text-zinc-950 hover:bg-zinc-200 disabled:opacity-50"
                    >
                      {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
                      Continue to payment
                    </button>
                  </div>
                </>
              );
            })() : null}
            {confirm.kind === "downgrade" ? (
              <>
                <h2 className="text-[19px] font-extrabold tracking-tight text-white">
                  {confirm.planCode === "basic"
                    ? "Downgrade to Basic"
                    : `Downgrade to ${confirm.planName}`}
                </h2>
                <p className="mt-2 text-[13px] leading-relaxed text-zinc-400">
                  Your current plan remains active until {dateLabel(sub?.currentPeriodEnd)}. Then
                  your plan changes to {confirm.planName}.
                  {confirm.planCode === "basic"
                    ? " Existing posts, videos, messages, Guilds, Rooms, saves and followers are kept."
                    : " Nothing you have already published is deleted."}
                </p>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    disabled={Boolean(busy)}
                    onClick={() => setConfirm(null)}
                    className="min-h-[42px] flex-1 rounded-full border border-white/12 text-[13px] font-bold text-zinc-300 hover:bg-white/[0.05] disabled:opacity-50"
                  >
                    Keep current plan
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(busy)}
                    onClick={() => void runAction(confirm)}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-full bg-white text-[13px] font-extrabold text-zinc-950 hover:bg-zinc-200 disabled:opacity-50"
                  >
                    {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
                    Confirm downgrade
                  </button>
                </div>
              </>
            ) : null}
            {confirm.kind === "cancel" ? (
              <>
                <h2 className="text-[19px] font-extrabold tracking-tight text-white">
                  Cancel plan?
                </h2>
                <p className="mt-2 text-[13px] leading-relaxed text-zinc-400">
                  Your {currentPlan?.name ?? "current"} plan stays active until{" "}
                  {dateLabel(sub?.currentPeriodEnd)}. After that you move to Basic and keep all your
                  content.
                </p>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    disabled={Boolean(busy)}
                    onClick={() => setConfirm(null)}
                    className="min-h-[42px] flex-1 rounded-full border border-white/12 text-[13px] font-bold text-zinc-300 hover:bg-white/[0.05] disabled:opacity-50"
                  >
                    Keep plan
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(busy)}
                    onClick={() => void runAction(confirm)}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-full bg-white text-[13px] font-extrabold text-zinc-950 hover:bg-zinc-200 disabled:opacity-50"
                  >
                    {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
                    Cancel plan
                  </button>
                </div>
              </>
            ) : null}
            {confirm.kind === "resume" ? (
              <>
                <h2 className="text-[19px] font-extrabold tracking-tight text-white">
                  Resume your plan?
                </h2>
                <p className="mt-2 text-[13px] leading-relaxed text-zinc-400">
                  This clears the scheduled cancellation and keeps your current plan renewing.
                </p>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    disabled={Boolean(busy)}
                    onClick={() => setConfirm(null)}
                    className="min-h-[42px] flex-1 rounded-full border border-white/12 text-[13px] font-bold text-zinc-300 hover:bg-white/[0.05] disabled:opacity-50"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(busy)}
                    onClick={() => void runAction(confirm)}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-full bg-white text-[13px] font-extrabold text-zinc-950 hover:bg-zinc-200 disabled:opacity-50"
                  >
                    {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
                    Resume plan
                  </button>
                </div>
              </>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Receipt dialog */}
      {receipt ? (
        <div
          role="presentation"
          className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
          onClick={() => setReceipt(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Plan receipt"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-[440px] rounded-t-[24px] border border-white/12 bg-[#0c0c0e] p-5 shadow-2xl sm:rounded-[24px]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-500">
                  Receipt
                </p>
                <h2 className="mt-1 text-[19px] font-extrabold tracking-tight text-white">
                  {receipt.planName}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close receipt"
                onClick={() => setReceipt(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-zinc-400 hover:bg-white/[0.06] hover:text-white"
              >
                <X size={16} aria-hidden />
              </button>
            </div>
            <dl className="mt-4 divide-y divide-white/8 text-[13px]">
              {[
                ["Invoice", receipt.number],
                ["Status", receipt.status],
                ["Amount", money(receipt.amountCents, receipt.currency)],
                ["Billing", receipt.billingInterval ?? "monthly"],
                ["Paid", dateLabel(receipt.paidAt)],
                ["Period", `${dateLabel(receipt.periodStart)} – ${dateLabel(receipt.periodEnd)}`],
                ["Reference", receipt.paymentReference ?? "—"],
                ["Paystack receipt", receipt.receiptNumber ?? "—"],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-zinc-500">{label}</dt>
                  <dd className="max-w-[62%] truncate text-right font-semibold text-zinc-200">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
            <button
              type="button"
              onClick={() => setReceipt(null)}
              className="mt-4 min-h-[42px] w-full rounded-full bg-white text-[13px] font-extrabold text-zinc-950 hover:bg-zinc-200"
            >
              Close
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default PlansView;
