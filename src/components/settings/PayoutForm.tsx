"use client";

import { useEffect, useState } from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { savePayoutAccount, type PayoutFormState } from "@/lib/actions/payouts";
import {
  maskedPayoutAccount,
  type PayoutAccount,
} from "@/lib/payout-types";

const initial: PayoutFormState = {};

const FIELD =
  "w-full rounded-2xl border border-[var(--line-strong)] bg-black px-3.5 py-2.5 text-[14px] text-white outline-none placeholder:text-zinc-600 focus:border-zinc-400";

const COUNTRIES = [
  { code: "KE", label: "Kenya" },
  { code: "NG", label: "Nigeria" },
  { code: "GH", label: "Ghana" },
  { code: "ZA", label: "South Africa" },
];

const CURRENCIES = ["USD", "KES", "NGN", "GHS", "ZAR"];

type BankOption = { name: string; code: string; currency: string; type: string };

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-white px-6 text-[14px] font-bold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-50"
    >
      {pending ? "Saving…" : "Save payout account"}
    </button>
  );
}

export function PayoutForm({ account }: { account: PayoutAccount | null }) {
  const [state, action] = useActionState(savePayoutAccount, initial);
  const [country, setCountry] = useState(account?.country ?? "KE");
  const [currency, setCurrency] = useState(account?.currency ?? "USD");
  const [bankCode, setBankCode] = useState("");
  const queryKey = `${country}:${currency}`;
  const [bankState, setBankState] = useState<{
    key: string;
    banks: BankOption[];
    error: string;
  }>({ key: "", banks: [], error: "" });
  const banksLoading = bankState.key !== queryKey;
  const banks = banksLoading ? [] : bankState.banks;
  const banksError = banksLoading ? "" : bankState.error;
  const savedLabel = maskedPayoutAccount(account);
  const selectedBank = banks.find((bank) => bank.code.toLowerCase() === bankCode.toLowerCase());

  useEffect(() => {
    let active = true;
    fetch(
      `/api/paystack/banks?country=${encodeURIComponent(country)}&currency=${encodeURIComponent(currency)}`,
      { cache: "no-store" }
    )
      .then(async (res) => {
        const data = (await res.json()) as { banks?: BankOption[]; error?: string };
        if (!res.ok) throw new Error(data.error || "Could not load banks");
        return data.banks ?? [];
      })
      .then((rows) => {
        if (!active) return;
        setBankState({ key: queryKey, banks: rows, error: "" });
        setBankCode((current) => {
          if (!current) return "";
          return rows.some((bank) => bank.code.toLowerCase() === current.toLowerCase())
            ? current
            : "";
        });
      })
      .catch(() => {
        if (!active) return;
        setBankState({
          key: queryKey,
          banks: [],
          error: "Could not load bank list. Try another country or currency.",
        });
      });
    return () => {
      active = false;
    };
  }, [country, currency, queryKey]);

  return (
    <form action={action} className="flex flex-col gap-4">
      {savedLabel ? (
        <div className="rounded-2xl border border-[var(--line)] bg-black/40 px-4 py-3">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            Saved payout account
          </p>
          <p className="mt-1 text-[14px] font-semibold text-white">{savedLabel}</p>
          <p className="mt-0.5 text-[12px] text-[var(--muted)]">
            Transfers use the Paystack recipient code. Raw account numbers are not stored.
          </p>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-[13px] font-semibold text-[var(--silver)]">
          Country
          <select
            name="country"
            value={country}
            onChange={(event) => setCountry(event.target.value)}
            className={`${FIELD} mt-1.5`}
          >
            {COUNTRIES.map((option) => (
              <option key={option.code} value={option.code}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-[13px] font-semibold text-[var(--silver)]">
          Currency
          <select
            name="currency"
            value={currency}
            onChange={(event) => setCurrency(event.target.value)}
            className={`${FIELD} mt-1.5`}
          >
            {CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="block text-[13px] font-semibold text-[var(--silver)]">
        Bank
        <select
          name="bank_code"
          value={bankCode}
          onChange={(event) => setBankCode(event.target.value)}
          required
          disabled={banksLoading || banks.length === 0}
          className={`${FIELD} mt-1.5 disabled:opacity-60`}
        >
          <option value="">
            {banksLoading
              ? "Loading banks…"
              : banks.length === 0
                ? "No banks for this country/currency"
                : "Select your bank"}
          </option>
          {banks.map((bank) => (
            <option key={`${bank.code}:${bank.currency}`} value={bank.code}>
              {bank.name}
            </option>
          ))}
        </select>
        <input
          type="hidden"
          name="bank_name"
          value={selectedBank?.name ?? ""}
        />
        {banksError ? (
          <span className="mt-1 block text-[12px] font-normal text-red-300">
            {banksError}
          </span>
        ) : null}
      </label>

      <label className="block text-[13px] font-semibold text-[var(--silver)]">
        Account name
        <input
          name="account_name"
          defaultValue={account?.account_name ?? ""}
          placeholder="Name exactly as it appears on the account"
          required
          maxLength={80}
          className={`${FIELD} mt-1.5`}
        />
      </label>

      <label className="block text-[13px] font-semibold text-[var(--silver)]">
        Account number
        <input
          name="account_number"
          placeholder="Enter to generate a Paystack recipient code"
          required
          autoComplete="off"
          inputMode="numeric"
          className={`${FIELD} mt-1.5`}
        />
        <span className="mt-1 block text-[12px] font-normal text-[var(--muted)]">
          Sent once to Paystack to create the recipient, then discarded. Only the last 4 digits are kept.
        </span>
      </label>

      {state.error ? (
        <p role="alert" className="text-[13px] font-semibold text-red-300">
          {state.error}
        </p>
      ) : null}
      {state.ok ? (
        <p role="status" className="text-[13px] font-semibold text-emerald-300">
          Payout account saved.
        </p>
      ) : null}
      <div>
        <Submit />
      </div>
    </form>
  );
}
