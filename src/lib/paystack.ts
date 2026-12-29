import crypto from "node:crypto";
import { fetchWithTimeout } from "@/lib/fetch-timeout";
import { logSlow } from "@/lib/monitoring";

const PAYSTACK_BASE = "https://api.paystack.co";
const PAYSTACK_TIMEOUT_MS = Number(process.env.PAYSTACK_TIMEOUT_MS ?? 10_000);

export const PAYSTACK_CARD_CHANNELS = ["card"] as const;

export type InitInput = {
  email: string;
  amountUsd?: number;
  amountCents?: number;
  currency?: string;
  reference?: string;
  callbackUrl?: string;
  subaccount?: string;
  metadata?: Record<string, unknown>;
  plan?: string;
};

export type PaystackAuthorization = {
  authorization_code?: string;
  bin?: string;
  last4?: string;
  exp_month?: string;
  exp_year?: string;
  channel?: string;
  card_type?: string;
  bank?: string;
  country_code?: string;
  brand?: string;
  reusable?: boolean;
  signature?: string;
  account_name?: string | null;
};

export type PaystackVerification = {
  id?: number;
  status: string;
  amount: number;
  currency: string;
  reference: string;
  receipt_number?: string | null;
  paid_at?: string | null;
  channel?: string | null;
  gateway_response?: string | null;
  message?: string | null;
  metadata?: unknown;
  authorization?: PaystackAuthorization | null;
  customer?: { email?: string | null; customer_code?: string };
  plan?: unknown;
  fees?: number;
};

export type PaystackTransferRecipient = {
  recipient_code: string;
  type: string;
  name: string;
  currency: string;
  details?: {
    account_number?: string;
    account_name?: string | null;
    bank_code?: string;
    bank_name?: string;
  };
};

export type PaystackTransfer = {
  transfer_code: string;
  reference: string;
  status: string;
  amount: number;
  currency: string;
};

function paystackSecret(): string {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) throw new Error("PAYSTACK_SECRET_KEY missing");
  return secret;
}

export function readPaymentConfig() {
  const recurringRaw = String(
    process.env.PAYSTACK_RECURRING_BILLING ?? "disabled"
  )
    .trim()
    .toLowerCase();
  if (recurringRaw !== "enabled" && recurringRaw !== "disabled") {
    throw new Error(
      "PAYSTACK_RECURRING_BILLING must be 'enabled' or 'disabled'"
    );
  }
  const setupRaw = String(
    process.env.PAYSTACK_CARD_SETUP_AMOUNT_CENTS ?? "200"
  ).trim();
  const cardSetupAmountCents = Number(setupRaw);
  if (
    !Number.isInteger(cardSetupAmountCents) ||
    cardSetupAmountCents < 200 ||
    cardSetupAmountCents > 1_000_000
  ) {
    throw new Error(
      "PAYSTACK_CARD_SETUP_AMOUNT_CENTS must be an integer between 200 and 1000000 (USD cents)"
    );
  }
  return {
    channels: PAYSTACK_CARD_CHANNELS,
    cardSetupAmountCents,
    recurringBillingEnabled: recurringRaw === "enabled",
  } as const;
}

/** Fail-fast boot validation for the payment integration. */
export function assertPaymentConfig(): void {
  paystackSecret();
  readPaymentConfig();
}

export function recurringBillingEnabled(): boolean {
  return readPaymentConfig().recurringBillingEnabled;
}

function assertRecurringEnabled() {
  if (!readPaymentConfig().recurringBillingEnabled) {
    throw new Error(
      "Recurring Paystack billing is disabled until card/recurring compliance is approved"
    );
  }
}

async function paystackJson<T>(
  path: string,
  init: RequestInit,
  label: string
): Promise<T> {
  const started = performance.now();
  const res = await fetchWithTimeout(
    `${PAYSTACK_BASE}${path}`,
    {
      ...init,
      headers: {
        Authorization: `Bearer ${paystackSecret()}`,
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...(init.headers ?? {}),
      },
      cache: "no-store",
    },
    PAYSTACK_TIMEOUT_MS
  );
  logSlow(`paystack.${label}`, started);
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.status) {
    throw new Error(json?.message ?? `Paystack ${label} failed`);
  }
  return json.data as T;
}

export function toCents(usd: number): number {
  return Math.round(usd * 100);
}

export async function initTransaction(input: InitInput) {
  if (input.plan) assertRecurringEnabled();
  const body: Record<string, unknown> = {
    email: input.email,
    amount: input.amountCents ?? toCents(input.amountUsd ?? 0),
    currency: input.currency ?? "USD",
    channels: [...PAYSTACK_CARD_CHANNELS],
    reference: input.reference,
    callback_url: input.callbackUrl,
    subaccount: input.subaccount,
    metadata: input.metadata,
  };
  if (input.plan) body.plan = input.plan;

  return paystackJson<{
    authorization_url: string;
    access_code: string;
    reference: string;
  }>(
    "/transaction/initialize",
    { method: "POST", body: JSON.stringify(body) },
    "initialize"
  );
}

export async function verifyTransaction(
  reference: string
): Promise<PaystackVerification> {
  return paystackJson<PaystackVerification>(
    `/transaction/verify/${encodeURIComponent(reference)}`,
    { method: "GET" },
    "verify"
  );
}

export async function chargeAuthorization(input: {
  email: string;
  amountCents: number;
  authorizationCode: string;
  currency?: string;
  reference?: string;
  metadata?: Record<string, unknown>;
}) {
  return paystackJson<PaystackVerification>(
    "/transaction/charge_authorization",
    {
      method: "POST",
      body: JSON.stringify({
        email: input.email,
        amount: input.amountCents,
        authorization_code: input.authorizationCode,
        currency: input.currency ?? "USD",
        reference: input.reference,
        channels: [...PAYSTACK_CARD_CHANNELS],
        metadata: input.metadata,
      }),
    },
    "charge_authorization"
  );
}

export function verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
  const secret = paystackSecret();
  if (!signature) return false;
  const hash = crypto.createHmac("sha512", secret).update(rawBody).digest("hex");
  const a = Buffer.from(hash);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function recipientTypeForCountry(country: string): string {
  const code = country.trim().toUpperCase();
  if (code === "NG") return "nuban";
  if (code === "GH") return "ghipss";
  if (code === "ZA") return "basa";
  if (code === "KE") return "kepss";
  throw new Error("Unsupported payout country. Use KE, NG, GH or ZA.");
}

export async function listPaystackBanks(input: {
  country?: string;
  currency?: string;
}) {
  const params = new URLSearchParams();
  const country = String(input.country ?? "KE").toLowerCase();
  const names: Record<string, string> = {
    ke: "kenya",
    ng: "nigeria",
    gh: "ghana",
    za: "south africa",
  };
  params.set("country", names[country] ?? country);
  if (input.currency) params.set("currency", input.currency.toUpperCase());
  return paystackJson<
    {
      name: string;
      code: string;
      currency: string;
      type: string;
      active?: boolean;
    }[]
  >(`/bank?${params.toString()}`, { method: "GET" }, "banks");
}

export async function createTransferRecipient(input: {
  country: string;
  currency: string;
  name: string;
  accountNumber: string;
  bankCode: string;
}) {
  const type = recipientTypeForCountry(input.country);
  return paystackJson<PaystackTransferRecipient>(
    "/transferrecipient",
    {
      method: "POST",
      body: JSON.stringify({
        type,
        name: input.name,
        account_number: input.accountNumber,
        bank_code: input.bankCode,
        currency: input.currency.toUpperCase(),
      }),
    },
    "transferrecipient"
  );
}

export async function initiateTransfer(input: {
  amountCents: number;
  recipient: string;
  reference: string;
  reason: string;
  currency: string;
}): Promise<PaystackTransfer> {
  return paystackJson<PaystackTransfer>(
    "/transfer",
    {
      method: "POST",
      body: JSON.stringify({
        source: "balance",
        amount: input.amountCents,
        recipient: input.recipient,
        reference: input.reference,
        reason: input.reason,
        currency: input.currency.toUpperCase(),
      }),
    },
    "transfer"
  );
}

/* Recurring billing helpers stay gated until compliance is confirmed. */

export async function createPlan(input: {
  name: string;
  amountCents: number;
  interval: string;
  currency?: string;
}) {
  assertRecurringEnabled();
  return paystackJson<{ plan_code: string; name: string }>(
    "/plan",
    {
      method: "POST",
      body: JSON.stringify({
        name: input.name,
        amount: input.amountCents,
        interval: input.interval,
        currency: input.currency ?? "USD",
        channels: [...PAYSTACK_CARD_CHANNELS],
      }),
    },
    "plan"
  );
}

export async function createSubscription(input: {
  customer: string;
  plan: string;
  authorization?: string;
}) {
  assertRecurringEnabled();
  return paystackJson<{ subscription_code: string; status: string }>(
    "/subscription",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
    "subscription"
  );
}

export async function disableSubscription(input: {
  subscriptionCode: string;
  token: string;
}) {
  assertRecurringEnabled();
  return paystackJson<{ status: boolean }>(
    "/subscription/disable",
    {
      method: "POST",
      body: JSON.stringify({
        code: input.subscriptionCode,
        token: input.token,
      }),
    },
    "subscription_disable"
  );
}

export async function enableSubscription(input: {
  subscriptionCode: string;
  token: string;
}) {
  assertRecurringEnabled();
  return paystackJson<{ status: boolean }>(
    "/subscription/enable",
    {
      method: "POST",
      body: JSON.stringify({
        code: input.subscriptionCode,
        token: input.token,
      }),
    },
    "subscription_enable"
  );
}

export async function refundTransaction(input: {
  reference: string;
  amountCents?: number;
}) {
  return paystackJson<{ status: string; transaction?: { reference?: string } }>(
    "/refund",
    {
      method: "POST",
      body: JSON.stringify({
        transaction: input.reference,
        ...(input.amountCents ? { amount: input.amountCents } : {}),
      }),
    },
    "refund"
  );
}
