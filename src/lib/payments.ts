import "server-only";

import { supabaseAdmin } from "@/lib/supabase-admin";
import { verifyTransaction } from "@/lib/paystack";
import { encryptSecret, keyedHash } from "@/lib/crypto";

type PaymentRow = {
  id: string;
  reference: string;
  buyer_id: string | null;
  kind: string | null;
  amount_cents: number;
  currency: string;
  status: string;
};

function metadataObject(value: unknown): Record<string, unknown> {
  if (!value) return {};
  if (typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === "object"
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  return {};
}

/**
 * Verify a card-setup checkout directly with Paystack and store only the
 * encrypted reusable authorization token + display metadata. Never stores PAN
 * or CVV.
 */
export async function completeCardSetup(
  reference: string
): Promise<{ ok: boolean; error?: string }> {
  const admin = supabaseAdmin();
  const { data: paymentData } = await admin
    .from("payments")
    .select("id, reference, buyer_id, kind, amount_cents, currency, status")
    .eq("reference", reference)
    .maybeSingle();
  const payment = paymentData as PaymentRow | null;
  if (!payment || payment.kind !== "card_setup" || !payment.buyer_id) {
    return { ok: false, error: "Card setup payment not found." };
  }

  let verification;
  try {
    verification = await verifyTransaction(reference);
  } catch {
    return { ok: false, error: "Could not verify the card with Paystack." };
  }

  if (
    verification.status !== "success" ||
    Number(verification.amount) !== Number(payment.amount_cents) ||
    String(verification.currency ?? "").toUpperCase() !==
      String(payment.currency ?? "").toUpperCase()
  ) {
    const reason =
      verification.gateway_response ||
      verification.message ||
      "Card verification was not completed.";
    if (payment.status === "pending") {
      await admin
        .from("payments")
        .update({
          status: verification.status === "abandoned" ? "abandoned" : "failed",
          failure_reason: reason,
        })
        .eq("id", payment.id)
        .eq("status", "pending");
    }
    return { ok: false, error: reason };
  }

  const now = new Date().toISOString();
  await admin
    .from("payments")
    .update({
      status: "success",
      channel: verification.channel ?? "card",
      receipt_number: verification.receipt_number ?? null,
      paid_at: verification.paid_at ?? now,
      failure_reason: null,
    })
    .eq("id", payment.id);

  const auth = verification.authorization;
  if (auth?.reusable && auth.authorization_code) {
    const refHash = keyedHash(auth.authorization_code);
    const { data: existing } = await admin
      .from("payment_methods")
      .select("id")
      .eq("user_id", payment.buyer_id)
      .eq("provider_ref_hash", refHash)
      .maybeSingle();

    const brand = String(auth.brand || auth.card_type || "Card")
      .trim()
      .slice(0, 40);
    const last4 = auth.last4 ? String(auth.last4).slice(-4) : null;
    const expMonth = Number(auth.exp_month) || null;
    const expYear = Number(auth.exp_year) || null;

    if (!existing) {
      const { count } = await admin
        .from("payment_methods")
        .select("id", { count: "exact", head: true })
        .eq("user_id", payment.buyer_id);
      const isDefault = !count;
      const { error } = await admin.from("payment_methods").insert({
        user_id: payment.buyer_id,
        provider: "paystack",
        provider_ref_hash: refHash,
        provider_ref_encrypted: encryptSecret(auth.authorization_code),
        brand,
        last4,
        exp_month: expMonth,
        exp_year: expYear,
        is_default: isDefault,
      });
      if (error) return { ok: false, error: "Could not save the card." };
      await admin.from("audit_log").insert({
        actor_id: payment.buyer_id,
        action: "payment_method.added",
        metadata: { brand, last4, reference },
      });
    }
  } else {
    return {
      ok: false,
      error: "Paystack did not return a reusable card authorization.",
    };
  }

  return { ok: true };
}

export { metadataObject };

/** Store a reusable Paystack card authorization (encrypted) for a member. */
export async function storeCardAuthorization(
  userId: string,
  auth: {
    reusable?: boolean;
    authorization_code?: string;
    brand?: string;
    card_type?: string;
    last4?: string;
    exp_month?: string;
    exp_year?: string;
  } | null | undefined,
): Promise<void> {
  if (!userId || !auth?.reusable || !auth.authorization_code) return;
  const admin = supabaseAdmin();
  const refHash = keyedHash(auth.authorization_code);
  const { data: existing } = await admin
    .from("payment_methods")
    .select("id")
    .eq("user_id", userId)
    .eq("provider_ref_hash", refHash)
    .maybeSingle();
  if (existing) return;
  const brand = String(auth.brand || auth.card_type || "Card").trim().slice(0, 40);
  const last4 = auth.last4 ? String(auth.last4).slice(-4) : null;
  const expMonth = Number(auth.exp_month) || null;
  const expYear = Number(auth.exp_year) || null;
  const { count } = await admin
    .from("payment_methods")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);
  await admin.from("payment_methods").insert({
    user_id: userId,
    provider: "paystack",
    provider_ref_hash: refHash,
    provider_ref_encrypted: encryptSecret(auth.authorization_code),
    brand,
    last4,
    exp_month: expMonth,
    exp_year: expYear,
    is_default: !count,
  });
}
