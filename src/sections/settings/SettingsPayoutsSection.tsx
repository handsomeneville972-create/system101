"use client";

import Link from "next/link";
import { ExternalLink, Wallet } from "lucide-react";
import { PayoutForm } from "@/components/settings/PayoutForm";
import { RequestPayoutButton } from "@/components/dashboard/RequestPayoutButton";
import { maskedPayoutAccount, type Earnings, type PayoutAccount } from "@/lib/payout-types";
import { usd } from "@/lib/money";

const PILL_BTN =
  "inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[var(--line-strong)] bg-[var(--surface-3)] px-4 text-[13px] font-bold text-zinc-100 transition hover:bg-zinc-700";

export function SettingsPayoutsSection({
  account,
  earnings,
  minimumCents,
}: {
  account: PayoutAccount | null;
  earnings: Earnings | null;
  minimumCents: number;
}) {
  const hasAccount = Boolean(account?.paystack_recipient_code);
  const pending = earnings?.payouts.find((payout) => payout.status === "requested");
  const canRequest =
    hasAccount &&
    Boolean(earnings) &&
    !pending &&
    Number(earnings?.available_cents ?? 0) >= minimumCents;

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-[20px] border border-[var(--line)] bg-[#0a0a0a] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-[16px] font-bold tracking-tight">
              <Wallet size={17} aria-hidden />
              Shelf earnings
            </h2>
            <p className="mt-1 text-[13px] text-[var(--muted)]">
              You keep 90% of each paid book sale. Payouts are sent through
              Paystack using your recipient code.
            </p>
          </div>
          <Link href="/dashboard/earnings" className={PILL_BTN}>
            Open earnings
            <ExternalLink size={13} aria-hidden />
          </Link>
        </div>
        {earnings ? (
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["Gross", usd(earnings.gross_cents)],
              ["Fee", usd(earnings.fee_cents)],
              ["Net", usd(earnings.net_cents)],
              ["Available", usd(earnings.available_cents)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-white/[0.03] px-3.5 py-3">
                <p className="truncate text-[17px] font-bold tabular-nums">{value}</p>
                <p className="text-[11px] text-[var(--muted)]">{label}</p>
              </div>
            ))}
          </div>
        ) : null}
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-4">
          {hasAccount ? (
            <p className="min-w-0 flex-1 text-[13px] text-[var(--silver)]">
              {maskedPayoutAccount(account)}
            </p>
          ) : (
            <p className="min-w-0 flex-1 text-[13px] text-[var(--muted)]">
              Add a payout account to request payouts. Minimum {usd(minimumCents)}.
            </p>
          )}
          {pending ? (
            <span className="text-[12px] font-semibold text-amber-200">
              {usd(pending.amount_cents)} in review
            </span>
          ) : canRequest ? (
            <RequestPayoutButton
              label={`Request ${usd(earnings?.available_cents ?? 0)}`}
            />
          ) : hasAccount ? (
            <span className="text-[12px] text-[var(--muted)]">
              Reach {usd(minimumCents)} available to request.
            </span>
          ) : null}
        </div>
      </section>

      <section className="rounded-[20px] border border-[var(--line)] bg-[#0a0a0a] p-5">
        <h2 className="text-[16px] font-bold tracking-tight">Payout account</h2>
        <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
          Paystack verifies the bank account once and returns a transfer
          recipient code. We keep the bank name, account name and last 4 digits;
          raw account numbers are deleted.
        </p>
        <div className="mt-4">
          <PayoutForm account={account} />
        </div>
      </section>
    </div>
  );
}
