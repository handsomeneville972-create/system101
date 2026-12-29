"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CreditCard, Crown, Plus, Star, Trash2 } from "lucide-react";
import {
  removePaymentMethod,
  setDefaultPaymentMethod,
} from "@/lib/actions/settings";
import type {
  PaymentHistoryItem,
  PaymentMethodItem,
} from "@/lib/settings-types";

const PILL_BTN =
  "inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] px-3.5 text-[12px] font-bold text-zinc-100 transition hover:bg-zinc-700 disabled:opacity-50";
const PILL_PRIMARY =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-white px-5 text-[14px] font-bold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-50";

function money(cents: number, currency: string) {
  const value = (Number(cents) / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const symbol: Record<string, string> = {
    USD: "$",
    KES: "KSh ",
    NGN: "₦",
    GHS: "GH₵",
    ZAR: "R",
    GBP: "£",
    EUR: "€",
  };
  return `${symbol[currency] ?? `${currency} `}${value}`;
}

function dateLabel(iso: string | null) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function StatusBadge({ status }: { status: string }) {
  const label =
    status === "success"
      ? "Paid"
      : status === "pending"
        ? "Pending"
        : status === "requires_action"
          ? "Action needed"
          : status === "refunded"
            ? "Refunded"
            : status === "abandoned"
              ? "Abandoned"
              : "Failed";
  const tone =
    status === "success"
      ? "bg-emerald-400/15 text-emerald-300"
      : status === "pending" || status === "requires_action"
        ? "bg-amber-200/15 text-amber-200"
        : "bg-[var(--surface-3)] text-[var(--silver)]";
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${tone}`}>
      {label}
    </span>
  );
}

function brandLabel(brand: string) {
  const clean = brand.trim();
  if (!clean) return "Card";
  return clean[0].toUpperCase() + clean.slice(1);
}

export function SettingsPaymentsSection({
  methods,
  payments,
  cardSetupAmountCents,
  onToast,
}: {
  methods: PaymentMethodItem[];
  payments: PaymentHistoryItem[];
  cardSetupAmountCents: number;
  onToast: (message: string) => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addCard = async () => {
    if (adding) return;
    setAdding(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout/card-setup", { method: "POST" });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? "Could not start card setup.");
        return;
      }
      window.location.href = data.url;
    } catch {
      setError("Could not start card setup.");
    } finally {
      setAdding(false);
    }
  };

  const runMethodAction = async (
    id: string,
    kind: "default" | "remove"
  ) => {
    if (busy) return;
    setBusy(`${kind}:${id}`);
    setError(null);
    try {
      const result =
        kind === "default"
          ? await setDefaultPaymentMethod(id)
          : await removePaymentMethod(id);
      if (!result.ok) {
        setError(result.error ?? "Could not update cards.");
        return;
      }
      onToast(kind === "default" ? "Default card updated" : "Card removed");
      router.refresh();
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Link
        href="/subscription"
        className="flex items-center justify-between gap-3 rounded-[20px] border border-white/10 bg-[#0a0a0a] p-5 transition hover:border-white/20 hover:bg-[#0e0e10]"
      >
        <span className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-300/10 text-amber-200">
            <Crown size={17} aria-hidden />
          </span>
          <span>
            <span className="block text-[16px] font-bold tracking-tight text-white">Subscription</span>
            <span className="mt-0.5 block text-[13px] text-[var(--muted)]">
              Change plan, view renewals and download receipts.
            </span>
          </span>
        </span>
        <span className="text-[12.5px] font-bold text-white">Manage</span>
      </Link>
      <section className="rounded-[20px] border border-[var(--line)] bg-[#0a0a0a] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-[16px] font-bold tracking-tight">
              <CreditCard size={17} aria-hidden />
              Payment methods
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
              Cards are processed by Paystack. We store only a reusable
              authorization token and the masked card details shown here.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void addCard()}
            disabled={adding || methods.length >= 6}
            className={PILL_PRIMARY}
          >
            <Plus size={15} aria-hidden />
            {adding ? "Starting checkout…" : `Add card · ${money(cardSetupAmountCents, "USD")}`}
          </button>
        </div>
        <p className="mt-2 text-[12px] text-[var(--muted)]">
          Adding a card runs a {money(cardSetupAmountCents, "USD")} Paystack
          verification payment to tokenize it for future purchases.
        </p>

        {error ? (
          <p role="alert" className="mt-3 text-[13px] font-semibold text-red-300">
            {error}
          </p>
        ) : null}

        {methods.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-[var(--line-strong)] px-4 py-6 text-center text-[13px] text-[var(--muted)]">
            No saved cards yet.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {methods.map((method) => (
              <li
                key={method.id}
                className="flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--line)] bg-black/30 px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-[14px] font-bold text-white">
                    {brandLabel(method.brand)}
                    {method.last4 ? ` •••• ${method.last4}` : ""}
                    {method.isDefault ? (
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-zinc-300">
                        Default
                      </span>
                    ) : null}
                  </p>
                  <p className="text-[12px] text-[var(--muted)]">
                    {method.expMonth && method.expYear
                      ? `Expires ${String(method.expMonth).padStart(2, "0")}/${String(method.expYear).slice(-2)} · `
                      : ""}
                    Added {dateLabel(method.createdAt)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!method.isDefault ? (
                    <button
                      type="button"
                      disabled={Boolean(busy)}
                      onClick={() => void runMethodAction(method.id, "default")}
                      className={PILL_BTN}
                    >
                      <Star size={13} aria-hidden />
                      Make default
                    </button>
                  ) : null}
                  <button
                    type="button"
                    disabled={Boolean(busy)}
                    onClick={() => void runMethodAction(method.id, "remove")}
                    className={PILL_BTN}
                  >
                    <Trash2 size={13} aria-hidden />
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-[20px] border border-[var(--line)] bg-[#0a0a0a] p-5">
        <h2 className="text-[16px] font-bold tracking-tight">Payment history</h2>
        <p className="mt-1 text-[13px] text-[var(--muted)]">
          Receipts and status for your Paystack payments. Paystack also keeps
          full receipts in your payment dashboard.
        </p>
        {payments.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-[var(--line-strong)] px-4 py-6 text-center text-[13px] text-[var(--muted)]">
            No payments yet.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col divide-y divide-[var(--line)]">
            {payments.map((payment) => (
              <li
                key={payment.id}
                className="flex flex-wrap items-center gap-3 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-white">
                    {payment.label}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                    {dateLabel(payment.paidAt ?? payment.createdAt)}
                    {payment.channel ? ` · ${payment.channel}` : ""}
                    {payment.receiptNumber ? ` · Receipt ${payment.receiptNumber}` : ""}
                    {payment.status !== "success" && payment.failureReason
                      ? ` · ${payment.failureReason}`
                      : ""}
                  </p>
                </div>
                <p className="text-[14px] font-bold tabular-nums text-white">
                  {money(payment.amountCents, payment.currency)}
                </p>
                <StatusBadge status={payment.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
