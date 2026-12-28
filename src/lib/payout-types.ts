export type EarningSale = {
  id: string;
  ebook_id: string;
  book_title: string;
  amount_cents: number;
  fee_cents: number;
  net_cents: number;
  created_at: string;
};

export type PayoutRequest = {
  id: string;
  amount_cents: number;
  status: "requested" | "paid" | "rejected";
  note: string | null;
  requested_at: string;
  decided_at: string | null;
};

export type Earnings = {
  gross_cents: number;
  fee_cents: number;
  net_cents: number;
  paid_cents: number;
  available_cents: number;
  sales: EarningSale[];
  payouts: PayoutRequest[];
};

export type PayoutAccount = {
  bank_name: string | null;
  account_name: string | null;
  account_last4: string | null;
  paystack_recipient_code: string | null;
  country: string | null;
  currency: string | null;
  updated_at: string | null;
};

export function maskedPayoutAccount(account: PayoutAccount | null) {
  if (!account?.paystack_recipient_code) return null;
  const bank = account.bank_name || "Bank account";
  const last4 = account.account_last4 ? ` •••• ${account.account_last4}` : "";
  const name = account.account_name ? ` · ${account.account_name}` : "";
  return `${bank}${last4}${name}`;
}
