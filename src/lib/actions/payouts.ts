"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { isAdmin } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabaseServer } from "@/lib/supabase-server";
import { payoutMinimumCents } from "@/lib/data/earnings";
import { actionRateLimit } from "@/lib/action-limit";
import {
  createTransferRecipient,
  initiateTransfer,
} from "@/lib/paystack";

export type PayoutFormState = { error?: string; ok?: boolean };

const SUPPORTED_COUNTRIES = new Set(["KE", "NG", "GH", "ZA"]);
const SUPPORTED_CURRENCIES = new Set(["USD", "KES", "NGN", "GHS", "ZAR"]);

export async function savePayoutAccount(
  _prev: PayoutFormState,
  formData: FormData
): Promise<PayoutFormState> {
  const user = await getUser();
  if (!user) return { error: "Please sign in first." };
  const limited = await actionRateLimit("payouts.account.save", user.id, {
    limit: 10,
    windowMs: 60 * 60_000,
  });
  if (limited) return { error: limited };

  const bankName = String(formData.get("bank_name") ?? "").trim();
  const bankCode = String(formData.get("bank_code") ?? "").trim();
  const accountName = String(formData.get("account_name") ?? "").trim();
  const accountNumber = String(formData.get("account_number") ?? "").trim();
  const country = String(formData.get("country") ?? "").trim().toUpperCase();
  const currency = String(formData.get("currency") ?? "").trim().toUpperCase();

  if (!bankCode || !accountName || !accountNumber) {
    return { error: "Choose your bank and add account name and number." };
  }
  if (bankCode.length > 20 || bankName.length > 80 || accountName.length > 80) {
    return { error: "Keep bank and account names under 80 characters." };
  }
  if (!/^[A-Za-z0-9]{1,12}$/.test(bankCode)) {
    return { error: "Check the bank code." };
  }
  if (!/^[A-Za-z0-9 -]{4,34}$/.test(accountNumber)) {
    return { error: "Check the account number." };
  }
  if (!SUPPORTED_COUNTRIES.has(country)) {
    return { error: "Choose a supported payout country." };
  }
  if (!SUPPORTED_CURRENCIES.has(currency)) {
    return { error: "Choose a supported payout currency." };
  }

  let recipient;
  try {
    recipient = await createTransferRecipient({
      country,
      currency,
      name: accountName,
      accountNumber,
      bankCode,
    });
  } catch (error) {
    return {
      error:
        (error as Error).message ||
        "Paystack could not verify this payout account.",
    };
  }
  if (!recipient?.recipient_code) {
    return { error: "Paystack did not return a transfer recipient." };
  }

  const last4 = accountNumber.slice(-4);
  const admin = supabaseAdmin();
  const { error } = await admin.from("payout_accounts").upsert(
    {
      user_id: user.id,
      bank_name: recipient.details?.bank_name || bankName || "Bank account",
      account_name: recipient.details?.account_name || accountName,
      account_last4: last4,
      paystack_recipient_code: recipient.recipient_code,
      country,
      currency,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );
  if (error) return { error: "Could not save payout details." };

  await admin.from("audit_log").insert({
    actor_id: user.id,
    action: "payout_account.updated",
    metadata: {
      recipient_code: recipient.recipient_code,
      bank_name: recipient.details?.bank_name || bankName,
      last4,
    },
  });

  revalidatePath("/settings");
  revalidatePath("/settings/payouts");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/earnings");
  return { ok: true };
}

export async function requestPayout(
  _prev: PayoutFormState,
  _formData: FormData
): Promise<PayoutFormState> {
  void _prev;
  void _formData;
  const user = await getUser();
  if (!user) return { error: "Please sign in first." };
  const limited = await actionRateLimit("payouts.request", user.id, {
    limit: 5,
    windowMs: 60 * 60_000,
  });
  if (limited) return { error: limited };

  const sb = await supabaseServer();
  const minimum = payoutMinimumCents();
  const { data, error } = await sb.rpc("request_payout", {
    p_min_cents: minimum,
  });

  if (error) return { error: "Could not request a payout." };

  const result = data as { ok?: boolean; error?: string } | null;
  if (result?.error) return { error: result.error };

  revalidatePath("/dashboard/earnings");
  return { ok: true };
}

export async function decidePayout(
  id: string,
  status: "paid" | "rejected",
  note?: string
): Promise<PayoutFormState> {
  const user = await getUser();
  if (!user || !isAdmin(user.email)) return { error: "Not allowed." };
  if (!id) return { error: "Missing payout." };

  const admin = supabaseAdmin();
  const { data: request } = await admin
    .from("payout_requests")
    .select("id, seller_id, amount_cents, status")
    .eq("id", id)
    .maybeSingle();
  if (!request) return { error: "Payout not found." };
  if (request.status !== "requested") {
    return { error: "This payout has already been decided." };
  }

  const decidedAt = new Date().toISOString();
  if (status === "rejected") {
    const { error } = await admin
      .from("payout_requests")
      .update({
        status: "rejected",
        note: note?.trim() || null,
        decided_at: decidedAt,
      })
      .eq("id", id)
      .eq("status", "requested");
    if (error) return { error: "Could not update the payout." };
    revalidatePath("/admin/payouts");
    revalidatePath("/dashboard/earnings");
    return { ok: true };
  }

  const { data: account } = await admin
    .from("payout_accounts")
    .select("paystack_recipient_code, currency")
    .eq("user_id", request.seller_id)
    .maybeSingle();
  const recipient = account?.paystack_recipient_code
    ? String(account.paystack_recipient_code)
    : "";
  if (!recipient) {
    return { error: "Seller has no Paystack transfer recipient." };
  }

  const reference = `payout_${String(id).replace(/-/g, "").slice(0, 36)}`;
  let transfer;
  try {
    transfer = await initiateTransfer({
      amountCents: Number(request.amount_cents),
      recipient,
      reference,
      reason: "De'System seller payout",
      currency: String(account?.currency || "USD"),
    });
  } catch (error) {
    return {
      error: (error as Error).message || "Paystack transfer failed.",
    };
  }
  if (transfer.status === "otp") {
    return {
      error:
        "Paystack requires a transfer OTP. Complete this transfer in Paystack, then mark it paid.",
    };
  }
  if (transfer.status !== "success" && transfer.status !== "pending") {
    return { error: `Transfer was not queued (${transfer.status}).` };
  }

  const { error } = await admin
    .from("payout_requests")
    .update({
      status: "paid",
      note: note?.trim() || null,
      decided_at: decidedAt,
      transfer_reference: reference,
      transfer_code: transfer.transfer_code ?? null,
    })
    .eq("id", id)
    .eq("status", "requested");
  if (error) return { error: "Transfer sent but payout update failed." };

  await admin.from("audit_log").insert({
    actor_id: user.id,
    action: "payout.transfer.initiated",
    metadata: {
      payout_id: id,
      seller_id: request.seller_id,
      reference,
      transfer_code: transfer.transfer_code ?? null,
      recipient_code: recipient,
    },
  });

  revalidatePath("/admin/payouts");
  revalidatePath("/dashboard/earnings");
  return { ok: true };
}
