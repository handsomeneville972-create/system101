import { supabaseServer } from "@/lib/supabase-server";
import type { Earnings, PayoutAccount } from "@/lib/payout-types";

export async function sellerEarnings(): Promise<Earnings | null> {
  const sb = await supabaseServer();
  const { data, error } = await sb.rpc("seller_earnings");
  if (error || !data) {
    if (error) console.error("seller_earnings failed:", error.message);
    return null;
  }
  return data as Earnings;
}

export async function payoutAccount(): Promise<PayoutAccount | null> {
  const sb = await supabaseServer();
  const { data } = await sb
    .from("payout_accounts")
    .select(
      "bank_name, account_name, account_last4, paystack_recipient_code, country, currency, updated_at"
    )
    .maybeSingle();
  return (data as PayoutAccount | null) ?? null;
}

export function payoutMinimumCents() {
  return Number(process.env.PAYOUT_MIN_CENTS ?? 1000);
}
