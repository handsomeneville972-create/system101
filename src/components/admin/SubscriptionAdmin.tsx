"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, RefreshCw } from "lucide-react";
import {
  reconcileSubscriptionsAdmin,
  updateFeatureFlagAdmin,
  updatePlanEntitlementsAdmin,
  updatePlanPricingAdmin,
} from "@/lib/actions/subscriptions";
import { ENTITLEMENT_LABELS, type EntitlementValue, type PlanInfo } from "@/lib/subscription-types";

type AdminSub = {
  id: string;
  userName: string;
  planName: string;
  status: string;
  interval: string;
  periodEnd: string;
  cancelAtPeriodEnd: boolean;
  graceUntil: string | null;
  pendingPlan: string | null;
};

type AdminInvoice = {
  id: string;
  number: string;
  userName: string;
  planName: string;
  amountCents: number;
  currency: string;
  status: string;
  createdAt: string;
  paidAt: string | null;
};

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

function dateLabel(iso: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isFinite(d.getTime())
    ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "—";
}

function money(cents: number, currency: string) {
  const amount = Number(cents || 0);
  const fractionDigits = Number.isInteger(amount) && amount % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amount / 100);
}

export function SubscriptionAdmin({
  plans,
  flags,
  subscriptions,
  invoices,
  recurringConfigured,
  graceDays,
}: {
  plans: PlanInfo[];
  flags: { key: string; description: string | null; enabled: boolean }[];
  subscriptions: AdminSub[];
  invoices: AdminInvoice[];
  recurringConfigured: boolean;
  graceDays: number;
}) {
  const router = useRouter();
  const [prices, setPrices] = useState<Record<string, string>>(() =>
    Object.fromEntries(plans.map((plan) => [plan.id, (plan.monthlyPriceCents / 100).toFixed(2)])),
  );
  const [annualPrices, setAnnualPrices] = useState<Record<string, string>>(() =>
    Object.fromEntries(plans.map((plan) => [plan.id, (plan.annualPriceCents / 100).toFixed(2)])),
  );
  const [edits, setEdits] = useState<Record<string, Record<string, EntitlementValue>>>(() =>
    Object.fromEntries(plans.map((plan) => [plan.id, { ...plan.entitlements }])),
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (key: string, fn: () => Promise<{ ok: boolean; error?: string }>) => {
    setBusy(key);
    setError(null);
    setMessage(null);
    try {
      const result = await fn();
      if (!result.ok) throw new Error(result.error ?? "Action failed.");
      setMessage("Saved.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Action failed.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1080px] px-4 pb-24 pt-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-500">Admin</p>
          <h1 className="mt-1 text-[26px] font-extrabold tracking-tight text-white">Subscriptions</h1>
          <p className="mt-1 text-[13px] text-zinc-400">
            Plan prices, limits and recovery. Monthly and annual prices are editable separately. Recurring billing:{" "}
            <strong className="text-white">{recurringConfigured ? "configured" : "not configured"}</strong>{" "}
            · Grace period: {graceDays} days
          </p>
        </div>
        <button
          type="button"
          disabled={Boolean(busy)}
          onClick={() =>
            void run("reconcile", async () => {
              const result = await reconcileSubscriptionsAdmin();
              if (result.ok && result.result) {
                setMessage(
                  `Reconciled: ${result.result.expired} expired, ${result.result.pastDue} past due, ${result.result.downgraded} downgraded, ${result.result.published} scheduled posts published.`,
                );
              }
              return result;
            })
          }
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-4 text-[13px] font-bold text-white hover:bg-white/[0.1] disabled:opacity-50"
        >
          {busy === "reconcile" ? (
            <Loader2 size={15} className="animate-spin" aria-hidden />
          ) : (
            <RefreshCw size={15} aria-hidden />
          )}
          Run reconcile
        </button>
      </div>

      {message ? (
        <p role="status" className="mt-4 rounded-2xl border border-emerald-400/20 bg-emerald-500/[0.07] px-4 py-3 text-[13px] font-semibold text-emerald-100">
          {message}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-4 rounded-2xl border border-red-400/25 bg-red-500/[0.08] px-4 py-3 text-[13px] font-semibold text-red-200">
          {error}
        </p>
      ) : null}

      <section className="mt-5 grid gap-4 lg:grid-cols-3">
        {plans.map((plan) => (
          <article key={plan.id} className="rounded-[20px] border border-white/10 bg-[#08080a] p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[17px] font-extrabold text-white">{plan.name}</h2>
              <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-zinc-400">
                {plan.code}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <label className="block text-[12px] font-semibold text-zinc-400">
                Monthly (USD)
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  disabled={plan.code === "basic"}
                  value={prices[plan.id] ?? "0.00"}
                  onChange={(event) =>
                    setPrices((previous) => ({ ...previous, [plan.id]: event.target.value }))
                  }
                  className="mt-1 min-h-[38px] w-full min-w-0 rounded-xl border border-white/12 bg-black px-3 text-[13px] text-white outline-none focus:border-white/35 disabled:opacity-50"
                />
              </label>
              <label className="block text-[12px] font-semibold text-zinc-400">
                Annual (USD)
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  disabled={plan.code === "basic"}
                  value={annualPrices[plan.id] ?? "0.00"}
                  onChange={(event) =>
                    setAnnualPrices((previous) => ({ ...previous, [plan.id]: event.target.value }))
                  }
                  className="mt-1 min-h-[38px] w-full min-w-0 rounded-xl border border-white/12 bg-black px-3 text-[13px] text-white outline-none focus:border-white/35 disabled:opacity-50"
                />
              </label>
            </div>
            <button
              type="button"
              disabled={Boolean(busy) || plan.code === "basic"}
              onClick={() =>
                void run(`price:${plan.id}`, () =>
                  updatePlanPricingAdmin(
                    plan.id,
                    Math.round(Number(prices[plan.id]) * 100),
                    Math.round(Number(annualPrices[plan.id]) * 100),
                  ),
                )
              }
              className="mt-2 min-h-[34px] w-full rounded-xl bg-white px-3 text-[12px] font-extrabold text-zinc-950 disabled:opacity-50"
            >
              Save prices
            </button>
            <p className="mt-1 truncate text-[11px] text-zinc-600">
              Paystack monthly: {plan.paystackPlanMonthlyCode ?? "—"} · annual:{" "}
              {plan.paystackPlanAnnualCode ?? "—"}
            </p>
          </article>
        ))}
      </section>

      <section className="mt-6">
        <h2 className="text-[18px] font-extrabold tracking-tight text-white">Plan entitlements</h2>
        <p className="mt-1 text-[12.5px] text-zinc-500">
          Changes apply to every authenticated action immediately after cache invalidation.
        </p>
        <div className="mt-3 grid gap-4 lg:grid-cols-3">
          {plans.map((plan) => {
            const values = edits[plan.id] ?? plan.entitlements;
            return (
              <article key={plan.id} className="rounded-[20px] border border-white/10 bg-[#08080a] p-4">
                <h3 className="text-[15px] font-extrabold text-white">{plan.name} limits</h3>
                <div className="mt-3 flex flex-col gap-2.5">
                  {Object.keys(values)
                    .sort()
                    .map((key) => {
                      const value = values[key];
                      const isNumeric = NUMERIC_KEYS.has(key);
                      const isString = STRING_KEYS.has(key);
                      return (
                        <label key={key} className="flex items-center justify-between gap-2 text-[12px]">
                          <span className="min-w-0 flex-1 truncate text-zinc-400">
                            {ENTITLEMENT_LABELS[key] ?? key}
                          </span>
                          {isNumeric ? (
                            <input
                              type="number"
                              min={0}
                              value={String(value ?? 0)}
                              onChange={(event) =>
                                setEdits((previous) => ({
                                  ...previous,
                                  [plan.id]: {
                                    ...previous[plan.id],
                                    [key]: Number(event.target.value),
                                  },
                                }))
                              }
                              className="h-8 w-20 rounded-lg border border-white/12 bg-black px-2 text-right text-[12px] text-white outline-none focus:border-white/35"
                            />
                          ) : isString ? (
                            <select
                              value={String(value ?? "")}
                              onChange={(event) =>
                                setEdits((previous) => ({
                                  ...previous,
                                  [plan.id]: {
                                    ...previous[plan.id],
                                    [key]: event.target.value,
                                  },
                                }))
                              }
                              className="h-8 rounded-lg border border-white/12 bg-black px-2 text-[12px] text-white outline-none focus:border-white/35"
                            >
                              {(key === "analytics_level"
                                ? ["none", "standard", "advanced"]
                                : ["standard", "high", "ultra"]
                              ).map((option) => (
                                <option key={option} value={option}>
                                  {option}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="checkbox"
                              checked={Boolean(value)}
                              onChange={(event) =>
                                setEdits((previous) => ({
                                  ...previous,
                                  [plan.id]: {
                                    ...previous[plan.id],
                                    [key]: event.target.checked,
                                  },
                                }))
                              }
                              className="h-4 w-4 accent-white"
                            />
                          )}
                        </label>
                      );
                    })}
                </div>
                <button
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() =>
                    void run(`ent:${plan.id}`, async () => {
                      const result = await updatePlanEntitlementsAdmin(plan.id, values);
                      if (result.ok) setMessage(`Saved ${plan.name} entitlements.`);
                      return result;
                    })
                  }
                  className="mt-4 inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-full bg-white text-[12.5px] font-extrabold text-zinc-950 disabled:opacity-50"
                >
                  {busy === `ent:${plan.id}` ? (
                    <Loader2 size={14} className="animate-spin" aria-hidden />
                  ) : (
                    <Check size={14} aria-hidden />
                  )}
                  Save {plan.name} entitlements
                </button>
              </article>
            );
          })}
        </div>
      </section>

      <section className="mt-6">
        <h2 className="text-[18px] font-extrabold tracking-tight text-white">Feature flags</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {flags.map((flag) => (
            <label
              key={flag.key}
              className="flex items-start gap-3 rounded-2xl border border-white/8 bg-[#08080a] px-3 py-2.5 text-[12px]"
            >
              <input
                type="checkbox"
                checked={flag.enabled}
                disabled={Boolean(busy)}
                onChange={(event) =>
                  void run(`flag:${flag.key}`, () =>
                    updateFeatureFlagAdmin(flag.key, event.target.checked),
                  )
                }
                className="mt-0.5 h-4 w-4 accent-white"
              />
              <span className="min-w-0">
                <span className="block font-bold text-zinc-200">{flag.key}</span>
                {flag.description ? (
                  <span className="text-zinc-500">{flag.description}</span>
                ) : null}
              </span>
            </label>
          ))}
        </div>
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="rounded-[20px] border border-white/10 bg-[#08080a] p-4">
          <h2 className="text-[16px] font-extrabold text-white">Recent subscriptions</h2>
          {subscriptions.length === 0 ? (
            <p className="mt-3 text-[12.5px] text-zinc-500">No paid subscriptions yet.</p>
          ) : (
            <div className="mt-3 max-h-[320px] overflow-y-auto">
              <table className="w-full text-left text-[12px]">
                <thead className="text-[10.5px] uppercase tracking-wide text-zinc-500">
                  <tr>
                    <th className="py-1.5">Member</th>
                    <th className="py-1.5">Plan</th>
                    <th className="py-1.5">Status</th>
                    <th className="py-1.5">Period end</th>
                  </tr>
                </thead>
                <tbody>
                  {subscriptions.map((sub) => (
                    <tr key={sub.id} className="border-t border-white/5">
                      <td className="py-2 pr-2 font-semibold text-zinc-200">{sub.userName}</td>
                      <td className="py-2 pr-2 text-zinc-300">
                        {sub.planName} · {sub.interval}
                        {sub.pendingPlan ? (
                          <span className="block text-[10.5px] text-zinc-500">
                            → {sub.pendingPlan}
                          </span>
                        ) : null}
                      </td>
                      <td className="py-2 pr-2">
                        <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10.5px] font-bold text-zinc-300">
                          {sub.status}
                          {sub.cancelAtPeriodEnd ? " · cancels" : ""}
                        </span>
                      </td>
                      <td className="py-2 text-zinc-400">{dateLabel(sub.periodEnd)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="rounded-[20px] border border-white/10 bg-[#08080a] p-4">
          <h2 className="text-[16px] font-extrabold text-white">Recent invoices</h2>
          {invoices.length === 0 ? (
            <p className="mt-3 text-[12.5px] text-zinc-500">No subscription invoices yet.</p>
          ) : (
            <div className="mt-3 max-h-[320px] overflow-y-auto">
              <table className="w-full text-left text-[12px]">
                <thead className="text-[10.5px] uppercase tracking-wide text-zinc-500">
                  <tr>
                    <th className="py-1.5">Invoice</th>
                    <th className="py-1.5">Member</th>
                    <th className="py-1.5">Amount</th>
                    <th className="py-1.5">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((invoice) => (
                    <tr key={invoice.id} className="border-t border-white/5">
                      <td className="py-2 pr-2 font-semibold text-zinc-200">{invoice.number}</td>
                      <td className="py-2 pr-2 text-zinc-300">{invoice.userName}</td>
                      <td className="py-2 pr-2 text-zinc-200">
                        {money(invoice.amountCents, invoice.currency)}
                      </td>
                      <td className="py-2 text-zinc-400">{invoice.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
