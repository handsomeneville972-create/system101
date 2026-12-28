import "server-only";

import { supabaseAdmin } from "@/lib/supabase-admin";
import type {
  PaymentHistoryItem,
  PaymentMethodItem,
  UserPreferences,
} from "@/lib/settings-types";
import { DEFAULT_PREFERENCES } from "@/lib/settings-types";

export type {
  PaymentHistoryItem,
  PaymentMethodItem,
  UserPreferences,
} from "@/lib/settings-types";
export { DEFAULT_PREFERENCES };

export async function getUserPreferences(
  userId: string | null | undefined
): Promise<UserPreferences> {
  if (!userId) return DEFAULT_PREFERENCES;
  const { data } = await supabaseAdmin()
    .from("user_preferences")
    .select("text_size, reduce_motion, hover_spin, high_contrast")
    .eq("user_id", userId)
    .maybeSingle();
  if (!data) return DEFAULT_PREFERENCES;
  return {
    textSize: Number(data.text_size ?? 100),
    reduceMotion: Boolean(data.reduce_motion),
    hoverSpin: Boolean(data.hover_spin),
    highContrast: Boolean(data.high_contrast),
  };
}

export async function listPaymentMethods(
  userId: string
): Promise<PaymentMethodItem[]> {
  const { data } = await supabaseAdmin()
    .from("payment_methods")
    .select("id, brand, last4, exp_month, exp_year, is_default, created_at")
    .eq("user_id", userId)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false });
  return ((data ?? []) as Record<string, unknown>[]).map((row) => ({
    id: String(row.id),
    brand: String(row.brand ?? "Card"),
    last4: row.last4 ? String(row.last4) : null,
    expMonth: row.exp_month ? Number(row.exp_month) : null,
    expYear: row.exp_year ? Number(row.exp_year) : null,
    isDefault: Boolean(row.is_default),
    createdAt: String(row.created_at ?? ""),
  }));
}

const KIND_LABEL: Record<string, string> = {
  ebook: "Book purchase",
  app_listing: "App listing",
  app_ad: "Sponsored placement",
  app_ad_extend: "Sponsored placement extension",
  card_setup: "Card verification",
};

export async function listPaymentHistory(
  userId: string
): Promise<PaymentHistoryItem[]> {
  const admin = supabaseAdmin();
  const { data } = await admin
    .from("payments")
    .select(
      "id, reference, kind, ebook_id, app_id, campaign_id, amount_cents, currency, status, channel, receipt_number, invoice_number, paid_at, created_at, failure_reason"
    )
    .eq("buyer_id", userId)
    .order("created_at", { ascending: false })
    .limit(60);
  const rows = (data ?? []) as Record<string, unknown>[];
  const ebookIds = [
    ...new Set(rows.map((row) => row.ebook_id).filter(Boolean).map(String)),
  ];
  const appIds = [
    ...new Set(rows.map((row) => row.app_id).filter(Boolean).map(String)),
  ];
  const campaignIds = [
    ...new Set(rows.map((row) => row.campaign_id).filter(Boolean).map(String)),
  ];

  const [ebooks, apps, campaigns] = await Promise.all([
    ebookIds.length
      ? admin.from("ebooks").select("id, title").in("id", ebookIds)
      : Promise.resolve({ data: [] }),
    appIds.length
      ? admin.from("apps").select("id, title").in("id", appIds)
      : Promise.resolve({ data: [] }),
    campaignIds.length
      ? admin
          .from("app_ad_campaigns")
          .select("id, brand_name")
          .in("id", campaignIds)
      : Promise.resolve({ data: [] }),
  ]);
  const ebookTitle = new Map(
    ((ebooks.data ?? []) as { id: string; title: string }[]).map((row) => [
      row.id,
      row.title,
    ])
  );
  const appTitle = new Map(
    ((apps.data ?? []) as { id: string; title: string }[]).map((row) => [
      row.id,
      row.title,
    ])
  );
  const campaignName = new Map(
    ((campaigns.data ?? []) as { id: string; brand_name: string }[]).map(
      (row) => [row.id, row.brand_name]
    )
  );

  return rows.map((row) => {
    const kind = String(row.kind ?? "payment");
    let label = KIND_LABEL[kind] ?? "Payment";
    if (kind === "ebook" && row.ebook_id) {
      label = ebookTitle.get(String(row.ebook_id)) ?? label;
    } else if (kind === "app_listing" && row.app_id) {
      label = appTitle.get(String(row.app_id)) ?? label;
    } else if (
      (kind === "app_ad" || kind === "app_ad_extend") &&
      row.campaign_id
    ) {
      label = campaignName.get(String(row.campaign_id)) ?? label;
    }
    return {
      id: String(row.id),
      reference: String(row.reference),
      kind,
      label,
      amountCents: Number(row.amount_cents ?? 0),
      currency: String(row.currency ?? "USD"),
      status: String(row.status ?? "pending"),
      channel: row.channel ? String(row.channel) : null,
      receiptNumber: row.receipt_number ? String(row.receipt_number) : null,
      invoiceNumber: row.invoice_number ? String(row.invoice_number) : null,
      paidAt: row.paid_at ? String(row.paid_at) : null,
      createdAt: String(row.created_at ?? ""),
      failureReason: row.failure_reason ? String(row.failure_reason) : null,
    };
  });
}
